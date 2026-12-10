import { useEffect, useState } from "react";
import { discardOfflineSend, offlineMail, offlineMailboxes, offlineSendsChanged, queueOfflineSend,
  storedMailboxEditor, storeMailboxEditor, type OfflineSend } from "@/lib/offline-mail";

export function OfflineSendQueue({email}: {email: string}) {
  const items = () => {
    const cache = offlineMail();
    return cache?.email === email ? cache.sends || [] : [];
  };
  const [sends,setSends] = useState<OfflineSend[]>(items);
  useEffect(() => {
    const refresh = () => setSends(items());
    refresh();
    window.addEventListener(offlineSendsChanged, refresh);
    return () => window.removeEventListener(offlineSendsChanged, refresh);
  }, [email]);
  if (!sends.length) return null;
  return <section className="of-send-queue" aria-label="Offline send queue">
    <h2>Offline send queue</h2>
    <p>Keep this tab open until Outbox confirms the email. Offline data expires eight hours after the last successful session check.</p>
    {sends.map(item => <article key={item.requestId}>
      <strong>{item.subject || "(No subject)"}</strong>
      <div>From {item.accountEmail} to {item.to}</div>
      <p>{item.reason || (item.state === "checking" ? "Awaiting outbox confirmation." :
        item.sendAt ? "Queued for " + new Date(item.sendAt).toLocaleString() : "Waiting for reconnect.")}</p>
      <details><summary>View email</summary><p className="of-message-text">{item.body}</p></details>
      {item.state !== "checking" && <button type="button" onClick={() => discardOfflineSend(email,item.requestId)}>
        {item.state === "review" ? "Dismiss reviewed email" : "Cancel queued email"}
      </button>}
    </article>)}
  </section>;
}

const newKey = "offline:new-message";
type LocalDraft = {accountId:string;to:string;subject:string;body:string;time:string};
export function OfflineCompose({email}: {email:string}) {
  const accounts = offlineMailboxes();
  const blank = (): LocalDraft => ({accountId: accounts[0]?.id ?? "", to:"", subject:"", body:"", time:""});
  const [open,setOpen] = useState(false);
  const [draft,setDraft] = useState(() => storedMailboxEditor<LocalDraft>(email, newKey) ?? blank());
  const [notice,setNotice] = useState("");
  function edit(field: keyof LocalDraft, value: string) {
    const next = {...draft,[field]:value};
    setDraft(next);
    if (!storeMailboxEditor(email,newKey,next)) setNotice("Draft could not be saved in this tab.");
  }
  if (!accounts.length) return null;
  return <section className="of-compose">
    <button type="button" aria-expanded={open} onClick={() => {setOpen(!open);setNotice("");}}>Compose offline</button>
    {open && <form aria-label="Compose offline email" onSubmit={e => {
      e.preventDefault();
      const account = accounts.find(a => a.id === draft.accountId);
      const scheduled = draft.time ? new Date(draft.time) : undefined;
      if (scheduled && !(scheduled.getTime() > Date.now())) {setNotice("Choose a future delivery time.");return;}
      if (!account || !queueOfflineSend(email,{accountId:account.id,accountEmail:account.email,to:draft.to.trim(),
        subject:draft.subject,body:draft.body,sendAt:scheduled?.toISOString()})) {
        setNotice("Could not queue this email. Check the recipient and available space in this tab.");return;
      }
      storeMailboxEditor(email,newKey,null);
      setDraft(blank());setOpen(false);setNotice("Queued in this tab.");
    }}>
      <label>From<select value={draft.accountId} onChange={e=>edit("accountId", e.target.value)}>
        {accounts.map(a=><option key={a.id} value={a.id}>{a.email}</option>)}</select></label>
      <label>To<input type="email" required maxLength={320} value={draft.to} onChange={e=>edit("to",e.target.value)}/></label>
      <label>Subject<input maxLength={998} value={draft.subject} onChange={e=>edit("subject",e.target.value)}/></label>
      <label>Message<textarea rows={5} required maxLength={50000} value={draft.body} onChange={e=>edit("body",e.target.value)}/></label>
      <label>Send later<input type="datetime-local" value={draft.time} onChange={e=>edit("time",e.target.value)}/></label>
      <small>For attachments or additional recipients, use the online composer.</small>
      <button type="submit">Queue email</button>
    </form>}
    {notice && <p role="status">{notice}</p>}
  </section>;
}
