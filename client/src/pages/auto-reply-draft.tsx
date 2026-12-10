import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AutoDraftResult, AutoDraftSettings } from "@shared/inbox-assistant";
import { ask } from "./inbox-assistant-request";

export function useSettings(owner: string, accountId: string) {
  return useQuery({
    queryKey: ["inbox-assistant", owner, accountId, "reply-settings"],
    queryFn: () => ask<AutoDraftSettings>("reply-settings?" + new URLSearchParams({ accountId })),
    staleTime: 60000,
    retry: false,
  });
}

export function AutoReplySettings({ owner, accountId }: { owner: string; accountId: string }) {
  const prefs = useSettings(owner, accountId);
  if (prefs.isError) return <p role="alert">{prefs.error.message}</p>;
  if (!prefs.data) return null;
  return (
    <SettingsForm key={JSON.stringify(prefs.data)} owner={owner} accountId={accountId} initial={prefs.data} />
  );
}

function SettingsForm({
  owner,
  accountId,
  initial,
}: {
  owner: string;
  accountId: string;
  initial: AutoDraftSettings;
}) {
  const cache = useQueryClient();
  const [enabled, setEnabled] = useState(initial.enabled);
  const [style, setStyle] = useState(initial.writingStyle);
  const [proactive,setProactive] = useState(!!initial.proactive);
  const learn = useMutation({mutationFn:()=>ask<{style:string}>("learn-style",{accountId}),
    onSuccess:data=>setStyle(data.style)});

  const save = useMutation({
    mutationFn: () => ask<AutoDraftSettings>("reply-settings", { accountId, enabled, proactive:enabled && proactive, writingStyle: style }),
    onSuccess: (data) => {
      cache.removeQueries({ queryKey: ["inbox-assistant", owner, accountId, "auto-draft"] });
      cache.setQueryData(["inbox-assistant", owner, accountId, "reply-settings"], data);
    },
  });
  return (
    <fieldset className="ia-prefs ia-draft-prefs">
      <legend>Personalized reply drafts</legend>
      <label>
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        Prepare a draft when I open mail that needs a reply
      </label>
      <label><input type="checkbox" checked={enabled && proactive} disabled={!enabled}
        onChange={e=>setProactive(e.target.checked)}/> Also scan recent inbox and sent mail in the background</label>
      {enabled && proactive && <small>Find replies to draft and unanswered requests to follow up after three days. Suggestions are rechecked daily against their conversation. Review them in Ask inbox.</small>}
      <label>
        My writing style (optional)
        <textarea
          rows={2}
          maxLength={500}
          disabled={save.isPending}
          placeholder="Keep it brief, use a warm greeting, and ask one clear question."
          value={style}
          onChange={(e) => setStyle(e.target.value)}
        />
      </label>
      <button type="button" disabled={learn.isPending || save.isPending} onClick={()=>learn.mutate()}>
        {learn.isPending ? "Learning…" : "Suggest a style from my last five sent emails"}</button>
      <small>Review the suggested style, then save it to use in your drafts.</small>
      {learn.isError && <p role="alert">{learn.error.message}</p>}
      <button
        type="button"
        disabled={save.isPending || learn.isPending || (enabled === initial.enabled && (enabled && proactive) === !!initial.proactive && style.trim() === initial.writingStyle)}
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Saving…" : "Save draft preferences"}
      </button>
      {save.isError && <p role="alert">{save.error.message}</p>}
    </fieldset>
  );
}

type SuggestProps = {
  owner: string;
  accountId: string;
  threadId: string;
  sourceId: string;
  subject: string;
  onUse: (text: string) => void;
};
export function AutoReplyDraft({ owner, accountId, threadId, sourceId, subject, onUse }: SuggestProps) {
  const prefs = useSettings(owner, accountId);
  const cache = useQueryClient();
  const target = { accountId, threadId, sourceId };
  const key = [
    "inbox-assistant",
    owner,
    accountId,
    "auto-draft",
    threadId,
    sourceId,
    prefs.data?.writingStyle,
  ];
  const suggestion = useQuery({
    queryKey: key,
    enabled: !!prefs.data?.enabled,
    queryFn: () => ask<AutoDraftResult>("auto-draft", target),
    staleTime: 60000,
    retry: false,
    refetchInterval: (q) => (q.state.data?.state === "pending" ? 10000 : false),
  });
  const action = useMutation({
    mutationFn: (input: { dismiss: boolean; version: string }) =>
      ask<AutoDraftResult>(input.dismiss ? "auto-draft/dismiss" : "auto-draft", {
        ...target,
        expectedVersion: input.version,
      }),
  });
  const [changed, setChanged] = useState(false);
  if (!prefs.data?.enabled) return null;
  if (suggestion.isError)
    return (
      <p className="ia-status" role="status">
        {suggestion.error.message} <button onClick={() => suggestion.refetch()}>Retry draft</button>
      </p>
    );
  if (changed)
    return (
      <p className="ia-status" role="status">
        This suggestion changed.{" "}<button onClick={() => {setChanged(false); void suggestion.refetch();}}>Refresh suggestion</button>
      </p>
    );
  const entry = suggestion.data;
  if (entry?.state !== "ready") return null;
  function choose(dismiss: boolean) {
    if (entry?.state !== "ready") return;
    action.mutate(
      { dismiss, version: entry.version },
      {
        onSuccess: (result) => {
          if (!dismiss && result.state === "ready" && result.sourceId === sourceId) onUse(result.text);
          else if (!dismiss) setChanged(true);
          cache.setQueryData(key, dismiss ? { state: "none" } : result);
        },
      },
    );
  }
  return (
    <section className="ia-auto-draft" aria-label="Personalized reply draft">
      <strong>Suggested draft</strong>
      <small>Reply to {subject || "this message"}</small>
      <p className="ia-preview">{entry.text}</p>
      <button type="button" className="ia-action" disabled={action.isPending} onClick={() => choose(false)}>
        Edit reply
      </button>
      <button type="button" disabled={action.isPending} onClick={() => choose(true)}>
        Dismiss draft
      </button>
      {action.isError && <p role="alert">{action.error.message}</p>}
    </section>
  );
}

export function SuggestedThreads({owner,accountId,onOpen}:{owner:string;accountId:string;onOpen:(id:string)=>void}) {
  const prefs=useSettings(owner,accountId);
  const suggestions=useQuery({
    queryKey:["inbox-assistant",owner,accountId,"suggestions"],
    enabled:!!prefs.data?.proactive,
    queryFn:()=>ask<{items:{threadId:string;purpose:string;subject:string}[]}>("suggestions?"+new URLSearchParams({accountId})),
    refetchInterval:60000,retry:false,
  });
  if(!prefs.data?.proactive) return null;
  return <section aria-label="Suggested replies and follow-ups">
    <h3>Replies and follow-ups to review</h3>
    {suggestions.isError && <p role="alert">{suggestions.error.message}</p>}
    {suggestions.data && (suggestions.data.items.length ? suggestions.data.items.map(item=>
      <button type="button" key={item.threadId} onClick={()=>onOpen(item.threadId)}>{item.purpose} · {item.subject}</button>
    ) : <small>No suggested drafts are waiting.</small>)}
  </section>;
}
