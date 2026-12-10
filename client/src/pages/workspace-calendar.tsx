import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { CalendarDays, ChevronLeft, ChevronRight, Copy, ExternalLink, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { availableTimes, type AgendaEvent, type MeetingRequest } from "@shared/workspace-calendar";
import "./workspace-calendar.css";

interface Account { id: string; email: string; transport?: string }
const localCalendar:Account={id:"workspace",email:"My workspace calendar"};
type CalendarDay = { account: Account; events: AgendaEvent[] };
function dateKey(day: Date) {
  return [String(day.getFullYear()),String(day.getMonth()+1).padStart(2,"0"),String(day.getDate()).padStart(2,"0")].join("-");
}
function dateTime(date: Date) { return dateKey(date) + "T" + date.toTimeString().slice(0,5); }
function dayStart(date: string) { return new Date(date + "T00:00:00"); }
function shiftDay(date: string, count: number) {
  const result = dayStart(date); result.setDate(result.getDate()+count); return dateKey(result);
}
const clock = (value: Date | string) => new Date(value).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
async function api<T>(url: string, body?: unknown): Promise<T> {
  const reply=await fetch(url,{credentials:"same-origin", method:body ? "POST":"GET",headers:body ? {"Content-Type":"application/json"} : undefined,body:body ? JSON.stringify(body):undefined});
  if (!reply.ok) throw new Error((await reply.json().catch(()=>({}))).message || "Calendar unavailable");
  return reply.json();
}

function MeetingForm({accounts, selected, initialTime, close, saved}: {
  accounts:Account[]; selected:string; initialTime:Date; close:()=>void; saved:()=>void;
}) {
  const [account,setAccount]=useState(selected || accounts[0]?.id);
  const [start,setStart]=useState(dateTime(initialTime));
  const [end,setEnd]=useState(dateTime(new Date(initialTime.getTime()+30*60000)));
  const [title,setTitle]=useState("");
  const [location,setLocation]=useState("");
  const [invites,setInvites]=useState("");
  const [saving,setSaving]=useState(false);
  const [failure,setFailure]=useState("");
  const [requestId,setRequestId]=useState(()=>crypto.randomUUID());
  return <Dialog open onOpenChange={open=>{if(!open && !saving)close();}}><DialogContent aria-describedby={undefined}>
    <DialogHeader><DialogTitle>New calendar event</DialogTitle></DialogHeader>
    <form className="wc-form" onChange={()=>{setRequestId(crypto.randomUUID());setFailure("");}} onSubmit={async e=>{
      e.preventDefault(); if(saving)return;
      const from=new Date(start),to=new Date(end);
      if(!(to>from)){setFailure("Choose an end time after the start.");return;}
      const payload:MeetingRequest={requestId,title,start:from.toISOString(),end:to.toISOString(),location,attendees:account === "workspace" ? [] : [...new Set(invites.split(/[,;]/).map(x=>x.trim()).filter(Boolean))]};
      setSaving(true);
      try { await api("/api/crm/calendar/"+encodeURIComponent(account),payload); saved(); } catch (err) {setFailure((err as Error).message);} finally {setSaving(false);}
    }}>
      <fieldset disabled={saving}><label>Calendar<select value={account} onChange={e=>setAccount(e.target.value)}>{accounts.map(a=><option key={a.id} value={a.id}>{a.email}</option>)}</select></label>
      <label>Event title<input autoFocus required maxLength={250} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <div className="wc-pair"><label>Starts<input type="datetime-local" required value={start} onChange={e=>setStart(e.target.value)}/></label><label>Ends<input type="datetime-local" required value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
      <label>Location or meeting link<input value={location} onChange={e=>setLocation(e.target.value)}/></label>
      {account!=="workspace" && <label>Invitees<input type="email" multiple placeholder="name@company.com, colleague@company.com" value={invites} onChange={e=>setInvites(e.target.value)}/></label>}</fieldset>
      <small>{timeZone}</small>{failure && <p role="alert">{failure}</p>}
      <button className="wc-primary" type="submit" disabled={saving || !account}>{saving?"Saving…":account!=="workspace" && invites.trim()?"Create and send invitations":"Create event"}</button>
    </form></DialogContent></Dialog>;
}

export default function WorkspaceCalendar() {
  const [day,setDay]=useState(()=>dateKey(new Date()));
  const [selected,setSelected]=useState("");
  const [minutes,setMinutes]=useState(30);
  const [picks,setPicks]=useState<number[]>([]);
  const [meeting,setMeeting]=useState<Date|null>(null);
  const [notice,setNotice]=useState("");
  const [copyText,setCopyText]=useState("");
  const accounts=useQuery({queryKey:["staff-calendar-accounts"],queryFn:()=>api<{accounts:Account[]}>("/api/crm/mailboxes"),staleTime:0});
  const external=(accounts.data?.accounts ?? []).filter(a=>a.transport!=="imap");
  const connected=accounts.data ? [...external,localCalendar] : [];
  const visible=selected ? connected.filter(a=>a.id===selected):connected;
  const agenda=useQuery({queryKey:["staff-calendar-agenda",day,...visible.map(a=>a.id)],enabled:!!visible.length,
    staleTime:15000,refetchInterval:60000,refetchOnWindowFocus:true,
    queryFn:()=>Promise.all(visible.map(async account=>{
      const params=new URLSearchParams({start:dayStart(day).toISOString(),end:dayStart(shiftDay(day,1)).toISOString()});
      const {events}=await api<{events:AgendaEvent[]}>("/api/crm/calendar/"+encodeURIComponent(account.id)+"?"+params);
      return {account,events} as CalendarDay;
    }))});
  const events=(agenda.data||[]).flatMap(({account,events})=>events.map(e=>({...e,account}))).sort((a,b)=>a.start.localeCompare(b.start));
  const slots=availableTimes(dayStart(day),events,minutes);
  const chosen=slots.filter(s=>picks.includes(s.getTime()));
  function changeDay(date:string) { if(!date)return;setDay(date);setPicks([]);setCopyText("");setNotice(""); }
  const heading=dayStart(day).toLocaleDateString([], {weekday:"long",month:"long",day:"numeric",year:"numeric"});
  return <section className="wc-page"><header><div><h1>Calendar</h1><p>{timeZone}</p></div>
    {!!connected.length && <button className="wc-primary" onClick={()=>setMeeting(slots[0] || new Date(day+"T09:00"))}><Plus size={16}/>New event</button>}</header>
    {accounts.isPending && <p role="status">Loading calendars…</p>}
    {accounts.isError && <p role="alert">{accounts.error.message} <button onClick={()=>accounts.refetch()}>Retry</button></p>}
    {accounts.data && !external.length && <p className="wc-connect">Showing your private workspace events. <Link href="/crm/mailboxes?manage=1">Connect Google or Microsoft</Link> to include your outside calendar and send invitations.</p>}
    {connected.length>0 && <>
      <div className="wc-toolbar"><button aria-label="Previous day" onClick={()=>changeDay(shiftDay(day,-1))}><ChevronLeft size={18}/></button>
        <input aria-label="Calendar date" type="date" value={day} onChange={e=>changeDay(e.target.value)}/><button aria-label="Next day" onClick={()=>changeDay(shiftDay(day,1))}><ChevronRight size={18}/></button>
        <button onClick={()=>changeDay(dateKey(new Date()))}>Today</button><select aria-label="Calendars to show" value={selected} onChange={e=>{setSelected(e.target.value);setPicks([]);setCopyText("");}}>
          <option value="">All my calendars</option>{connected.map(a=><option key={a.id} value={a.id}>{a.email}</option>)}</select></div>
      <div className="wc-grid"><section><h2>{heading}</h2>
        {agenda.isLoading && <p role="status">Loading events…</p>}
        {agenda.isError && <p role="alert">{agenda.error.message} <button onClick={()=>agenda.refetch()}>Retry</button></p>}
        {agenda.isSuccess && !events.length && <p>No events scheduled.</p>}
        {events.map(event=><article key={event.account.id+event.id}><time>{event.allDay?"All day":clock(event.start)+" – "+clock(event.end)}</time>
          <strong>{event.title}</strong><small>{event.location ? event.location+" · ":""}{event.account.email}</small>
          {event.account.id==="workspace" && <button onClick={async()=>{
            if(!window.confirm("Remove this event from your private workspace calendar?"))return;
            try{const r=await fetch("/api/crm/calendar/workspace/"+encodeURIComponent(event.id),{method:"DELETE",credentials:"same-origin"});if(!r.ok)throw new Error("Event could not be removed.");await agenda.refetch();}catch(err){setNotice((err as Error).message);}
          }}>Remove event</button>}
          {event.link && /^https:\/\//.test(event.link) && <a href={event.link} target="_blank" rel="noreferrer">Open calendar event <ExternalLink size={13}/></a>}</article>)}</section>
        <section><h2>Share availability</h2><label>Meeting length <select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setPicks([]);setCopyText("");}}>
          {[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
          {agenda.isSuccess && <><p>Open times between 9 AM and 5 PM</p><div className="wc-slots">{slots.map(slot=><button key={slot.getTime()} aria-pressed={chosen.some(s=>s.getTime()===slot.getTime())} onClick={()=>{const t=slot.getTime();setPicks(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t]);setCopyText("");}}>{clock(slot)}</button>)}</div>
            {!slots.length && <p>No open times for this date and meeting length.</p>}
            <button disabled={!chosen.length} onClick={async()=>{
              const value=heading+" ("+timeZone+")\n"+chosen.map(s=>clock(s)+" – "+clock(new Date(s.getTime()+minutes*60000))).join("\n");
              try{await navigator.clipboard.writeText(value);setNotice("Availability copied.");}catch{setCopyText(value);}
            }}><Copy size={15}/>Copy selected times</button>
            {copyText && <textarea readOnly aria-label="Availability to copy" value={copyText} onFocus={e=>e.target.select()}/>}</>}
        </section></div></>}
    {notice && <p role="status">{notice}</p>}
    {meeting && <MeetingForm accounts={connected} selected={selected} initialTime={meeting} close={()=>setMeeting(null)} saved={()=>{setMeeting(null);setNotice("Calendar event created.");void agenda.refetch();}}/>}
  </section>;
}
