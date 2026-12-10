import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { CalendarDays, ChevronLeft, ChevronRight, Copy, ExternalLink, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

import { availableTimes, type AgendaEvent, type MeetingRequest, type TeamAvailability, type CalendarDirectory } from "@shared/workspace-calendar";
import { BookingLinkSettings } from "./calendar-booking-link";
import "./workspace-calendar.css";

interface Account { id: string; email: string; transport?: string; provider?:"google"|"microsoft" }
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
async function api<T>(url: string, body?: unknown, method = body ? "POST" : "GET"): Promise<T> {
  const reply=await fetch(url,{credentials:"same-origin", method,headers:body ? {"Content-Type":"application/json"} : undefined,body:body ? JSON.stringify(body):undefined});
  if (!reply.ok) throw new Error((await reply.json().catch(()=>({}))).message || "Calendar unavailable");
  return reply.json();
}

type MeetingChoice = {time:Date; minutes:number; attendees:string[]; accountId:string; title?:string};
function MeetingForm({accounts, choice, close, saved}: {
  accounts:Account[]; choice:MeetingChoice; close:()=>void; saved:(result:{joinUrl?:string;conferenceStatus?:string})=>void;
}) {
  const [account,setAccount]=useState(accounts.find(a=>a.id===choice.accountId)?.id || accounts[0]?.id);
  const [start,setStart]=useState(dateTime(choice.time));
  const [end,setEnd]=useState(dateTime(new Date(choice.time.getTime()+choice.minutes*60000)));
  const [title,setTitle]=useState(choice.title || "");
  const [conference,setConference]=useState<MeetingRequest["conference"]>();
  const provider=accounts.find(a=>a.id===account)?.provider;
  const capability=useQuery({queryKey:["conference-options",account],enabled:!!provider,
    queryFn:()=>api<{zoom:boolean}>("/api/crm/calendar/"+encodeURIComponent(account)+"/conferencing")});
  const [location,setLocation]=useState("");
  const [invites,setInvites]=useState(choice.attendees.join(", "));
  const [saving,setSaving]=useState(false);
  const [failure,setFailure]=useState("");
  const [requestId,setRequestId]=useState(()=>crypto.randomUUID());
  return <Dialog open onOpenChange={open=>{if(!open && !saving)close();}}><DialogContent aria-describedby={undefined}>
    <DialogHeader><DialogTitle>New calendar event</DialogTitle></DialogHeader>
    <form className="wc-form" onChange={()=>{setRequestId(crypto.randomUUID());setFailure("");}} onSubmit={async e=>{
      e.preventDefault(); if(saving)return;
      const from=new Date(start),to=new Date(end);
      if(!(to>from)){setFailure("Choose an end time after the start.");return;}
      const payload:MeetingRequest={requestId,title,conference,start:from.toISOString(),end:to.toISOString(),location,attendees:account === "workspace" ? [] : [...new Set(invites.split(/[,;]/).map(x=>x.trim()).filter(Boolean))]};
      setSaving(true);
      try { saved(await api("/api/crm/calendar/"+encodeURIComponent(account),payload)); } catch (err) {setFailure((err as Error).message);} finally {setSaving(false);}
    }}>
      <fieldset disabled={saving}><label>Calendar<select value={account} onChange={e=>{setAccount(e.target.value);setConference(undefined);}}>{accounts.map(a=><option key={a.id} value={a.id}>{a.email}</option>)}</select></label>
      <label>Event title<input autoFocus required maxLength={250} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <div className="wc-pair"><label>Starts<input type="datetime-local" required value={start} onChange={e=>setStart(e.target.value)}/></label><label>Ends<input type="datetime-local" required value={end} onChange={e=>setEnd(e.target.value)}/></label></div>
      <label>Location or meeting link<input value={location} onChange={e=>setLocation(e.target.value)}/></label>
      {provider && <label>Video meeting<select value={conference || ""} onChange={e=>setConference(e.target.value as MeetingRequest["conference"] || undefined)}>
        <option value="">None</option>{provider==="google"?<option value="meet">Google Meet</option>:<option value="teams">Microsoft Teams</option>}{capability.data?.zoom && <option value="zoom">Zoom</option>}</select></label>}
      {account!=="workspace" && <label>Invitees<input type="email" multiple placeholder="name@company.com, colleague@company.com" value={invites} onChange={e=>setInvites(e.target.value)}/></label>}</fieldset>
      <small>{timeZone}</small>{failure && <p role="alert">{failure}</p>}
      <button className="wc-primary" type="submit" disabled={saving || !account}>{saving?"Saving…":account!=="workspace" && invites.trim()?"Create and send invitations":"Create event"}</button>
    </form></DialogContent></Dialog>;
}

type ChangeReview = { account: Account; event: AgendaEvent; cancel: boolean };
function EventChangeReview({review, close, saved}: {review: ChangeReview; close:()=>void; saved:()=>void}) {
  const {account,event,cancel} = review;
  const info = event.change!;
  const originalStart = event.allDay ? "" : dateTime(new Date(event.start));
  const originalEnd = event.allDay ? "" : dateTime(new Date(event.end));
  const [title,setTitle] = useState(event.title);
  const [location,setLocation] = useState(event.location);
  const [start,setStart] = useState(originalStart);
  const [end,setEnd] = useState(originalEnd);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const dirty = title.trim() !== event.title || location.trim() !== event.location || start !== originalStart || end !== originalEnd;
  const object = info.occurrence ? "occurrence" : "event";
  const action = cancel ? (info.guests ? "Cancel and notify guests" : "Confirm cancellation")
    : (info.guests ? "Save and notify guests" : "Save changes");
  return <Dialog open onOpenChange={open=>{if(!open && !busy)close();}}><DialogContent aria-describedby={undefined}>
    <DialogHeader><DialogTitle>{cancel ? "Cancel" : "Edit"} {object}</DialogTitle></DialogHeader>
    <form className="wc-form" onSubmit={async e=>{
      e.preventDefault();
      if (busy) return;
      const payload: Record<string, unknown> = { version: info.version, notifyGuests: info.guests };
      if (!cancel) {
        if (!dirty) return;
        if (title.trim() !== event.title) payload.title = title.trim();
        if (location.trim() !== event.location) payload.location = location.trim();
        if (start !== originalStart || end !== originalEnd) {
          const from = new Date(start === originalStart ? event.start : start);
          const to = new Date(end === originalEnd ? event.end : end);
          if (!(to > from)) { setError("Choose an end time after the start."); return; }
          payload.start = from.toISOString(); payload.end = to.toISOString();
        }
      }
      setBusy(true); setError("");
      try {
        await api("/api/crm/calendar/"+encodeURIComponent(account.id)+"/events/"+encodeURIComponent(event.id),payload,cancel ? "DELETE" : "PATCH");
        saved();
      } catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>
      <p>{account.email}{info.occurrence && " · This occurrence only"}</p>
      {cancel ? <p><strong>{event.title}</strong><br/>{event.allDay ? event.start : new Date(event.start).toLocaleString()}</p> :
        <fieldset disabled={busy}><label>Event title<input required maxLength={250} value={title} onChange={e=>setTitle(e.target.value)}/></label>
        {event.allDay ? <small>All-day event beginning {event.start}. Change its dates in the original calendar.</small> :
          <div className="wc-pair"><label>Starts<input required type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label>
          <label>Ends<input required type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/></label></div>}
        <label>Location or meeting link<input maxLength={450} value={location} onChange={e=>setLocation(e.target.value)}/></label></fieldset>}
      {info.guests && <p>Your calendar provider will notify the invited guests about this {cancel ? "cancellation" : "update"}.</p>}
      {info.publicBooking && <p>This will release the booked time. The workspace calendar does not email the guest.</p>}
      {error && <p role="alert">{error}</p>}
      <button className="wc-primary" type="submit" disabled={busy || (!cancel && !dirty)}>{busy ? "Saving…" : action}</button>
      <button type="button" onClick={close} disabled={busy}>Keep event unchanged</button>
    </form>
  </DialogContent></Dialog>;
}

function TeamFinder({userId, day, minutes, accounts, initialAccount, propose}: {
  userId:string; day:string; minutes:number; accounts:Account[]; initialAccount:string; propose:(choice:MeetingChoice)=>void;
}) {
  const [account,setAccount] = useState(initialAccount || accounts[0].id);
  const [members,setMembers] = useState<string[]>([]);
  const [search,setSearch] = useState(false);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const settings = useQuery({queryKey:["calendar-team-settings",userId], queryFn:()=>api<CalendarDirectory>("/api/crm/calendar/team/settings")});
  const availability = useQuery({
    queryKey:["calendar-team-availability",userId,account,day,...members],
    enabled:search && members.length>0, staleTime:0, gcTime:0, refetchInterval:60000, retry:false,
    queryFn:()=>api<TeamAvailability>("/api/crm/calendar/"+encodeURIComponent(account)+"/availability",{
      start:dayStart(day).toISOString(), end:dayStart(shiftDay(day,1)).toISOString(), members,
    }),
  });
  const result = search && availability.isSuccess && !availability.isFetching ? availability.data : undefined;
  const times = result && !result.unavailable.length ? availableTimes(dayStart(day),result.busy.map(r=>({...r,busy:true,allDay:false})),minutes) : [];
  return <section className="wc-team"><h2>Find a time with teammates</h2>
    {settings.isError && <p role="alert">{settings.error.message} <button onClick={()=>settings.refetch()}>Retry</button></p>}
    {settings.isPending && <p role="status">Loading staff directory…</p>}
    {settings.data && <>
      <label className="wc-check"><input type="checkbox" checked={settings.data.sharing} disabled={saving}
        onChange={async e=>{
          const sharing=e.target.checked;
          setSaving(true);setError("");
          try {await api("/api/crm/calendar/team/settings",{sharing});await settings.refetch();}
          catch(err){setError((err as Error).message);} finally {setSaving(false);}
        }}/>Share my workspace calendar’s busy times with staff</label>
      {error && <p role="alert">{error}</p>}
      <label>Check availability on <select value={account} onChange={e=>{setAccount(e.target.value);setSearch(false);}}>
        {accounts.map(a=><option key={a.id} value={a.id}>{a.id==="workspace"?"Staff workspace calendars":a.email}</option>)}
      </select></label>
      <fieldset><legend>Teammates</legend>{settings.data.members.map(email=><label className="wc-check" key={email}>
        <input type="checkbox" checked={members.includes(email)} disabled={!members.includes(email) && members.length>=19} onChange={e=>{
          setMembers(e.target.checked ? [...members,email].sort() : members.filter(item=>item!==email));setSearch(false);
        }}/>{email}</label>)}</fieldset>
      <button disabled={!members.length || availability.isFetching} onClick={()=>{if(search)void availability.refetch();else setSearch(true);}}>Find time</button>
      {search && availability.isFetching && <p role="status">Checking availability…</p>}
      {search && availability.isError && <p role="alert">{availability.error.message} {account!=="workspace" && <Link href="/crm/mailboxes?manage=1">Manage mailbox connections</Link>}</p>}
      {!!result?.unavailable.length && <p role="status">Availability is unknown for {result.unavailable.join(", ")}. {account==="workspace"?"They can share their workspace busy times in Calendar.":"Ask them to share availability through their calendar provider."}</p>}
      {result && !result.unavailable.length && <>
        <p>{times.length ? "Choose a time to review the event." : "No shared opening for this group and meeting length."}</p>
        <div className="wc-slots">{times.map(time=><button key={time.toISOString()} onClick={()=>propose({
          time,minutes,attendees:members,accountId:account==="workspace" ? accounts.find(a=>a.id!=="workspace")?.id || account : account,
        })}>{clock(time)}</button>)}</div>
        {account==="workspace" && times.length>0 && !accounts.some(a=>a.id!=="workspace") && <small>Save a workspace hold or connect a calendar to send invitations.</small>}
      </>}
    </>}
  </section>;
}

export default function WorkspaceCalendar({userId}:{userId:string}) {
  const [day,setDay]=useState(()=>dateKey(new Date()));
  const [selected,setSelected]=useState("");
  const [view,setView]=useState<"day"|"week">("day");
  const firstDay=view==="day"?day:shiftDay(day,-((dayStart(day).getDay()+6)%7));
  const days=Array.from({length:view==="week"?7:1},(_,index)=>shiftDay(firstDay,index));
  const [joinUrl,setJoinUrl]=useState("");
  const [minutes,setMinutes]=useState(30);
  const [picks,setPicks]=useState<number[]>([]);
  const [meeting,setMeeting]=useState<MeetingChoice|null>(()=>{
    if(location.hash!=="#new-event")return null;
    try{
      const key="calendar-event-draft:"+userId, raw=sessionStorage.getItem(key);
      if(!raw)return null;
      const draft=JSON.parse(raw) as Pick<MeetingChoice,"accountId"|"title"|"attendees"> & {start?:string};
      return {...draft,time:draft.start && Number.isFinite(Date.parse(draft.start))?new Date(draft.start):new Date(Math.ceil(Date.now()/1800000)*1800000),minutes:30};
    }catch{return null;}
  });
  useEffect(()=>{
    if(location.hash==="#new-event"){
      sessionStorage.removeItem("calendar-event-draft:"+userId);
      history.replaceState(history.state,"",location.pathname+location.search);
    }
  },[userId]);
  const [notice,setNotice]=useState("");
  const [review,setReview]=useState<ChangeReview|null>(null);
  const [copyText,setCopyText]=useState("");
  const accounts=useQuery({queryKey:["staff-calendar-accounts",userId],queryFn:()=>api<{accounts:Account[]}>("/api/crm/mailboxes"),staleTime:0});
  const external=(accounts.data?.accounts ?? []).filter(a=>a.transport!=="imap");
  const connected=accounts.data ? [...external,localCalendar] : [];
  const visible=selected ? connected.filter(a=>a.id===selected):connected;
  const agenda=useQuery({queryKey:["staff-calendar-agenda",userId,firstDay,view,...visible.map(a=>a.id)],enabled:!!visible.length,
    staleTime:15000,refetchInterval:60000,refetchOnWindowFocus:true,
    queryFn:()=>Promise.all(visible.map(async account=>{
      const params=new URLSearchParams({start:dayStart(firstDay).toISOString(),end:dayStart(shiftDay(firstDay,days.length)).toISOString()});
      const {events}=await api<{events:AgendaEvent[]}>("/api/crm/calendar/"+encodeURIComponent(account.id)+"?"+params);
      return {account,events} as CalendarDay;
    }))});
  const events=(agenda.data||[]).flatMap(({account,events})=>events.map(e=>({...e,account}))).sort((a,b)=>a.start.localeCompare(b.start));
  const slots=availableTimes(dayStart(day),events,minutes);
  const chosen=slots.filter(s=>picks.includes(s.getTime()));
  function changeDay(date:string) { if(!date)return;setDay(date);setPicks([]);setCopyText("");setNotice(""); }
  const heading=dayStart(day).toLocaleDateString([], {weekday:"long",month:"long",day:"numeric",year:"numeric"});
  return <section className="wc-page"><header><div><h1>Calendar</h1><p>{timeZone}</p></div>
    {!!connected.length && <button className="wc-primary" onClick={()=>setMeeting({time:slots[0] || new Date(day+"T09:00"), minutes, attendees:[], accountId:selected})}><Plus size={16}/>New event</button>}</header>
    {accounts.isPending && <p role="status">Loading calendars…</p>}
    {accounts.isError && <p role="alert">{accounts.error.message} <button onClick={()=>accounts.refetch()}>Retry</button></p>}
    {accounts.data && !external.length && <p className="wc-connect">Showing your private workspace events. <Link href="/crm/mailboxes?manage=1">Connect Google or Microsoft</Link> to include your outside calendar and send invitations.</p>}
    {connected.length>0 && <>
      <div className="wc-toolbar"><button aria-label={"Previous "+view} onClick={()=>changeDay(shiftDay(day,-days.length))}><ChevronLeft size={18}/></button>
        <input aria-label="Calendar date" type="date" value={day} onChange={e=>changeDay(e.target.value)}/><button aria-label={"Next "+view} onClick={()=>changeDay(shiftDay(day,days.length))}><ChevronRight size={18}/></button>
        <button onClick={()=>changeDay(dateKey(new Date()))}>Today</button><select aria-label="Calendar view" value={view} onChange={e=>setView(e.target.value as "day"|"week")}><option value="day">Day</option><option value="week">Week</option></select><select aria-label="Calendars to show" value={selected} onChange={e=>{setSelected(e.target.value);setPicks([]);setCopyText("");}}>
          <option value="">All my calendars</option>{connected.map(a=><option key={a.id} value={a.id}>{a.email}</option>)}</select></div>
      <div className="wc-grid"><section><h2>{view==="day"?heading:"Week of "+dayStart(firstDay).toLocaleDateString([],{month:"long",day:"numeric"})}</h2>
        {agenda.isLoading && <p role="status">Loading events…</p>}
        {agenda.isError && <p role="alert">{agenda.error.message} <button onClick={()=>agenda.refetch()}>Retry</button></p>}
        {agenda.isSuccess && !events.length && <p>No events scheduled.</p>}
        {days.map(date=>{
          const listed=events.filter(event=>event.allDay?event.start.slice(0,10)<=date && event.end.slice(0,10)>date:
            Date.parse(event.start)<+dayStart(shiftDay(date,1)) && Date.parse(event.end)>+dayStart(date));
          return <div key={date}>{view==="week" && <h3>{dayStart(date).toLocaleDateString([],{weekday:"long",month:"short",day:"numeric"})}</h3>}
          {view==="week" && agenda.isSuccess && !listed.length && <small>No events</small>}
          {listed.map(event=><article key={event.account.id+event.id}><time>{event.allDay?"All day":clock(event.start)+" – "+clock(event.end)}</time>
          <strong>{event.title}</strong><small>{event.location ? event.location+" · ":""}{event.account.email}</small>
          {event.change && <>
            {!event.change.publicBooking && <button onClick={()=>setReview({account:event.account,event,cancel:false})}>Edit {event.change.occurrence ? "occurrence" : "event"}</button>}
            <button onClick={()=>setReview({account:event.account,event,cancel:true})}>Cancel {event.change.occurrence ? "occurrence" : "event"}</button>
          </>}
          {event.joinUrl?.startsWith("https://") && <a href={event.joinUrl} target="_blank" rel="noreferrer">Join meeting</a>}
          {event.link && /^https:\/\//.test(event.link) && <a href={event.link} target="_blank" rel="noreferrer">Open calendar event <ExternalLink size={13}/></a>}</article>)}</div>;})}</section>
        <section><h2>Share availability</h2><label>Meeting length <select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));setPicks([]);setCopyText("");}}>
          {[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
          {agenda.isSuccess && <><p>Open times between 9 AM and 5 PM</p><div className="wc-slots">{slots.map(slot=><button key={slot.getTime()} aria-pressed={chosen.some(s=>s.getTime()===slot.getTime())} onClick={()=>{const t=slot.getTime();setPicks(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t]);setCopyText("");}}>{clock(slot)}</button>)}</div>
            {!slots.length && <p>No open times for this date and meeting length.</p>}
            <button disabled={!chosen.length} onClick={async()=>{
              const value=heading+" ("+timeZone+")\n"+chosen.map(s=>clock(s)+" – "+clock(new Date(s.getTime()+minutes*60000))).join("\n");
              try{await navigator.clipboard.writeText(value);setNotice("Availability copied.");}catch{setCopyText(value);}
            }}><Copy size={15}/>Copy selected times</button>
            {copyText && <textarea readOnly aria-label="Availability to copy" value={copyText} onFocus={e=>e.target.select()}/>}</>}
        </section>
        <BookingLinkSettings userId={userId} accounts={connected}/>
        <TeamFinder key={day+":"+selected} userId={userId} day={day} minutes={minutes} accounts={connected} initialAccount={selected} propose={setMeeting}/>
      </div></>}
    {notice && <p role="status">{notice} {joinUrl && <a href={joinUrl} target="_blank" rel="noreferrer">Join video meeting</a>}</p>}
    {review && <EventChangeReview review={review} close={()=>{setReview(null);void agenda.refetch();}} saved={()=>{
      setNotice(review.cancel ? "Event cancelled." : "Event updated.");setReview(null);void agenda.refetch();
    }}/>}
    {meeting && connected.length>0 && <MeetingForm accounts={connected} choice={meeting} close={()=>setMeeting(null)} saved={result=>{setMeeting(null);setJoinUrl(result.joinUrl?.startsWith("https://")?result.joinUrl:"");setNotice(result.conferenceStatus==="pending"?"Event created. Google is preparing its meeting link.":result.conferenceStatus==="failure" || result.conferenceStatus==="unavailable"?"Event created. The calendar provider did not return a video link.":"Calendar event created.");void agenda.refetch();}}/>}
  </section>;
}
