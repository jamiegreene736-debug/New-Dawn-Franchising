import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import "./shared-conversations.css";

type Entry = {
  id: string;
  subject: string;
  owner: string;
  viewers: string[];
  version: number;
};
type Index = { me: string; directory: string[]; conversations: Entry[] };
type Detail = Entry & {
  messages: {
    from: string;
    to: string;
    cc: string;
    date: string;
    body: string;
    subject: string;
  }[];
  activity: {
    subject: string;
    state: string;
    sendAt: string;
    lastOpen: string | null;
  }[];
  notes: { id: string; author: string; at: string; body: string }[];
};
type Target = { accountId: string; threadId: string };
async function request<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const r = await fetch("/api/crm/shared-conversations" + path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: JSON.stringify(body),
  });
  if (!r.ok)
    throw Error(
      (await r.json().catch(() => null))?.message ||
        "Shared conversations are unavailable.",
    );
  return r.json();
}

export function SharedConversationButton({
  userId,
  target,
}: {
  userId: string;
  target?: Target;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        {target ? "Share conversation" : "Shared conversations"}
      </button>
      {open && (
        <ConversationDialog
          userId={userId}
          target={target}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ConversationDialog({
  userId,
  target,
  onClose,
}: {
  userId: string;
  target?: Target;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cache = useQueryClient();
  const [id, setId] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const noteId = useRef(crypto.randomUUID());
  const key = ["shared-conversations", userId];
  const index = useQuery({
    queryKey: key,
    queryFn: () => request<Index>(""),
    staleTime: 0,
    refetchOnMount: "always",
    gcTime: 0,
  });
  const detail = useQuery({
    queryKey: [...key, id],
    enabled: !!id,
    queryFn: () => request<Detail>("/" + id),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    refetchInterval: 20000,
  });
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  useEffect(() => {
    setSelected(detail.data?.viewers || []);
  }, [id, detail.data?.version]);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  function navigate(next: string) {
    setId(next);
    setNotice("");
    setNote("");
    noteId.current = crypto.randomUUID();
  }
  const pick = (
    <fieldset>
      <legend>Teammates with access</legend>
      {index.data?.directory.map((s) => (
        <label key={s}>
          <input
            type="checkbox"
            checked={selected.includes(s)}
            onChange={(e) =>
              setSelected((current) =>
                e.target.checked
                  ? [...current, s]
                  : current.filter((id) => id !== s),
              )
            }
          />
          {s}
        </label>
      ))}
    </fieldset>
  );
  return (
    <dialog
      className="sc-dialog"
      ref={dialog}
      aria-label="Shared conversations"
      onCancel={onClose}
    >
      <header>
        <h2>
          {target && !id ? "Share this conversation" : "Shared conversations"}
        </h2>
        <button onClick={onClose} aria-label="Close shared conversations">
          Close
        </button>
      </header>
      {notice && <p role="status">{notice}</p>}
      {index.isError ? (
        <p role="alert">{index.error.message}</p>
      ) : !index.data ? (
        <p>Loading…</p>
      ) : id ? (
        <>
          {!target && (
            <button onClick={() => navigate("")}>Back to conversations</button>
          )}
          {detail.isError ? (
            <p role="alert">{detail.error.message}</p>
          ) : !detail.data ? (
            <p>Loading conversation…</p>
          ) : (
            <>
              <h3>{detail.data.subject || "(No subject)"}</h3>
              <p>Shared by {detail.data.owner}</p>
              {detail.data.messages.map((m, i) => (
                <article key={i}>
                  <strong>{m.from}</strong>
                  <time>{new Date(m.date).toLocaleString()}</time>
                  <p>
                    To {m.to}
                    {m.cc && " · Cc " + m.cc}
                  </p>
                  <div className="sc-body">{m.body}</div>
                </article>
              ))}
              {detail.data.activity.length > 0 && (
                <>
                  <h3>Send activity</h3>
                  {detail.data.activity.map((a, i) => (
                    <p key={i}>
                      {a.subject} ·{" "}
                      {a.state === "pending"
                        ? "Reply scheduled for " +
                          new Date(a.sendAt).toLocaleString()
                        : "Email image loaded " +
                          new Date(a.lastOpen!).toLocaleString() +
                          " (may include proxy loads)"}
                    </p>
                  ))}
                </>
              )}
              <h3>Internal notes</h3>
              {detail.data.notes.map((n) => (
                <article key={n.id}>
                  <strong>{n.author}</strong>
                  <div className="sc-body">{n.body}</div>
                </article>
              ))}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void run(async () => {
                    await request("/" + id + "/notes", "POST", {
                      body: note,
                      clientId: noteId.current,
                    });
                    setNote("");
                    noteId.current = crypto.randomUUID();
                    await detail.refetch();
                  });
                }}
              >
                <label>
                  Note for teammates
                  <textarea
                    value={note}
                    maxLength={8000}
                    onChange={(e) => {
                      setNote(e.target.value);
                      noteId.current = crypto.randomUUID();
                    }}
                  />
                </label>
                <button disabled={busy || !note.trim()}>
                  Post internal note
                </button>
              </form>
              {index.data.me === detail.data.owner && (
                <>
                  {pick}
                  <button
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await request("/" + id, "PATCH", {
                          version: detail.data!.version,
                          viewers: selected,
                        });
                        await detail.refetch();
                        await index.refetch();
                        setNotice("Access updated.");
                      })
                    }
                  >
                    Save access
                  </button>
                </>
              )}
            </>
          )}
        </>
      ) : target ? (
        <>
          <p>
            Selected teammates can read current and future replies until you
            remove their access. Drafts and attachments stay private.
          </p>
          {pick}
          <button
            disabled={busy || !selected.length}
            onClick={() =>
              void run(async () => {
                const result = await request<{
                  id: string;
                  existing?: boolean;
                }>("", "POST", { ...target, viewers: selected });
                navigate(result.id);
                await cache.invalidateQueries({ queryKey: key });
                if (result.existing)
                  setNotice(
                    "Already shared. Review and save any changes to access below.",
                  );
              })
            }
          >
            Share with selected teammates
          </button>
        </>
      ) : (
        <>
          {!index.data.conversations.length && (
            <p>No conversations have been shared with you yet.</p>
          )}
          {index.data.conversations.map((c) => (
            <button
              className="sc-entry"
              key={c.id}
              onClick={() => navigate(c.id)}
            >
              <strong>{c.subject || "(No subject)"}</strong>
              <small>{c.owner}</small>
            </button>
          ))}
        </>
      )}
    </dialog>
  );
}

export function RecentOpens({ userId }: { userId: string }) {
  const [open, setOpen] = useState(false);
  const data = useQuery({
    queryKey: ["recent-opens", userId],
    enabled: open,
    gcTime: 0,
    queryFn: async () => {
      const r = await fetch("/api/crm/inbox/recent-opens", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!r.ok) throw Error("Could not load recent opens.");
      return (await r.json()).items as {
        subject: string;
        lastOpen: string;
        loads: number;
      }[];
    },
  });
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        Recent opens
      </button>
      {open && (
        <section aria-label="Recent opens">
          <p>
            Tracking image loads on your sent mail can include email proxies.
          </p>
          {data.isError ? (
            <p role="alert">{data.error.message}</p>
          ) : !data.data ? (
            <p>Loading…</p>
          ) : !data.data.length ? (
            <p>No recent opens.</p>
          ) : (
            data.data.map((r, i) => (
              <p key={i}>
                {r.subject || "(No subject)"} ·{" "}
                {new Date(r.lastOpen).toLocaleString()} · {r.loads} loads
              </p>
            ))
          )}
        </section>
      )}
    </div>
  );
}
