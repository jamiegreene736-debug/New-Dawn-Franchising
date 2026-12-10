import {fileDigest,mimeDraftContent} from "./draft-content";
import { simpleParser } from "mailparser";
import addressparser from "nodemailer/lib/addressparser";
import { pool } from "../db";
import { prepareInbox, readLead } from "../lead-inbox-store";
import { InboxError } from "../lead-inbox-instantly";
import { getStaffMailboxAccess, MailError, type MailAccess } from "./access";
import { providerRequest, readMailThread, sendMailDraft } from "./provider";

export interface PrivateDraft {
  mailboxId: string;
  mailboxOwner: string;
  draftId: string;
}
export interface DraftSnapshot {
  version: string;
  threadId: string;
  subject: string;
  recipients: string[];
  plainBody?: string;
  extraContent?: boolean;
  recipientFields?: {to:string[];cc:string[];bcc:string[]};
  files?: {name:string;sha256:string}[];
}
const enc = encodeURIComponent;
const addresses = (raw: string) =>
  addressparser(raw, { flatten: true }).map((person) =>
    person.address.toLowerCase(),
  );

export async function inspectPrivateDraft(
  access: MailAccess,
  draft: PrivateDraft,
  includeBody = false,
): Promise<DraftSnapshot> {
  const path = enc(draft.draftId);
  let snapshot: DraftSnapshot;
  if (access.transport === "imap") {
    const { getImapOutboxDraft } = await import("./imap");
    snapshot = await getImapOutboxDraft(access, draft.draftId, includeBody);
  } else if (access.provider === "google" && includeBody) {
    const {message} = await providerRequest(access, "/drafts/" + path + "?format=raw");
    const parsed = await simpleParser(Buffer.from(message.raw, "base64url"));
    const people = [parsed.to, parsed.cc, parsed.bcc].flat().flatMap(field => field?.value ?? []);
    snapshot = {
      version: message.id, threadId: message.threadId, subject: parsed.subject || "",
      recipients: people.map(person => person.address?.toLowerCase() || "").filter(Boolean),
      ...mimeDraftContent(parsed),
    };
  } else if (access.provider === "google") {
    const { message } = await providerRequest(
      access,
      "/drafts/" + path + "?format=metadata",
    );
    const headers = message?.payload?.headers ?? [];
    const values = (name: string) =>
      headers
        .filter((h: { name: string }) => h.name.toLowerCase() === name)
        .map((h: { value: string }) => h.value)
        .join(", ");
    snapshot = {
      version: message?.id,
      threadId: message?.threadId,
      subject: values("subject"),
      recipients: [
        ...addresses(values("to")),
        ...addresses(values("cc")),
        ...addresses(values("bcc")),
      ],
    };
  } else {
    const m = await providerRequest(
      access,
      "/messages/" +
        path +
        "?$select=id,isDraft,changeKey,conversationId,subject,toRecipients,ccRecipients,bccRecipients" +
        (includeBody ? ",body,hasAttachments" : ""),
      "GET",undefined,includeBody?{nativeBody:true}:undefined,
    );
    if (!m.isDraft)
      throw new MailError(409, "This message is no longer a draft.");
    const recipients = [
      ...(m.toRecipients ?? []),
      ...(m.ccRecipients ?? []),
      ...(m.bccRecipients ?? []),
    ];
    const mapField=(field:{emailAddress:{address:string}}[]|undefined)=>
      (field ?? []).map(p=>p.emailAddress.address.trim().toLowerCase());
    const attachments = includeBody && m.hasAttachments ? await providerRequest(access,"/messages/"+path+"/attachments?$top=100") : undefined;
    const unsupported=Boolean(attachments && (attachments["@odata.nextLink"] || !Array.isArray(attachments.value) ||
      attachments.value.some((f:any)=>f["@odata.type"]!=="#microsoft.graph.fileAttachment" || typeof f.contentBytes!=="string")));
    snapshot = {
      ...(includeBody && {plainBody:m.body?.content, extraContent:unsupported || m.body?.contentType?.toLowerCase()!=="text",
        recipientFields:{to:mapField(m.toRecipients),cc:mapField(m.ccRecipients),bcc:mapField(m.bccRecipients)},
        files:unsupported ? [] : (attachments?.value || []).map((f:any)=>fileDigest(f.name,Buffer.from(f.contentBytes,"base64")))}),
      version: m.changeKey,
      threadId: m.conversationId,
      subject: m.subject,
      recipients: recipients.map(({ emailAddress }) =>
        String(emailAddress.address).trim().toLowerCase(),
      ),
    };
  }
  if (!snapshot.version || !snapshot.threadId || !snapshot.recipients.length) {
    throw new MailError(
      409,
      "Save the draft with a recipient before scheduling.",
    );
  }
  snapshot.recipients = [...new Set(snapshot.recipients)];
  return snapshot;
}

