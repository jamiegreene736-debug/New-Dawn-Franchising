import LeadIntakeStatus from "./lead-intake-status";
import { useState } from "react";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LEAD_INTAKE_ROOM_ID, type LeadIntakeCard, type LeadIntakePage } from "@shared/lead-intake";
import type { TeamChatMember } from "@shared/team-chat";
import { chatRequest } from "./team-workspace-data";
import "./lead-intake.css";

function Card({ card, me, members, refresh, externalActionsEnabled }: {
  card: LeadIntakeCard; me: string; members: TeamChatMember[]; refresh: () => void; externalActionsEnabled:boolean;
}) {
  const client = useQueryClient();
  const [note, setNote] = useState("");
  const [writing, setWriting] = useState(false);
  const [noteId, setNoteId] = useState(() => crypto.randomUUID());
  const save = useMutation({
    mutationFn: (change: { kind: "assignment"; id: string; owner: string; expectedOwner: null } | { kind: "comment"; body: string; id: string }) =>
      chatRequest("/lead-discussion", { key: card.key, ...change }),
    onSuccess: (_, change) => {
      if (change.kind === "comment") {
        setNote("");
        setWriting(false);
        setNoteId(crypto.randomUUID());
      }
      void client.invalidateQueries({ queryKey: ["lead-discussion", me, card.key] });
    },
    onSettled: refresh,
  });
  const crm = new URLSearchParams({ lead: card.key });
  const email = new URLSearchParams({ lead: card.key, intakeReply: card.emailAnchor || "new" });
  const person = card.name || card.email || card.phone || "Lead";
  return <article className="intake-card">
    <header><a href={"/crm?" + crm}><strong>{person}</strong></a>
      <time dateTime={card.at} title={new Date(card.at).toLocaleString()}>{new Date(card.at).toLocaleDateString()}</time></header>
    <div className="intake-meta">{card.sources.join(" · ")} · {card.owner ? "Assigned to " + (members.find(m => m.id === card.owner)?.name || card.owner) : "Unassigned"}</div>
    <LeadIntakeStatus card={card} me={me} members={members} refresh={refresh}/>
    {card.subject && <strong className="intake-subject">{card.subject}</strong>}
    <p>{card.preview}</p>
    {card.phone && <div className="intake-meta">{card.phone} · {card.phoneEvidence}</div>}
    {(card.smsStatus || card.emailStatus) && <div className="intake-meta">
      {[card.emailStatus && "Last shared email: " + card.emailStatus, card.smsStatus && "Last SMS: " + card.smsStatus].filter(Boolean).join(" · ")}
    </div>}
    {card.note && <p className="intake-note"><strong>Internal note</strong> {card.note}</p>}
    <div className="intake-actions">
      {!card.owner && <button disabled={save.isPending} onClick={() => save.mutate({ kind: "assignment", owner: me, expectedOwner: null, id: crypto.randomUUID() })}>Claim lead</button>}
      <a href={"/crm?" + crm + "&discussion=1"}>Manage owner and notes</a>
      <button aria-expanded={writing} onClick={() => setWriting(!writing)}>Add internal note</button>
    </div>
    {writing && <form className="intake-form" onSubmit={e => { e.preventDefault(); if (note.trim()) save.mutate({ kind:"comment", id:noteId, body:note.trim() }); }}>
      <label>Internal note<textarea maxLength={6000} value={note} onChange={e => { setNote(e.target.value); setNoteId(crypto.randomUUID()); }} /></label>
      <button disabled={!note.trim() || save.isPending}>Save note</button>
    </form>}
    {save.isError && <p role="alert">{save.error.message}</p>}
    {externalActionsEnabled && <div className="intake-actions intake-external">
      {card.email && <a href={"/crm?" + email}>Compose external email</a>}
      {card.phone && <a href={"/crm/texts?" + new URLSearchParams({ phone: card.phone, name: person, lead: card.key, origin: "lead-intake" })}>Compose external SMS</a>}
    </div>}
  </article>;
}

export default function LeadIntake({ me, members }: { me: string; members: TeamChatMember[] }) {
  const feed = useInfiniteQuery({
    queryKey: ["lead-intake", me],
    initialPageParam: null as LeadIntakePage["next"],
    queryFn: ({ pageParam, signal }) => chatRequest<LeadIntakePage>(
      "/rooms/" + LEAD_INTAKE_ROOM_ID + "/intake?" + new URLSearchParams(pageParam || {}), undefined, signal),
    getNextPageParam: page => page.next ?? undefined,
    refetchInterval: 15000,
  });
  const cards = [...new Map(feed.data?.pages.flatMap(p => p.cards.map(card => [card.key, card] as const))).values()];
  return <section className="intake-list" aria-label="Lead handoffs">
    {feed.isPending && <p role="status">Loading lead handoffs…</p>}
    {feed.isError && <p role="alert">{feed.error.message} <button onClick={() => void feed.refetch()}>Retry</button></p>}
    {feed.isSuccess && !cards.length && <p>No incoming lead handoffs yet.</p>}
    {feed.data?.pages[0].externalActionsEnabled === false && <p role="status">External email and SMS from lead intake are paused. You can still claim leads and add notes.</p>}
    {cards.map(card => <Card externalActionsEnabled={feed.data?.pages[0].externalActionsEnabled !== false} key={card.key} card={card} me={me} members={members} refresh={() => void feed.refetch()} />)}
    {feed.hasNextPage && <button disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>Load earlier handoffs</button>}
  </section>;
}
