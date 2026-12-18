import { isStaffRecoveryMail } from "../shared/staff-recovery-mail";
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

import { intakeInterest } from "./lead-intake-interest";

type Email = {
  i_status?: number | null;
  ai_interest_value?: number | null;
  timestamp_created?: string;
  is_auto_reply?: number | null;
  id: string;
  lead?: string;
  from_address_email?: string;
  to_address_email_list?: string;
  cc_address_email_list?: string;
  bcc_address_email_list?: string;
  reply_to?: string;
  from_address_json?: { name?: string; address?: string }[];
  to_address_json?: { name?: string; address?: string }[];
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

// "Received" describes the connected mailbox, which can just be on CC.
// The campaign lead and its interest status are thread metadata, not authorship.
const staffAddresses = new Set([
  process.env.ADMIN_EMAIL || "",
  ...(process.env.CRM_INVITED_STAFF_EMAILS || "").split(","),
  ...Object.keys(JSON.parse(process.env.CRM_ADMIN_PASSWORD_HASHES || "{}")),
].map(a => a.trim().toLowerCase()).filter(Boolean));
function teamAddress(address: string) {
  return address.endsWith("@newdawnfranchising.com") ||
    address.endsWith("@usenewdawn.com") || staffAddresses.has(address);
}

function verifiedAuthor(m: Email) {
  const from = m.from_address_email?.trim().toLowerCase();
  const structured = m.from_address_json;
  if (!from || !addressPattern.test(from) || (structured && structured.length > 1) ||
      (structured?.[0]?.address && structured[0].address.trim().toLowerCase() !== from)) return;
  return from;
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
  if (isStaffRecoveryMail(m.subject || "", (m.body?.text || "") + (m.body?.html || "") + (m.content_preview || ""))) return null;
  const from = verifiedAuthor(m) || "";
  const lead = m.lead?.trim().toLowerCase();
  const received = m.ue_type === 2;
  if (received && !from) return null;
  const staffCopy = received && (from === m.eaccount?.trim().toLowerCase() || teamAddress(from));
  const outgoing = !received || staffCopy;
  const to = emailList(m.to_address_email_list), cc = emailList(m.cc_address_email_list);
  // Internal discussion about a lead is not correspondence with the lead.
  if (staffCopy && (!lead || teamAddress(lead) || ![...to, ...cc].includes(lead))) return null;
  const email = outgoing ? lead || (to.length === 1 ? to[0] : "") : from;
  const recipient = m.to_address_json?.find(a => a.address?.trim().toLowerCase() === email)
    ?? (!staffCopy ? m.to_address_json?.[0] : undefined);
  if (
    !addressPattern.test(email) ||
    !m.eaccount ||
    !Number.isFinite(Date.parse(m.timestamp_email))
  )
    return null;
  const body = m.body?.text || htmlToPlainText(m.body?.html || "") || m.content_preview || "";
  return {
    intakeInterest: !outgoing && (!lead || lead === from) &&
      intakeInterest(body, m.subject || "", m.i_status != null && m.i_status < 0 ? m.i_status : m.ai_interest_value ?? m.i_status, Boolean(m.is_auto_reply)),
    id: "inst:" + m.id,
    to, cc, replyTo: emailList(m.reply_to),
    source: m.campaign_id ? "Cold email" : "Email",
    email,
    name: (outgoing ? recipient : m.from_address_json?.[0])?.name || "",
    phone: "",
    at: m.timestamp_email,
    subject: m.subject || "(No subject)",
    body,
    outgoing,
    sender: staffCopy ? from : m.eaccount,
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
// Never take the sender from the interest webhook. It has no From header.
export async function latestInterestReply(email: string, org: string) {
  if (await workspace() !== org) throw new InboxError(503, "Unexpected Instantly workspace.");
  const page = await emailPage(new URLSearchParams({ lead: email, email_type: "received" }));
  const replies = page.items.filter(m => m.organization_id === org && m.ue_type === 2 &&
    m.lead?.trim().toLowerCase() === email);
  const time = (m: Email) => Date.parse(m.timestamp_created || m.timestamp_email);
  if (page.next_starting_after || replies.some(m => !Number.isFinite(time(m)))) return;
  replies.sort((a,b) => time(b) - time(a));
  if (!replies.length || (replies[1] && time(replies[0]) === time(replies[1]))) return;
  const message = replies[0];
  const event = fromInstantly(message, org);
  if (!event || event.outgoing || event.email !== email || !event.intakeInterest ||
      !message.body?.text?.trim() || teamAddress(email)) return;
  return event;
}

async function saveCampaignEmails(page: Page, org: string) {
  const events = page.items
    .filter((m) => m.ue_type === 1)
    .map((m) => fromInstantly(m, org))
    .filter((e) => e !== null);
  await pool.query(
    `INSERT INTO directory_campaign_emails(id,email,at,subject,body,sender)
       SELECT DISTINCT ON(id) id,email,at,subject,body,sender FROM jsonb_to_recordset($1::jsonb) r(id text,email text,at timestamptz,subject text,body text,sender text)
       ON CONFLICT(id) DO UPDATE SET email=excluded.email,at=excluded.at,subject=excluded.subject,body=excluded.body,sender=excluded.sender`,
    [JSON.stringify(events.map((e) => ({ ...e, id: e.id.slice(5) })))],
  );
}
async function syncLane(type: "received" | "manual" | "sent", org: string) {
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
  if (type === "sent") {
    await saveCampaignEmails(page, org);
  } else {
    for (const item of page.items) {
      const e = fromInstantly(item, org);
      if (e) await saveEvent(e);
    }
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
  campaignHistoryPending: true,
};
let running: Promise<void> | undefined;
let next = 0;
let nextCampaignHead = 0;
export function refreshFeed() {
  if (running) return running;
  if (Date.now() < next) return Promise.resolve();
  running = (async () => {
    await prepareInbox();
    const org = await workspace();
    const moreReceived = await syncLane("received", org);
    const moreManual = await syncLane("manual", org);
    const moreSent = await syncLane("sent", org);
    if (moreSent && Date.now() >= nextCampaignHead) {
      // Keep recent sends visible while older campaign pages are being indexed.
      await saveCampaignEmails(
        await emailPage(new URLSearchParams({ email_type: "sent" })),
        org,
      );
      nextCampaignHead = Date.now() + 60000;
    }
    Object.assign(feedStatus, {
      lastSync: new Date().toISOString(),
      warning: null,
      backfilling: moreReceived || moreManual || moreSent,
      campaignHistoryPending: moreSent,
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
export async function hydrate(email: string, force = false) {
  if (!force && (hydrated.get(email) || 0) > Date.now()) return;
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

function emailList(raw?: string) {
  return (raw || "").split(",").map(email => email.trim().toLowerCase()).filter(email => addressPattern.test(email));
}
// Instantly addresses a reply to the sender of reply_to_uuid. An outgoing
// message would therefore address our own mailbox, even if To was edited.
export async function verifyInstantlyReply(parent: InboxEvent, to: string[]) {
  const org = await workspace();
  const id = parent.id.slice(5);
  const original = await request<Email>("/emails/" + encodeURIComponent(id));
  const sender = original.from_address_email?.trim().toLowerCase();
  if (original.id !== id || original.organization_id !== org || original.ue_type !== 2 ||
      !sender || verifiedAuthor(original) !== parent.email || teamAddress(sender) ||
      original.eaccount.toLowerCase() !== parent.sender.toLowerCase() ||
      sender === original.eaccount.toLowerCase() || !to.includes(sender) ||
      (original.reply_to && !to.includes(original.reply_to.trim().toLowerCase()))) {
    throw new InboxError(409, "Instantly can only reply to the original sender. Use New email to choose a different recipient.");
  }
  return { id, account: original.eaccount, recipient: sender };
}

export async function replyInstantly(
  target: Awaited<ReturnType<typeof verifyInstantlyReply>>,
  subject: string,
  html: string,
  text: string,
  recipients: {to:string[];cc:string[];bcc:string[]},
) {
  const additional = recipients.to.filter(address => address !== target.recipient);
  const sent = await request<Email>("/emails/reply", {
    reply_to_uuid: target.id,
    eaccount: target.account,
    subject,
    body: { html, text },
    ...(additional.length ? { additional_recipients: additional } : {}),
    ...(recipients.cc.length ? {cc_address_email_list: recipients.cc.join(",")} : {}),
    ...(recipients.bcc.length ? {bcc_address_email_list: recipients.bcc.join(",")} : {}),
  });
  hydrated.delete(target.recipient);
  const matches = (actual: string | undefined, expected: string[]) => {
    const addresses = new Set((actual || "").split(",").map(a => a.trim().toLowerCase()).filter(Boolean));
    return addresses.size === expected.length && expected.every(a => addresses.has(a));
  };
  if (!sent?.id || !matches(sent.to_address_email_list, recipients.to) ||
      !matches(sent.cc_address_email_list, recipients.cc) || !matches(sent.bcc_address_email_list, recipients.bcc)) {
    throw new InboxError(502, "Instantly did not confirm the requested recipients. Check the sent message before retrying.");
  }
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

type InstantlyLead = {
  id: string;
  organization: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  company_name?: string;
  payload?: Record<string, unknown>;
  status?: number;
  timestamp_created: string;
};

let directorySync: Promise<void> | undefined;
let nextDirectorySync = 0;
export let directorySyncMessage: string | null = "Loading Instantly contacts…";

async function syncDirectoryBatch() {
  await prepareInbox();
  const org = await workspace();
  const lane = org + ":contacts";
  const state = (
    await pool.query("SELECT * FROM lead_inbox_checkpoint WHERE lane=$1", [
      lane,
    ])
  ).rows[0];
  if (
    !state?.cursor &&
    state?.since_time &&
    Date.now() - state.since_time.getTime() < 3600000
  ) {
    directorySyncMessage = null;
    nextDirectorySync = state.since_time.getTime() + 3600000;
    return;
  }
  const generation = state?.window_end || new Date();
  const records = new Map<string, object>();
  let cursor: string | null = state?.cursor || null;
  for (let i = 0; i < 5; i++) {
    const page: { items: InstantlyLead[]; next_starting_after?: string } =
      await request("/leads/list", {
        limit: 100,
        ...(cursor ? { starting_after: cursor } : {}),
      });
    if (!Array.isArray(page.items)) throw new Error("Invalid contacts page");
    for (const lead of page.items) {
      if (lead.organization !== org || !lead.id) continue;
      const payload = lead.payload || {};
      const values = Object.entries(payload)
        .filter(([k]) =>
          [
            "title",
            "jobtitle",
            "position",
            "role",
            "occupation",
            "profession",
            "persona",
            "category",
            "tags",
          ].includes(k.toLowerCase().replace(/[^a-z]/g, "")),
        )
        .map(([, v]) => v)
        .filter((v) => typeof v === "string");
      records.set(lead.id, {
        id: lead.id,
        email: (lead.email || "").trim().toLowerCase(),
        name: [lead.first_name, lead.last_name].filter(Boolean).join(" "),
        phone: lead.phone || "",
        company: lead.company_name || "",
        address:
          Object.entries(payload).find(
            ([k, v]) =>
              ["mailingaddress", "streetaddress", "address"].includes(
                k.toLowerCase().replace(/[^a-z]/g, ""),
              ) &&
              typeof v === "string" &&
              v.trim(),
          )?.[1] || null,
        title: values.join(" "),
        blocked: [-1, -2].includes(lead.status || 0),
        created_at: lead.timestamp_created,
      });
    }
    const nextCursor: string | null = page.next_starting_after || null;
    if (nextCursor && cursor === nextCursor)
      throw new Error("Repeated contacts cursor");
    cursor = nextCursor;
    if (!cursor) break;
  }
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [lane]);
    const current = (
      await db.query("SELECT * FROM lead_inbox_checkpoint WHERE lane=$1", [
        lane,
      ])
    ).rows[0];
    if (
      (current?.cursor || null) === (state?.cursor || null) &&
      current?.since_time?.getTime() === state?.since_time?.getTime() &&
      current?.window_end?.getTime() === state?.window_end?.getTime()
    ) {
      await db.query(
        `INSERT INTO directory_instantly_leads(id,email,name,phone,company,title,blocked,created_at,address,seen_at)
       SELECT r.*,$2 FROM jsonb_to_recordset($1::jsonb) r(id text,email text,name text,phone text,company text,title text,blocked boolean,created_at timestamptz,address text)
       ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name,phone=excluded.phone,company=excluded.company,title=excluded.title,address=excluded.address,blocked=excluded.blocked,seen_at=excluded.seen_at`,
        [JSON.stringify([...records.values()]), generation],
      );
      if (!cursor)
        await db.query(
          "DELETE FROM directory_instantly_leads WHERE seen_at < $1",
          [generation],
        );
      await db.query(
        `INSERT INTO lead_inbox_checkpoint(lane,cursor,since_time,window_end) VALUES($1,$2,$3,$4) ON CONFLICT(lane) DO UPDATE SET cursor=excluded.cursor,since_time=excluded.since_time,window_end=excluded.window_end`,
        [
          lane,
          cursor,
          cursor ? state?.since_time || null : new Date(),
          cursor ? generation : null,
        ],
      );
    }
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
  directorySyncMessage = cursor ? "Syncing more Instantly contacts…" : null;
  nextDirectorySync = Date.now() + (cursor ? 2000 : 60000);
}

export function refreshDirectory() {
  if (directorySync) return directorySync;
  if (Date.now() < nextDirectorySync) return Promise.resolve();
  directorySync = syncDirectoryBatch()
    .catch((err) => {
      directorySyncMessage =
        err instanceof InboxError && err.status === 429
          ? "Instantly is rate limiting contact sync. Retrying shortly."
          : "Instantly contact sync is unavailable. Showing saved contacts. Check the workspace’s lead-read permission.";
      nextDirectorySync = Date.now() + 60000;
    })
    .finally(() => {
      directorySync = undefined;
    });
  return directorySync;
}

// An independent pass over received mail, without relying on the live import
// checkpoint. Never fire a webhook, assign a lead or send a message here.
export async function auditInstantly(
  org: string,
  read: (params: URLSearchParams) => Promise<Page> = emailPage,
  until = new Date(),
) {
  const seen = new Set<string>();
  const cursors = new Set<string>();
  const replies: import("../shared/lead-pipeline").AuditReply[] = [];
  let excluded = 0;
  const params = new URLSearchParams({
    email_type: "received", max_timestamp_created: until.toISOString(),
  });
  for (;;) {
    const page = await read(params);
    for (const m of page.items) {
      if (m.organization_id !== org || !m.id) throw Error("Invalid audit response");
      if (seen.has(m.id)) continue;
      seen.add(m.id);
      const event = fromInstantly(m, org);
      // A later thread label can change independently of the original reply.
      const positive = m.ai_interest_value != null && [1,2,3,4].includes(m.ai_interest_value);
      if (!event || event.outgoing || m.ue_type !== 2 || teamAddress(event.email) ||
          (m.lead && m.lead.trim().toLowerCase() !== event.email) ||
          !intakeInterest(event.body, event.subject, m.ai_interest_value, Boolean(m.is_auto_reply))) {
        if (positive) excluded++;
        continue;
      }
      replies.push({ id:event.id, email:event.email, receivedAt:event.at,
        preview:event.body.slice(0,180) });
    }
    const cursor = page.next_starting_after;
    if (!cursor) break;
    if (cursors.has(cursor)) throw Error("Repeated audit cursor");
    cursors.add(cursor);
    params.set("starting_after", cursor);
  }
  return { scanned:seen.size, excluded, replies };
}
export async function scanInstantlyReplies() {
  return auditInstantly(await workspace());
}