export async function checkPrivateRecipients(recipients: string[]) {
  await prepareInbox();
  const domains = recipients.map((address) => address.split("@").at(-1));
  const { rowCount } = await pool.query(
    `SELECT 1 FROM agent_dnc WHERE lower(trim(email))=ANY($1) OR lower(trim(domain))=ANY($2)
     UNION ALL SELECT 1 FROM directory_instantly_leads WHERE blocked AND lower(trim(email))=ANY($1) LIMIT 1`,
    [recipients, domains],
  );
  if (rowCount)
    throw new InboxError(409, "A recipient is on the do-not-contact list.");
  for (const recipient of recipients) {
    const contact = await readLead("email:" + recipient);
    if (contact && ["opt_out", "dnc"].includes(contact.lead.status)) {
      throw new InboxError(409, "A recipient is on the do-not-contact list.");
    }
  }
}

export async function deliverPrivateDraft(
  access: MailAccess,
  draftId: string,
  threadId: string,
) {
  if (access.transport === "imap") {
    const { sendImapDraft } = await import("./imap");
    return (await sendImapDraft(access, draftId)).threadId;
  }
  if (access.provider === "google") {
    const sent = await providerRequest(access, "/drafts/send", "POST", {
      id: draftId,
    });
    return String(sent.threadId || threadId);
  }
  await sendMailDraft(access, draftId);
  return threadId;
}

// A thread is surfaced only after its provider has confirmed that no addressed
// recipient has replied. Recheck while surfaced so a later reply clears it.
export async function checkPrivateReminders() {
  const { rows } = await pool.query(
    `WITH candidate AS (
       SELECT id FROM lead_mail_outbox WHERE mailbox_id IS NOT NULL AND state='sent'
       AND remind_at<=now() AND NOT reminder_replied
       AND (reminder_checked_at IS NULL OR reminder_checked_at<now()-interval '1 minute')
       ORDER BY reminder_checked_at NULLS FIRST,remind_at LIMIT 1 FOR UPDATE SKIP LOCKED)
     UPDATE lead_mail_outbox o SET reminder_checked_at=now() FROM candidate c WHERE o.id=c.id
     RETURNING o.id,o.mailbox_id,o.mailbox_owner,o.thread_id,o.started_at,o.recipients`,
  );
  if (!rows.length) return false;
  const item = rows[0];
  try {
    const access = await getStaffMailboxAccess(
      item.mailbox_owner,
      item.mailbox_id,
    );
    const thread = await readMailThread(access, item.thread_id);
    const replied = thread.some(
      (message) =>
        !message.draftId &&
        new Date(message.date) >= new Date(item.started_at) &&
        addresses(message.from).some(
          (sender) =>
            sender !== access.email.toLowerCase() &&
            item.recipients.includes(sender),
        ),
    );
    await pool.query(
      "UPDATE lead_mail_outbox SET reminder_ready=$2,reminder_replied=$3 WHERE id=$1",
      [item.id, thread.length > 0 && !replied, replied],
    );
  } catch {
    await pool.query(
      "UPDATE lead_mail_outbox SET reminder_ready=false WHERE id=$1",
      [item.id],
    );
  }
  return true;
}
