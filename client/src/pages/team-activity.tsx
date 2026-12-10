import { useState } from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AtSign, Bell, BellOff } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { TeamChatRoom, TeamChatMember } from "@shared/team-chat";
import type { ChatActivityItem } from "@shared/team-chat-activity";
import { chatRequest, useTeamWorkspace } from "./team-workspace-data";

const labels = {mention:"Mentioned you", thread:"Replied in a thread you follow", dm:"Direct message"};

export function TeamActivity({userId, close, pick}:{userId:string; close:()=>void; pick:(room:string,id:number)=>void}) {
  const query = useInfiniteQuery({
    queryKey:["team-workspace",userId,"activity"],
    initialPageParam:null as number|null,
    queryFn:({pageParam,signal}) => chatRequest<{items:ChatActivityItem[]; hasMore:boolean}>(
      "/activity" + (pageParam ? "?before=" + pageParam : ""), undefined, signal),
    getNextPageParam:page => page.hasMore ? page.items.at(-1)?.messageId : undefined,
  });
  const items = query.data?.pages.flatMap(page=>page.items) ?? [];
  return <Dialog open onOpenChange={open=>{if (!open) close();}}><DialogContent className="tw-dialog">
    <DialogHeader><DialogTitle>Team activity</DialogTitle><DialogDescription>Mentions, direct messages and replies to threads you follow.</DialogDescription></DialogHeader>
    {query.isError ? <button onClick={()=>void query.refetch()}>Couldn’t load activity. Retry</button> :
    <div className="tw-results">
      {query.isPending ? <p role="status">Loading activity…</p> : !items.length && <p>No team activity yet.</p>}
      {items.map(item=><button type="button" className="tw-hit" key={item.messageId} onClick={()=>pick(item.roomId,item.messageId)}>
        <strong className="tw-hit-top">{item.unread ? "● " : ""}{labels[item.reason]} · {item.roomName}</strong>
        <span className="tw-hit-author">{item.author} · {new Date(item.at).toLocaleDateString()}</span><span className="tw-hit-body">{item.body.slice(0,180)}</span>
      </button>)}
      {query.hasNextPage && <button disabled={query.isFetchingNextPage} onClick={()=>void query.fetchNextPage()}>Earlier activity</button>}
    </div>}
  </DialogContent></Dialog>;
}

export function RoomMute({room,userId}:{room:TeamChatRoom;userId:string}) {
  const cache=useQueryClient();
  const save=useMutation({mutationFn:()=>chatRequest("/rooms/"+room.id+"/preferences",{muted:!room.muted}),
    onSuccess:()=>cache.invalidateQueries({queryKey:["team-workspace",userId]})});
  const title=room.muted ? "Unmute notifications" : "Mute notifications";
  return <><button className="tw-icon" disabled={save.isPending} aria-label={title} title={title}
    aria-pressed={!!room.muted} onClick={()=>save.mutate()}>{room.muted ? <BellOff size={16}/> : <Bell size={16}/>}</button>
    {save.isError && <span role="alert">Couldn’t save mute setting.</span>}</>;
}

export function ThreadFollow({roomId,root,userId}:{roomId:string;root:number;userId:string}) {
  const cache=useQueryClient();
  const path="/rooms/"+roomId+"/threads/"+root+"/follow";
  const key=["team-workspace",userId,"thread-follow",roomId,root];
  const query=useQuery({queryKey:key,queryFn:({signal})=>chatRequest<{following:boolean}>(path,undefined,signal)});
  const save=useMutation({mutationFn:()=>chatRequest<{following:boolean}>(path,{following:!query.data?.following}),
    onSuccess:data=>{cache.setQueryData(key,data);void cache.invalidateQueries({queryKey:["team-workspace",userId,"activity"]});}});
  if (query.isError) return <button onClick={()=>void query.refetch()}>Retry thread settings</button>;
  return <><button className="tw-replies" disabled={!query.data || save.isPending} aria-pressed={!!query.data?.following}
    onClick={()=>save.mutate()}>{query.data?.following ? "Unfollow thread" : "Follow thread"}</button>
    {save.isError && <span role="alert">Couldn’t save thread setting.</span>}</>;
}

export function MentionPicker({userId,room,insert}:{userId:string;room:TeamChatRoom;insert:(text:string)=>void}) {
  const [open,setOpen]=useState(false);
  const [filter,setFilter]=useState("");
  const roster=useTeamWorkspace(userId,open);
  const restricted=room.accessMode==="private" || room.accessMode==="group";
  const roomRoster=useQuery({queryKey:["team-workspace",userId,"members",room.id],
    queryFn:({signal})=>chatRequest<{members:TeamChatMember[]}>("/rooms/"+room.id+"/members",undefined,signal),
    enabled:open && restricted});
  const members=restricted ? roomRoster.data?.members : roster.data?.members;
  const matches=members?.filter(member=>member.id!==roster.data?.me && (!room.participantIds || room.participantIds.includes(member.id))
    && (member.name+" "+member.id).toLowerCase().includes(filter.toLowerCase()));
  return <><button type="button" className="tw-icon" aria-label="Mention a teammate" title="Mention a teammate" onClick={()=>{setFilter("");setOpen(true);}}><AtSign size={15}/></button>
    {open && <Dialog open onOpenChange={setOpen}><DialogContent className="tw-dialog">
      <DialogHeader><DialogTitle>Mention a teammate</DialogTitle><DialogDescription>Choose a member of this conversation.</DialogDescription></DialogHeader>
      <input aria-label="Find a teammate to mention" placeholder="Name or email" value={filter} onChange={e=>setFilter(e.target.value)}/>
      <div className="tw-results">{(restricted ? roomRoster : roster).isError ? <p role="alert">Couldn’t load members.</p> : !members ? <p>Loading members…</p> :
        matches?.length ? matches.map(member=><button className="tw-hit" key={member.id} onClick={()=>{insert("@"+member.id+" ");setOpen(false);}}>{member.name}<small className="tw-hit-author">{member.id}</small></button>) : <p>No matching teammates.</p>}</div>
    </DialogContent></Dialog>}
  </>;
}
