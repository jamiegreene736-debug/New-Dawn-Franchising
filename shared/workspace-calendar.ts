export interface CalendarChangeInfo {
  version: string;
  guests: boolean;
  occurrence: boolean;
  publicBooking?: boolean;
}
export interface AgendaEvent {
  change?: CalendarChangeInfo;
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  busy: boolean;
  location: string;
  link?: string;
  joinUrl?: string;
}

export interface MeetingRequest {
  requestId: string;
  title: string;
  start: string;
  end: string;
  attendees: string[];
  conference?: "meet" | "teams" | "zoom";
  location: string;
}

/** Intervals use a half-open range: a meeting ending at 10 allows another to begin at 10. */
export function dateKey(day: Date) {
  return [String(day.getFullYear()),String(day.getMonth()+1).padStart(2,"0"),String(day.getDate()).padStart(2,"0")].join("-");
}
export function dayStart(date: string) { return new Date(date + "T00:00:00"); }
export function shiftDay(date: string, count: number) {
  const result = dayStart(date); result.setDate(result.getDate()+count); return dateKey(result);
}

export function availableTimes(day: Date, events: Pick<AgendaEvent, "busy" | "allDay" | "start" | "end">[], minutes: number, now = new Date()) {
  const slots: Date[] = [];
  const endOfDay = new Date(day);
  endOfDay.setHours(17, 0, 0, 0);
  const cursor = new Date(day);
  cursor.setHours(9, 0, 0, 0);
  const localMidnight = (iso: string) => new Date(iso.slice(0, 10) + "T00:00:00").getTime();
  const busy = events.filter(e => e.busy).map(e => e.allDay
    ? [localMidnight(e.start), localMidnight(e.end)] : [Date.parse(e.start), Date.parse(e.end)]);
  const duration = minutes * 60_000;
  if (duration <= 0 || !Number.isFinite(duration)) return slots;
  for (let start = cursor.getTime(); start + duration <= endOfDay.getTime(); start += 30 * 60_000) {
    if (start >= now.getTime() && !busy.some(([from, to]) => from < start + duration && to > start)) slots.push(new Date(start));
  }
  return slots;
}

export interface BusyRange { start: string; end: string }
export interface TeamAvailability {
  busy: BusyRange[];
  unavailable: string[];
}
export interface CalendarDirectory { members: string[]; sharing: boolean }

export interface BookingHours {
  timezone: string;
  weekdays: number[];
  startMinute: number;
  endMinute: number;
  minutes: number;
}

export function bookingSlots(hours: BookingHours, from: Date, until: Date, busy: BusyRange[]): string[] {
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: hours.timezone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const weekdays = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const ranges = busy.map(range => [Date.parse(range.start),Date.parse(range.end)]);
  const slots: string[] = [];
  const step = 15 * 60000, duration = hours.minutes * 60000;
  for (let start = Math.ceil(+from / step) * step; start + duration <= +until; start += step) {
    const parts = Object.fromEntries(format.formatToParts(start).map(part => [part.type,part.value]));
    const minute = Number(parts.hour) * 60 + Number(parts.minute);
    if (!hours.weekdays.includes(weekdays.indexOf(parts.weekday)) || minute < hours.startMinute ||
        minute + hours.minutes > hours.endMinute || (minute - hours.startMinute) % hours.minutes !== 0) continue;
    // A slot must keep its advertised duration in local wall time across a clock change.
    const end = Object.fromEntries(format.formatToParts(start + duration - 60000).map(part => [part.type,part.value]));
    if (end.weekday !== parts.weekday || Number(end.hour)*60 + Number(end.minute) !== minute + hours.minutes - 1) continue;
    if (!ranges.some(([a,b]) => a < start + duration && b > start)) slots.push(new Date(start).toISOString());
  }
  return slots;
}

/** A dated proposal without an offset uses the staff member's local time. */
export function eventDraftFromMail(message: {subject:string;body:string;from:string;replyTo:string;to:string}, mailbox:string, now=Date.now()) {
  const source=(message.subject+"\n"+message.body.slice(0,4000)).split(/^\s*(?:>|On .+ wrote:|-----Original Message-----)/mi)[0];
  const stamps=source.match(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})?\b/g) || [];
  const proposed=stamps.map(s=>Date.parse(s.replace(" ","T"))).find(t=>t>=now);
  const email=(s:string)=>s.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0]?.toLowerCase();
  const sender=email(message.replyTo) || email(message.from);
  const attendee=sender===mailbox.toLowerCase()?email(message.to):sender;
  return {title:message.subject.replace(/^(?:(?:re|fw|fwd):\s*)+/i,"").trim().slice(0,250) || "Meeting",
    start:proposed ? new Date(proposed).toISOString() : undefined,attendees:attendee && attendee!==mailbox.toLowerCase()?[attendee]:[]};
}
