import { Router } from "express";
import { pool } from "./db";
import { z } from "zod";
import type { AgendaEvent, MeetingRequest } from "../shared/workspace-calendar";
import { getStaffMailboxAccess, MailError, staffMailboxOwner, type MailAccess } from "./staff-mailboxes/access";

export const workspaceCalendarSchema = `CREATE TABLE IF NOT EXISTS staff_calendar_events (
  owner_id text NOT NULL, id uuid NOT NULL, title text NOT NULL, starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL, location text NOT NULL DEFAULT '', PRIMARY KEY(owner_id,id),
  CHECK (ends_at > starts_at)
)`;

const google = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
const graph = "https://graph.microsoft.com/v1.0/me";
const stamp = z.string().datetime({ offset: true });
const windowRange = z.object({ start: stamp, end: stamp }).refine(({ start, end }) => {
  const duration = Date.parse(end) - Date.parse(start);
  return duration > 0 && duration <= 32 * 86400_000;
});
const meeting = z.object({
  requestId: z.string().uuid(), title: z.string().trim().min(1).max(250),
  start: stamp, end: stamp, attendees: z.array(z.string().email().max(254)).max(50),
  location: z.string().trim().max(450).default(""),
}).refine(({start, end}) => Date.parse(end) > Date.parse(start) && Date.parse(end) - Date.parse(start) <= 86400_000);

