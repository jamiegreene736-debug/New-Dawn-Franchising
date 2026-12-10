import { Router } from "express";
import { z } from "zod";
import type { CalendarChangeInfo } from "../shared/workspace-calendar";
import { pool } from "./db";
import { getStaffMailboxAccess, MailError, staffMailboxOwner, type MailAccess } from "./staff-mailboxes/access";

const id = z.string().min(1).max(1800).refine(value => value !== "." && value !== "..");
const stamp = z.string().datetime({ offset: true });
const input = z.object({
  version: z.string().min(1).max(1024),
  notifyGuests: z.boolean(),
  title: z.string().trim().min(1).max(250).optional(),
  location: z.string().trim().max(450).optional(),
  start: stamp.optional(), end: stamp.optional(),
}).strict().refine(data => (data.start === undefined && data.end === undefined) ||
  (!!data.start && !!data.end && Date.parse(data.end) > Date.parse(data.start)), "Invalid event times");
type Change = z.infer<typeof input>;
type Method = "PATCH" | "DELETE";

type GoogleInfo = {
  etag?: string; organizer?: { self?: boolean }; recurrence?: string[]; recurringEventId?: string;
  status?: string; eventType?: string; locked?: boolean; attendeesOmitted?: boolean; attendees?: { self?: boolean }[];
};
type GraphInfo = {
  "@odata.etag"?: string; type?: string; isOrganizer?: boolean; isCancelled?: boolean; attendees?: unknown[];
};

export function googleChangeInfo(event: GoogleInfo): CalendarChangeInfo | undefined {
  if (!event.etag || !event.organizer?.self || event.locked || event.status === "cancelled" ||
      event.recurrence?.length || (event.eventType && event.eventType !== "default")) return;
  return { version: event.etag, guests: !!event.attendeesOmitted || !!event.attendees?.some(a => !a.self),
    occurrence: !!event.recurringEventId };
}
export function graphChangeInfo(event: GraphInfo): CalendarChangeInfo | undefined {
  if (!event["@odata.etag"] || !event.isOrganizer || event.isCancelled ||
      !["singleInstance", "occurrence", "exception"].includes(event.type ?? "")) return;
  return { version: event["@odata.etag"], guests: !Array.isArray(event.attendees) || event.attendees.length > 0, occurrence: event.type !== "singleInstance" };
}

const conflict = () => new MailError(409, "This event changed. Close this review and refresh the calendar.");
async function accepted(response: Response) {
  if (response.ok) return;
  if (response.status === 404 || response.status === 410) throw new MailError(404, "This event no longer exists.");
  if (response.status === 409 || response.status === 412) throw conflict();
  if (response.status === 401 || response.status === 403) throw new MailError(403, "Calendar access is unavailable for this event.");
  if (response.status === 400) throw new MailError(400, "The calendar provider declined this change. Check the event in your calendar.");
  throw new MailError(502, "The calendar provider could not confirm this change. Refresh the calendar before retrying.");
}

export async function changeProviderEvent(access: MailAccess, eventId: string, method: Method, change: Change) {
  if (access.transport === "imap") throw new MailError(409, "Connect your calendar with Google or Microsoft.");
  const google = access.provider === "google";
  const base = google ? "https://www.googleapis.com/calendar/v3/calendars/primary/events/" : "https://graph.microsoft.com/v1.0/me/events/";
  const url = base + encodeURIComponent(id.parse(eventId));
  const headers = { Authorization: "Bearer " + access.accessToken, "Content-Type": "application/json" };
  const response = await fetch(url, { headers, redirect:"error", signal: AbortSignal.timeout(15000) });
  await accepted(response);
  const current = await response.json();
  const info = google ? googleChangeInfo(current) : graphChangeInfo(current);
  if (!info) throw new MailError(403, "This event can only be managed in its original calendar.");
  if (info.version !== change.version) throw conflict();
  if (info.guests && !change.notifyGuests) throw new MailError(409, "Review guest notifications before continuing.");
  if (change.start && (google ? current.start?.date : current.isAllDay))
    throw new MailError(400, "Change all-day dates in the original calendar.");
  const instant = (value: string, point: "start" | "end") => google
    ? { dateTime: value, ...(current[point]?.timeZone && { timeZone: current[point].timeZone }) }
    : { dateTime: new Date(value).toISOString().slice(0,-1), timeZone: "UTC" };
  const patch = {
    ...(change.title !== undefined && { [google ? "summary" : "subject"]: change.title }),
    ...(change.location !== undefined && { location: google ? change.location : { displayName: change.location } }),
    ...(change.start && change.end && { start: instant(change.start, "start"), end: instant(change.end, "end") }),
  };
  // An expanded occurrence ID changes only that occurrence. Series masters are excluded above.
  const result = await fetch(url + (google ? "?sendUpdates=all" : ""), {
    method, headers: { ...headers, "If-Match": info.version }, redirect:"error", signal: AbortSignal.timeout(15000),
    ...(method === "PATCH" && { body: JSON.stringify(patch) }),
  });
  await accepted(result);
}

export function calendarChangesRouter() {
  const router = Router({mergeParams:true});
  const change: import("express").RequestHandler = async (req, res) => {
    if (!req.is("application/json")) { res.sendStatus(415); return; }
    const params = req.params as { accountId: string; eventId: string };
    const owner = staffMailboxOwner(req);
    const eventId = id.parse(params.eventId);
    const data = input.parse(req.body);
    const method = req.method as Method;
    const hasChange = data.title !== undefined || data.location !== undefined || data.start !== undefined;
    if ((method === "PATCH") !== hasChange) throw new MailError(400, "Choose the event changes to apply.");
    if (params.accountId !== "workspace") {
      const access = await getStaffMailboxAccess(owner, params.accountId);
      await changeProviderEvent(access, eventId, method, data);
    } else {
      z.string().uuid().parse(eventId);
      const result = method === "DELETE"
        ? await pool.query("DELETE FROM staff_calendar_events WHERE owner_id=$1 AND id=$2 AND xmin::text=$3",[owner,eventId,data.version])
        : await pool.query(`UPDATE staff_calendar_events SET title=COALESCE($4,title),location=COALESCE($5,location),
            starts_at=COALESCE($6::timestamptz,starts_at),ends_at=COALESCE($7::timestamptz,ends_at)
            WHERE owner_id=$1 AND id=$2 AND xmin::text=$3 AND NOT public_booking`,
          [owner,eventId,data.version,data.title,data.location,data.start,data.end]);
      if (!result.rowCount) {
        const found = await pool.query("SELECT public_booking FROM staff_calendar_events WHERE owner_id=$1 AND id=$2",[owner,eventId]);
        if (!found.rowCount) throw new MailError(404,"This event no longer exists.");
        if (method === "PATCH" && found.rows[0].public_booking) throw new MailError(409,"Guests must rebook a public booking to change its details.");
        throw conflict();
      }
    }
    res.json({ok:true});
  };
  router.patch("/:eventId",change);
  router.delete("/:eventId",change);
  return router;
}
