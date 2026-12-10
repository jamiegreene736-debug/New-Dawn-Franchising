import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { availableTimes, dateKey, dayStart, shiftDay, type TeamAvailability } from "@shared/workspace-calendar";
import type { StaffAccount } from "@shared/staff-mailboxes";
import "./compose-availability.css";

const localZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const commonZones = Array.from(new Set([localZone, "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney", "UTC"]));

function validZone(value: string) {
  try { return value.trim() ? Intl.DateTimeFormat("en", {timeZone:value.trim()}).resolvedOptions().timeZone : ""; }
  catch { return ""; }
}
export function formatOfferedTime(start: Date, minutes: number, timeZone: string) {
  const date = new Intl.DateTimeFormat("en-US", {weekday:"short", month:"short", day:"numeric", year:"numeric", timeZone});
  const clock = new Intl.DateTimeFormat("en-US", {hour:"numeric", minute:"2-digit", timeZone});
  const end = new Date(start.getTime() + minutes * 60_000);
  return date.format(start) + ", " + clock.format(start) + " – " +
    (date.format(start) === date.format(end) ? "" : date.format(end) + ", ") + clock.format(end);
}

async function getJson<T>(path: string, signal?: AbortSignal, body?: unknown): Promise<T> {
  const res = await fetch(path, { method: body ? "POST" : "GET", credentials:"same-origin", cache:"no-store", signal,
    headers: body ? {"Content-Type":"application/json"} : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error((await res.json().catch(()=>({}))).message || "Couldn’t check calendar availability.");
  return res.json();
}

// Request free/busy ranges only; calendar titles, locations and guests are never inserted into the email.
async function openTimes(account: string, day: string, minutes: number, signal?: AbortSignal) {
  const data = await getJson<TeamAvailability>("/api/crm/calendar/" + encodeURIComponent(account) + "/availability", signal, {
    members: [], start: dayStart(day).toISOString(), end: dayStart(shiftDay(day, 1)).toISOString(),
  });
  if (!Array.isArray(data.busy) || !Array.isArray(data.unavailable) || data.unavailable.length)
    throw new Error("This calendar’s availability is unknown.");
  return availableTimes(dayStart(day), data.busy.map(range=>({...range,busy:true,allDay:false})), minutes);
}

function AvailabilityDialog({ userId, currentAccount, insert, close }: {
  userId:string; currentAccount:StaffAccount; insert:(text:string)=>void; close:()=>void;
}) {
  const cache = useQueryClient();
  const [calendar, setCalendar] = useState(currentAccount.transport !== "imap" && !currentAccount.shared ? currentAccount.id : "workspace");
  const [day,setDay] = useState(() => dateKey(new Date()));
  const [minutes,setMinutes] = useState(30);
  const [zone,setZone] = useState(localZone);
  const [picked,setPicked] = useState<Date[]>([]);
  const [includeLink,setIncludeLink] = useState(false);
  const [checking,setChecking] = useState(false);
  const [notice,setNotice] = useState("");
  const mounted = useRef(true);
  useEffect(()=>{ mounted.current=true; return ()=>{ mounted.current=false; }; },[]);
  const accounts = useQuery({queryKey:["staff-calendar-accounts",userId],
    queryFn:({signal})=>getJson<{accounts:StaffAccount[]}>("/api/crm/mailboxes",signal)});
  const connected = (accounts.data?.accounts ?? []).filter(a=>!a.shared && a.transport !== "imap");
  const booking = useQuery({queryKey:["compose-booking-link",userId],
    queryFn:({signal})=>getJson<{link:{token:string} | null}>("/api/crm/calendar/booking/settings",signal),retry:false});
  const token = booking.data?.link?.token;
  const link = token && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(token) ? location.origin+"/book/"+token : "";
  const queryKey = (date:string) => ["compose-availability",userId,calendar,date,minutes];
  const selectedZone = validZone(zone);
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= dateKey(new Date());
  const times = useQuery({queryKey:queryKey(day), enabled:validDay && (calendar==="workspace" || connected.some(a=>a.id===calendar)),
    queryFn:({signal})=>openTimes(calendar,day,minutes,signal),retry:false,staleTime:0});
  const reset = () => { setPicked([]); setNotice(""); };
  async function confirm() {
    if (!selectedZone || !picked.length || checking) return;
    setChecking(true); setNotice("");
    try {
      const dates = [...new Set(picked.map(dateKey))];
      const available = new Set((await Promise.all(dates.map(date=>cache.fetchQuery({queryKey:queryKey(date),staleTime:0,
        queryFn:({signal})=>openTimes(calendar,date,minutes,signal)})))).flat().map(time=>time.getTime()));
      if (!mounted.current) return;
      const remaining = picked.filter(time=>available.has(time.getTime()));
      if (remaining.length !== picked.length) {
        setPicked(remaining);
        setNotice("Availability changed. Review the remaining times before inserting them.");
        return;
      }
      const lines = remaining.map(time=>formatOfferedTime(time,minutes,selectedZone));
      const text = ["Available times (" + selectedZone + ")", ...lines, ...(includeLink && link ? ["",link] : [])].join("\n");
      insert(text);
      close();
    } catch (error) { if(mounted.current) setNotice((error as Error).message); }
    finally { if(mounted.current) setChecking(false); }
  }
  return <Dialog open onOpenChange={open=>{if(!open && !checking) close();}}>
    <DialogContent aria-describedby="compose-availability-zone" className="ca-dialog">
      <DialogTitle>Share availability</DialogTitle>
      <fieldset disabled={checking}>
        <label>Calendar<select value={calendar} onChange={e=>{setCalendar(e.target.value);reset();}}>
          <option value="workspace">My workspace calendar</option>
          {connected.map(account=><option key={account.id} value={account.id}>{account.email}</option>)}
        </select></label>
        <div className="ca-pair"><label>Calendar date<input type="date" value={day} min={dateKey(new Date())} onChange={e=>setDay(e.target.value)}/></label>
          <label>Meeting length<select value={minutes} onChange={e=>{setMinutes(Number(e.target.value));reset();}}>
            {[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label></div>
        <label>Recipient time zone<input list="ca-zones" value={zone} onChange={e=>setZone(e.target.value)}/></label>
        <datalist id="ca-zones">{commonZones.map(z=><option key={z} value={z}/>)}</datalist>
        <p id="compose-availability-zone">Choose openings between 9 AM and 5 PM in {localZone}. Times below use the recipient’s time zone.</p>
        {accounts.isError && <p role="alert">Connected calendars could not be loaded. <button type="button" onClick={()=>void accounts.refetch()}>Retry calendars</button></p>}
        {!selectedZone ? <p role="status">Enter a time zone such as Europe/London.</p> :
          !validDay ? <p role="status">Choose today or a future date.</p> :
          times.isError ? <p role="alert">{times.error.message} <button type="button" onClick={()=>void times.refetch()}>Retry</button></p> :
          times.isPending ? <p role="status">Checking calendar…</p> :
          !times.data.length ? <p>No openings on this date.</p> :
          <div className="ca-slots">{times.data.map(time=>{
            const selected = picked.some(p=>+p===+time);
            return <button type="button" key={+time} aria-pressed={selected} onClick={()=>{
              setPicked(old=>selected ? old.filter(p=>+p!==+time) : [...old,time].sort((a,b)=>+a-+b));setNotice("");
            }}>{formatOfferedTime(time,minutes,selectedZone)}</button>;
          })}</div>}
        {!!picked.length && selectedZone && <details><summary>{picked.length} selected</summary>
          {picked.map(time=><button type="button" key={+time} onClick={()=>setPicked(old=>old.filter(t=>+t!==+time))}>Remove {formatOfferedTime(time,minutes,selectedZone)}</button>)}</details>}
        {link && <label className="ca-check"><input type="checkbox" checked={includeLink} onChange={e=>setIncludeLink(e.target.checked)}/> Include my booking link</label>}
        {notice && <p role="status">{notice}</p>}
        <button type="button" disabled={!picked.length || !selectedZone} onClick={()=>void confirm()}>{checking ? "Checking…" : "Insert availability"}</button>
      </fieldset>
    </DialogContent>
  </Dialog>;
}
export function ComposeAvailability({userId,currentAccount,disabled,insert}: {
  userId:string;currentAccount:StaffAccount;disabled:boolean;insert:(text:string)=>void;
}) {
  const [open,setOpen]=useState(false);
  return <><button type="button" disabled={disabled} onClick={()=>setOpen(true)}><CalendarDays size={14}/>Share availability</button>
    {open && <AvailabilityDialog userId={userId} currentAccount={currentAccount} insert={insert} close={()=>setOpen(false)}/>}</>;
}
