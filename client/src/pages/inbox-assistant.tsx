import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Layers3, Loader2, Search, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  aiCategories,
  type InboxAnswer,
  type AiBrief,
  type AiDraftMode,
  type AiGroupHit,
  type AiHit,
  type AiTarget,
  type AiPreferences,
} from "@shared/inbox-assistant";
import "./inbox-assistant.css";

import { InboxCustomLabels } from "./inbox-custom-labels";
import { InboxEvidence } from "./inbox-evidence";
import { ask } from "./inbox-assistant-request";
import { AutoReplySettings, SuggestedThreads } from "./auto-reply-draft";
function useAiPreferences(accountId?: string) {
  const cache = useQueryClient();
  const owner =
    cache.getQueryData<{ email?: string }>(["/api/auth/me"])?.email ?? "";
  const key = ["inbox-assistant", owner, accountId ?? "crm", "preferences"];
  const data = useQuery({
    queryKey: key,
    queryFn: () =>
      ask<AiPreferences>(
        "preferences" +
          (accountId ? "?" + new URLSearchParams({ accountId }) : ""),
      ),
    staleTime: 60000,
  });
  const save = useMutation({
    mutationFn: (value: { setting: keyof AiPreferences; enabled: boolean }) =>
      ask<AiPreferences>("preferences", { accountId, ...value }),
    onSuccess: (value) => cache.setQueryData(key, value),
  });
  return { data, save, owner };
}

