import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import type { SharedDraft, SharedDraftSummary } from "@shared/shared-drafts";
import type { TeamChatMember } from "@shared/team-chat";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { chatRequest, useTeamWorkspace } from "./team-workspace-data";
import "./shared-drafts.css";

export type DraftText = { subject: string; body: string };
export type SharedView = { kind: "list" } | { kind: "new"; text: DraftText } | { kind: "draft"; id: string };
const listView = { kind: "list" } as const;
const emptyText = { subject: "", body: "" };
const path = "/shared-drafts";
const exitQuestion = "Leave without saving your shared draft changes?";
const message = (error: unknown) =>
  error instanceof Error ? error.message : "Shared drafts are unavailable.";
const title = (subject: string) => subject || "Untitled draft";
const displayName = (members: TeamChatMember[], id: string) => members.find((m) => m.id === id)?.name || id;
const getDraft = (id: string, signal?: AbortSignal) =>
  chatRequest<{ draft: SharedDraft }>(path + "/" + encodeURIComponent(id), undefined, signal);

type PanelProps = {
  userId: string;
  initial?: SharedView;
  onCopy?: (text: DraftText) => boolean;
  needsCopyConfirmation?: (text: DraftText) => boolean;
  onDirty?: (dirty: boolean) => void;
};

