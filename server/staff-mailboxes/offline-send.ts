import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "../db";
import { queuePrivateDraft } from "../mail-outbox";
import { prepareInbox } from "../lead-inbox-store";
import { checkPrivateRecipients, inspectPrivateDraft } from "./outbox";
import {fileDigest} from "./draft-content";
import { attachToMailDraft, readMailThread, saveMailDraft } from "./provider";
import { MailError, type MailAccess } from "./access";

export const offlineSendSchema = `CREATE TABLE IF NOT EXISTS staff_offline_sends (
  request_id uuid PRIMARY KEY, owner_id text NOT NULL, account_id uuid NOT NULL, fingerprint text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), draft_id text, version text, needs_review boolean NOT NULL DEFAULT false
)`;
const address = z.string().email().max(320);
const addresses = (value:string)=>value.trim() ? value.split(",").map(v=>v.trim().toLowerCase()) : [];
const addressList = z.string().max(32100).refine(value=>addresses(value).every(v=>address.safeParse(v).success));
const attachment = z.object({
  name:z.string().min(1).max(255).refine(v=>!/[\x00-\x1f/\\]/.test(v)),
  data:z.string().min(4).max(700000).refine(v=>Buffer.from(v,"base64").toString("base64")===v),
}).strict();
const resource = z.string().min(1).max(4096).refine(x => x !== "." && x !== ".." && !/[\x00-\x1f]/.test(x));
const inputSchema = z.object({
  forAccount: address, requestId: z.string().uuid(), accountEmail: address,
  to: addressList, cc:addressList.optional(), bcc:addressList.optional(), attachments:z.array(attachment).max(5).optional(), subject: z.string().max(998).refine(s => !/[\r\n]/.test(s)),
  body: z.string().min(1).max(50000).refine(s => !!s.trim()),
  threadId: resource.optional(), replyId: resource.optional(),
  sendAt: z.string().datetime({offset: true}).optional(),
}).strict().refine(x => Boolean(x.threadId) === Boolean(x.replyId)).refine(x=>{
  const n=addresses(x.to).length+addresses(x.cc || "").length+addresses(x.bcc || "").length;
  return n>0 && n<=100 && (x.attachments || []).reduce((sum,f)=>sum+Buffer.byteLength(f.data,"base64"),0)<=512*1024;
});

// MIME providers may add one final transport newline to plain text.
const canonicalBody = (text: string) => text.replace(/\r\n?/g,"\n").replace(/\n$/, "");

const operations = { attachToMailDraft, readMailThread, saveMailDraft, inspectPrivateDraft, checkPrivateRecipients, queuePrivateDraft };
export async function replayOfflineSend(admin: string, owner: string, account: string, access: MailAccess, raw: unknown,
  ops = operations) {
  const data = inputSchema.parse(raw);
  if (data.forAccount.toLowerCase() !== owner) throw new MailError(403, "The signed-in user changed.", "offline_owner_changed");
  if (data.accountEmail.toLowerCase() !== access.email.toLowerCase()) throw new MailError(409, "The sending mailbox changed.");
  const { requestId, subject, body, to, replyId, threadId, sendAt } = data;
  const fields = {to:addresses(to),cc:addresses(data.cc || ""),bcc:addresses(data.bcc || "")};
  const files = (data.attachments || []).map(f=>({name:f.name,bytes:Buffer.from(f.data,"base64")}));
  const fingerprint = createHash("sha256").update(JSON.stringify(data)).digest("hex");
  const key = [requestId, owner, account, fingerprint];
  const lookup = async () => {
    const { rows } = await pool.query(`SELECT draft_id,version,needs_review,created_at,owner_id,account_id,fingerprint
      FROM staff_offline_sends WHERE request_id=$1`, [requestId]);
    const row = rows[0];
    if (row && (row.owner_id !== owner || row.account_id !== account || row.fingerprint !== fingerprint)) {
      throw new MailError(409, "This request belongs to a different email. Check your outbox.");
    }
    return row;
  };
  let row = await lookup();
  if (row) {
    // A response may have been lost after the ordinary outbox committed, including a scheduled time now past.
    await prepareInbox();
    const { rows } = await pool.query(`SELECT id,state,send_at AS "sendAt" FROM lead_mail_outbox
      WHERE id=$1 AND admin_id=$2 AND mailbox_id=$3 AND mailbox_owner=$4`, [requestId, admin, account, owner]);
    if (rows.length) return rows[0];
    if (row.needs_review || (!row.draft_id && Date.now() - row.created_at.getTime() > 180000))
      throw new MailError(409, "Draft preparation was interrupted. Check Drafts before composing again.");
    if (!row.draft_id) throw new MailError(503, "Draft preparation is still in progress. Check again shortly.");
  }
  if (sendAt && Date.parse(sendAt) <= Date.now()) throw new MailError(409, "The scheduled time passed. Choose a new delivery time.");
  if (threadId) {
    const messages = (await ops.readMailThread(access, threadId)).filter(m => !m.trashed);
    if (messages.filter(m => !m.isDraft && !m.draftId).at(-1)?.id !== replyId ||
      (!row && messages.some(m => m.isDraft || m.draftId)))
      throw new MailError(409, "This conversation or its drafts changed. Open it and review your reply.");
  }
  if (!row) {
    await ops.checkPrivateRecipients([...new Set([...fields.to,...fields.cc,...fields.bcc])]);
    const claim = await pool.query(`INSERT INTO staff_offline_sends(request_id,owner_id,account_id,fingerprint)
      VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`, key);
    if (!claim.rowCount) {
      await lookup();
      throw new MailError(503, "This request is already being prepared.");
    }
    try {
      const draftId = await ops.saveMailDraft(access, {...fields, subject, body, replyId});
      for(const file of files) await ops.attachToMailDraft(access,draftId,file.name,file.bytes);
      const snapshot = await ops.inspectPrivateDraft(access, {draftId, mailboxOwner:owner, mailboxId:account}, true);
      const sorted=(v:string[])=>JSON.stringify([...v].sort());
      const sameFields=snapshot.recipientFields ? (["to","cc","bcc"] as const).every(k=>
        sorted(snapshot.recipientFields![k])===sorted(fields[k])) :
        fields.to.length===1 && !fields.cc.length && !fields.bcc.length && sorted(snapshot.recipients)===sorted(fields.to);
      const signatures=(v:{name:string;sha256:string}[])=>sorted(v.map(f=>JSON.stringify([f.name,f.sha256])));
      if (!sameFields || signatures(snapshot.files || [])!==signatures(files.map(f=>fileDigest(f.name,f.bytes))) || snapshot.extraContent || typeof snapshot.plainBody !== "string" || canonicalBody(snapshot.plainBody) !== canonicalBody(body) ||
          snapshot.subject !== subject)
        throw new MailError(409, "The provider draft changed. Open Drafts to review it.");
      await pool.query("UPDATE staff_offline_sends SET draft_id=$2,version=$3 WHERE request_id=$1", [requestId,draftId,snapshot.version]);
      row = {draft_id:draftId,version:snapshot.version};
    } catch {
      await pool.query("UPDATE staff_offline_sends SET needs_review=true WHERE request_id=$1", [requestId]);
      throw new MailError(409, "The provider draft could not be confirmed. Review Drafts before composing again.");
    }
  }
  return ops.queuePrivateDraft(admin, {requestId, mailboxId:account, mailboxOwner:owner, draftId:row.draft_id,
    expectedVersion:row.version}, {sendAt}, access);
}