async function call(access: MailAccess, url: string, body?: unknown, allowDuplicate = false) {
  const result = await fetch(url, {
    method: body ? "POST" : "GET", redirect: "error", signal: AbortSignal.timeout(15000),
    headers: { Authorization: "Bearer " + access.accessToken, "Content-Type": "application/json", Prefer: 'outlook.timezone="UTC"' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (allowDuplicate && result.status === 409) return { duplicate: true };
  if (!result.ok) throw new MailError(result.status === 403 || result.status === 401 ? 403 : 502,
    result.status === 403 || result.status === 401 ? "Reconnect this mailbox with calendar access." : "The calendar provider could not complete the request.");
  return result.json();
}
type GoogleEvent = {id:string; summary?:string; start:{date?:string;dateTime?:string}; end:{date?:string;dateTime?:string}; status?:string; transparency?:string; location?:string; htmlLink?:string; attendees?:{self?:boolean;responseStatus?:string}[]};
type GraphEvent = {id:string;subject?:string;start:{dateTime:string};end:{dateTime:string};isAllDay:boolean;showAs:string;isCancelled:boolean;location?:{displayName?:string};webLink?:string;responseStatus?:{response?:string}};
const utc = (s: string) => /Z$|[+-]\d\d:\d\d$/.test(s) ? s : s + "Z";

export async function readAgenda(access: MailAccess, start: string, end: string): Promise<AgendaEvent[]> {
  const items: AgendaEvent[] = [];
  if (access.provider === "google") {
    const params = new URLSearchParams({timeMin:start, timeMax:end, singleEvents:"true", orderBy:"startTime", maxResults:"250"});
    for (let page=0;page<40;page++) {
      const data = await call(access, google + "?" + params);
      for (const event of data.items as GoogleEvent[]) {
        if (event.status === "cancelled") continue;
        items.push({id:event.id,title:event.summary || "Busy",start:(event.start.dateTime || event.start.date)!,end:(event.end.dateTime || event.end.date)!,
          allDay:!!event.start.date,busy:event.transparency !== "transparent" && !event.attendees?.some(a => a.self && a.responseStatus === "declined"),location:event.location || "",link:event.htmlLink});
      }
      if (!data.nextPageToken) return items;
      params.set("pageToken",data.nextPageToken);
    }
  } else {
    let url = graph + "/calendarView?" + new URLSearchParams({startDateTime:start,endDateTime:end,"$top":"200","$select":"id,subject,start,end,isAllDay,showAs,isCancelled,location,webLink,responseStatus"});
    for (let page=0;page<40;page++) {
      const data = await call(access, url);
      for (const event of data.value as GraphEvent[]) {
        if (event.isCancelled) continue;
        items.push({id:event.id,title:event.subject || "Busy",start:event.isAllDay ? event.start.dateTime.slice(0,10) : utc(event.start.dateTime),end:event.isAllDay ? event.end.dateTime.slice(0,10) : utc(event.end.dateTime),
          allDay:event.isAllDay,busy:event.showAs !== "free" && event.responseStatus?.response !== "declined",location:event.location?.displayName || "",link:event.webLink});
      }
      if (!data["@odata.nextLink"]) return items;
      const next = new URL(data["@odata.nextLink"]);
      if (next.origin !== "https://graph.microsoft.com") throw new Error("Unexpected calendar pagination URL");
      url = next.href;
    }
  }
  throw new MailError(422, "Too many events in this period. Choose a shorter range.");
}

export async function createMeeting(access: MailAccess, input: MeetingRequest) {
  if (access.provider === "google") {
    const id = input.requestId.replace(/-/g, "").toLowerCase();
    const response = await call(access, google + "?sendUpdates=all", {id, summary:input.title, location:input.location,
      attendees:input.attendees.map(email => ({email})),start:{dateTime:input.start},end:{dateTime:input.end}}, true);
    if (response.duplicate) await call(access, google + "/" + id);
  } else {
    const instant = (value: string) => ({dateTime:new Date(value).toISOString().replace(/Z$/, ""),timeZone:"UTC"});
    await call(access, graph + "/events", {transactionId:input.requestId,subject:input.title,start:instant(input.start),end:instant(input.end),
      location:{displayName:input.location},attendees:input.attendees.map(address => ({emailAddress:{address},type:"required"}))});
  }
}

export function workspaceCalendarRouter() {
  const router = Router();
  router.use((_req,res,next)=>{ res.set("Cache-Control","private, no-store"); next(); });
  router.get("/:accountId", async (req,res) => {
    const {start,end} = windowRange.parse(req.query);
    const owner=staffMailboxOwner(req);
    if(req.params.accountId==="workspace"){
      const {rows}=await pool.query(`SELECT id,title,starts_at AS start,ends_at AS end,location,false AS "allDay",true AS busy
        FROM staff_calendar_events WHERE owner_id=$1 AND starts_at<$3 AND ends_at>$2 ORDER BY starts_at`,[owner,start,end]);
      return res.json({events:rows});
    }
    const access = await getStaffMailboxAccess(owner,req.params.accountId);
    if(access.transport==="imap") throw new MailError(409,"Connect your calendar with Google or Microsoft.");
    res.json({events:await readAgenda(access,start,end)});
  });
  router.post("/:accountId", async (req,res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    const input = meeting.parse(req.body);
    const owner=staffMailboxOwner(req);
    if(req.params.accountId==="workspace"){
      if(input.attendees.length) throw new MailError(400,"Choose a connected calendar to send invitations.");
      await pool.query(`INSERT INTO staff_calendar_events(owner_id,id,title,starts_at,ends_at,location)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (owner_id,id) DO NOTHING`,[owner,input.requestId,input.title,input.start,input.end,input.location]);
      return res.status(201).json({ok:true});
    }
    const access = await getStaffMailboxAccess(owner,req.params.accountId);
    if(access.transport==="imap") throw new MailError(409,"Connect your calendar with Google or Microsoft.");
    await createMeeting(access,input);
    res.status(201).json({ok:true});
  });
  router.delete("/workspace/:id",async(req,res)=>{
    const id=z.string().uuid().parse(req.params.id);
    const result=await pool.query("DELETE FROM staff_calendar_events WHERE owner_id=$1 AND id=$2",[staffMailboxOwner(req),id]);
    if(!result.rowCount) throw new MailError(404,"Event not found.");
    res.json({ok:true});
  });
  router.use(((err, _req, res, _next) => {
    if (err instanceof z.ZodError) return res.status(400).json({message:"Check the meeting dates, title and email addresses."});
    if (err instanceof MailError) return res.status(err.status).json({message:err.message});
    res.status(502).json({message:"Calendar request failed. Check your calendar before retrying a meeting invitation."});
  }) as import("express").ErrorRequestHandler);
  return router;
}
