import { useRef, useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LEAD_INTAKE_ROOM_ID, type IntakeTransition, type LeadIntakeCard } from "@shared/lead-intake";
import type { TeamChatMember } from "@shared/team-chat";
import { chatRequest } from "./team-workspace-data";

const endpoint="/rooms/"+LEAD_INTAKE_ROOM_ID+"/intake/status";
export default function LeadIntakeStatus({card,me,members,refresh}:{
  card:LeadIntakeCard; me:string; members:TeamChatMember[]; refresh:()=>void;
}) {
  const [expanded,setExpanded]=useState(false);
  const cache=useQueryClient();
  const key=["lead-intake",me,"history",card.anchor];
  const attempt=useRef<{signature:string;id:string}|null>(null);
  const history=useInfiniteQuery({
    queryKey:key,enabled:expanded,initialPageParam:null as string|null,
    queryFn:({pageParam,signal})=>chatRequest<{items:IntakeTransition[];next:string|null}>(
      endpoint+"?"+new URLSearchParams({anchor:card.anchor,...(pageParam ? {before:pageParam} : {})}),undefined,signal),
    getNextPageParam:page=>page.next ?? undefined,
  });
  const current=card.status;
  const update=useMutation({mutationFn:()=>{
    const payload={anchor:card.anchor,latestSignal:card.latestSignal,expectedId:current?.id ?? null,resolved:!current?.resolved};
    const signature=JSON.stringify(payload);
    if(!attempt.current || attempt.current.signature!==signature) attempt.current={signature,id:crypto.randomUUID()};
    return chatRequest(endpoint,{...payload,id:attempt.current.id});
  },onSuccess:()=>{attempt.current=null;void cache.invalidateQueries({queryKey:key});},onSettled:refresh});
  const actor=(id:string)=>members.find(m=>m.id===id)?.name || id;
  const timestamp=(at:string)=><time dateTime={at}>{new Date(at).toLocaleString()}</time>;
  return <section className="intake-status" aria-label="Handoff status">
    <div className="intake-meta">{current ? <>{current.resolved ? "Resolved" : "Reopened"} by {actor(current.actor)} · {timestamp(current.at)}</> : "Open handoff"}</div>
    {card.newInbound && <p>New inbound activity since resolution.</p>}
    <div className="intake-actions">
      {card.owner===me && <button type="button" disabled={update.isPending} onClick={()=>update.mutate()}>{current?.resolved ? "Reopen handoff" : "Resolve handoff"}</button>}
      {current && <button type="button" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>Status history</button>}
    </div>
    {update.isError && <p role="alert">{update.error.message}</p>}
    {expanded && (history.isError ? <p role="alert">{history.error.message}</p> : <>
      {history.isPending && <p role="status">Loading status history…</p>}
      <ul>{history.data?.pages.flatMap(page=>page.items).map(item=><li key={item.id}>{item.resolved ? "Resolved" : "Reopened"} by {actor(item.actor)} · {timestamp(item.at)}</li>)}</ul>
      {history.hasNextPage && <button type="button" disabled={history.isFetchingNextPage} onClick={()=>void history.fetchNextPage()}>Earlier status changes</button>}
    </>)}
  </section>;
}
