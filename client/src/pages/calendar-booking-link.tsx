import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import type {BookingHours} from "@shared/workspace-calendar";

interface Account {id:string;email:string}
type Settings=BookingHours & {account:string;token:string};
const endpoint="/api/crm/calendar/booking/settings";
async function request(path="",method="GET",data?:unknown) {
  const res=await fetch(endpoint+path,{method,credentials:"same-origin",headers:{"Content-Type":"application/json"},body:method==="POST"?JSON.stringify(data || {}):undefined});
  if(!res.ok)throw new Error((await res.json().catch(()=>({}))).message || "Booking settings unavailable.");
  return res.status===204?null:(await res.json()).link as Settings|null;
}
const hhmm=(minute:number)=>String(Math.floor(minute/60)%24).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
const asMinutes=(time:string)=>{const [h,m]=time.split(":").map(Number);return h*60+m;};
function Form({initial,accounts,refresh}:{initial:Settings|null;accounts:Account[];refresh:()=>Promise<unknown>}) {
  const [hours,setHours]=useState<BookingHours & {account:string}>(initial ? {
    account:initial.account,timezone:initial.timezone,minutes:initial.minutes,weekdays:initial.weekdays,startMinute:initial.startMinute,endMinute:initial.endMinute,
  } : {
    timezone:Intl.DateTimeFormat().resolvedOptions().timeZone,weekdays:[1,2,3,4,5],minutes:30,startMinute:540,endMinute:1020,account:"workspace",
  });
  const [pending,setPending]=useState(false),[notice,setNotice]=useState("");
  const url=initial ? location.origin+"/book/"+initial.token : "";
  async function save(path:string,method:string,data?:unknown) {
    setPending(true);setNotice("");
    try {await request(path,method,data);await refresh();}catch(err){setNotice((err as Error).message);}finally{setPending(false);}
  }
  return <form className="wc-booking" onSubmit={e=>{e.preventDefault();void save("","POST",hours);}}>
    <p>Guests can reserve an opening in the next seven days. Bookings appear on your workspace calendar.</p>
    <fieldset disabled={pending}>
      <label>Check for conflicts on<select value={hours.account} onChange={e=>setHours({...hours,account:e.target.value})}>{accounts.map(a=><option key={a.id} value={a.id}>{a.id==="workspace"?"Workspace only":"Workspace and "+a.email}</option>)}</select></label>
      <label>Working time zone<input required value={hours.timezone} onChange={e=>setHours({...hours,timezone:e.target.value})} list="wc-zones"/><datalist id="wc-zones">
        {["America/New_York","America/Chicago","America/Denver","America/Los_Angeles","Europe/London","Asia/Kolkata","Australia/Sydney","UTC"].map(z=><option key={z}>{z}</option>)}</datalist></label>
      <div className="wc-toolbar">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((name,i)=><label key={name}><input type="checkbox" checked={hours.weekdays.includes(i)} onChange={e=>setHours({...hours,weekdays:e.target.checked?[...hours.weekdays,i]:hours.weekdays.filter(x=>x!==i)})}/> {name}</label>)}</div>
      <div className="wc-pair">{(["startMinute","endMinute"] as const).map((key,i)=><label key={key}>{i?"Until":"From"}<input type="time" required step="900" value={hhmm(hours[key])} onChange={e=>setHours({...hours,[key]:key==="endMinute" && e.target.value==="00:00"?1440:asMinutes(e.target.value)})}/></label>)}</div>
      <label>Duration<select value={hours.minutes} onChange={e=>setHours({...hours,minutes:Number(e.target.value)})}>{[15,30,45,60].map(n=><option key={n} value={n}>{n} minutes</option>)}</select></label>
      <button disabled={!hours.weekdays.length || hours.endMinute-hours.startMinute<hours.minutes}>{initial?"Save booking hours":"Create booking link"}</button>
    </fieldset>
    {url && <><label>Public booking link<input readOnly value={url} onFocus={e=>e.target.select()}/></label><div className="wc-toolbar"><a href={url} target="_blank" rel="noreferrer">Preview</a>
      <button type="button" onClick={()=>{void navigator.clipboard.writeText(url).then(()=>setNotice("Booking link copied.")).catch(()=>setNotice("Select and copy the link above."));}}>Copy link</button>
      <button type="button" disabled={pending} onClick={()=>{if(confirm("Replace this booking link? The current link will stop accepting bookings."))void save("/rotate","POST");}}>Replace link</button>
      <button type="button" disabled={pending} onClick={()=>{if(confirm("Turn off new bookings? Existing bookings stay on your calendar."))void save("","DELETE");}}>Disable bookings</button></div></>}
    {notice && <p role="status">{notice}</p>}
  </form>;
}
export function BookingLinkSettings({userId,accounts}:{userId:string;accounts:Account[]}) {
  const q=useQuery({queryKey:["calendar-booking-settings",userId],queryFn:()=>request(),retry:false});
  return <section><h2>Booking link</h2>{q.isPending?<p>Loading booking settings…</p>:q.isError?<p role="alert">{q.error.message} <button onClick={()=>q.refetch()}>Retry</button></p>:<Form key={JSON.stringify(q.data)} initial={q.data} accounts={accounts} refresh={q.refetch}/>}</section>;
}