export function SharedDraftDialog({ onClose, ...props }: PanelProps & { onClose: () => void }) {
  const dirty = useRef(false);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && (!dirty.current || window.confirm(exitQuestion))) onClose();
      }}
    >
      <DialogContent className="sd-dialog" aria-describedby={undefined}>
        <DialogTitle>Shared drafts</DialogTitle>
        <Workspace
          {...props}
          onDirty={(value) => {
            dirty.current = value;
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export default function SharedDraftPage({ userId }: { userId: string }) {
  const id = new URLSearchParams(location.search).get("id");
  return (
    <section className="sd-page">
      <h1>Shared drafts</h1>
      <Workspace userId={userId} initial={id ? { kind: "draft", id } : listView} />
    </section>
  );
}

function Workspace({ userId, initial = listView, onCopy, needsCopyConfirmation, onDirty }: PanelProps) {
  const cache = useQueryClient();
  const team = useTeamWorkspace(userId);
  const [view, setView] = useState<SharedView>(initial);
  const [dirty, setDirty] = useState(false);
  const listKey = ["shared-drafts", userId];
  const list = useQuery({
    queryKey: listKey,
    queryFn: ({ signal }) => chatRequest<{ drafts: SharedDraftSummary[] }>(path, undefined, signal),
    enabled: view.kind === "list",
    refetchInterval: 5000,
  });
  const reportDirty = (value: boolean) => {
    setDirty(value);
    onDirty?.(value);
  };
  const show = (next: SharedView, saved = false) => {
    if (!saved && dirty && !window.confirm(exitQuestion)) return;
    reportDirty(false);
    setView(next);
    if (next.kind === "list") void cache.invalidateQueries({ queryKey: listKey, exact: true });
  };
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const navigate = (event: MouseEvent) => {
      const anchor = event.target instanceof Element && event.target.closest("a[href]");
      if (
        anchor instanceof HTMLAnchorElement &&
        anchor.target !== "_blank" &&
        !event.metaKey &&
        !event.ctrlKey &&
        new URL(anchor.href).origin === location.origin &&
        !window.confirm(exitQuestion)
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty]);
  if (!team.data)
    return (
      <p role={team.error ? "alert" : "status"}>{team.error ? message(team.error) : "Loading staff…"}</p>
    );
  const { members, me } = team.data;
  return (
    <div className="sd-work">
      {view.kind === "list" ? (
        <>
          <div className="sd-actions">
            <p>Write and review email text with invited staff.</p>
            <button className="sd-primary" onClick={() => show({ kind: "new", text: emptyText })}>
              New shared draft
            </button>
          </div>
          {list.isPending && <p role="status">Loading drafts…</p>}
          {list.error && (
            <p role="alert">
              {message(list.error)} <button onClick={() => list.refetch()}>Retry</button>
            </p>
          )}
          {list.data?.drafts.length === 0 && <p>You have no shared drafts.</p>}
          <ul className="sd-list">
            {list.data?.drafts.map((draft) => (
              <li key={draft.id}>
                <button onClick={() => show({ kind: "draft", id: draft.id })}>
                  <strong>{title(draft.subject)}</strong>
                  <small>
                    {draft.ownerId === me
                      ? "You own this draft"
                      : "Owner: " + displayName(members, draft.ownerId)}{" "}
                    · Updated {new Date(draft.updatedAt).toLocaleString()}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <button className="sd-back" onClick={() => show(listView)}>
            Back to drafts
          </button>
          {view.kind === "new" ? (
            <NewDraft
              initial={view.text}
              members={members.filter((m) => m.id !== me)}
              onDirty={reportDirty}
              onCreate={(draft) => {
                cache.setQueryData([...listKey, draft.id], { draft });
                show({ kind: "draft", id: draft.id }, true);
              }}
            />
          ) : (
            <EditDraft
              key={view.id}
              id={view.id}
              userId={userId}
              me={me}
              members={members}
              onDirty={reportDirty}
              onCopy={onCopy}
              needsCopyConfirmation={needsCopyConfirmation}
              onRemoved={() => show(listView, true)}
            />
          )}
        </>
      )}
    </div>
  );
}

function TextFields({
  text,
  onChange,
  disabled,
}: {
  text: DraftText;
  onChange: (next: DraftText) => void;
  disabled?: boolean;
}) {
  return (
    <>
      <label>
        Shared subject
        <input
          maxLength={998}
          disabled={disabled}
          value={text.subject}
          onChange={(e) => onChange({ ...text, subject: e.target.value })}
        />
      </label>
      <label>
        Shared message
        <textarea
          rows={7}
          maxLength={80000}
          disabled={disabled}
          value={text.body}
          onChange={(e) => onChange({ ...text, body: e.target.value })}
        />
      </label>
    </>
  );
}

function People({
  members,
  selected,
  change,
  disabled,
}: {
  members: TeamChatMember[];
  selected: string[];
  change: (ids: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset disabled={disabled} className="sd-people">
      <legend>Staff with edit access</legend>
      {members.length === 0 && <small>No other staff members are available.</small>}
      {members.map((m) => (
        <label key={m.id}>
          <input
            type="checkbox"
            checked={selected.includes(m.id)}
            onChange={(e) =>
              change(e.target.checked ? [...selected, m.id] : selected.filter((id) => id !== m.id))
            }
          />
          {m.name}
        </label>
      ))}
    </fieldset>
  );
}

function NewDraft({
  initial,
  members,
  onDirty,
  onCreate,
}: {
  initial: DraftText;
  members: TeamChatMember[];
  onDirty: (value: boolean) => void;
  onCreate: (draft: SharedDraft) => void;
}) {
  const [text, setText] = useState(initial);
  const [editors, setEditors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(crypto.randomUUID());
  return (
    <form
      className="sd-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        setError("");
        try {
          const { draft } = await chatRequest<{ draft: SharedDraft }>(path, {
            ...text,
            editorIds: editors,
            clientId: requestId.current,
          });
          onCreate(draft);
        } catch (err) {
          setError(message(err));
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>New shared draft</h2>
      <p>
        Selected staff can edit the subject and message and add comments. Recipients and attachments stay in
        your mailbox.
      </p>
      <TextFields
        text={text}
        disabled={busy}
        onChange={(next) => {
          setText(next);
          onDirty(true);
        }}
      />
      <People
        members={members}
        selected={editors}
        disabled={busy}
        change={(ids) => {
          setEditors(ids);
          onDirty(true);
        }}
      />
      {error && <p role="alert">{error}</p>}
      <button className="sd-primary" disabled={busy || (!text.body.trim() && !text.subject.trim())}>
        {busy ? "Creating…" : "Create shared draft"}
      </button>
    </form>
  );
}

function EditDraft({
  id,
  userId,
  me,
  members,
  onDirty,
  onCopy,
  needsCopyConfirmation,
  onRemoved,
}: {
  id: string;
  userId: string;
  me: string;
  members: TeamChatMember[];
  onDirty: (value: boolean) => void;
  onCopy?: (text: DraftText) => boolean;
  needsCopyConfirmation?: (text: DraftText) => boolean;
  onRemoved: () => void;
}) {
  const cache = useQueryClient();
  const key = ["shared-drafts", userId, id];
  const detail = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getDraft(id, signal),
    refetchInterval: 4000,
    refetchOnMount: "always",
    gcTime: 0,
    staleTime: 0,
  });
  const [edits, setEdits] = useState<(DraftText & { version: number }) | null>(null);
  const [editors, setEditors] = useState<{ ids: string[]; version: number } | null>(null);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const commentId = useRef(crypto.randomUUID());
  const [replaceVersion, setReplaceVersion] = useState<number | null>(null);
  const dirty = !!edits || !!editors || !!comment.trim();
  useEffect(() => {
    onDirty(dirty);
  }, [dirty]);
  if (detail.error || !detail.data)
    return (
      <p role={detail.error ? "alert" : "status"}>
        {detail.error ? message(detail.error) : "Loading shared draft…"}{" "}
        {detail.error && <button onClick={() => detail.refetch()}>Retry</button>}
      </p>
    );
  const draft = detail.data.draft;
  const owner = draft.ownerId === me;
  const conflict = !!edits && edits.version !== draft.version;
  const editorsConflict = !!editors && editors.version !== draft.version;
  const mutate = async (operation: string, body: object, success: () => void) => {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await chatRequest<{ draft?: SharedDraft }>(
        path + "/" + encodeURIComponent(id) + "/" + operation,
        body,
      );
      await cache.cancelQueries({ queryKey: key, exact: true });
      if (result.draft) cache.setQueryData(key, { draft: result.draft });
      await cache.invalidateQueries({ queryKey: ["shared-drafts", userId], exact: true });
      success();
    } catch (err) {
      setError(message(err));
      await detail.refetch();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="sd-form">
      <div>
        <h2>{title(draft.subject)}</h2>
        <small>
          Owned by {owner ? "you" : displayName(members, draft.ownerId)} · Version {draft.version}
        </small>
      </div>
      <p>
        Staff draft text · Editors:{" "}
        {draft.editorIds.length
          ? draft.editorIds.map((v) => displayName(members, v)).join(", ")
          : "Owner only"}
      </p>
      <TextFields
        text={edits || draft}
        disabled={busy}
        onChange={(text) => setEdits({ ...text, version: edits?.version ?? draft.version })}
      />
      {conflict && (
        <div className="sd-conflict" role="alert">
          <strong>A teammate saved a new version. Your edits are still above.</strong>
          <p>Latest saved subject: {title(draft.subject)}</p>
          <pre>{draft.body}</pre>
          <div className="sd-actions">
            <button onClick={() => setEdits(null)}>Use teammate’s version</button>
            <button onClick={() => setEdits({ ...edits!, version: draft.version })}>
              Keep my text for editing
            </button>
          </div>
        </div>
      )}
      <div className="sd-actions">
        <button
          className="sd-primary"
          disabled={!edits || conflict || busy || !!editors}
          onClick={() =>
            edits &&
            mutate("save", edits, () => {
              setEdits(null);
              setNotice("Changes saved.");
            })
          }
        >
          Save changes
        </button>
        {owner && onCopy && (
          <button
            disabled={dirty || busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                const latest = await detail.refetch({ throwOnError: true });
                if (latest.data?.draft.version !== draft.version)
                  setNotice("This draft changed. Review the latest version before copying.");
                else if (latest.data) {
                  const text = { subject: latest.data.draft.subject, body: latest.data.draft.body };
                  if (needsCopyConfirmation?.(text) && replaceVersion !== draft.version)
                    setReplaceVersion(draft.version);
                  else onCopy(text);
                }
              } catch (err) {
                setError(message(err));
              } finally {
                setBusy(false);
              }
            }}
          >
            {replaceVersion === draft.version ? "Replace private text" : "Copy to private composer"}
          </button>
        )}
        {owner && onCopy && replaceVersion === draft.version && (
          <>
            <span role="status">
              Replace the subject and message currently in your private composer? Your recipients and
              attachments will be kept.
            </span>
            <button disabled={busy} onClick={() => setReplaceVersion(null)}>
              Keep private text
            </button>
          </>
        )}
        {owner && !onCopy && !dirty && (
          <Link className="sd-link" href={"/crm/mailboxes?sharedDraft=" + encodeURIComponent(id)}>
            Review in Mailboxes
          </Link>
        )}
        {owner && !editors && (
          <button
            disabled={busy || !!edits}
            onClick={() => setEditors({ ids: draft.editorIds, version: draft.version })}
          >
            Manage editors
          </button>
        )}
      </div>
      {owner && editors && (
        <>
          <People
            members={members.filter((m) => m.id !== me)}
            selected={editors.ids}
            change={(ids) => setEditors({ ...editors, ids })}
            disabled={busy}
          />
          {editorsConflict && (
            <p role="alert">This draft changed. Cancel to reload editor access before making changes.</p>
          )}
          <div className="sd-actions">
            <button
              disabled={busy || editorsConflict}
              onClick={() =>
                mutate("editors", { version: editors.version, editorIds: editors.ids }, () => {
                  setEditors(null);
                  setNotice("Editor access updated.");
                })
              }
            >
              Save editor access
            </button>
            <button disabled={busy} onClick={() => setEditors(null)}>
              Cancel
            </button>
          </div>
        </>
      )}
      <section aria-label="Draft comments" className="sd-comments">
        <h3>Comments</h3>
        {draft.comments.map((c) => (
          <article key={c.id}>
            <strong>{displayName(members, c.authorId)}</strong>
            <small>{new Date(c.createdAt).toLocaleString()}</small>
            <p>{c.body}</p>
          </article>
        ))}
        <label>
          Comment
          <textarea
            rows={2}
            maxLength={4000}
            disabled={busy}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              commentId.current = crypto.randomUUID();
            }}
          />
        </label>
        <button
          disabled={busy || !comment.trim()}
          onClick={() =>
            mutate("comment", { body: comment, clientId: commentId.current }, () => {
              setComment("");
              commentId.current = crypto.randomUUID();
              setNotice("Comment added.");
            })
          }
        >
          Add comment
        </button>
      </section>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      {owner && (
        <button
          className="sd-remove"
          disabled={busy || dirty}
          onClick={() => {
            if (window.confirm("Remove this shared draft and its comments for everyone with access?"))
              void mutate("remove", { version: draft.version }, onRemoved);
          }}
        >
          Remove shared draft
        </button>
      )}
    </div>
  );
}
