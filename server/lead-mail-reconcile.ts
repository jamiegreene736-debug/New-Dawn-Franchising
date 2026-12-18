import type { ImapFlow, FetchMessageObject } from "imapflow";
import { simpleParser } from "mailparser";
import { createHash } from "node:crypto";
import { pool } from "./db";
import { leadMailIndex } from "./lead-inbox-store";
import { storeMailFiles } from "./shared-mail-files";
import { isStaffRecoveryMail } from "../shared/staff-recovery-mail";
import { isAutomatedOrBulkEmail } from "./crm-email-filter";

type Index = Awaited<ReturnType<typeof leadMailIndex>>;
const internal = (email: string) => email.endsWith("@newdawnfranchising.com");
const excluded = new Set([
  "jamie.greene736@gmail.com", "test@test.com", process.env.ADMIN_EMAIL || "",
  ...(process.env.CRM_INVITED_STAFF_EMAILS || "").split(","),
  ...Object.keys(JSON.parse(process.env.CRM_ADMIN_PASSWORD_HASHES || "{}")),
].map(x => x.trim().toLowerCase()));

export function matchLeadMail(m: FetchMessageObject, mailbox: string, index: Index) {
  const e = m.envelope;
  if (!e?.messageId || !e.date || !Number.isFinite(+e.date) || m.flags?.has("\\Draft")
      || m.flags?.has("\\Deleted") || e.from?.length !== 1) return;
  const from = e.from[0].address?.toLowerCase();
  const addresses = (list: typeof e.to) => (list || []).flatMap(a => a.address ? [a.address.toLowerCase()] : []);
  const to = addresses(e.to), cc = addresses(e.cc);
  const subject = e.subject || "(no subject)";
  if (!from || isStaffRecoveryMail(subject) || /^(you're subscribed|api alert|password reset|staff invitation)/i.test(subject)) return;
  const sent = from === mailbox && m.labels?.has("\\Sent");
  // A staff member may reply to the shared mailbox with the original lead copied.
  const handoff = internal(from) && from !== mailbox && to.length === 1 && to[0] === mailbox
    && cc.length === 1 && !!e.inReplyTo && index.some(x => x.address === cc[0] && x.outgoing && x.subject === subject.replace(/^re:\s*/i,""));
  const outgoing = Boolean(sent || handoff);
  if (!outgoing && (internal(from) || !to.includes(mailbox))) return;
  const email = handoff ? cc[0] : sent ? (to.length === 1 ? to[0] : "") : from;
  if (!email || internal(email) || excluded.has(email) || !index.some(x => x.address === email)) return;
  if (index.some(x => x.messageId === e.messageId ||
      (x.address === email && x.outgoing === outgoing && x.subject === subject
       && x.sender === mailbox && x.id.startsWith("mail:") && Math.abs(+x.at - +e.date!) < 15000))) return;
  return {email, outgoing, from, subject, to, cc, reply: addresses(e.replyTo), at: e.date, mid: e.messageId};
}

// The caller holds a read-only All Mail lock. Never use the inbound campaign
// processor for historical mail: that would replay alerts and outreach actions.
export async function reconcileLeadMail(client: ImapFlow, mailbox: string, full: boolean) {
  const index = await leadMailIndex();
  const pending = new Map<number,NonNullable<ReturnType<typeof matchLeadMail>>>();
  for await (const msg of client.fetch(full ? "1:*" : {since:new Date(Date.now()-2*86400000)},
    {envelope:true, flags:true, labels:true})) {
    const hit = matchLeadMail(msg,mailbox,index);
    if (hit) pending.set(msg.uid,hit);
  }
  let added = 0;
  if (!pending.size) return added;
  for await (const msg of client.fetch([...pending.keys()],{source:true},{uid:true})) {
    const hit = pending.get(msg.uid);
    if (!hit || !msg.source) throw Error("Incomplete lead mail fetch");
    const p = await simpleParser(msg.source);
    const body = p.text?.trim() || "";
    if (p.messageId !== hit.mid || isStaffRecoveryMail(hit.subject,body) || (!body && !p.attachments.length)) continue;
    if (!hit.outgoing && isAutomatedOrBulkEmail(hit.from,hit.subject,msg.source.toString("utf8",0,8192).split(/\r?\n\r?\n/)[0],body)) continue;
    const ack = hit.outgoing && /^We received your inquiry/i.test(hit.subject);
    const id = (ack ? "gmail:ack:" : "gmail:") + createHash("md5").update(hit.mid).digest("hex");
    await storeMailFiles(id,p.attachments.map(f=>({filename:f.filename||"attachment", contentType:f.contentType,content:f.content})));
    const result = await pool.query(`
      WITH saved AS (
        INSERT INTO lead_inbox_events(id,source,email,at,subject,body,outgoing,sender,message_id)
        SELECT $1,'Email',$2,$3,$4,$5,$6,$7,$8
        WHERE NOT EXISTS (SELECT FROM lead_inbox_events WHERE message_id=$8)
          AND NOT EXISTS (SELECT FROM crm_direct_emails WHERE message_id=$8)
          AND NOT EXISTS (SELECT FROM contact_activities WHERE activity_type='email_received' AND metadata->>'messageId'=$8)
        ON CONFLICT(id) DO NOTHING RETURNING id
      )
      INSERT INTO lead_mail_envelopes(event_id,recipients,cc,reply_to)
      SELECT id,$9,$10,$11 FROM saved`,
      [id,hit.email,hit.at,hit.subject,body,hit.outgoing,hit.outgoing?hit.from:mailbox,hit.mid,hit.to,hit.cc,hit.outgoing?[]:hit.reply]);
    added += result.rowCount || 0;
  }
  return added;
}

const lastSweep = new Map<string,number>();
const lastCheck = new Map<string,number>();
const failures = new Set<string>();

export function freshLeadMail(mailbox: string, now = Date.now()) {
  return !failures.size && now - (lastCheck.get(mailbox) || 0) <= 20*60_000;
}

export function leadMailWarning() {
  return failures.size
    ? "Gmail history may be incomplete. Sync failed for " + [...failures].join(", ") + "."
    : null;
}

export function recordMailboxResult(mailbox: string, ok: boolean) {
  if (ok) failures.delete(mailbox);
  else failures.add(mailbox);
}

// Called after the normal poll. A restart forces a fresh comparison. Only
// advance the window after all metadata and message reads have completed.
export async function checkLeadHistory(client: ImapFlow, mailbox: string, folder: string) {
  const now = Date.now();
  if (now - (lastCheck.get(mailbox) || 0) < 10*60_000) return 0;
  const full = now - (lastSweep.get(mailbox) || 0) >= 12*3600_000;
  const lock = await client.getMailboxLock(folder,{readOnly:true});
  try {
    const added = await reconcileLeadMail(client,mailbox,full);
    lastCheck.set(mailbox,now);
    if (full) lastSweep.set(mailbox,now);
    return added;
  } finally {
    lock.release();
  }
}
