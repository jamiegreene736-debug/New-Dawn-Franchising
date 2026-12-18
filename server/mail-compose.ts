import { resolveLeadSender } from "./staff-mailboxes/lead-sender";
import { intakeExternalActionsEnabled,intakePausedMessage } from "./team-rollout";
import express from "express";
import { filesForForward, storeMailFiles } from "./shared-mail-files";
import {
  prepareReadPixel,
  bindReadReceipt,
  pixelTag,
} from "./mail-read-status";
import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "./db";
import {
  FRANCHISING_MAILBOX,
  SIGNATURE_SENTINEL,
  getSharedMailboxPassword,
  sendEmailFromSender,
} from "./email-service";
import {
  InboxError,
  addressPattern,
  replyInstantly,
  verifyInstantlyReply,
} from "./lead-inbox-instantly";
import { mailRecipientLeads, readLead, saveEvent, saveMailEnvelope } from "./lead-inbox-store";
import type { InboxEvent } from "../shared/lead-inbox";
import { MAX_MAIL_BYTES } from "../shared/mail-compose";

const address = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email()
  .regex(addressPattern);
const addresses = z.array(address).max(30).optional();
const attachments = z
  .array(
    z.object({
      filename: z
        .string()
        .min(1)
        .max(180)
        .regex(/^[^\x00-\x1f\x7f\\/]+$/),
      contentType: z
        .string()
        .max(150)
        .regex(/^[\w.+-]+\/[\w.+-]+$/),
      data: z
        .string()
        .max(Math.ceil(MAX_MAIL_BYTES / 3) * 4)
        .regex(/^[A-Za-z0-9+/]*={0,2}$/)
        .refine((value) => value.length % 4 === 0),
    }),
  )
  .max(8)
  .optional();
export const parseMailBody = express.json({ limit: "8mb" });
export const mailSendSchema = z
  .object({
    key: z.string().min(3).max(400),
    origin: z.enum(["lead-intake","pipeline-followup"]).optional(),
    workSender: address.optional(),
    parent: z.string().max(300).nullable(),
    mode: z.enum(["new", "reply", "replyAll", "forward"]).optional(),
    to: addresses,
    cc: addresses,
    bcc: addresses,
    attachments,
    subject: z
      .string()
      .trim()
      .min(1)
      .max(400)
      .regex(/^[^\r\n]+$/),
    text: z.string().trim().min(1).max(50000),
    forwardFiles: z
      .array(z.number().int().nonnegative().max(63))
      .max(8)
      .optional(),
    trackReads: z.boolean().optional(),
    hasTemplateSignature: z.boolean().optional(),
    requestId: z.string().uuid(),
  })
  .refine(
    (input) =>
      (input.attachments ?? []).reduce(
        (n, file) => n + Buffer.from(file.data, "base64").length,
        0,
      ) <= MAX_MAIL_BYTES,
    "Attachments exceed the size limit.",
  );
export type MailSendInput = z.infer<typeof mailSendSchema>;
const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
function replySubject(title: string) {
  return /^re:/i.test(title) ? title : "Re: " + title;
}

async function ensureClient(
  email: string,
  name: string,
  phone: string,
  source: string,
) {
  const conn = await pool.connect();
  try {
    await conn.query("BEGIN");
    await conn.query("SELECT pg_advisory_xact_lock(hashtext($1))", [email]);
    let client = (
      await conn.query(
        "SELECT id FROM crm_clients WHERE lower(trim(email))=$1 ORDER BY created_at,id LIMIT 1",
        [email],
      )
    ).rows[0];
    if (!client)
      client = (
        await conn.query(
          "INSERT INTO crm_clients(full_name,email,phone,lead_source) VALUES($1,$2,$3,$4) RETURNING id",
          [name || email, email, phone || null, source],
        )
      ).rows[0];
    await conn.query("COMMIT");
    return client.id as string;
  } catch (err) {
    await conn.query("ROLLBACK");
    throw err;
  } finally {
    conn.release();
  }
}

