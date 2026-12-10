import { forgetExtendedOffline, extendedOfflineEnabled, saveOfflineThreads, removeOfflineThread, fileKey } from "./offline-vault";
import { isStaffRecoveryMail } from "../../../shared/staff-recovery-mail";
import type { MailMessage, StaffAccount } from "@shared/staff-mailboxes";
import type { Conversation, InboxFolder } from "@shared/lead-inbox";

const cacheKey = "new-dawn:offline-mail:v1";
const epochKey = "new-dawn:staff-session-generation";
const draftPrefix = "new-dawn:mail-draft:";
export const privateSessionChanged = "new-dawn-private-session-changed";
const lifetime = 8 * 60 * 60 * 1000;
export type RecentThread = {
  preview?: boolean;
  mailbox?: {
    accountId: string;
    threadId: string;
    messageId: string;
    accountEmail: string;
    hasDraft?: boolean;
  };
  key: string;
  name: string;
  email: string;
  subject: string;
  blocked: boolean;
  folder: InboxFolder;
  latestInboundId: string | null;
  replyId: string | null;
  events: {
    id: string;
    files?: {key:string;name:string}[];
    author: string;
    subject: string;
    at: string;
    body: string;
  }[];
};
export type OfflineMove = {
  mailbox?: RecentThread["mailbox"];
  id: string;
  key: string;
  folder: InboxFolder;
  latestInboundId: string;
  snoozedUntil?: string;
};
export type OfflineSend = {
  requestId: string; accountId: string; accountEmail: string; to: string; subject: string; body: string;
  cc?: string; bcc?: string; attachments?: {name:string;data:string}[];
  sendAt?: string; threadId?: string; replyId?: string; state: "waiting" | "checking" | "review"; reason?: string;
};
export type OfflineMailbox = { id: string; email: string };
type Cache = {
  locked?: boolean;
  accounts?: OfflineMailbox[];
  sends?: OfflineSend[];
  email: string;
  epoch: string;
  verifiedAt: number;
  threads: RecentThread[];
  moves: OfflineMove[];
};
const normalized = (s: string) => s.trim().toLowerCase();
const raw = (): Cache | null => {
  try {
    return JSON.parse(sessionStorage.getItem(cacheKey) || "null");
  } catch {
    return null;
  }
};
function write(cache: Cache) {
  try {
    sessionStorage.setItem(cacheKey, JSON.stringify(cache));
    return true;
  } catch {
    return false;
  }
}
function removePrivateStorage() {
  forgetExtendedOffline();
  sessionStorage.removeItem(cacheKey);
  for (const key of Object.keys(sessionStorage))
    if (key.startsWith(draftPrefix)) sessionStorage.removeItem(key);
}
export function clearPrivateMail() {
  try { removePrivateStorage(); } catch { /* Private storage may be unavailable. */ }
  window.dispatchEvent(new Event(privateSessionChanged));
}
export function lockPrivateMail() {
  const previous = raw();
  if (previous?.locked) return;
  try {
    removePrivateStorage();
    // Keep only explicitly queued requests. The offline reader and all replay
    // paths remain locked until the server verifies this exact staff identity.
    if (previous?.sends?.length && previous.epoch === localStorage.getItem(epochKey))
      write({ email: previous.email, epoch: previous.epoch, verifiedAt: 0, locked: true,
        threads: [], moves: [], sends: previous.sends });
  } catch { /* Private storage may be unavailable. */ }
  window.dispatchEvent(new Event(privateSessionChanged));
}
export function rotateStaffSession(reauthenticatedEmail?: string) {
  try {
    const previous = raw();
    const epoch = crypto.randomUUID();
    const carry = previous?.locked && previous.epoch === localStorage.getItem(epochKey)
      && reauthenticatedEmail && normalized(reauthenticatedEmail) === previous.email;
    localStorage.setItem(epochKey, epoch);
    removePrivateStorage();
    // Successful same-account login alone does not unlock the queue. /auth/me must confirm the account.
    if (carry) write({...previous, epoch});
  } catch { clearPrivateMail(); return; }
  window.dispatchEvent(new Event(privateSessionChanged));
}
export function onOtherStaffSession(callback: () => void) {
  const changed = (e: StorageEvent) => {
    if (e.key === epochKey || e.key === null) {
      clearPrivateMail();
      callback();
    }
  };
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}
export function offlineMail(): Cache | null {
  const current = raw();
  if (!current) return null;
  try {
    if (current.epoch !== localStorage.getItem(epochKey)) {
      clearPrivateMail();
      return null;
    }
    if (current.locked) return null;
    if (Date.now() - current.verifiedAt > (extendedOfflineEnabled(current.email) ? 30 * 86400000 : lifetime)) {
      lockPrivateMail();
      return null;
    }
  } catch {
    return null;
  }
  return current;
}
export function rememberVerifiedStaff(email: string) {
  if (!email) return;
  try {
    let epoch = localStorage.getItem(epochKey);
    if (!epoch) {
      epoch = crypto.randomUUID();
      localStorage.setItem(epochKey, epoch);
    }
    const previous = offlineMail();
    if (previous?.email === normalized(email)) {
      write({ ...previous, verifiedAt: Date.now() });
      return;
    }
    const locked = raw();
    if (locked?.locked && locked.email === normalized(email) && locked.epoch === epoch) {
      write({...locked, locked: false, verifiedAt: Date.now()});
      return;
    }
    clearPrivateMail();
    write({
      email: normalized(email),
      epoch,
      verifiedAt: Date.now(),
      threads: [],
      moves: [],
    });
  } catch {
    /* Online mail still works when private storage is disabled. */
  }
}
export function rememberOpenedThread(email: string, conv: Conversation) {
  const cache = offlineMail();
  if (cache?.email !== normalized(email)) return;
  const { lead } = conv;
  const recent = conv.events.slice(-6);
  const reply = conv.events
    .slice()
    .reverse()
    .find(
      (event) =>
        !event.outgoing &&
        (event.id.startsWith("inst:") ||
          event.id.startsWith("mail:") ||
          (event.id.startsWith("activity:") && event.source === "Email")),
    );
  const thread: RecentThread = {
    key: lead.key,
    name: lead.name,
    email: lead.email,
    subject: lead.subject,
    blocked: conv.blocked,
    folder: lead.folder ?? "inbox",
    latestInboundId: lead.latestInboundId ?? null,
    replyId: reply?.id ?? null,
    events: recent.map((event) => ({
      id: event.id,
      author: event.outgoing ? event.sender : event.name || event.email,
      at: event.at,
      subject: event.subject,
      body: event.body.slice(0, 6000),
    })),
  };
  write({
    ...cache,
    threads: [
      thread,
      ...cache.threads.filter((item) => item.key !== thread.key),
    ].slice(0, 10),
  });
}
export const mailboxThreadKey = (accountId: string, threadId: string) =>
  "mailbox:" + JSON.stringify([accountId, threadId]);
