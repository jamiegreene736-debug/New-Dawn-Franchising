import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import { bookingSlots, type BookingHours, type BusyRange } from "../shared/workspace-calendar";
import { pool } from "./db";
import { MailError, staffMailboxOwner } from "./staff-mailboxes/access";

export const bookingSchema = `
CREATE TABLE IF NOT EXISTS staff_booking_links (
  owner_id text PRIMARY KEY, token uuid UNIQUE NOT NULL, account text NOT NULL, timezone text NOT NULL,
  weekdays integer[] NOT NULL, start_minute integer NOT NULL, end_minute integer NOT NULL, minutes integer NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_booking_receipts (
  owner_id text NOT NULL, request_id uuid NOT NULL, event_id uuid NOT NULL UNIQUE, cancel_token uuid NOT NULL UNIQUE,
  guest_name text NOT NULL, guest_email text NOT NULL, starts_at timestamptz NOT NULL, PRIMARY KEY(owner_id, request_id)
);
ALTER TABLE staff_booking_receipts ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE staff_booking_receipts ADD COLUMN IF NOT EXISTS requester_hash text;
CREATE INDEX IF NOT EXISTS staff_booking_recent ON staff_booking_receipts(owner_id, created_at);
ALTER TABLE staff_calendar_events ADD COLUMN IF NOT EXISTS public_booking boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS staff_calendar_overlap ON staff_calendar_events(owner_id, starts_at, ends_at);
CREATE OR REPLACE FUNCTION staff_guard_booked_slot() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.owner_id, 62408));
  IF EXISTS (SELECT 1 FROM staff_calendar_events e WHERE e.owner_id=NEW.owner_id AND e.id<>NEW.id
    AND (NEW.public_booking OR e.public_booking) AND e.starts_at < NEW.ends_at AND e.ends_at > NEW.starts_at) THEN
    RAISE EXCEPTION 'Calendar booking conflict' USING ERRCODE='23P01';
  END IF;
  RETURN NEW;
END $$;
CREATE OR REPLACE TRIGGER staff_guard_booked_slot BEFORE INSERT OR UPDATE ON staff_calendar_events
FOR EACH ROW EXECUTE FUNCTION staff_guard_booked_slot();`;

const timezone = z.string().max(80).refine(s => {try {new Intl.DateTimeFormat("en",{timeZone:s});return true;} catch {return false;}});
const settings = z.object({ account:z.union([z.literal("workspace"),z.string().uuid()]), timezone,
  weekdays:z.array(z.number().int().min(0).max(6)).min(1).max(7), minutes:z.union([z.literal(15),z.literal(30),z.literal(45),z.literal(60)]),
  startMinute:z.number().int().min(0).max(1425).multipleOf(15),endMinute:z.number().int().min(15).max(1440).multipleOf(15),
}).strict().refine(s=>s.endMinute-s.startMinute>=s.minutes);
const columns = 'token,account,timezone,weekdays,start_minute AS "startMinute",end_minute AS "endMinute",minutes';
type Link = BookingHours & {owner_id:string;token:string;account:string};
export type BusyLookup = (owner:string,account:string,start:string,end:string)=>Promise<BusyRange[]>;
const uuid = z.string().uuid();
export function bookingSettingsRouter(validateAccount:(owner:string,id:string)=>Promise<unknown>) {
  const router=Router();
  router.get("/",async(req,res)=>{
    const {rows}=await pool.query(`SELECT ${columns} FROM staff_booking_links WHERE owner_id=$1`,[staffMailboxOwner(req)]);
    res.json({link:rows[0] || null});
  });
  router.post("/",async(req,res)=>{
    if(!req.is("application/json"))return res.sendStatus(415);
    const owner=staffMailboxOwner(req), data=settings.parse(req.body);
    if(data.account!=="workspace") await validateAccount(owner,data.account);
    const {rows}=await pool.query(`INSERT INTO staff_booking_links(owner_id,token,account,timezone,weekdays,start_minute,end_minute,minutes)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(owner_id) DO UPDATE SET account=excluded.account,timezone=excluded.timezone,
      weekdays=excluded.weekdays,start_minute=excluded.start_minute,end_minute=excluded.end_minute,minutes=excluded.minutes RETURNING ${columns}`,
      [owner,randomUUID(),data.account,data.timezone,data.weekdays,data.startMinute,data.endMinute,data.minutes]);
    res.json({link:rows[0]});
  });
  router.post("/rotate",async(req,res)=>{
    if(!req.is("application/json"))return res.sendStatus(415);
    const {rows}=await pool.query(`UPDATE staff_booking_links SET token=$2 WHERE owner_id=$1 RETURNING ${columns}`,[staffMailboxOwner(req),randomUUID()]);
    if(!rows.length)throw new MailError(404,"Booking link not found.");
    res.json({link:rows[0]});
  });
  router.delete("/",async(req,res)=>{await pool.query("DELETE FROM staff_booking_links WHERE owner_id=$1",[staffMailboxOwner(req)]);res.sendStatus(204);});
  return router;
}

