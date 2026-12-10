export interface AgendaEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  busy: boolean;
  location: string;
  link?: string;
}

export interface MeetingRequest {
  requestId: string;
  title: string;
  start: string;
  end: string;
  attendees: string[];
  location: string;
}

/** Intervals use a half-open range: a meeting ending at 10 allows another to begin at 10. */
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
