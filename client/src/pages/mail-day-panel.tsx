import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link } from "wouter";
import type { StaffAccount } from "@shared/staff-mailboxes";
import type { AgendaEvent } from "@shared/workspace-calendar";
import "./mail-day-panel.css";

function midnight(day: Date, offset = 0) {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + offset);
}
const clock = (date: Date) => date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function MailDayPanel({ owner, account, onClose }: { owner: string; account: StaffAccount; onClose: () => void }) {
  const [day, setDay] = useState(() => midnight(new Date()));
  const accountId = account.transport === "imap" ? "workspace" : account.id;
  const end = midnight(day, 1);
  const hours = Math.round((end.getTime() - day.getTime()) / 3600000);
  const timeline = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now);
  const today = midnight(new Date(now)).getTime() === day.getTime();
  useEffect(() => {
    if (timeline.current) timeline.current.scrollTop = Math.max(0, (today ? Math.min(12, new Date().getHours() - 2) : 8) * 48);
  }, [day, today]);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(tick);
  }, []);
  const agenda = useQuery({
    queryKey: ["mail-day-panel", owner, accountId, day.getTime()],
    staleTime: 15000, refetchInterval: 60000,
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ start: day.toISOString(), end: end.toISOString() });
      const response = await fetch("/api/crm/calendar/" + encodeURIComponent(accountId) + "?" + params, { signal, credentials: "same-origin" });
      if (!response.ok) throw new Error("Calendar unavailable");
      return (await response.json() as { events: AgendaEvent[] }).events;
    },
  });
  const events = agenda.data ?? [];
  const minutes = (value: number) => (value - day.getTime()) / 60000;
  const timed = events.filter(e => !e.allDay).sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  // Size overlapping events within their group so every meeting remains reachable.
  const columns: number[] = [];
  let groupStart = 0;
  const blocks: { event: AgendaEvent; start: number; finish: number; lane: number; lanes: number }[] = [];
  function finishGroup() {
    for (let i = groupStart; i < blocks.length; i++) blocks[i].lanes = columns.length;
    groupStart = blocks.length;
    columns.length = 0;
  }
  for (const event of timed) {
    const start = Math.max(0, minutes(Date.parse(event.start)));
    const finish = Math.min(hours * 60, minutes(Date.parse(event.end)));
    if (!(finish > start)) continue;
    if (columns.length && columns.every(end => end <= start)) finishGroup();
    let lane = columns.findIndex(end => end <= start);
    if (lane < 0) lane = columns.length;
    columns[lane] = finish;
    blocks.push({ event, start, finish, lane, lanes: 1 });
  }
  finishGroup();
  return <aside className="mail-day-panel" aria-label="Day calendar">
    <header><h2>{day.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}</h2>
      <button aria-label="Previous day" onClick={() => setDay(midnight(day,-1))}><ChevronLeft size={15}/></button>
      <button aria-label="Next day" onClick={() => setDay(end)}><ChevronRight size={15}/></button>
      <button aria-label="Close day calendar" onClick={onClose}><X size={15}/></button>
    </header>
    <div className="mail-day-zone">{new Intl.DateTimeFormat(undefined,{timeZoneName:"short"}).formatToParts(day).find(part => part.type === "timeZoneName")?.value} · {accountId === "workspace" ? "Workspace calendar" : account.email}</div>
    {events.filter(e=>e.allDay).map(e=><div className="mail-day-all" key={e.id}>{e.title}</div>)}
    {agenda.isPending && <p role="status">Loading calendar…</p>}
    {agenda.isError && <p role="alert">Calendar unavailable. <button onClick={()=>agenda.refetch()}>Retry</button></p>}
    <div className="mail-day-scroll" ref={timeline}>
      <div className="mail-day-hours" style={{height: hours * 48}}>
        {Array.from({length:hours},(_,h)=><div key={h} className="mail-day-hour"><time>{new Date(day.getTime()+h*3600000).toLocaleTimeString([], {hour:"numeric"})}</time></div>)}
        <div className="mail-day-events">{blocks.map(({event,start,finish,lane,lanes})=>{
          const title = event.title + " · " + clock(new Date(event.start)) + "–" + clock(new Date(event.end));
          return <div key={event.id} className="mail-day-meeting" title={title} style={{top:start*.8,height:Math.max(2,(finish-start)*.8-1),left:(100*lane/lanes)+"%",width:(100/lanes)+"%"}}>
            {event.link?.startsWith("https://") ? <a href={event.link} target="_blank" rel="noreferrer">{title}</a> : title}
          </div>;
        })}{today && <div className="mail-day-now" style={{top: minutes(now)*.8}}/>}</div>
      </div>
    </div>
    <footer><button onClick={()=>setDay(midnight(new Date()))}>Today</button><Link href="/crm/calendar">Open calendar</Link></footer>
  </aside>;
}