const escapeHtml = (s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
function page(title:string,body:string) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | New Dawn Franchising</title><style>body{max-width:38rem;margin:8vh auto;padding:0 1.5rem;font:1rem/1.5 system-ui;color:#292332}form,label{display:grid;gap:.4rem}form{gap:1.1rem}input,button,select{font:inherit;padding:.65rem;border:1px solid #aaa3b6;border-radius:.4rem}button{background:#534388;color:white}a{color:#534388}</style></head>
  <body><main><small>New Dawn Franchising</small><h1>${title}</h1>${body}</main></body></html>`;
}
const windowMs=7*86400000, leadMs=30*60000;
export function publicBookingRouter(getBusy:BusyLookup,eligible:(owner:string)=>boolean) {
  const router=Router();
  const rateKey=process.env.SESSION_SECRET || randomBytes(32);
  const usage=new Map<string,{count:number;since:number}>();
  let nextSweep=Date.now()+60000;
  router.use((req,res,next)=>{
    res.set({"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer","X-Robots-Tag":"noindex, nofollow",
      "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"});
    const key=req.ip || "", now=Date.now();
    if(now>=nextSweep){
      for(const [ip,u] of usage)if(now-u.since>=60000)usage.delete(ip);
      nextSweep=now+60000;
    }
    const usageWindow=usage.get(key);
    if(!usageWindow || now-usageWindow.since>=60000){
      if(!usageWindow && usage.size>=10000)return res.sendStatus(429);
      usage.set(key,{count:1,since:now});
    }else if(++usageWindow.count>40)return res.sendStatus(429);
    next();
  });
  router.get("/cancel/:token",async(req,res)=>{
    const token=uuid.parse(req.params.token);
    res.send(page("Cancel your booking",`<form method="post" action="/book/cancel/${token}"><button>Cancel booking</button></form>`));
  });
  router.post("/cancel/:token",async(req,res)=>{
    await pool.query(`DELETE FROM staff_calendar_events e USING staff_booking_receipts b WHERE b.cancel_token=$1 AND b.owner_id=e.owner_id AND b.event_id=e.id`,[uuid.parse(req.params.token)]);
    res.send(page("Booking cancelled","<p>This cancellation link has no active booking.</p>"));
  });
  router.get("/:token",async(req,res)=>{
    const token=uuid.parse(req.params.token);
    const {rows}=await pool.query<Link>(`SELECT owner_id,${columns} FROM staff_booking_links WHERE token=$1`,[token]);
    const link=rows[0]; if(!link || !eligible(link.owner_id)) throw new MailError(404,"This booking link is unavailable.");
    const from=new Date(Math.ceil((Date.now()+leadMs)/900000)*900000),until=new Date(Math.floor((Date.now()+windowMs)/900000)*900000);
    const local=await pool.query<{start:Date;end:Date}>("SELECT starts_at AS start,ends_at AS end FROM staff_calendar_events WHERE owner_id=$1 AND starts_at<$3 AND ends_at>$2 LIMIT 5001",[link.owner_id,from,until]);
    if(local.rows.length>5000)throw new MailError(503,"Calendar is busy.");
    const busy=link.account==="workspace"?[]:await getBusy(link.owner_id,link.account,from.toISOString(),until.toISOString());
    const slots=bookingSlots(link,from,until,[...busy,...local.rows.map(r=>({start:r.start.toISOString(),end:r.end.toISOString()}))]);
    const fmt=new Intl.DateTimeFormat("en-US",{timeZone:link.timezone,weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
    const options=slots.map(slot=>`<option value="${slot}">${escapeHtml(fmt.format(new Date(slot)))}</option>`).join("");
    res.send(page("Schedule a meeting",slots.length?`<p>${link.minutes} minutes · ${escapeHtml(link.timezone)}</p>
      <form method="post" action="/book/${token}"><input type="hidden" name="requestId" value="${randomUUID()}">
      <label>Available times<select name="start" required>${options}</select></label><label>Your name<input name="name" required maxlength="120" autocomplete="name"></label>
      <label>Email address<input type="email" name="email" required maxlength="254" autocomplete="email"></label><button>Book this time</button></form>`:"<p>No openings in the next seven days.</p>"));
  });
  router.post("/:token",async(req,res)=>{
    const token=uuid.parse(req.params.token);
    const data=z.object({requestId:uuid,start:z.string().datetime(),name:z.string().trim().min(1).max(120),email:z.string().trim().email().max(254).toLowerCase()}).strict().parse(req.body);
    // A provider lookup needs its own database connection. Complete it before locking the link.
    const snapshot=(await pool.query<Link>(`SELECT owner_id,${columns} FROM staff_booking_links WHERE token=$1`,[token])).rows[0];
    if(!snapshot || !eligible(snapshot.owner_id))throw new MailError(404,"This booking link is unavailable.");
    const start=new Date(data.start), end=new Date(+start+snapshot.minutes*60000);
    const isReplay=(await pool.query("SELECT 1 FROM staff_booking_receipts WHERE owner_id=$1 AND request_id=$2",[snapshot.owner_id,data.requestId])).rowCount;
    const validSlot=+start>=Date.now()+leadMs && +end<=Date.now()+windowMs && !!bookingSlots(snapshot,start,end,[]).length;
    const externalBusy=!isReplay && validSlot && snapshot.account!=="workspace" ? await getBusy(snapshot.owner_id,snapshot.account,start.toISOString(),end.toISOString()) : [];
    const conn=await pool.connect();
    let cancel:string="";
    try{
      await conn.query("BEGIN");
      const {rows}=await conn.query<Link>(`SELECT owner_id,${columns} FROM staff_booking_links WHERE token=$1 FOR UPDATE`,[token]);
      const link=rows[0]; if(!link || !eligible(link.owner_id))throw new MailError(404,"This booking link is unavailable.");
      const prior=(await conn.query("SELECT * FROM staff_booking_receipts WHERE owner_id=$1 AND request_id=$2",[link.owner_id,data.requestId])).rows[0];
      if(prior){
        if(+prior.starts_at!==+start || prior.guest_name!==data.name || prior.guest_email!==data.email)throw new MailError(409,"This form was already submitted.");
        if(!(await conn.query("SELECT 1 FROM staff_calendar_events WHERE owner_id=$1 AND id=$2",[link.owner_id,prior.event_id])).rowCount)throw new MailError(410,"This booking was cancelled.");
        cancel=prior.cancel_token;
      }else{
        if(link.account!==snapshot.account || link.minutes!==snapshot.minutes || externalBusy.length || !validSlot ||
          !bookingSlots(link,start,end,[]).length || +start<Date.now()+leadMs)throw new MailError(409,"This time is unavailable. Choose a new time.");
        if(link.account!=="workspace" && !(await conn.query("SELECT 1 FROM staff_mailboxes WHERE owner_id=$1 AND id=$2 FOR KEY SHARE",[link.owner_id,link.account])).rowCount)throw new MailError(409,"Calendar unavailable.");
        const requester=createHmac("sha256",rateKey).update(JSON.stringify([link.owner_id,req.ip])).digest("hex");
        const rate=(await conn.query(`SELECT count(*) FILTER(WHERE guest_email=$2)::int AS guest,
          count(*) FILTER(WHERE requester_hash=$3)::int AS requester FROM staff_booking_receipts
          WHERE owner_id=$1 AND created_at>now()-interval '24 hours'`,[link.owner_id,data.email,requester])).rows[0];
        if(rate.guest>=4 || rate.requester>=12)throw new MailError(429,"Booking limit reached.");
        const event=randomUUID(); cancel=randomUUID();
        await conn.query("INSERT INTO staff_calendar_events(owner_id,id,title,starts_at,ends_at,location,public_booking) VALUES($1,$2,$3,$4,$5,$6,true)",[link.owner_id,event,"Meeting with "+data.name,start,end,data.email]);
        await conn.query("INSERT INTO staff_booking_receipts(owner_id,request_id,event_id,cancel_token,guest_name,guest_email,starts_at,requester_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",[link.owner_id,data.requestId,event,cancel,data.name,data.email,start,requester]);
      }
      await conn.query("COMMIT");
    }catch(err){await conn.query("ROLLBACK");throw err;}finally{conn.release();}
    res.send(page("Booking confirmed",`<p>Your meeting is reserved for ${escapeHtml(data.start.replace("T"," ").slice(0,16))} UTC.</p><p>Save this private link to <a href="/book/cancel/${cancel}">cancel your booking</a>.</p>`));
  });
  router.use(((err,_req,res,_next)=>{
    const status=err instanceof MailError?err.status:err instanceof z.ZodError?400:err.code==="23P01"?409:503;
    const msg=status===429?"The booking limit has been reached. Please try again later.":status===409?"This time or form is no longer available. Open the booking link to choose a new time.":status===410?"This booking was cancelled.":status===404?"This link is unavailable.":status===400?"Check your booking details.":"The calendar is temporarily unavailable. Please try again.";
    res.status(status).send(page("Booking unavailable","<p>"+msg+"</p>"));
  }) as ErrorRequestHandler);
  return router;
}
