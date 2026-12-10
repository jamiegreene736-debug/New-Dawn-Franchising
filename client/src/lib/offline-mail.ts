import type { MailMessage, StaffAccount } from "@shared/staff-mailboxes";
import type { Conversation, InboxFolder } from "@shared/lead-inbox";

const cacheKey = "new-dawn:offline-mail:v1";
const epochKey = "new-dawn:staff-session-generation";
const draftPrefix = "new-dawn:mail-draft:";
export const privateSessionChanged = "new-dawn-private-session-changed";
const lifetime = 8 * 60 * 60 * 1000;
export type RecentThread = {
  mailbox?: {
    accountId: string;
    threadId: string;
    messageId: string;
    accountEmail: string;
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
type Cache = {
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
export function clearPrivateMail() {
  try {
    sessionStorage.removeItem(cacheKey);
    for (const key of Object.keys(sessionStorage))
      if (key.startsWith(draftPrefix)) sessionStorage.removeItem(key);
  } catch {
    /* Private storage may be unavailable. */
  }
  window.dispatchEvent(new Event(privateSessionChanged));
}
export function rotateStaffSession() {
  try {
    localStorage.setItem(epochKey, crypto.randomUUID());
  } catch {
    /* Storage blocked. */
  }
  clearPrivateMail();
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
    if (
      current.epoch !== localStorage.getItem(epochKey) ||
      Date.now() - current.verifiedAt > lifetime
    ) {
      clearPrivateMail();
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
export function rememberMailboxThread(
  owner: string,
  account: StaffAccount,
  threadId: string,
  messages: MailMessage[],
  folder: InboxFolder = "inbox",
) {
  const cache = offlineMail();
  const last = messages[messages.length - 1];
  if (cache?.email !== normalized(owner) || !last) return;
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
    },
    events: messages
      .slice(-6)
      .map((m) => ({
        id: m.id,
        author: m.from,
        at: m.date,
        subject: m.subject,
        body: m.body.slice(0, 6000),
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
    sessionStorage.setItem(key, JSON.stringify({ ...draft, body }));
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
    clearPrivateMail();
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
      clearPrivateMail();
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
