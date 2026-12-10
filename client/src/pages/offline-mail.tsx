import { useEffect, useState } from "react";
import {
  clearPrivateMail,
  offlineDraft,
  offlineMail,
  onOtherStaffSession,
  queueOfflineMove,
  saveOfflineDraft,
  type RecentThread,
} from "@/lib/offline-mail";
import "./offline-mail.css";

export default function OfflineMail() {
  const [cache, setCache] = useState(offlineMail);
  const [selected, setSelected] = useState(() => {
    const params = new URLSearchParams(location.search);
    return (
      params.get("lead") ||
      cache?.threads.find(
        (t) =>
          t.mailbox?.threadId === params.get("thread") &&
          t.mailbox?.accountId === params.get("account"),
      )?.key ||
      cache?.threads[0]?.key ||
      ""
    );
  });
  const [connection, setConnection] = useState("");
  const thread =
    cache?.threads.find((item) => item.key === selected) ?? cache?.threads[0];
  useEffect(() => {
    const check = () => setCache(offlineMail());
    const timer = window.setInterval(check, 60000);
    const unsubscribe = onOtherStaffSession(check);
    return () => {
      clearInterval(timer);
      unsubscribe();
    };
  }, []);
  function openThread(item: RecentThread) {
    setSelected(item.key);
    const url = item.mailbox
      ? "/crm/mailboxes?" +
        new URLSearchParams({
          account: item.mailbox.accountId,
          thread: item.mailbox.threadId,
        })
      : "/crm?" + new URLSearchParams({ lead: item.key });
    history.replaceState(history.state, "", url);
  }
  async function reconnect() {
    setConnection("Checking connection…");
    try {
      const res = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        clearPrivateMail();
        location.replace("/login?portal=staff");
        return;
      }
      if (!res.ok) throw new Error();
      const session = await res.json();
      if (
        session.role !== "admin" ||
        session.email?.toLowerCase() !== cache?.email
      )
        clearPrivateMail();
      location.reload();
    } catch {
      setConnection("Still offline. Try again when connected.");
    }
  }
  return (
    <main className="of-mail">
      <header>
        <div>
          <small>New Dawn Franchising</small>
          <h1>Offline inbox</h1>
        </div>
        <button onClick={reconnect}>Reconnect</button>
      </header>
      <p role="status">
        {connection ||
          (cache
            ? "Recent conversations are available in this tab. Changes sync after your session is verified."
            : "Open the workspace online to start an offline session.")}
      </p>
      {cache && (
        <>
          <div className="of-account">
            {cache.email}
            <button
              onClick={() => {
                clearPrivateMail();
                setCache(null);
              }}
            >
              Clear offline data
            </button>
          </div>
          {cache.threads.length ? (
            <div className="of-panes">
              <nav aria-label="Recent conversations">
                {cache.threads.map((item) => (
                  <button
                    key={item.key}
                    aria-current={thread?.key === item.key ? "page" : undefined}
                    onClick={() => openThread(item)}
                  >
                    <strong>{item.name || item.email}</strong>
                    <span>{item.subject || "Conversation"}</span>
                  </button>
                ))}
              </nav>
              {thread && (
                <OfflineThread
                  key={thread.key}
                  email={cache.email}
                  thread={thread}
                  updated={() => setCache(offlineMail())}
                  pending={
                    cache.moves.find((move) => move.key === thread.key)?.folder
                  }
                />
              )}
            </div>
          ) : (
            <p>Conversations you open online will appear here.</p>
          )}
        </>
      )}
    </main>
  );
}
function OfflineThread({
  email,
  thread,
  pending,
  updated,
}: {
  email: string;
  thread: RecentThread;
  pending?: string;
  updated: () => void;
}) {
  const [body, setBody] = useState<string>(() => offlineDraft(email, thread));
  const [notice, setNotice] = useState("");
  const [snooze, setSnooze] = useState("");
  function move(folder: "done" | "inbox" | "snoozed") {
    const date = snooze ? new Date(snooze) : null;
    if (
      folder === "snoozed" &&
      (!date ||
        !Number.isFinite(date.getTime()) ||
        date.getTime() <= Date.now())
    ) {
      setNotice("Choose a future snooze time.");
      return;
    }
    if (
      !queueOfflineMove(
        email,
        thread,
        folder,
        folder === "snoozed" ? date?.toISOString() : undefined,
      )
    ) {
      setNotice("Couldn’t queue this change in this tab.");
      return;
    }
    setNotice("Change queued for reconnect.");
    updated();
  }
  return (
    <article>
      <h2>{thread.subject || thread.name}</h2>
      <p>{thread.mailbox?.accountEmail || thread.email}</p>
      {thread.latestInboundId && (
        <div className="of-triage">
          <button
            onClick={() =>
              move((pending || thread.folder) === "inbox" ? "done" : "inbox")
            }
          >
            {(pending || thread.folder) === "inbox"
              ? "Mark done"
              : "Move to inbox"}
          </button>
          <label>
            Snooze until
            <input
              type="datetime-local"
              value={snooze}
              onChange={(e) => setSnooze(e.target.value)}
            />
          </label>
          <button disabled={!snooze} onClick={() => move("snoozed")}>
            Snooze
          </button>
          {pending && <small>Queued · {pending}</small>}
        </div>
      )}
      {thread.events.map((event) => (
        <section key={event.id}>
          <strong>{event.author || "New Dawn"}</strong>{" "}
          <time>{new Date(event.at).toLocaleString()}</time>
          <p>{event.body}</p>
        </section>
      ))}
      {!thread.blocked && thread.email && (
        <label className="of-draft">
          Email draft
          <textarea
            value={body}
            rows={5}
            maxLength={50000}
            onChange={(e) => {
              const value = e.target.value;
              setBody(value);
              setNotice(
                saveOfflineDraft(email, thread, value)
                  ? "Draft saved in this tab."
                  : "Draft couldn’t be saved. Copy it before leaving this page.",
              );
            }}
          />
        </label>
      )}
      <p role="status">{notice}</p>
    </article>
  );
}
