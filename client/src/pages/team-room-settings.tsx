import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, LockKeyhole, Search } from "lucide-react";
import type { RoomMember, TeamChatMember, TeamChatRoom } from "@shared/team-chat";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { chatRequest, teamWorkspaceKey } from "./team-workspace-data";

export function StartConversation({ kind, members, me, pick, close }: {
  kind: "channel" | "dm"; members: TeamChatMember[]; me: string;
  pick: (room: TeamChatRoom) => void; close: () => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [restricted, setRestricted] = useState(false);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const isChannel = kind === "channel";
  const create = useMutation({
    mutationFn: () => isChannel
      ? chatRequest<TeamChatRoom>("/channels", {name, description, private:restricted, memberIds:restricted ? selected : []})
      : chatRequest<TeamChatRoom>("/dms", {memberIds:selected, name}),
    onSuccess: pick,
  });
  const peers = members.filter(m => m.id !== me && (m.name + " " + m.id).toLowerCase().includes(filter.trim().toLowerCase()));
  return <Dialog open onOpenChange={open => { if (!open && !create.isPending) close(); }}>
    <DialogContent className="tw-dialog"><DialogHeader>
      <DialogTitle>{isChannel ? "Create a channel" : "Start a direct message"}</DialogTitle>
      <DialogDescription>{isChannel ? restricted ? "Only invited teammates can open this channel and read its history." : "Everyone in the admin workspace can read and post here." : "Select one teammate for a direct message or several for a group conversation."}</DialogDescription>
    </DialogHeader>
    <form onSubmit={e => { e.preventDefault(); if (!create.isPending) create.mutate(); }}>
      {isChannel && <>
        <label>Channel name<input required autoFocus maxLength={60} pattern="[a-z0-9][a-z0-9\-]*" value={name} placeholder="broker-referrals" onChange={e => setName(e.target.value.toLowerCase())}/></label>
        <label>Description <span>(optional)</span><input maxLength={240} value={description} onChange={e => setDescription(e.target.value)}/></label>
        <label className="tw-check-label"><input type="checkbox" checked={restricted} onChange={e => setRestricted(e.target.checked)}/><LockKeyhole size={14}/> Private channel</label>
      </>}
      {(restricted || !isChannel) && <>
        <div className="tw-member-search"><Search size={15}/><input autoFocus={!isChannel} aria-label="Search teammates" placeholder="Search teammates" value={filter} onChange={e => setFilter(e.target.value)}/></div>
        <div className="tw-members tw-pick-members">{peers.map(m => <button key={m.id} type="button" aria-pressed={selected.includes(m.id)}
          onClick={() => setSelected(ids => ids.includes(m.id) ? ids.filter(id => id !== m.id) : [...ids,m.id])}>
          <span><strong>{m.name}</strong><small>{m.id}</small></span>{selected.includes(m.id) && <Check size={15}/>}
        </button>)}{!peers.length && <p>No matching teammates.</p>}</div>
        {!isChannel && selected.length > 1 && <label>Group name<input required value={name} maxLength={80} placeholder="e.g. Franchise operations" onChange={e => setName(e.target.value)}/></label>}
      </>}
      <button type="submit" className="tw-primary" disabled={create.isPending || (isChannel ? !name.trim() : !selected.length || selected.length > 1 && !name.trim())}>
        {create.isPending ? "Opening…" : isChannel ? "Create channel" : selected.length > 1 ? "Start group message" : "Start direct message"}</button>
    </form>
    {create.isError && <p role="alert" className="tw-error">{create.error.message}</p>}
    </DialogContent>
  </Dialog>;
}

type Action = "invite" | "remove" | "promote" | "demote" | "transfer";

export function RoomMembersDialog({ room, me, userId, directory, close }: {
  room:TeamChatRoom; me:string; userId:string; directory:TeamChatMember[]; close:()=>void;
}) {
  const client = useQueryClient();
  const path = "/rooms/" + encodeURIComponent(room.id) + "/members";
  const queryKey = ["team-workspace",userId,"members",room.id];
  const members = useQuery({queryKey, queryFn:({signal}) => chatRequest<{members:RoomMember[]}>(path, undefined, signal)});
  const [inviteId, setInviteId] = useState("");
  const [change, setChange] = useState<{memberId:string; action:Action} | null>(null);
  const save = useMutation({
    mutationFn:(input:{memberId:string; action:Action}) => chatRequest(path,input),
    onSuccess:(_, input) => {
      setChange(null); setInviteId("");
      void client.invalidateQueries({queryKey});
      void client.invalidateQueries({queryKey:teamWorkspaceKey(userId)});
      if (input.action === "remove" && input.memberId === me) close();
    },
  });
  const people = members.data?.members ?? [];
  const mine = people.find(m => m.id === me)?.role;
  const available = directory.filter(m => !people.some(p => p.id === m.id));
  const manage = mine === "owner" || mine === "manager";
  return <Dialog open onOpenChange={open => { if (!open && !save.isPending) close(); }}>
    <DialogContent className="tw-dialog"><DialogHeader>
      <DialogTitle>Members of {room.name}</DialogTitle>
      <DialogDescription>Members can read the full conversation history. Owners and managers can invite teammates.</DialogDescription>
    </DialogHeader>
    {members.isPending && <p role="status">Loading members…</p>}
    {members.isError && <p role="alert" className="tw-error">{members.error.message}</p>}
    <ul className="tw-room-members">{people.map(m => {
      const self = m.id === me;
      const canRemove = m.role !== "owner" && (self || mine === "owner" || mine === "manager" && m.role === "member");
      return <li key={m.id}><div><strong>{m.name}{self ? " (you)" : ""}</strong><small>{m.id} · {m.role}</small></div>
        {(canRemove || mine === "owner" && !self) && <select aria-label={"Actions for " + m.name} value="" disabled={save.isPending}
          onChange={e => {if (e.target.value) setChange({memberId:m.id,action:e.target.value as Action});}}>
          <option value="">Actions</option>
          {mine === "owner" && !self && <>
            <option value={m.role === "manager" ? "demote" : "promote"}>{m.role === "manager" ? "Make member" : "Make manager"}</option>
            <option value="transfer">Transfer ownership</option>
          </>}
          {canRemove && <option value="remove">{self ? "Leave conversation" : "Remove member"}</option>}
        </select>}
      </li>;
    })}</ul>
    {change && <div className="tw-member-confirm" role="group" aria-label="Confirm membership change">
      <p>{{remove:"Remove", transfer:"Transfer ownership to", promote:"Give manager access to", demote:"Remove manager access from", invite:"Invite"}[change.action]} {people.find(m => m.id === change.memberId)?.name}?</p>
      <button type="button" disabled={save.isPending} onClick={() => setChange(null)}>Cancel</button>
      <button type="button" className="tw-primary" disabled={save.isPending} onClick={() => save.mutate(change)}>Confirm</button>
    </div>}
    {manage && available.length > 0 && <form className="tw-invite" onSubmit={e => {e.preventDefault(); if(inviteId && !save.isPending)save.mutate({memberId:inviteId,action:"invite"});}}>
      <label>Invite a teammate<select value={inviteId} onChange={e => setInviteId(e.target.value)} required><option value="">Choose teammate</option>
        {available.map(m => <option key={m.id} value={m.id}>{m.name} · {m.id}</option>)}</select></label>
      <button className="tw-primary" disabled={!inviteId || save.isPending}>Invite</button>
    </form>}
    {save.isError && <p role="alert" className="tw-error">{save.error.message}</p>}
    </DialogContent>
  </Dialog>;
}