function mailboxThread(
  account: StaffAccount,
  threadId: string,
  messages: MailMessage[],
  folder: InboxFolder = "inbox",
) {
  const visible = messages.filter(message => !message.trashed && !isStaffRecoveryMail(message.subject, message.body));
  const last = visible.at(-1);
  if (!last) return;
  const sender = (last.from.match(/<([^>]+)>/)?.[1] || last.from).trim();
  const to =
    sender.toLowerCase() === account.email.toLowerCase()
      ? last.to
      : last.replyTo || last.from;
  const recipient = (to.match(/<([^>]+)>/)?.[1] || to).trim();
  const thread: RecentThread = {
    key: mailboxThreadKey(account.id, threadId),
    name: to,
    subject: last.subject,
    email: recipient,
    blocked: false,
    folder,
    latestInboundId: last.id,
    replyId: last.id,
    mailbox: {
      accountId: account.id,
      accountEmail: account.email,
      threadId,
      messageId: last.id,
      hasDraft: visible.some(m => m.isDraft || m.draftId),
    },
    events: visible
      .slice(-30)
      .map((m) => ({
        id: m.id,
        author: m.from,
        at: m.date,
        subject: m.subject,
        body: m.body.slice(0, 32000),
        files: m.attachments?.map(f=>({key:fileKey(account.id,m.id,f.id),name:f.name})),
      })),
  };
  return thread;
}
export async function rememberMailboxPage(owner:string,account:StaffAccount,messages:MailMessage[],folder:InboxFolder) {
  if(offlineMail()?.email!==normalized(owner) || !extendedOfflineEnabled(owner)) return;
  const cutoff=Date.now()-30*86400000;
  const threads=messages.filter(m=>Date.parse(m.date)>=cutoff && !m.trashed).flatMap(m=>{
    const thread=mailboxThread(account,m.threadId,[m],folder);
    return thread ? [{...thread,preview:true,events:thread.events.map(e=>({...e,body:e.body.slice(0,2000)}))}] : [];
  });
  await saveOfflineThreads(owner,threads,true).catch(()=>{});
}
// Background reads belong in the encrypted vault, not the ten most recently opened threads.
export async function cacheMailboxConversation(owner: string, account: StaffAccount, threadId: string, messages: MailMessage[], folder: InboxFolder) {
  if (offlineMail()?.email !== normalized(owner) || !extendedOfflineEnabled(owner)) return;
  const thread = mailboxThread(account, threadId, messages, folder);
  if (thread) await saveOfflineThreads(owner, [thread], false);
}
export function rememberMailboxThread(owner:string,account:StaffAccount,threadId:string,messages:MailMessage[],folder:InboxFolder="inbox") {
  const cache=offlineMail();if(cache?.email!==normalized(owner))return;
  const thread=mailboxThread(account,threadId,messages,folder);
  if(!thread) {
    write({...cache, threads:cache.threads.filter(t=>t.key!==mailboxThreadKey(account.id,threadId))});
    // A removed conversation must also disappear from older cached pages.
    if(extendedOfflineEnabled(owner))void removeOfflineThread(owner,mailboxThreadKey(account.id,threadId)).catch(()=>{});
    return;
  }
  if(extendedOfflineEnabled(owner)) void saveOfflineThreads(owner,[thread],false).catch(()=>{});
  write({
    ...cache,
    threads: [
      {...thread,events:thread.events.slice(-6).map(e=>({...e,body:e.body.slice(0,6000)}))},
      ...cache.threads.filter((item) => item.key !== thread.key),
    ].slice(0, 10),
  });
}
export function storedMailboxEditor<T>(
  user: string,
  key: string,
): T | undefined {
  if (offlineMail()?.email !== normalized(user)) return;
  try {
    return (
      JSON.parse(
        sessionStorage.getItem(draftPrefix + JSON.stringify([user, key])) ||
          "null",
      ) ?? undefined
    );
  } catch {
    return;
  }
}
export function storeMailboxEditor(
  user: string,
  key: string,
  editor: unknown | null,
) {
  if (offlineMail()?.email !== normalized(user)) return false;
  try {
    const name = draftPrefix + JSON.stringify([user, key]);
    if (editor === null) sessionStorage.removeItem(name);
    else sessionStorage.setItem(name, JSON.stringify(editor));
    return true;
  } catch {
    return false;
  }
}
export function queueOfflineMove(
  email: string,
  thread: RecentThread,
  folder: InboxFolder,
  snoozedUntil?: string,
) {
  const cache = offlineMail();
  if (cache?.email !== normalized(email) || !thread.latestInboundId)
    return false;
  const moves = cache.moves.filter((move) => move.key !== thread.key);
  if (moves.length >= 50) return false;
  return write({
    ...cache,
    moves: [
      ...moves,
      {
        id: crypto.randomUUID(),
        key: thread.key,
        latestInboundId: thread.latestInboundId,
        mailbox: thread.mailbox,
        folder,
        snoozedUntil,
      },
    ],
  });
}
export function offlineDraft(email: string, thread: RecentThread) {
  if (offlineMail()?.email !== normalized(email)) return "";
  try {
    return (
      JSON.parse(
        sessionStorage.getItem(
          draftPrefix + JSON.stringify([email, thread.key]),
        ) ?? "null",
      )?.body || ""
    );
  } catch {
    return "";
  }
}
export function saveOfflineDraft(
  email: string,
  thread: RecentThread,
  body: string,
) {
  if (offlineMail()?.email !== normalized(email)) return false;
  const key = draftPrefix + JSON.stringify([email, thread.key]);
  try {
    const previous = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if(previous?.format?.length)return false;
    const draft =
      previous ??
      (thread.mailbox
        ? {
            to: thread.email,
            subject: /^re:/i.test(thread.subject)
              ? thread.subject
              : "Re: " + thread.subject,
            replyId: thread.mailbox.messageId,
            cc: "",
            bcc: "",
          }
        : {
            id: crypto.randomUUID(),
            chosen: thread.replyId,
            mode: thread.replyId ? "reply" : "new",
            to: thread.email,
            subject:
              thread.replyId && !/^re:/i.test(thread.subject)
                ? "Re: " + thread.subject
                : thread.subject,
            attachments: [],
            cc: "",
            bcc: "",
            sendAt: "",
            remindAt: "",
            templateLabel: "",
          });
    sessionStorage.setItem(key, JSON.stringify({ ...draft, body, ...(draft.preserveBody && draft.body!==body && {preserveBody:false}) }));
    return true;
  } catch {
    return false;
  }
}
let replaying: Promise<{ applied: number; skipped: number }> | null = null;
export function replayOfflineMoves(email: string) {
  if (replaying) return replaying;
  replaying = performReplay(email).finally(() => {
    replaying = null;
  });
  return replaying;
}
async function performReplay(email: string) {
  const result = { applied: 0, skipped: 0 };
  const cache = offlineMail();
  if (cache?.email !== normalized(email) || !cache.moves.length) return result;
  const me = await fetch("/api/auth/me", {
    cache: "no-store",
    credentials: "same-origin",
  });
  if (me.status === 401 || me.status === 403) {
    lockPrivateMail();
    return result;
  }
  if (!me.ok) throw new Error("Couldn’t verify your session.");
  const verified = await me.json();
  if (
    verified.role !== "admin" ||
    typeof verified.email !== "string" ||
    normalized(verified.email) !== cache.email
  ) {
    clearPrivateMail();
    return result;
  }
  for (const move of cache.moves) {
    const current = offlineMail();
    if (
      current?.email !== cache.email ||
      !current.moves.some((m) => m.id === move.id)
    )
      continue;
    const { id, mailbox, ...rest } = move;
    const path = mailbox
      ? "/api/crm/mailboxes/" +
        encodeURIComponent(mailbox.accountId) +
        "/triage"
      : "/api/crm/inbox/triage";
    const payload = mailbox
      ? {
          threadId: mailbox.threadId,
          latestMessageId: mailbox.messageId,
          folder: rest.folder,
          wakeAt: rest.snoozedUntil,
        }
      : rest;
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, forAccount: cache.email }),
    });
    if (response.status === 401 || response.status === 403) {
      lockPrivateMail();
      break;
    }
    if (!response.ok && ![400, 404, 409].includes(response.status))
      throw new Error("Couldn’t sync inbox changes.");
    if (response.ok) result.applied++;
    else result.skipped++;
    const updated = offlineMail();
    if (updated?.email === cache.email)
      write({ ...updated, moves: updated.moves.filter((m) => m.id !== id) });
  }
  return result;
}