type AssistantProps = {
  target: AiTarget;
  version?: string;
  draft: string;
  allowDraft?: boolean;
  onDraft: (text: string) => void;
};
export function InboxAssistant(props: AssistantProps) {
  return <AssistantPanel key={JSON.stringify(props.target)} {...props} />;
}
function AssistantPanel({
  target,
  draft,
  allowDraft = true,
  version,
  onDraft,
}: AssistantProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AiDraftMode>("compose");
  const [instruction, setInstruction] = useState("");
  const fresh = "compose" in target;
  const [tab, setTab] = useState<"summary" | "write">(
    fresh ? "write" : "summary",
  );
  const prefs = useAiPreferences(
    "accountId" in target ? target.accountId : undefined,
  );
  const automatic = !fresh && allowDraft && !!prefs.data.data?.autoReplies;
  const manual = open && tab === "summary" && !fresh;
  const analysis = useQuery({
    queryKey: ["inbox-assistant", prefs.owner, "brief", target, version ?? ""],
    queryFn: () => ask<AiBrief>("brief", { target, automatic: !manual }),
    enabled: automatic || manual,
    staleTime: 300000,
    gcTime: 300000,
    retry: false,
  });
  const writing = useMutation({
    mutationFn: () =>
      ask<{ text: string }>("draft", { target, mode, draft, instruction }),
  });
  const continuation = useMutation({
    mutationFn: async (base: string) => ({ base, ...(await ask<{text:string}>("draft",{target,mode:"continue",draft:base})) }),
  });
  function useText(text: string) {
    onDraft(text);
    setOpen(false);
  }
  function selectMode(value: AiDraftMode) {
    setMode(value);
    writing.reset();
  }
  return (
    <>
      <button
        type="button"
        className="ia-trigger"
        onClick={() => {
          setTab(fresh ? "write" : "summary");
          setOpen(true);
        }}
      >
        <Sparkles size={14} />
        AI assistant
      </button>
      {automatic &&
        !open &&
        !draft.trim() &&
        analysis.data &&
        analysis.data.replies.length > 0 && (
          <details className="ia-instant">
            <summary>
              Suggested replies · {analysis.data.replies.length}
            </summary>
            {analysis.data.replies.map((reply, i) => (
              <button
                key={i}
                type="button"
                className="ia-reply"
                onClick={() => onDraft(reply)}
              >
                {reply}
              </button>
            ))}
          </details>
        )}
      {allowDraft && draft.trim() && <span className="ia-inline">
        <button type="button" className="ia-trigger" disabled={continuation.isPending} onClick={()=>continuation.mutate(draft)}>
          {continuation.isPending ? "Writing…" : "Suggest next sentence"}
        </button>
        {continuation.data?.base === draft && <span role="status">{continuation.data.text}{" "}
          <button type="button" onClick={()=>{onDraft(draft+(/\s$/.test(draft)?"":" ")+continuation.data!.text);continuation.reset();}}>Insert</button>
          <button type="button" onClick={()=>continuation.reset()}>Dismiss</button></span>}
        {continuation.isError && <span role="alert">{continuation.error.message}</span>}
      </span>}
      {open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent className="ia-dialog">
            <DialogTitle>Conversation assistant</DialogTitle>
            <DialogDescription className="sr-only">
              Summarize this conversation or prepare an editable email draft.
            </DialogDescription>
            <div className="ia-tabs">
              {!fresh && (
                <button
                  type="button"
                  aria-pressed={tab === "summary"}
                  onClick={() => setTab("summary")}
                >
                  Thread brief
                </button>
              )}
              {allowDraft && (
                <button
                  type="button"
                  aria-pressed={tab === "write"}
                  onClick={() => setTab("write")}
                >
                  Write a draft
                </button>
              )}
            </div>
            {tab === "summary" ? (
              <>
                {analysis.isPending && (
                  <p className="ia-status" role="status">
                    <Loader2 size={15} />
                    Reading this conversation…
                  </p>
                )}
                {analysis.isError && (
                  <div role="alert">
                    {analysis.error.message}{" "}
                    <button type="button" onClick={() => analysis.refetch()}>
                      Retry
                    </button>
                  </div>
                )}
                {analysis.data && (
                  <div className="ia-content">
                    <div className="ia-label">{analysis.data.category}</div>
                    <p>{analysis.data.summary}</p>
                    <small>
                      Based on excerpts from up to eight recent messages.
                    </small>
                    {!!analysis.data.evidence.length && (
                      <details>
                        <summary>Source messages</summary>
                        {analysis.data.evidence.map((m, i) => (
                          <blockquote key={i}>
                            {m.quote}
                            <cite>
                              {m.subject} ·{" "}
                              {new Date(m.date).toLocaleDateString()}
                            </cite>
                          </blockquote>
                        ))}
                      </details>
                    )}
                    {allowDraft && !!analysis.data.replies.length && (
                      <>
                        <h3>Suggested replies</h3>
                        {analysis.data.replies.map((text, i) => (
                          <button
                            type="button"
                            key={i}
                            className="ia-reply"
                            title={
                              draft.trim()
                                ? "Replace your draft with this reply"
                                : "Use this reply as a draft"
                            }
                            onClick={() => {
                              if (
                                !draft.trim() ||
                                window.confirm(
                                  "Replace the current draft with this suggested reply?",
                                )
                              )
                                useText(text);
                            }}
                          >
                            <span>{text}</span>
                            <ArrowUpRight size={15} />
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="ia-content">
                <label>
                  Draft type
                  <select
                    value={mode}
                    onChange={(e) => selectMode(e.target.value as AiDraftMode)}
                  >
                    <option value="compose">Compose</option>
                    <option value="rewrite" disabled={!draft.trim()}>
                      Rewrite current draft
                    </option>
                    {!fresh && <option value="follow-up">Follow-up</option>}
                  </select>
                </label>
                <label>
                  Writing instructions <small>(optional)</small>
                  <textarea
                    rows={2}
                    maxLength={1500}
                    value={instruction}
                    onChange={(e) => {
                      setInstruction(e.target.value);
                      writing.reset();
                    }}
                    placeholder="Ask for a time to speak next week…"
                  />
                </label>
                <button
                  type="button"
                  className="ia-action"
                  disabled={
                    writing.isPending ||
                    (mode === "rewrite" && !draft.trim()) ||
                    (fresh && !draft.trim() && !instruction.trim())
                  }
                  onClick={() => writing.mutate()}
                >
                  {writing.isPending ? "Writing…" : "Generate draft"}
                </button>
                {writing.isError && <p role="alert">{writing.error.message}</p>}
                {writing.data && (
                  <>
                    <p className="ia-preview">{writing.data.text}</p>
                    <button
                      type="button"
                      className="ia-action"
                      onClick={() => useText(writing.data.text)}
                    >
                      {draft.trim() ? "Replace current draft" : "Use draft"}
                    </button>
                  </>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
type SearchProps = { ownerId?: string; accountId?: string; onOpen: (id: string) => void };
export function InboxAiSearch(props: SearchProps) {
  return <SearchPanel key={props.accountId ?? "crm"} {...props} />;
}
function SearchPanel({ ownerId, accountId, onOpen }: SearchProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"search" | "organize">("search");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [calendar, setCalendar] = useState(false);
  const [attachments, setAttachments] = useState(false);
  const [team, setTeam] = useState(false);
  const [publicQuery, setPublicQuery] = useState("");
  const capabilities = useQuery({ queryKey: ["inbox-assistant",ownerId,accountId,"sources"],
    enabled: open, queryFn: () => ask<{team: boolean; publicWeb: boolean}>("sources") });
  const prefs = useAiPreferences(accountId);
  const pendingSearch = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!open || tab !== "search") pendingSearch.current?.abort();
    return () => pendingSearch.current?.abort();
  }, [open, tab]);
  const search = useMutation({
    mutationFn: () => {
      pendingSearch.current?.abort();
      const controller = new AbortController();
      pendingSearch.current = controller;
      return ask<{ hits: AiHit[]; more?: boolean; answer: InboxAnswer }>("search", {
        answer: {calendar, attachments, team, publicQuery},
        query,
        accountId,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }, controller.signal);
    },
  });
  const organize = useMutation({
    mutationFn: (automatic: boolean = false) =>
      ask<{ hits: AiGroupHit[] }>("organize", { accountId, automatic }),
  });
  const labels = Array.from(new Set([...aiCategories, ...(organize.data?.hits.map(h=>h.category) ?? [])]));
  const refreshGroups = organize.mutate;
  useEffect(() => {
    const manual = open && tab === "organize";
    if (!manual && !prefs.data.data?.autoLabels) return;
    refreshGroups(!manual);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refreshGroups(!manual);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [open, tab, refreshGroups, prefs.data.data?.autoLabels]);
  function list(hits: AiHit[]) {
    return (
      <div className="ia-results">
        {hits.map((hit) => (
          <button
            type="button"
            key={hit.id}
            onClick={() => {
              setOpen(false);
              onOpen(hit.id);
            }}
          >
            <div>
              <strong>{hit.name || hit.subject}</strong>
              <time>{new Date(hit.date).toLocaleDateString()}</time>
            </div>
            <span>{hit.subject}</span>
            {hit.preview && <small>{hit.preview}</small>}
          </button>
        ))}
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        className="ia-trigger"
        aria-label="AI search and organization"
        title="AI search and organization"
        onClick={() => setOpen(true)}
      >
        <Sparkles size={14} />
        <span>Ask inbox</span>
      </button>
      {open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent className="ia-dialog">
            <DialogTitle>Ask your inbox</DialogTitle>
            <DialogDescription className="sr-only">
              Search your mail or organize recent conversations with AI.
            </DialogDescription>
            <fieldset className="ia-prefs">
              <legend>Automatic AI for this inbox</legend>
              {(
                [
                  ["autoLabels", "Label new conversations"],
                  ["autoReplies", "Suggest replies when I open mail"],
                ] as const
              ).map(([setting, label]) => (
                <label key={setting}>
                  <input
                    type="checkbox"
                    checked={prefs.save.isPending && prefs.save.variables?.setting === setting ? prefs.save.variables.enabled : !!prefs.data.data?.[setting]}
                    disabled={!prefs.data.isSuccess || prefs.save.isPending}
                    onChange={(e) =>
                      prefs.save.mutate({ setting, enabled: e.target.checked })
                    }
                  />
                  {label}
                </label>
              ))}
              {prefs.data.isError && (
                <p role="alert">
                  Couldn’t load your settings.{" "}
                  <button type="button" onClick={() => prefs.data.refetch()}>
                    Retry
                  </button>
                </p>
              )}
              {prefs.save.isError && (
                <p role="alert">{prefs.save.error.message}</p>
              )}
            </fieldset>
            {accountId && <AutoReplySettings owner={ownerId ?? prefs.owner} accountId={accountId}/>}
            {accountId && <SuggestedThreads owner={ownerId ?? prefs.owner} accountId={accountId} onOpen={id=>{setOpen(false);onOpen(id);}}/>}
            <div className="ia-tabs">
              <button
                type="button"
                aria-pressed={tab === "search"}
                onClick={() => setTab("search")}
              >
                <Search size={13} />
                Search
              </button>
              <button
                type="button"
                aria-pressed={tab === "organize"}
                onClick={() => {
                  setTab("organize");
                }}
              >
                <Layers3 size={13} />
                Organize
              </button>
            </div>
            {tab === "search" ? (
              <div className="ia-content">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (query.trim().length > 1 && !search.isPending)
                      search.mutate();
                  }}
                >
                  <label>
                    Ask a question about your inbox
                    <input
                      autoFocus
                      value={query}
                      maxLength={500}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="What did we agree about the Orlando introduction?"
                    />
                  </label>
                  <details><summary>Include additional sources</summary>
                    <label><input type="checkbox" checked={calendar} onChange={e=>setCalendar(e.target.checked)}/> My calendar</label>
                    {accountId && <label><input type="checkbox" checked={attachments} onChange={e=>setAttachments(e.target.checked)}/> Text attachments in matching mail (.txt, .md, .csv, .tsv)</label>}
                    {capabilities.data?.team && <label><input type="checkbox" checked={team} onChange={e=>setTeam(e.target.checked)}/> Public team channels</label>}
                    {capabilities.data?.publicWeb && <label>Public search terms sent to Brave Search
                      <input value={publicQuery} onChange={e=>setPublicQuery(e.target.value)} maxLength={180}/></label>}
                  </details>
                  <button
                    type="submit"
                    className="ia-action"
                    disabled={query.trim().length < 2 || search.isPending}
                  >
                    {search.isPending ? "Searching…" : "Ask inbox"}
                  </button>
                </form>
                {search.isError && search.error.name !== "AbortError" && <p role="alert">{search.error.message}</p>}
                {search.data && (
                  <>
                    {search.data.answer && <InboxEvidence answer={search.data.answer} onOpen={id=>{setOpen(false); onOpen(id);}}/>}
                    {search.data.hits.length ? (
                      list(search.data.hits)
                    ) : (
                      <p role="status">No matching conversations.</p>
                    )}
                    {search.data.more && (
                      <small>
                        Partial mailbox results. Narrow your search to see more
                        relevant conversations.
                      </small>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div className="ia-content">
                <InboxCustomLabels owner={ownerId ?? prefs.owner} accountId={accountId} refresh={()=>organize.mutate(false)}/>
                <div className="ia-organize-head">
                  <span>
                    Automatic labels for up to 30 recent conversations
                  </span>
                  <button
                    type="button"
                    onClick={() => organize.mutate(false)}
                    disabled={organize.isPending}
                  >
                    Refresh
                  </button>
                </div>
                {organize.isPending && (
                  <p role="status">Organizing recent conversations…</p>
                )}
                {organize.isError && (
                  <p role="alert">{organize.error.message}</p>
                )}
                {organize.data && (
                  <>
                    <label>
                      Label
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        <option value="">All labels</option>
                        {labels.map((label) => (
                          <option key={label}>{label}</option>
                        ))}
                      </select>
                    </label>
                    {labels
                      .filter((label) => !category || label === category)
                      .map((label) => {
                        const hits = organize.data.hits.filter(
                          (h) => h.category === label,
                        );
                        return hits.length ? (
                          <section key={label}>
                            <h3>
                              {label} · {hits.length}
                            </h3>
                            {list(hits)}
                          </section>
                        ) : null;
                      })}
                    {!organize.data.hits.some(
                      (h) => !category || h.category === category,
                    ) && <p>No conversations in this view.</p>}
                  </>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
