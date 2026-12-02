import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";
import { pool } from "./db";
import { prepareInbox, saveEvent } from "./lead-inbox-store";
import { htmlToPlainText } from "./unsubscribe-service";
import type { InboxEvent } from "../shared/lead-inbox";

type Email = {
  id: string;
  lead?: string;
  from_address_email?: string;
  to_address_email_list?: string;
  from_address_json?: { name?: string }[];
  to_address_json?: { name?: string }[];
  eaccount: string;
  ue_type: number;
  organization_id: string;
  campaign_id?: string;
  thread_id?: string;
  timestamp_email: string;
  subject?: string;
  body?: { text?: string; html?: string };
  content_preview?: string;
  message_id?: string;
};
type Page = { items: Email[]; next_starting_after?: string };

export class InboxError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const addressPattern = /^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/;
const base = "https://api.instantly.ai/api/v2";
function encryptionKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret)
    throw new InboxError(
      503,
      "The server session secret is required to save a connection.",
    );
  return scryptSync(secret, "new-dawn/lead-inbox/instantly/v1", 32);
}
let keyCache: { key: string; until: number } | undefined;
async function inboxKey() {
  if (keyCache && keyCache.until > Date.now()) return keyCache.key;
  await prepareInbox();
  const { rows } = await pool.query(
    "SELECT encrypted,iv,tag FROM lead_inbox_connection WHERE singleton=true",
  );
  if (!rows.length) return process.env.INSTANTLY_API_KEY?.trim();
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), rows[0].iv);
  decipher.setAuthTag(rows[0].tag);
  const key = Buffer.concat([
    decipher.update(rows[0].encrypted),
    decipher.final(),
  ]).toString("utf8");
  keyCache = { key, until: Date.now() + 60000 };
  return key;
}
async function request<T>(
  path: string,
  data?: unknown,
  suppliedKey?: string,
): Promise<T> {
  const key = suppliedKey || (await inboxKey());
  if (!key)
    throw new InboxError(
      503,
      "Connect your New Dawn Instantly workspace to load campaign replies.",
    );
  const res = await fetch(base + path, {
    method: data ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const hint =
      res.status === 429
        ? "Instantly is rate limiting requests. Try again shortly."
        : [401, 403].includes(res.status)
          ? "Check the New Dawn API key and its workspace and email permissions."
          : "Instantly could not complete the request.";
    throw new InboxError(res.status === 429 ? 429 : 502, hint);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
let verified:
  | { id: string; until: number; key: string | undefined }
  | undefined;
async function workspace() {
  const key = await inboxKey();
  if (verified && verified.key === key && verified.until > Date.now())
    return verified.id;
  const ws = await request<{ id: string; name: string }>("/workspaces/current");
  if (!ws.id || ws.name?.trim().toLowerCase() !== "new dawn franchising")
    throw new InboxError(
      503,
      "Select an API key from the New Dawn Franchising workspace.",
    );
  verified = { id: ws.id, key, until: Date.now() + 300000 };
  return ws.id;
}

export async function connectInstantly(key: string) {
  const ws = await request<{ id: string; name: string }>(
    "/workspaces/current",
    undefined,
    key,
  );
  if (!ws.id || ws.name?.trim().toLowerCase() !== "new dawn franchising")
    throw new InboxError(400, "This API key belongs to a different workspace.");
  await request("/emails?limit=1&email_type=received", undefined, key);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(key, "utf8"), cipher.final()]);
  await prepareInbox();
  await pool.query(
    `INSERT INTO lead_inbox_connection(singleton,encrypted,iv,tag) VALUES(true,$1,$2,$3)
    ON CONFLICT(singleton) DO UPDATE SET encrypted=excluded.encrypted,iv=excluded.iv,tag=excluded.tag`,
    [encrypted, iv, cipher.getAuthTag()],
  );
  keyCache = undefined;
  verified = undefined;
  next = 0;
  await refreshFeed();
}

export function fromInstantly(
  m: Email,
  workspaceId: string,
): InboxEvent | null {
  if (
    m.organization_id !== workspaceId ||
    !m.id ||
    ![1, 2, 3].includes(m.ue_type)
  )
    return null;
  const outgoing = m.ue_type !== 2;
  const email = (
    m.lead ||
    (outgoing ? m.to_address_email_list : m.from_address_email) ||
    ""
  )
    .trim()
    .toLowerCase();
  if (
    !addressPattern.test(email) ||
    !m.eaccount ||
    !Number.isFinite(Date.parse(m.timestamp_email))
  )
    return null;
  return {
    id: "inst:" + m.id,
    source: m.campaign_id ? "Cold email" : "Email",
    email,
    name: (outgoing ? m.to_address_json : m.from_address_json)?.[0]?.name || "",
    phone: "",
    at: m.timestamp_email,
    subject: m.subject || "(No subject)",
    body:
      m.body?.text ||
      htmlToPlainText(m.body?.html || "") ||
      m.content_preview ||
      "",
    outgoing,
    sender: m.eaccount,
    thread: m.thread_id || "",
    campaign: m.campaign_id || "",
    messageId: m.message_id || "",
  };
}

async function emailPage(params: URLSearchParams) {
  params.set("limit", "100");
  params.set("preview_only", "false");
  const page = await request<Page>("/emails?" + params);
  if (!Array.isArray(page.items))
    throw new InboxError(502, "Instantly returned an unreadable inbox page.");
  return page;
}
async function syncLane(type: "received" | "manual", org: string) {
  // Pin the upper bound until all pages have been saved. The overlap handles
  // equal timestamps and replays are harmless because message IDs are unique.
  const lane = org + ":" + type;
  const { rows } = await pool.query(
    "SELECT * FROM lead_inbox_checkpoint WHERE lane=$1",
    [lane],
  );
  const old = rows[0];
  const end = (old?.window_end || new Date()).toISOString();
  const params = new URLSearchParams({
    email_type: type,
    max_timestamp_created: end,
  });
  if (old?.since_time)
    params.set(
      "min_timestamp_created",
      new Date(old.since_time.getTime() - 1000).toISOString(),
    );
  if (old?.cursor) params.set("starting_after", old.cursor);
  const page = await emailPage(params);
  for (const item of page.items) {
    const e = fromInstantly(item, org);
    if (e) await saveEvent(e);
  }
  const cursor = page.next_starting_after || null;
  await pool.query(
    `INSERT INTO lead_inbox_checkpoint(lane,cursor,since_time,window_end) VALUES($1,$2,$3,$4)
    ON CONFLICT(lane) DO UPDATE SET cursor=excluded.cursor,since_time=excluded.since_time,window_end=excluded.window_end`,
    [lane, cursor, cursor ? old?.since_time || null : end, cursor ? end : null],
  );
  return !!cursor;
}

export const feedStatus = {
  lastSync: null as string | null,
  warning: null as string | null,
  backfilling: false,
};
let running: Promise<void> | undefined;
let next = 0;
export function refreshFeed() {
  if (running) return running;
  if (Date.now() < next) return Promise.resolve();
  running = (async () => {
    await prepareInbox();
    const org = await workspace();
    const moreReceived = await syncLane("received", org);
    const moreManual = await syncLane("manual", org);
    Object.assign(feedStatus, {
      lastSync: new Date().toISOString(),
      warning: null,
      backfilling: moreReceived || moreManual,
    });
  })()
    .catch((err) => {
      feedStatus.warning =
        err instanceof InboxError
          ? err.message
          : "Instantly sync was interrupted. Saved conversations are still available.";
    })
    .finally(() => {
      next =
        Date.now() +
        (feedStatus.backfilling && !feedStatus.warning ? 12000 : 45000);
      running = undefined;
    });
  return running;
}

const hydrated = new Map<string, number>();
export async function hydrate(email: string) {
  if ((hydrated.get(email) || 0) > Date.now()) return;
  const org = await workspace();
  const params = new URLSearchParams({ lead: email });
  const cursors = new Set<string>();
  do {
    const page = await emailPage(params);
    for (const item of page.items) {
      const event = fromInstantly(item, org);
      if (event?.email === email) await saveEvent(event);
    }
    const cursor = page.next_starting_after;
    if (!cursor) break;
    if (cursors.has(cursor))
      throw new InboxError(
        502,
        "Instantly repeated a history page. Refresh to continue.",
      );
    cursors.add(cursor);
    params.set("starting_after", cursor);
  } while (true);
  if (hydrated.size > 1000) hydrated.clear();
  hydrated.set(email, Date.now() + 45000);
}
const names = new Map<string, string>();
export async function campaignName(id: string) {
  if (names.has(id)) return names.get(id)!;
  try {
    await workspace();
    const c = await request<{ name: string }>(
      "/campaigns/" + encodeURIComponent(id),
    );
    if (c.name) names.set(id, c.name);
    return c.name || id;
  } catch {
    return id;
  }
}

export async function replyInstantly(
  parent: InboxEvent,
  subject: string,
  html: string,
  text: string,
) {
  await workspace();
  const sent = await request<Email>("/emails/reply", {
    reply_to_uuid: parent.id.slice(5),
    eaccount: parent.sender,
    subject,
    body: { html, text },
    to_address_email_list: parent.email,
  });
  hydrated.delete(parent.email);
  return sent;
}

export async function listSentEmails(
  kind: "sent" | "manual",
  recipient: string,
  cursor?: string,
): Promise<import("../shared/lead-inbox").SentPage> {
  const org = await workspace();
  const params = new URLSearchParams({
    email_type: kind,
    limit: "50",
    preview_only: "true",
  });
  if (cursor) params.set("starting_after", cursor);
  if (recipient) params.set("lead", recipient);
  const page = await request<Page>("/emails?" + params);
  if (!Array.isArray(page.items))
    throw new InboxError(502, "Instantly could not load sent emails.");
  const items = page.items.filter(
    (m) => m.organization_id === org && m.ue_type === (kind === "sent" ? 1 : 3),
  );
  const campaigns = new Map<string, string>();
  await Promise.all(
    [
      ...new Set(
        items.map((m) => m.campaign_id).filter((id): id is string => !!id),
      ),
    ].map(async (id) => campaigns.set(id, await campaignName(id))),
  );
  if (cursor && page.next_starting_after === cursor)
    throw new InboxError(
      502,
      "Instantly repeated a page. Refresh to try again.",
    );
  return {
    messages: items.map((m) => ({
      id: m.id,
      recipient: m.to_address_email_list || m.lead || "",
      name: m.to_address_json?.[0]?.name || "",
      sender: m.eaccount,
      subject: m.subject || "(No subject)",
      at: m.timestamp_email,
      campaign: campaigns.get(m.campaign_id || "") || "",
    })),
    next: page.next_starting_after || null,
  };
}

export async function readSentEmail(id: string) {
  const org = await workspace();
  const email = await request<Email>("/emails/" + encodeURIComponent(id));
  if (
    email.id !== id ||
    email.organization_id !== org ||
    ![1, 3].includes(email.ue_type)
  ) {
    throw new InboxError(404, "This sent email is unavailable.");
  }
  return {
    body: email.body?.text?.trim() || htmlToPlainText(email.body?.html || ""),
  };
}

export async function sentCampaignSummary() {
  await workspace();
  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - 6);
  const params = new URLSearchParams({
    start_date: start.toISOString().slice(0, 10),
    end_date: end.toISOString().slice(0, 10),
  });
  const data = await request<{ emails_sent_count?: number }>(
    "/campaigns/analytics/overview?" + params,
  );
  if (typeof data?.emails_sent_count !== "number")
    throw new InboxError(502, "Campaign totals are unavailable.");
  return { sent: data.emails_sent_count };
}