export const offlineSendsChanged = "new-dawn-offline-sends-changed";
export function rememberMailboxList(owner: string, accounts: StaffAccount[]) {
  const cache = offlineMail();
  if(cache?.email !== normalized(owner)) return;
  const ids=new Set(accounts.map(a=>a.id));
  if(cache.accounts?.some(a=>!ids.has(a.id))) forgetExtendedOffline();
  write({...cache,accounts:accounts.map(({id,email})=>({id,email})),threads:cache.threads.filter(t=>!t.mailbox || ids.has(t.mailbox.accountId))});
}
export function offlineMailboxes() {
  const cache = offlineMail();
  return cache?.accounts ?? Array.from(new Map((cache?.threads ?? []).flatMap(t => t.mailbox ?
    [[t.mailbox.accountId, {id:t.mailbox.accountId,email:t.mailbox.accountEmail}] as const] : [])).values());
}
function changeSends(email: string, epoch: string, change: (sends: OfflineSend[]) => OfflineSend[]) {
  const cache = offlineMail();
  if (!cache || cache.email !== normalized(email) || cache.epoch !== epoch) return false;
  const saved = write({...cache, sends: change(cache.sends ?? [])});
  if (saved) window.dispatchEvent(new Event(offlineSendsChanged));
  return saved;
}
export const splitOfflineAddresses = (value:string) => value.trim() ? value.split(",").map(v=>v.trim()) : [];
export function queueOfflineSend(email: string, input: Omit<OfflineSend, "requestId" | "state" | "reason">) {
  const cache = offlineMail();
  const recipients=[...splitOfflineAddresses(input.to),...splitOfflineAddresses(input.cc || ""),...splitOfflineAddresses(input.bcc || "")];
  if (cache?.email !== normalized(email) || (cache.sends?.length ?? 0) >= 25 ||
    !offlineMailboxes().some(a => a.id === input.accountId && a.email === input.accountEmail) ||
    !input.body.trim() || input.body.length > 50000 || !recipients.length || recipients.length>100 || recipients.some(v=>v.length>320 || !/^[^\s@,<>]+@[^\s@,<>]+\.[^\s@,<>]+$/.test(v)) ||
    (input.attachments?.length ?? 0)>5 || (input.attachments || []).reduce((sum,f)=>sum+f.data.length,0)>700000 ||
    (input.sendAt && !(Date.parse(input.sendAt) > Date.now()))) return false;
  return changeSends(email, cache.epoch, sends => [...sends, {...input, requestId: crypto.randomUUID(), state:"waiting"}]);
}
export function discardOfflineSend(email: string, id: string) {
  const cache = offlineMail();
  if (!cache || cache.email !== normalized(email) || !cache.sends?.some(s => s.requestId === id && s.state !== "checking")) return false;
  return changeSends(email, cache.epoch, sends => sends.filter(s => s.requestId !== id));
}
let replaySends: Promise<{queued:number; review:number; waiting:number}> | null = null;
export function replayOfflineSends(email: string) {
  replaySends ??= replaySendsForOwner(email).finally(() => { replaySends = null; });
  return replaySends;
}
async function replaySendsForOwner(email: string) {
  const result = {queued:0, review:0, waiting:0};
  const cache = offlineMail();
  const list = cache?.sends?.filter(s => s.state !== "review");
  if (!cache || cache.email !== normalized(email) || !list?.length) return result;
  const stillCurrent = () => {
    const current = offlineMail();
    return current?.email === cache.email && current.epoch === cache.epoch;
  };
  const auth = await fetch("/api/auth/me", {cache:"no-store", credentials:"same-origin"});
  if (!stillCurrent()) return result;
  if (auth.status === 401 || auth.status === 403) { lockPrivateMail(); return result; }
  if (!auth.ok) throw new Error("Waiting to verify your session.");
  const identity = await auth.json();
  if (!stillCurrent()) return result;
  if (identity.role !== "admin" || String(identity.email).trim().toLowerCase() !== cache.email) {
    clearPrivateMail(); return result;
  }
  for (const item of list) {
    const current = offlineMail();
    if (current?.email !== cache.email || current.epoch !== cache.epoch ||
      !current.sends?.some(s => s.requestId === item.requestId && s.state !== "review")) continue;
    const patch = (state: OfflineSend["state"], reason?: string) => changeSends(cache.email,cache.epoch,sends =>
      sends.map(s => s.requestId === item.requestId ? {...s,state,reason} : s));
    if (item.state === "waiting" && item.sendAt && Date.parse(item.sendAt) <= Date.now()) {
      patch("review", "The scheduled time passed. Review and queue it for a new time.");
      result.review++;
      continue;
    }
    // Commit uncertainty before crossing the network so a reload always reuses this request ID.
    if (!patch("checking")) continue;
    const {accountId,state,reason,...data} = item;
    try {
      const response = await fetch("/api/crm/mailboxes/" + encodeURIComponent(accountId) + "/offline-send", {
        cache:"no-store", credentials:"same-origin", method:"POST", headers:{"Content-Type":"application/json"},
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({...data,forAccount:cache.email}),
      });
      if (!stillCurrent()) break;
      if (response.status === 401) { lockPrivateMail(); break; }
      if (response.ok) {
        const receipt = await response.json();
        if (receipt.id !== item.requestId) throw new Error("Unconfirmed outbox receipt");
        changeSends(cache.email,cache.epoch,sends => sends.filter(s => s.requestId !== item.requestId));
        result.queued++;
      } else if ([400,403,404,409,413].includes(response.status)) {
        const details = await response.json().catch(() => ({}));
        if (!stillCurrent()) break;
        if (details.code === "offline_owner_changed") { clearPrivateMail(); break; }
        patch("review", details.message || "Open your mailbox and review this email.");
        result.review++;
      } else {
        result.waiting++;
      }
    } catch {
      // The server may have accepted this item. Retry its original ID; other emails can still proceed.
      result.waiting++;
    }
  }
  return result;
}
