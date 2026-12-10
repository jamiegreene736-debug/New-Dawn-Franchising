import type { MailMessage, StaffAccount } from "../../../shared/staff-mailboxes";
import type { ProviderSplit } from "../../../shared/provider-splits";
import { isStaffRecoveryMail } from "../../../shared/staff-recovery-mail";
import { cacheMailboxConversation, offlineMail, rememberMailboxPage } from "./offline-mail";
import { fileKey, maxCachedFile, offlineVaultId, saveOfflineFile } from "./offline-vault";

type Page = { messages: MailMessage[]; next: string | null };
type Selection = {
  owner: string;
  account: StaffAccount;
  page: Page;
  folder: string;
  search: string;
  nativeFolder: string;
  split: ProviderSplit | null;
  priority: "important" | "other" | null;
};

const maxMessages = 1250;
const maxWholeThreads = 24;
const maxTransferBytes = 24 * 1024 * 1024;
const thirtyDays = 30 * 86400000;
const refreshAfter = 15 * 60000;
const completed = new Map<string, number>();

// Do not trust Content-Length alone. A streamed response may omit it.
async function readBounded(response: Response, limit: number) {
  if (!response.body || Number(response.headers.get("Content-Length")) > limit) {
    await response.body?.cancel();
    return;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > limit) { await reader.cancel(); return; }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return bytes;
}

export function prefetchMailboxPage(selection: Selection) {
  const { owner, account, page, folder, search, nativeFolder, split, priority } = selection;
  const token = offlineVaultId(owner);
  if (!token || folder === "trash" || folder === "drafts") return;
  const offlineFolder = folder === "snoozed" || folder === "done" ? folder : "inbox";
  void rememberMailboxPage(owner, account, page.messages, offlineFolder);
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (!page.messages.length || !navigator.onLine || connection?.saveData) return;

  // Never warm a new owner's vault with a response from a previously active account or tab.
  const controller = new AbortController();
  const active = () => !controller.signal.aborted && offlineVaultId(owner) === token
    && offlineMail()?.email === owner.toLowerCase() && navigator.onLine && !document.hidden;
  const params = new URLSearchParams({ folder, q: search });
  if (priority) params.set("priority", priority);
  if (nativeFolder) params.set("nativeFolder", nativeFolder);
  if (split) params.set("field", split.field);
  if (split?.unread) params.set("unread", "true");
  const signature = JSON.stringify([token, account.id, params.toString(), page.messages.map(m => m.id)]);
  const now = Date.now();
  for (const [key, time] of completed) if (now - time >= refreshAfter) completed.delete(key);
  if (completed.has(signature)) return;

  const base = "/api/crm/mailboxes/" + encodeURIComponent(account.id);
  let budget = maxTransferBytes;
  async function download(path: string, limit: number) {
    if (!active() || budget <= 0) return;
    const response = await fetch(base + path, {
      cache: "no-store", credentials: "same-origin", signal: controller.signal,
      headers: { "X-Offline-Owner": owner.trim().toLowerCase() },
    });
    if ([401, 403, 429].includes(response.status) || response.status >= 500)
      throw new Error("Mailbox is unavailable for background sync.");
    if (!response.ok || !active()) { await response.body?.cancel(); return; }
    const cap = Math.min(limit, budget);
    const bytes = await readBounded(response, cap);
    budget -= bytes?.length ?? cap;
    return active() ? bytes : undefined;
  }

  async function prepare() {
    const seenThreads = new Set<string>(), seenFiles = new Set<string>(), cursors = new Set<string>();
    let nextPage: Page | undefined = page;
    let remaining = maxMessages;
    while (nextPage && active() && remaining > 0 && budget > 0 && cursors.size < 50) {
      const messages = nextPage.messages.slice(0, remaining);
      if (nextPage !== page) await rememberMailboxPage(owner, account, messages, offlineFolder);
      remaining -= messages.length;
      const recent = messages.filter(m => Date.parse(m.date) >= Date.now() - thirtyDays);
      for (const item of recent) {
        if (!active() || budget <= 0) return;
        if (seenThreads.size >= maxWholeThreads) break;
        if (seenThreads.has(item.threadId) || item.isDraft || item.trashed || isStaffRecoveryMail(item.subject, item.body)) continue;
        seenThreads.add(item.threadId);
        const bytes = await download("/threads/" + encodeURIComponent(item.threadId), 4 * 1024 * 1024);
        if (!bytes || !active()) continue;
        const data = JSON.parse(new TextDecoder().decode(bytes));
        if (!Array.isArray(data.messages)) continue;
        const thread = (data.messages as MailMessage[]).filter(m => !m.trashed && !isStaffRecoveryMail(m.subject, m.body));
        await cacheMailboxConversation(owner, account, item.threadId, thread, offlineFolder);
        for (const message of thread.slice(-30).reverse()) {
          for (const file of message.attachments ?? []) {
            if (!active()) return;
            const key = fileKey(account.id, message.id, file.id);
            if (seenFiles.size >= 24 || seenFiles.has(key) || file.size > Math.min(budget, maxCachedFile)) continue;
            seenFiles.add(key);
            const path = "/attachments/" + encodeURIComponent(message.id) + "/" + encodeURIComponent(file.id);
            const content = await download(path + "?" + new URLSearchParams({ name: file.name }), maxCachedFile);
            if (content && active()) await saveOfflineFile(owner, key, content.buffer);
          }
        }
      }
      const cursor: string | null = nextPage.next;
      if (!recent.length || !cursor || cursors.has(cursor) || !remaining || !active()) break;
      cursors.add(cursor);
      params.set("cursor", cursor);
      const bytes: Uint8Array | undefined = await download("/messages?" + params, 2 * 1024 * 1024);
      if (!bytes || !active()) break;
      const result = JSON.parse(new TextDecoder().decode(bytes));
      nextPage = Array.isArray(result.messages) ? result : undefined;
    }
    if (active()) {
      if (completed.size >= 100) completed.delete(completed.keys().next().value!);
      completed.set(signature, Date.now());
    }
  }
  // Serialize provider calls and give interactive reads priority when switching views.
  let pending = false;
  const start = () => {
    if (!pending && active() && !completed.has(signature)) {
      pending = true;
      void prepare().catch(() => {}).finally(() => { pending = false; });
    }
  };
  const timer = window.setTimeout(start, 750);
  document.addEventListener("visibilitychange", start);
  window.addEventListener("online", start);
  return () => {
    window.clearTimeout(timer);
    controller.abort();
    document.removeEventListener("visibilitychange", start);
    window.removeEventListener("online", start);
  };
}