export async function validateMailDelivery(input: MailSendInput, owner?: string) {
  if (input.origin === "lead-intake" && !intakeExternalActionsEnabled()) throw new InboxError(409,intakePausedMessage);
  if (input.origin === "pipeline-followup") await (await import("./pipeline-followups")).validatePipelineFollowup(input,owner);
  const conv = await readLead(input.key);
  if (conv && ["opt_out", "dnc"].includes(conv.lead.status))
    throw new InboxError(409, "Email is disabled for this contact.");
  const mode = input.mode ?? (input.parent ? "reply" : "new");
  const parent = input.parent
    ? conv?.events.find((event) => event.id === input.parent)
    : undefined;
  if (input.parent && !parent)
    throw new InboxError(
      409,
      "Reload the conversation to select the original message.",
    );
  if ((mode === "new") !== !parent)
    throw new InboxError(400, "Select a message to reply to or forward.");
  if (
    parent &&
    !parent.id.startsWith("inst:") &&
    !parent.id.startsWith("mail:") &&
    !(input.origin === "pipeline-followup" && parent.id.startsWith("gmail:") && !parent.id.startsWith("gmail:ack:")) &&
    !(parent.id.startsWith("activity:") && parent.source === "Email")
  )
    throw new InboxError(400, "Select an email to reply to or forward.");
  const to = [
    ...new Set(input.to ?? (conv?.lead.email ? [conv.lead.email] : [])),
  ];
  if (!to.length || to.some((email) => !addressPattern.test(email)))
    throw new InboxError(400, "Add a valid recipient email.");
  if (!conv && (mode !== "new" || input.key !== "email:" + to[0]))
    throw new InboxError(400, "Select a valid contact.");
  const cc = [...new Set(input.cc)].filter((email) => !to.includes(email));
  const bcc = [...new Set(input.bcc)].filter(
    (email) => !to.includes(email) && !cc.includes(email),
  );
  const recipients = [...to, ...cc, ...bcc];
  if (input.trackReads && recipients.length !== 1)
    throw new InboxError(400, "Read status requires a single recipient.");
  if (recipients.length > 30)
    throw new InboxError(400, "Choose up to 30 recipients.");
  const key = "email:" + to[0];
  // Suppression is checked for every envelope recipient, including first-time contacts and blind copies.
  const blocked = await pool.query(
    `SELECT 1 FROM agent_dnc d WHERE lower(trim(d.email)) = ANY($1) OR lower(trim(d.domain)) = ANY($2)
      UNION ALL SELECT 1 FROM directory_instantly_leads WHERE blocked AND lower(trim(email)) = ANY($1) LIMIT 1`,
    [recipients, recipients.map((email) => email.split("@")[1])],
  );
  if (blocked.rowCount)
    throw new InboxError(409, "A recipient is on the do-not-contact list.");
  const others = await mailRecipientLeads(recipients.filter(email => email !== conv?.lead.email));
  if (others.some(other => ["opt_out", "dnc"].includes(other.status)))
    throw new InboxError(409, "A recipient is on the do-not-contact list.");
  const target = conv?.lead.email === to[0] ? conv.lead : others.find(other => other.email === to[0]);
  const staffAccess = input.workSender ? await resolveLeadSender(owner, input.workSender) : undefined;
  const instant = !staffAccess && mode !== "forward" && !!parent?.id.startsWith("inst:");
  if (instant && input.attachments?.length)
    throw new InboxError(
      400,
      "Use New email to send attachments from the franchising mailbox.",
    );
  let instantTarget;
  if (instant && parent) {
    const inbound = parent.outgoing
      ? conv?.events.slice().reverse().find(event =>
          !event.outgoing && event.id.startsWith("inst:") && !!parent.thread &&
          event.thread === parent.thread && event.sender === parent.sender && event.email === parent.email)
      : parent;
    if (!inbound) throw new InboxError(409, "This thread has no incoming email to reply to. Choose New email to contact the lead.");
    instantTarget = await verifyInstantlyReply(inbound, to);
  }
  if (!staffAccess && !instant && !(await getSharedMailboxPassword()))
    throw new InboxError(
      503,
      "Connect the franchising mailbox before sending.",
    );
  const files = (input.attachments ?? []).map((file) => ({
    filename: file.filename,
    contentType: file.contentType,
    content: Buffer.from(file.data, "base64"),
  }));
  if (input.forwardFiles?.length) {
    if (!parent || mode !== "forward")
      throw new InboxError(
        400,
        "Select the original message before forwarding attachments.",
      );
    files.push(...(await filesForForward(parent.id, input.forwardFiles)));
  }
  if (
    files.length > 8 ||
    files.reduce((total, file) => total + file.content.length, 0) >
      MAX_MAIL_BYTES
  )
    throw new InboxError(
      400,
      "Choose up to eight attachments totaling 5 MB or less.",
    );
  const subject =
    parent && mode !== "forward" ? replySubject(parent.subject) : input.subject;
  return {
    key,
    to,
    cc,
    bcc,
    recipients,
    target,
    parent,
    instant,
    instantTarget,
    staffAccess,
    subject,
    files,
  };
}
export async function deliverMail(
  input: MailSendInput,
  owner?: string,
): Promise<{ sent: true; key: string }> {
  const {
    key,
    to,
    cc,
    bcc,
    recipients,
    target,
    parent,
    instant,
    instantTarget,
    staffAccess,
    subject,
    files,
  } = await validateMailDelivery(input, owner);
  if (input.trackReads && !owner)
    throw new InboxError(400, "Sign in before requesting a read status.");
  const content: unknown[] = [input.key, input.parent, subject, input.text];
  if (
    input.to ||
    input.cc?.length ||
    input.bcc?.length ||
    input.attachments?.length ||
    input.mode
  )
    content.push(to, cc, bcc, input.attachments ?? [], input.mode);
  if (staffAccess) content.push("work-sender", staffAccess.email);
  if (input.forwardFiles?.length) content.push(input.forwardFiles);
  if (input.trackReads) content.push("read-status", owner);
  if (input.hasTemplateSignature && !instant)
    content.push("template-signature");
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(content))
    .digest("hex");
  const claimed = await pool.query(
    "INSERT INTO lead_inbox_dispatch(id,fingerprint) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id",
    [input.requestId, fingerprint],
  );
  if (!claimed.rowCount) {
    const { rows } = await pool.query(
      "SELECT state,fingerprint FROM lead_inbox_dispatch WHERE id=$1",
      [input.requestId],
    );
    if (rows[0]?.state === "sent" && rows[0].fingerprint === fingerprint) {
      return { sent: true, key };
    }
    throw new InboxError(
      409,
      "This send is pending or its delivery is unconfirmed. Check the thread before trying again.",
    );
  }
  // The template already includes the editable sign-off. Keep the mailer's normal footer.
  const paragraph =
    input.hasTemplateSignature && !instant
      ? `<p ${SIGNATURE_SENTINEL}>`
      : "<p>";
  const pixel =
    input.trackReads && owner
      ? await prepareReadPixel(owner, input.requestId)
      : undefined;
  const html = paragraph + escapeHtml(input.text) + "</p>";
  const now = new Date().toISOString();
  if (instantTarget && parent) {
    const result = await replyInstantly(
      instantTarget,
      subject,
      html + (pixel ? pixelTag(pixel) : ""),
      input.text,
      { to, cc, bcc },
    );
    if (result?.id) {
      const event: InboxEvent = {
        ...parent,
        to,
        cc,
        replyTo: [],
        id: "inst:" + result.id,
        subject,
        body: input.text,
        at: result?.timestamp_email || now,
        outgoing: true,
        messageId: result?.message_id || "",
      };
      await saveEvent(event);
      if (pixel && owner)
        await bindReadReceipt(owner, input.requestId, "shared", result.id);
    }
  } else {
    const client = await ensureClient(
      to[0],
      target?.name || to[0],
      target?.phone || "",
      target?.source || "Email",
    );
    const messageId = "<" + input.requestId + "@newdawnfranchising.com>";
    const ref =
      parent?.messageId && /^<[^<>\s]+>$/.test(parent.messageId)
        ? parent.messageId
        : undefined;
    const from = staffAccess?.email ?? FRANCHISING_MAILBOX;
    const result = await sendEmailFromSender(
      from,
      to.join(", "),
      subject,
      html,
      pixel,
      files,
      {
        messageId,
        inReplyTo: input.mode === "forward" ? undefined : ref,
        cc: cc.join(", "),
        bcc: bcc.join(", "),
        skipUnsubscribe: recipients.length > 1,
      },
      staffAccess,
    );
    if (!result.success)
      throw new InboxError(
        502,
        "The mailbox did not confirm delivery. Check Sent before retrying.",
      );
    const inserted = await pool.query(
      `INSERT INTO crm_direct_emails(client_id,from_email,from_name,to_email,subject,body_html,body_text,message_id,status,direction)
        VALUES($1,$2,$2,$3,$4,$5,$6,$7,'sent','outbound') RETURNING id`,
      [
        client,
        from,
        to.join(", "),
        subject,
        html,
        input.text,
        result.messageId || messageId,
      ],
    );
    const eventId = "mail:" + inserted.rows[0].id;
    await saveMailEnvelope(eventId, { to, cc, replyTo: [] });
    await storeMailFiles(eventId, files);
    if (pixel && owner)
      await bindReadReceipt(owner, input.requestId, "shared", eventId);
  }
  await pool.query("UPDATE lead_inbox_dispatch SET state='sent' WHERE id=$1", [
    input.requestId,
  ]);
  return { sent: true, key };
}
