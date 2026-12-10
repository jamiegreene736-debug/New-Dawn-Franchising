import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Paperclip, Pin, SmilePlus } from "lucide-react";
import type { TeamChatMember, TeamChatMessage, TeamChatRoom } from "@shared/team-chat";
import { maxTeamFileBytes, reactionOptions, type Reaction } from "@shared/team-chat-tools";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { chatRequest, teamChatPath } from "./team-workspace-data";

export function MessageTools({message,userId}:{message:TeamChatMessage; userId:string}) {
  const [choosing,setChoosing]=useState(false);
  const cache=useQueryClient();
  const path="/rooms/"+message.roomId;
  const save=useMutation({mutationFn:(data:{kind:"pin";active:boolean}|{kind:"reaction";emoji:Reaction;active:boolean}) =>
    chatRequest(path+"/messages/"+message.id+"/markers",data),
    onSuccess:()=>{ setChoosing(false);void cache.invalidateQueries({queryKey:["team-workspace",userId]}); }});
  return <div className="tw-message-tools">
    {message.file && <a href={teamChatPath+path+"/files/"+message.id} download={message.file.name}><Download size={13}/>{message.file.name} ({Math.ceil(message.file.size/1024)} KB)</a>}
    {message.reactions?.map(r=><button key={r.emoji} type="button" aria-pressed={r.mine} disabled={save.isPending}
      aria-label={r.emoji+" reaction, "+r.count} onClick={()=>save.mutate({kind:"reaction",emoji:r.emoji,active:!r.mine})}>{r.emoji} {r.count}</button>)}
    <button type="button" aria-expanded={choosing} title="Add reaction" aria-label="Add reaction" onClick={()=>setChoosing(!choosing)}><SmilePlus size={13}/></button>
    <button type="button" aria-pressed={!!message.pinned} aria-label={message.pinned ? "Unpin message" : "Pin message"} title={message.pinned ? "Unpin message" : "Pin message"}
      disabled={save.isPending} onClick={()=>save.mutate({kind:"pin",active:!message.pinned})}><Pin size={13}/>{message.pinned && "Pinned"}</button>
    {choosing && <span className="tw-reaction-picker" role="group" aria-label="Choose reaction">{reactionOptions.map(emoji=><button key={emoji} type="button"
      aria-label={"React with "+emoji} disabled={save.isPending} onClick={()=>save.mutate({kind:"reaction",emoji,active:true})}>{emoji}</button>)}</span>}
    {save.isError && <span role="alert">{save.error.message}</span>}
  </div>;
}

export function ShareRoomFile({roomId,userId,parentId}:{roomId:string;userId:string;parentId?:number}) {
  const input=useRef<HTMLInputElement>(null);
  const [selected,setSelected]=useState<{file:File;id:string}|null>(null);
  const [notice,setNotice]=useState("");
  const cache=useQueryClient();
  const upload=useMutation({mutationFn:async (item:{file:File;id:string})=>{
    const params=new URLSearchParams({name:item.file.name,clientId:item.id});
    if(parentId)params.set("parentId",String(parentId));
    const res=await fetch(teamChatPath+"/rooms/"+roomId+"/files?"+params,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/octet-stream"},body:item.file});
    if(!res.ok){const problem=await res.json().catch(()=>null);throw new Error(problem?.message || "Could not share the file");}
  },onSuccess:()=>{setSelected(null);void cache.invalidateQueries({queryKey:["team-workspace",userId]});}});
  return <div className="tw-file-action"><input hidden ref={input} type="file" accept=".txt,.png,.jpg,.jpeg,.pdf" onChange={e=>{
    const file=e.target.files?.[0];e.target.value="";if(!file)return;
    setNotice("");upload.reset();
    if(!file.size || file.size>maxTeamFileBytes){setNotice("Choose a nonempty file up to 2 MB");return;}
    setSelected({file,id:crypto.randomUUID()});
  }}/>
    <button type="button" className="tw-icon" aria-label="Share a file" title="Share a file" onClick={()=>{setNotice("");input.current?.click();}}><Paperclip size={15}/></button>
    {notice && <span role="alert">{notice}</span>}
    {selected && <Dialog open onOpenChange={open=>{if(!open && !upload.isPending)setSelected(null);}}>
      <DialogContent className="tw-dialog"><DialogHeader><DialogTitle>Share {selected.file.name}?</DialogTitle>
        <DialogDescription>Members of this conversation will be able to download the file.</DialogDescription></DialogHeader>
        {upload.isError && <p role="alert" className="tw-error">{upload.error.message}</p>}
        <button type="button" className="tw-primary" disabled={upload.isPending} onClick={()=>upload.mutate(selected)}>{upload.isPending ? "Sharing…" : "Share file"}</button>
      </DialogContent></Dialog>}
  </div>;
}

export function RoomPins({roomId,userId,openMessage}:{roomId:string;userId:string;openMessage:(id:number)=>void}) {
  const [open,setOpen]=useState(false);
  const query=useQuery({queryKey:["team-workspace",userId,"pins",roomId],enabled:open,
    queryFn:({signal})=>chatRequest<{pins:{id:number;body:string;author:string;at:string}[]}>("/rooms/"+roomId+"/pins",undefined,signal)});
  return <><button className="tw-icon" title="Pinned messages" aria-label="Pinned messages" onClick={()=>setOpen(true)}><Pin size={17}/></button>
    {open && <Dialog open onOpenChange={setOpen}><DialogContent className="tw-dialog"><DialogHeader><DialogTitle>Pinned messages</DialogTitle>
    <DialogDescription>Open a saved message in this conversation.</DialogDescription></DialogHeader>
    {query.isPending ? <p>Loading pins…</p> : query.isError ? <p role="alert">{query.error.message}</p> :
      query.data?.pins.length ? <div className="tw-results">{query.data.pins.map(pin=><button type="button" className="tw-hit" key={pin.id}
      onClick={()=>{setOpen(false);openMessage(pin.id);}}><strong>{pin.author}</strong> {pin.body.slice(0,180)}</button>)}</div> : <p>No pinned messages.</p>}
  </DialogContent></Dialog>}</>;
}

export function SearchFilters({rooms,members,filters,change}:{rooms:TeamChatRoom[];members:TeamChatMember[];filters:Record<string,string>;change:(filters:Record<string,string>)=>void}) {
  const set=(key:string,value:string)=>change({...filters,[key]:value});
  return <details className="tw-search-filters"><summary>Filter messages</summary><div>
    <label>Conversation<select value={filters.room || ""} onChange={e=>set("room",e.target.value)}><option value="">All conversations</option>
      {rooms.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}</select></label>
    <label>Posted by<select value={filters.author || ""} onChange={e=>set("author",e.target.value)}><option value="">Anyone</option>
      {members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></label>
    <label>From (UTC)<input type="date" value={filters.from || ""} max={filters.to || undefined} onChange={e=>set("from",e.target.value)}/></label>
    <label>Through (UTC)<input type="date" value={filters.to || ""} min={filters.from || undefined} onChange={e=>set("to",e.target.value)}/></label>
  </div></details>;
}
