import { Router } from "express";
import { pool } from "./db";
import { z } from "zod";
import type { AgendaEvent, BusyRange, MeetingRequest, TeamAvailability } from "../shared/workspace-calendar";
import { getStaffMailboxAccess, MailError, staffMailboxOwner, type MailAccess } from "./staff-mailboxes/access";

import { bookingSchema, bookingSettingsRouter, publicBookingRouter } from "./calendar-bookings";
import { calendarChangesRouter, googleChangeInfo, graphChangeInfo } from "./workspace-calendar-changes";
import { zoomSchema, zoomEnabled, zoomMeeting } from "./calendar-zoom";

export const workspaceCalendarSchema = `CREATE TABLE IF NOT EXISTS staff_calendar_events (
  owner_id text NOT NULL, id uuid NOT NULL, title text NOT NULL, starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL, location text NOT NULL DEFAULT '', PRIMARY KEY(owner_id,id),
  CHECK (ends_at > starts_at)
); CREATE TABLE IF NOT EXISTS staff_calendar_sharing (owner_id text PRIMARY KEY); ${bookingSchema}; ${zoomSchema}`;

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
  conference:z.enum(["meet","teams","zoom"]).optional(),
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
type GoogleEvent = {id:string; summary?:string; start:{date?:string;dateTime?:string}; end:{date?:string;dateTime?:string}; status?:string; transparency?:string; location?:string; htmlLink?:string; hangoutLink?:string; attendees?:{self?:boolean;responseStatus?:string}[]};
type GraphEvent = {"@odata.etag"?:string;type?:string;isOrganizer?:boolean;attendees?:unknown[];id:string;subject?:string;start:{dateTime:string};end:{dateTime:string};isAllDay:boolean;showAs:string;isCancelled:boolean;location?:{displayName?:string};webLink?:string;onlineMeeting?:{joinUrl?:string};responseStatus?:{response?:string}};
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
          allDay:!!event.start.date,busy:event.transparency !== "transparent" && !event.attendees?.some(a => a.self && a.responseStatus === "declined"),location:event.location || "", change:googleChangeInfo(event),link:event.htmlLink,joinUrl:event.hangoutLink});
      }
      if (!data.nextPageToken) return items;
      params.set("pageToken",data.nextPageToken);
    }
  } else {
    let url = graph + "/calendarView?" + new URLSearchParams({startDateTime:start,endDateTime:end,"$top":"200","$select":"id,subject,start,end,isAllDay,showAs,isCancelled,location,webLink,responseStatus,onlineMeeting,type,isOrganizer,attendees"});
    for (let page=0;page<40;page++) {
      const data = await call(access, url);
      for (const event of data.value as GraphEvent[]) {
        if (event.isCancelled) continue;
        items.push({id:event.id,title:event.subject || "Busy",start:event.isAllDay ? event.start.dateTime.slice(0,10) : utc(event.start.dateTime),end:event.isAllDay ? event.end.dateTime.slice(0,10) : utc(event.end.dateTime),
          allDay:event.isAllDay,busy:event.showAs !== "free" && event.responseStatus?.response !== "declined",location:event.location?.displayName || "", change:graphChangeInfo(event),link:event.webLink,joinUrl:event.onlineMeeting?.joinUrl});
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
  if ((input.conference === "meet" && access.provider !== "google") || (input.conference === "teams" && access.provider !== "microsoft")) {
    throw new MailError(400,"Choose conferencing supported by this calendar.");
  }
  const zoom = input.conference === "zoom" ? await zoomMeeting(access.email.toLowerCase(),input) : undefined;
  const location = [input.location, zoom].filter(Boolean).join(" · ");
  if (access.provider === "google") {
    const id = input.requestId.replace(/-/g, "").toLowerCase();
    let response = await call(access, google + "?sendUpdates=all" + (input.conference === "meet" ? "&conferenceDataVersion=1" : ""), {id, summary:input.title, location,
      ...(input.conference === "meet" ? {conferenceData:{createRequest:{requestId:input.requestId,conferenceSolutionKey:{type:"hangoutsMeet"}}}} : {}),
      attendees:input.attendees.map(email => ({email})),start:{dateTime:input.start},end:{dateTime:input.end}}, true);
    if (response.duplicate) response = await call(access, google + "/" + id);
    const joinUrl=zoom || response.hangoutLink || response.conferenceData?.entryPoints?.find((p:{entryPointType:string})=>p.entryPointType==="video")?.uri;
    return {joinUrl,conferenceStatus:response.conferenceData?.createRequest?.status?.statusCode || (input.conference && !joinUrl ? "unavailable" : undefined)};
  } else {
    const instant = (value: string) => ({dateTime:new Date(value).toISOString().replace(/Z$/, ""),timeZone:"UTC"});
    const response = await call(access, graph + "/events", {transactionId:input.requestId,subject:input.title,start:instant(input.start),end:instant(input.end),
      ...(input.conference === "teams" ? {isOnlineMeeting:true,onlineMeetingProvider:"teamsForBusiness"} : {}),
      location:{displayName:location},attendees:input.attendees.map(address => ({emailAddress:{address},type:"required"}))});
    const joinUrl=zoom || response.onlineMeeting?.joinUrl;
    return {joinUrl,conferenceStatus:input.conference && !joinUrl ? "unavailable" : undefined};
  }
}

function mergedBusy(ranges: BusyRange[], start: string, end: string): BusyRange[] {
  const from = Date.parse(start), until = Date.parse(end);
  const sorted = ranges.map(range => [Math.max(from, Date.parse(range.start)), Math.min(until, Date.parse(range.end))])
    .filter(([a,b]) => a < b).sort((a,b) => a[0] - b[0]);
  const merged: number[][] = [];
  for (const [a,b] of sorted) {
    const last = merged.at(-1);
    if (last && last[1] >= a) last[1] = Math.max(last[1], b);
    else merged.push([a,b]);
  }
  return merged.map(([a,b]) => ({start:new Date(a).toISOString(), end:new Date(b).toISOString()}));
}

export async function providerAvailability(access: MailAccess, people: string[], start: string, end: string): Promise<TeamAvailability> {
  const busy: BusyRange[] = [], unavailable: string[] = [];
  if (access.transport === "imap") throw new MailError(409, "Connect Google or Microsoft with calendar access to find a meeting time.");
  if (access.provider === "google") {
    const data = await call(access, "https://www.googleapis.com/calendar/v3/freeBusy", {
      timeMin:start, timeMax:end, items:people.map(id => ({id})),
    });
    for (const email of people) {
      const cal = data.calendars?.[email];
      if (cal?.errors?.length || !Array.isArray(cal?.busy) || !cal.busy.every((r: BusyRange) =>
        r && Number.isFinite(Date.parse(r.start)) && Date.parse(r.end) > Date.parse(r.start))) {
        unavailable.push(email);
      } else busy.push(...cal.busy);
    }
  } else {
    const from = Date.parse(start), until = Date.parse(end), interval = 5 * 60000;
    const instant = (iso: string) => ({dateTime:new Date(iso).toISOString().replace(/Z$/, ""), timeZone:"UTC"});
    const data = await call(access, graph + "/calendar/getSchedule", {
      schedules:people, startTime:instant(start), endTime:instant(end), availabilityViewInterval:5,
    });
    for (const email of people) {
      const row = Array.isArray(data.value) ? data.value.find((r: {scheduleId?:string}) => r?.scheduleId?.toLowerCase() === email) : undefined;
      const view = row?.availabilityView;
      if (row?.error || typeof view !== "string" || !/^[0-4]+$/.test(view) || view.length !== Math.ceil((until-from)/interval)) {
        unavailable.push(email);
        continue;
      }
      for (let i=0; i<view.length; i++) {
        if (view[i] !== "0") busy.push({start:new Date(from+i*interval).toISOString(), end:new Date(from+(i+1)*interval).toISOString()});
      }
    }
  }
  return { busy:mergedBusy(busy,start,end), unavailable };
}

async function workspaceAvailability(owner: string, people: string[], start: string, end: string): Promise<TeamAvailability> {
  // Check consent and fetch anonymized ranges in one snapshot, including when consent is revoked.
  const { rows } = await pool.query<{email:string; visible:boolean; start:Date|null; end:Date|null}>(`
    WITH members AS (
      SELECT email, email=$1 OR EXISTS (SELECT 1 FROM staff_calendar_sharing s WHERE s.owner_id=email) AS visible
      FROM unnest($2::text[]) AS p(email)
    )
    SELECT m.email, m.visible, e.starts_at AS start, e.ends_at AS end FROM members m
    LEFT JOIN staff_calendar_events e ON m.visible AND e.owner_id=m.email AND e.starts_at<$4 AND e.ends_at>$3`, [owner,people,start,end]);
  const unavailable = rows.filter(r => !r.visible).map(r => r.email).sort();
  const busy = rows.flatMap(r => r.start && r.end ? [{start:r.start.toISOString(),end:r.end.toISOString()}] : []);
  return {busy:mergedBusy(busy,start,end), unavailable};
}

export function workspaceCalendarRouter(members: Iterable<string> = []) {
  const router = Router();
  router.use((_req,res,next)=>{ res.set("Cache-Control","private, no-store"); next(); });
  const directory = new Set(Array.from(members, email => email.trim().toLowerCase()));
  function teamOwner(req: import("express").Request) {
    const owner = staffMailboxOwner(req);
    if (!directory.has(owner)) throw new MailError(403, "Staff calendar access required.");
    return owner;
  }
  router.use("/booking/settings",bookingSettingsRouter(async(owner,id)=>{
    const access=await getStaffMailboxAccess(owner,id);
    if(access.transport==="imap")throw new MailError(409,"Choose a connected Google or Microsoft calendar.");
  }));
  router.get("/:accountId/conferencing",async(req,res)=>{
    const access=await getStaffMailboxAccess(teamOwner(req),req.params.accountId);
    res.json({zoom:zoomEnabled(access.email)});
  });
  router.get("/team/settings", async (req,res) => {
    const owner = teamOwner(req);
    const pref = await pool.query("SELECT 1 FROM staff_calendar_sharing WHERE owner_id=$1", [owner]);
    res.json({members:[...directory].filter(email => email !== owner).sort(), sharing:!!pref.rowCount});
  });
  router.post("/team/settings", async (req,res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    const owner = teamOwner(req);
    const {sharing} = z.object({sharing:z.boolean()}).strict().parse(req.body);
    if (sharing) await pool.query("INSERT INTO staff_calendar_sharing(owner_id) VALUES($1) ON CONFLICT DO NOTHING", [owner]);
    else await pool.query("DELETE FROM staff_calendar_sharing WHERE owner_id=$1", [owner]);
    res.json({sharing});
  });
  router.post("/:accountId/availability", async (req,res) => {
    if (!req.is("application/json")) return res.sendStatus(415);
    const owner = teamOwner(req);
    const {members,start,end} = z.object({
      start:stamp, end:stamp, members:z.array(z.string().trim().email().max(254).toLowerCase()).min(1).max(19),
    }).strict().refine(x => Date.parse(x.end) > Date.parse(x.start) && Date.parse(x.end)-Date.parse(x.start) <= 26*3600000).parse(req.body);
    if (members.some(email => !directory.has(email))) throw new MailError(400,"Choose teammates from the staff directory.");
    if (req.params.accountId === "workspace") {
      return res.json(await workspaceAvailability(owner,[...new Set([owner,...members])],start,end));
    }
    const access = await getStaffMailboxAccess(owner,req.params.accountId);
    res.json(await providerAvailability(access,[...new Set([access.email.toLowerCase(),...members])],start,end));
  });
  router.use("/:accountId/events",calendarChangesRouter());
  router.get("/:accountId", async (req,res) => {
    const {start,end} = windowRange.parse(req.query);
    const owner=staffMailboxOwner(req);
    if(req.params.accountId==="workspace"){
      const {rows}=await pool.query(`SELECT id,title,starts_at AS start,ends_at AS end,location,false AS "allDay",true AS busy,
        json_build_object('version',xmin::text,'guests',false,'occurrence',false,'publicBooking',public_booking) AS change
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
      if(input.conference) throw new MailError(400,"Choose a connected calendar for conferencing.");
      if(input.attendees.length) throw new MailError(400,"Choose a connected calendar to send invitations.");
      await pool.query(`INSERT INTO staff_calendar_events(owner_id,id,title,starts_at,ends_at,location)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT (owner_id,id) DO NOTHING`,[owner,input.requestId,input.title,input.start,input.end,input.location]);
      return res.status(201).json({ok:true});
    }
    const access = await getStaffMailboxAccess(owner,req.params.accountId);
    if(access.transport==="imap") throw new MailError(409,"Connect your calendar with Google or Microsoft.");
    const conference=await createMeeting(access,input);
    res.status(201).json({ok:true,...conference});
  });
  router.delete("/workspace/:id",async(req,res)=>{
    const id=z.string().uuid().parse(req.params.id);
    const result=await pool.query("DELETE FROM staff_calendar_events WHERE owner_id=$1 AND id=$2",[staffMailboxOwner(req),id]);
    if(!result.rowCount) throw new MailError(404,"Event not found.");
    res.json({ok:true});
  });
  router.use(((err, _req, res, _next) => {
    if (err.code==="23P01") return res.status(409).json({message:"An appointment already occupies this time."});
    if (err instanceof z.ZodError) return res.status(400).json({message:"Check the meeting dates, title and email addresses."});
    if (err instanceof MailError) return res.status(err.status).json({message:err.message});
    res.status(502).json({message:"Calendar request failed. Check your calendar before retrying a meeting invitation."});
  }) as import("express").ErrorRequestHandler);
  return router;
}

export const publicCalendarBookings = (eligible:(owner:string)=>boolean) => publicBookingRouter(async(owner,account,start,end)=>{
  const access=await getStaffMailboxAccess(owner,account);
  const {busy,unavailable}=await providerAvailability(access,[access.email.toLowerCase()],start,end);
  if(unavailable.length) throw new MailError(503,"Calendar availability is unknown.");
  return busy;
},eligible);
