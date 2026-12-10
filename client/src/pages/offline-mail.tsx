import { useEffect, useRef, useState } from "react";
import {
  clearPrivateMail,
  lockPrivateMail,
  rememberVerifiedStaff,
  offlineDraft,
  offlineMail,
  mailboxThreadKey,
  onOtherStaffSession,
  queueOfflineMove,
  queueOfflineSend,
  storedMailboxEditor,
  storeMailboxEditor,
  saveOfflineDraft,
  type RecentThread,
} from "@/lib/offline-mail";
import { OfflineCompose, OfflineSendQueue } from "./offline-send";
import {readOfflineThreads,readOfflineFile} from "@/lib/offline-vault";
import "./offline-mail.css";

export default function OfflineMail() {
  const [cache, setCache] = useState(offlineMail);
  const [selected, setSelected] = useState(() => {
    const params = new URLSearchParams(location.search);
    return (
      params.get("lead") ||
      (params.get("thread") && params.get("account") && mailboxThreadKey(params.get("account")!, params.get("thread")!)) ||
      cache?.threads[0]?.key ||
      ""
    );
  });
  const [archive,setArchive]=useState<{epoch:string;threads:RecentThread[]}|null>(null);
  useEffect(()=>{
    let active=true;
    if(cache) void readOfflineThreads(cache.email).then(threads=>{
      if(active && offlineMail()?.epoch===cache.epoch)setArchive({epoch:cache.epoch,threads});
    }).catch(()=>{});
    return ()=>{active=false;};
  },[cache?.epoch, cache?.email]);
  const threads=new Map<string,RecentThread>();
  for(const item of cache?.threads ?? [])threads.set(item.key,item);
  if(cache && archive?.epoch===cache.epoch)for(const item of archive.threads)
    if(!threads.has(item.key) || !item.preview)threads.set(item.key,item);
  const [search, setSearch] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const query = search.trim().toLocaleLowerCase();
  const recent = Array.from(threads.values()).filter(item => !query ||
    [item.name, item.email, item.subject].some(value => value.toLocaleLowerCase().includes(query)) ||
    item.events.some(event => [event.author, event.body].some(value => value.toLocaleLowerCase().includes(query))));
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)))) return;
      if (searchInput.current) { event.preventDefault(); searchInput.current.focus(); }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const [connection, setConnection] = useState("");
  const thread =
    recent.find((item) => item.key === selected) ?? recent[0];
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
        lockPrivateMail();
        location.replace("/login?portal=staff");
        return;
      }
      if (!res.ok) throw new Error();
      const session = await res.json();
      if (session.role === "admin" && typeof session.email === "string") rememberVerifiedStaff(session.email);
      else clearPrivateMail();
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
          <OfflineSendQueue email={cache.email} />
          <OfflineCompose email={cache.email} />
          {threads.size > 0 && <input
            ref={searchInput} className="of-search" type="search" aria-label="Search offline mail"
            placeholder="Search offline mail" value={search} onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === "Escape") { setSearch(""); searchInput.current?.blur(); } }}
          />}
          {recent.length ? (
            <div className="of-panes">
              <nav aria-label="Recent conversations">
                {recent.map((item) => (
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
            <p>{query ? "No matching offline conversations." : "Conversations saved while online will appear here."}</p>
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
  const [schedule,setSchedule] = useState("");
  const editor = storedMailboxEditor<{format?:unknown[];draftId?: string; cc?: string; bcc?: string; forwardId?: string; to?: string; replyId?: string}>(email,thread.key);
  const needsOnline = !!(editor?.format?.length || thread.mailbox?.hasDraft || editor?.draftId || editor?.forwardId || editor?.cc || editor?.bcc ||
    (editor?.to && editor.to.toLowerCase() !== thread.email.toLowerCase()) ||
    (editor?.replyId && editor.replyId !== thread.replyId));
  function queueReply() {
    const mail = thread.mailbox, sendAt = schedule ? new Date(schedule) : undefined;
    if (sendAt && !(sendAt.getTime() > Date.now())) { setNotice("Choose a future delivery time."); return; }
    if (!mail || needsOnline || !queueOfflineSend(email, {
      accountId: mail.accountId, accountEmail: mail.accountEmail, threadId: mail.threadId, replyId: mail.messageId,
      to: thread.email, subject: /^re:/i.test(thread.subject) ? thread.subject : "Re: " + thread.subject,
      body, sendAt: sendAt?.toISOString(),
    })) { setNotice("Could not queue this reply. Review it when connected."); return; }
    storeMailboxEditor(email, thread.key, null);
    setBody(""); setSchedule(""); setNotice("Queued in this tab."); updated();
  }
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
      {thread.preview && <p>Cached mailbox preview. Open the full conversation when connected.</p>}
      {!thread.preview && thread.latestInboundId && (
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
          {event.files?.map(f=><CachedAttachment key={f.key} email={email} file={f}/>)}
        </section>
      ))}
      {!thread.preview && !thread.blocked && thread.email && (
        <label className="of-draft">
          Email draft
          <textarea
            value={body}
            readOnly={!!editor?.format?.length}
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
      {!thread.preview && thread.mailbox && !thread.blocked && thread.email && (
        needsOnline ? <p>{editor?.format?.length ? "Formatting is saved in this tab. Reconnect to edit or send this formatted draft." : "Review this existing draft in your online mailbox before sending."}</p> :
        <div className="of-triage">
          <span>Reply to {thread.email}</span>
          <label>Send later<input type="datetime-local" value={schedule} onChange={e => setSchedule(e.target.value)} /></label>
          <button type="button" disabled={!body.trim()} onClick={queueReply}>Queue reply</button>
        </div>
      )}
      <p role="status">{notice}</p>
    </article>
  );
}

function CachedAttachment({email,file}:{email:string;file:{key:string;name:string}}) {
  const [url,setUrl]=useState("");
  useEffect(()=>{
    let active=true,objectUrl="";
    void readOfflineFile(email,file.key).then(blob=>{
      if(active && blob && offlineMail()?.email===email){objectUrl=URL.createObjectURL(blob);setUrl(objectUrl);}
    }).catch(()=>{});
    return ()=>{active=false;if(objectUrl)URL.revokeObjectURL(objectUrl);};
  },[email,file.key]);
  return url ? <a href={url} download={file.name}>{file.name}</a> : <small>{file.name} · available online</small>;
}
