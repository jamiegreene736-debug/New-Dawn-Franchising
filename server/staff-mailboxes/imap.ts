import {composeHtml} from "../../shared/mail-compose-format";
import {readFormattedMail} from "./formatted-body";
import { envelopeDisplayName, imapListPreviews } from "./imap-list-preview";
import {mimeDraftContent} from "./draft-content";
import { createHash, randomUUID } from "node:crypto";
import { mailingListAction } from "../../shared/mail-list";
import type { FetchMessageObject, ImapFlow, ListResponse, MessageStructureObject } from "imapflow";
import nodemailer from "nodemailer";
import MailComposer from "nodemailer/lib/mail-composer";
import { simpleParser, type ParsedMail } from "mailparser";
import { automaticHeaders, automaticHeaderBlock, automaticHeader } from "./automatic-headers";
import { environmentImapPassword } from "./imap-access";
import { googleCredentialError } from "./verify-google";
import { createImapClient, closeImapClient } from "../imap-client";
import { MailError, type MailAccess } from "./access";
import type { MailCompose, MailFolder, MailMessage } from "../../shared/staff-mailboxes";

function password(a: MailAccess) {
  const pass = a.imapPassword ?? environmentImapPassword(a.email);
  if (!pass || a.transport !== "imap") throw new MailError(409, "Mailbox credentials are unavailable");
  return pass;
}
async function withClient<T>(a: MailAccess, work: (c: ImapFlow, boxes: ListResponse[]) => Promise<T>) {
  const client = createImapClient(
    {
      host: "imap.gmail.com",
      port: 993,
      secure: true,
      auth: { user: a.email, pass: password(a) },
      logger: false,
    },
    "staff mailbox",
  );
  try {
    try {
      await client.connect();
    } catch (error) {
      throw googleCredentialError(error, a.email) ?? error;
    }
    return await work(client, await client.list());
  } finally {
    await closeImapClient(client, "staff mailbox");
  }
}
function box(boxes: ListResponse[], folder: MailFolder) {
  if (folder === "inbox") return "INBOX";
  const flag = { all: "\\All", drafts: "\\Drafts", sent: "\\Sent", starred: "\\All", trash: "\\Trash" }[folder];
  const found = boxes.find((b) => b.specialUse === flag);
  if (!found) throw new MailError(404, "Mailbox folder unavailable");
  return found.path;
}
const token = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const parseId = (id: string) => {
  try {
    const [path, validity, uid] = JSON.parse(Buffer.from(id, "base64url").toString());
    if (typeof path === "string" && /^\d+$/.test(validity) && Number.isSafeInteger(uid) && uid > 0)
      return { path, validity: String(validity), uid: Number(uid) };
  } catch {}
  throw new MailError(404, "Message not found");
};
const fields = { uid: true, flags: true, labels: true, envelope: true, threadId: true, internalDate: true };
const hasDraftFlag = (row: FetchMessageObject) =>
  Boolean(row.flags?.has("\\Draft") || row.labels?.has("\\Draft") || row.labels?.has("\\Drafts"));
const summary = (row: FetchMessageObject, path: string, validity: string, isDraft = false): MailMessage => {
  const env = row.envelope,
    join = (v?: { address?: string }[]) =>
      v
        ?.map((p) => p.address)
        .filter(Boolean)
        .join(", ") || "";
  return {
    id: token([path, validity, row.uid]),
    threadId: row.threadId ? "tid:" + row.threadId : "mid:" + env?.messageId,
    draftId: isDraft ? env?.messageId : undefined,
    from: join(env?.from),
    fromName: envelopeDisplayName(env?.from),
    toName: envelopeDisplayName(env?.to),
    to: join(env?.to),
    cc: join(env?.cc),
    bcc: join(env?.bcc),
    subject: env?.subject || "",
    date: new Date(row.internalDate || env?.date || 0).toISOString(),
    replyTo: join(env?.replyTo),
    messageId: env?.messageId,
    body: "",
    unread: !row.flags?.has("\\Seen"),
    starred: row.flags?.has("\\Flagged") ?? false,
    trashed: row.labels?.has("\\Trash") ?? false,
    isDraft: isDraft || hasDraftFlag(row),
    sentByMailbox: row.labels?.has("\\Sent") ?? false,
    automated: automaticHeaderBlock(row.headers),
    attachments: [],
  };
};
async function parseFull(row: FetchMessageObject, path: string, validity: string, isDraft = false) {
  const m = summary(row, path, validity, isDraft);
  if(m.isDraft)m.draftVersion=createHash("sha256").update(row.source!).digest("hex");
  const parsed = await simpleParser(row.source!);
  const listHeader = parsed.headerLines.find(line => line.key === "list-unsubscribe");
  if (listHeader) m.mailingList = mailingListAction(listHeader.line.replace(/\r?\n[\t ]+/g, " "));
  const formatted=parsed.html ? readFormattedMail(parsed.html) : undefined;
  m.body = parsed.text || formatted?.text || "";
  if(formatted)m.formattedBody=formatted.nodes;
  m.automated = m.automated || parsed.headerLines.some(h => automaticHeader(h.key, h.line.slice(h.line.indexOf(":") + 1)));
  m.references = Array.isArray(parsed.references) ? parsed.references.join(" ") : parsed.references;
  m.attachments = parsed.attachments.map((f, i) => ({
    id: String(i),
    name: f.filename || "attachment",
    size: f.size,
  }));
  return { m, parsed };
}
async function byId(c: ImapFlow, id: string, full = true) {
  const { path, validity, uid } = parseId(id);
  const opened = await c.mailboxOpen(path);
  if (String(opened.uidValidity) !== validity)
    throw new MailError(404, "Mailbox has changed; refresh the list");
  const row = await c.fetchOne(uid, { ...fields, source: full }, { uid: true });
  if (!row || (full && !row.source)) throw new MailError(404, "Message not found");
  return { row, path, validity };
}
export async function listImap(
  a: MailAccess,
  {
    folder,
    q = "",
    cursor,
    nativeFolder,
    imapCriteria, field="text", unread=false, priority,
  }: {
    folder: MailFolder;
    q?: string;
    cursor?: string;
    nativeFolder?: string;
    field?:import("../../shared/provider-splits").SplitField; unread?:boolean;
    priority?: "important" | "other";
    imapCriteria?: { terms: string[]; since?: Date; before?: Date };
  },
) {
  return withClient(a, async (c, boxes) => {
    const path = nativeFolder || box(boxes, folder),
      opened = await c.mailboxOpen(path, { readOnly: true });
    if (!opened.exists) return { messages: [], next: null };
    const before = cursor ? Number(cursor) : 0;
    if (cursor && (!Number.isSafeInteger(before) || before < 1))
      throw new MailError(400, "Invalid mailbox page");
    const listFields = { ...fields, bodyStructure: true };
    let rows: FetchMessageObject[], next: string | null;
    const starred = !nativeFolder && folder === "starred";
    if (q || imapCriteria || starred || unread || priority) {
      const terms = imapCriteria?.terms ?? (q ? [q] : []);
      // IMAP combines top-level criteria with AND. For multiple TEXT clauses,
      // NOT (NOT term1 OR NOT term2 ...) preserves the same semantics.
      const text =
        terms.length === 1
          ? { [field]: terms[0] }
          : terms.length
            ? { not: { or: terms.map((term) => ({ not: { text: term } })) } }
            : { all: true };
      const uids = await c.search(
        {
          ...text,
          ...(priority ? { gmraw: priority === "important" ? "is:important" : "-is:important" } : {}),
          ...(unread ? {seen:false} : {}),
          ...(starred ? { flagged: true } : {}),
          ...(imapCriteria?.since ? { since: imapCriteria.since } : {}),
          ...(imapCriteria?.before ? { before: imapCriteria.before } : {}),
          ...(before ? { uid: "1:" + Math.max(1, before - 1) } : {}),
        },
        { uid: true },
      );
      const values = (uids || [])
        .filter((v) => !before || v < before)
        .slice(-26)
        .reverse();
      rows = values.length ? await c.fetchAll(values.slice(0, 25), listFields, { uid: true }) : [];
      next = values.length > 25 ? String(values[24]) : null;
    } else {
      const hi = Math.min(opened.exists, before ? before - 1 : opened.exists),
        lo = Math.max(1, hi - 24);
      rows = hi >= lo ? await c.fetchAll(lo + ":" + hi, listFields) : [];
      next = lo > 1 ? String(lo) : null;
    }
    const previews = await imapListPreviews(c, rows);
    const use = boxes.find((b) => b.path === path)?.specialUse;
    return {
      messages: rows
        .sort((a, b) => b.seq - a.seq)
        .map((r) => {
          const message = summary(r, path, String(opened.uidValidity), use === "\\Drafts");
          message.body = previews.get(r.uid) || "";
          if (use === "\\Trash") message.trashed = true;
          return message;
        }),
      next,
    };
  });
}
async function partBytes(c: ImapFlow, uid: number, part: string) {
  const result = await c.download(uid, part, { uid: true });
  const chunks: Buffer[] = [];
  for await (const bytes of result.content) chunks.push(Buffer.from(bytes));
  return Buffer.concat(chunks);
}
async function readPartMessage(
  c: ImapFlow,
  row: FetchMessageObject,
  path: string,
  validity: string,
  isDraft: boolean,
) {
  if (!row.bodyStructure || isDraft || hasDraftFlag(row)) {
    const full = row.source ? row : await c.fetchOne(row.uid, { ...fields, source: true }, { uid: true });
    if (!full || !full.source) throw new MailError(404, "Message not found");
    return (await parseFull(full, path, validity, isDraft)).m;
  }
  const message = summary(row, path, validity, isDraft);
  const plain: MessageStructureObject[] = [],
    html: MessageStructureObject[] = [];
  function visit(part: MessageStructureObject) {
    const filename = part.dispositionParameters?.filename || part.parameters?.name;
    if (filename || part.disposition === "attachment") {
      message.attachments.push({
        id: "part:" + (part.part || "1"),
        name: filename || "attachment",
        size: part.size || 0,
      });
      return;
    }
    if (part.type === "text/plain") plain.push(part);
    else if (part.type === "text/html") html.push(part);
    else part.childNodes?.forEach(visit);
  }
  visit(row.bodyStructure);
  const bodies: string[] = [];
  for (const part of [...plain,...(plain.length ? html.filter(p=>!p.size || p.size<=300000).slice(0,4) : html)]) {
    const data = await partBytes(c, row.uid, part.part || "1");
    let body: string;
    try {
      body = new TextDecoder(part.parameters?.charset || "utf-8").decode(data);
    } catch {
      body = data.toString("utf8");
    }
    if (part.type === "text/html") {
      const formatted=readFormattedMail(body);
      message.formattedBody=[...(message.formattedBody || []),...formatted.nodes].slice(0,1200);
      if(plain.length)continue;
      body=formatted.text;
    }
    bodies.push(body);
  }
  message.body = bodies.join("\n");
  return message;
}
export async function imapThread(a: MailAccess, id: string) {
  return withClient(a, async (c, boxes) => {
    const trash = boxes.find((b) => b.specialUse === "\\Trash")?.path;
    const paths = [box(boxes, "all"), box(boxes, "drafts"), ...(trash ? [trash] : [])],
      found = new Map<string, MailMessage>();
    let thread = id.startsWith("tid:") ? id.slice(4) : "";
    const msgId = id.startsWith("mid:") ? id.slice(4) : "";
    if (!thread && !msgId) throw new MailError(400, "Invalid thread");
    if (!thread) {
      for (const path of paths) {
        await c.mailboxOpen(path, { readOnly: true });
        const ids = await c.search({ header: { "message-id": msgId } }, { uid: true });
        if (ids && ids.length) {
          const row = await c.fetchOne(ids[ids.length - 1], fields, { uid: true });
          if (row && row.envelope?.messageId === msgId) thread = row.threadId || "";
        }
        if (thread) break;
      }
    }
    for (const path of paths) {
      const opened = await c.mailboxOpen(path, { readOnly: true });
      const rows = await c.search(thread ? { threadId: thread } : { header: { "message-id": msgId } }, {
        uid: true,
      });
      if (!rows || !rows.length) continue;
      const metadata = await c.fetchAll(rows, { ...fields, headers: automaticHeaders, bodyStructure: true }, { uid: true });
      for (const row of metadata) {
        const m = await readPartMessage(c, row, path, String(opened.uidValidity), path === paths[1]);
        if (path === trash) m.trashed = true;
        found.set(m.messageId || m.id, m);
      }
    }
    return Array.from(found.values()).sort((a, b) => a.date.localeCompare(b.date));
  });
}
async function findDraft(c: ImapFlow, path: string, id: string) {
  await c.mailboxOpen(path);
  const ids = await c.search({ header: { "message-id": id } }, { uid: true });
  for (const uid of (ids || []).reverse()) {
    const row = await c.fetchOne(uid, { ...fields, source: true }, { uid: true });
    if (row && row.source && row.envelope?.messageId === id) return row;
  }
  throw new MailError(404, "Draft not found; refresh the mailbox");
}
const addresses = (field: ParsedMail["to"]) =>
  (Array.isArray(field) ? field : field ? [field] : []).flatMap((v) =>
    v.value.map((p) => p.address || "").filter(Boolean),
  );
function parts(m: ParsedMail) {
  return m.attachments.map((f) => ({
    filename: f.filename || "attachment",
    content: f.content,
    contentType: f.contentType,
    cid: f.cid,
  }));
}
async function draftMime(
  a: MailAccess,
  data: MailCompose,
  old?: ParsedMail,
  source?: ParsedMail,
  added?: { filename: string; content: Buffer },
) {
  const id = old?.messageId || newMessageId(a.email);
  const files = old ? parts(old) : data.forwardId && source ? parts(source) : [];
  const mime = new MailComposer({
    from: a.email,
    to: data.to,
    cc: data.cc,
    bcc: data.bcc,
    subject: data.subject,
    text: data.preserveBody && old ? old.text || "" : data.body,
    html: added || (data.preserveBody && old) ? old?.html || undefined : composeHtml(data.body,data.format),
    messageId: id,
    inReplyTo: data.replyId ? source?.messageId : old?.inReplyTo,
    references:
      data.replyId && source
        ? [source.references, source.messageId].flat().filter(Boolean).join(" ")
        : old?.references,
    attachments: added ? [...files, added] : files,
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  mime.keepBcc = true;
  return { id, raw: await mime.build() };
}
export async function saveImapDraft(
  a: MailAccess,
  data: MailCompose,
  added?: { filename: string; content: Buffer },
) {
  return withClient(a, async (c, boxes) => {
    const path = box(boxes, "drafts");
    const sourceId = data.replyId || data.forwardId;
    const source = sourceId ? await simpleParser((await byId(c, sourceId)).row.source!) : undefined;
    const old = data.draftId ? await findDraft(c, path, data.draftId) : undefined;
    if(data.expectedVersion && old?.source && createHash("sha256").update(old.source).digest("hex")!==data.expectedVersion)
      throw new MailError(409,"This draft changed. Reopen it before saving.");
    const parsed=old?.source ? await simpleParser(old.source,{skipImageLinks:true}) : undefined;
    const content=added && parsed ? {...data,to:addresses(parsed.to),cc:addresses(parsed.cc),bcc:addresses(parsed.bcc),
      subject:parsed.subject || "",body:parsed.text || ""} : data;
    const { id, raw } = await draftMime(
      a,
      content,
      parsed,
      source,
      added,
    );
    if (!(await c.append(path, raw, ["\\Draft", "\\Seen"])))
      throw new MailError(502, "Draft could not be saved");
    if (old) {
      await c.mailboxOpen(path);
      await c.messageDelete(old.uid, { uid: true });
    }
    return id;
  });
}
export async function imapDraftMeta(a: MailAccess, id: string) {
  return withClient(a, async (c, boxes) => {
    const row = await findDraft(c, box(boxes, "drafts"), id);
    return { row, parsed: await simpleParser(row.source!) };
  });
}
export async function getImapOutboxDraft(a: MailAccess, id: string, includeBody = false) {
  const { row, parsed } = await imapDraftMeta(a, id);
  return {
    ...(includeBody && mimeDraftContent(parsed)),
    version: createHash("sha256").update(row.source!).digest("hex"),
    threadId: "mid:" + id,
    subject: parsed.subject || "",
    recipients: [...addresses(parsed.to), ...addresses(parsed.cc), ...addresses(parsed.bcc)],
  };
}
function newMessageId(email: string) {
  return `<${randomUUID()}@${email.split("@")[1]}>`;
}

export function smtpWireMessage(source: Buffer, messageId: string) {
  const wire = source.toString("latin1");
  const boundary = /\r?\n\r?\n/.exec(wire);
  if (!boundary) throw new MailError(400, "Draft headers are incomplete.");
  const newline = boundary[0].startsWith("\r") ? "\r\n" : "\n";
  const headers = wire
    .slice(0, boundary.index)
    .split(/\r?\n(?=[^ \t])/)
    .filter((header) => !/^(bcc|message-id):/i.test(header));
  headers.push("Message-ID: " + messageId);
  return Buffer.from(headers.join(newline) + wire.slice(boundary.index), "latin1");
}
export async function sendImapDraft(
  a: MailAccess,
  id: string,
  tracking?: { pixel: string; expectedVersion: string },
) {
  return withClient(a, async (c, boxes) => {
    const row = await findDraft(c, box(boxes, "drafts"), id),
      parsed = await simpleParser(row.source!);
    const to = [...addresses(parsed.to), ...addresses(parsed.cc), ...addresses(parsed.bcc)];
    // SMTP needs the envelope Bcc recipients, but Bcc headers must not leave the sender.
    if (tracking && tracking.expectedVersion !== createHash("sha256").update(row.source!).digest("hex"))
      throw new MailError(409, "The draft changed. Review it before sending.");
    // Gmail already knows the saved draft ID. Give the SMTP delivery its own ID
    // so the delivered copy survives removal of the IMAP draft.
    const messageKey = newMessageId(a.email);
    const source = tracking
      ? await (await import("./tracked-mime")).trackedMime(row.source!, tracking.pixel, false)
      : row.source!;
    const raw = smtpWireMessage(source, messageKey);
    const transport = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: a.email, pass: password(a) },
      connectionTimeout: 15000,
      socketTimeout: 30000,
      disableFileAccess: true,
      disableUrlAccess: true,
    });
    try {
      const result = await transport.sendMail({ envelope: { from: a.email, to }, raw });
      const accepted = new Set(result.accepted.map(recipient => recipient.toLowerCase()));
      if (!to.length || !to.every(recipient => accepted.has(recipient.toLowerCase())))
        throw new MailError(502, "Gmail did not confirm acceptance for every recipient.");
    } catch (error) {
      throw googleCredentialError(error, a.email) ?? error;
    } finally {
      transport.close();
    }
    // SMTP already accepted this message. A failed draft cleanup must not trigger redelivery.
    try {
      await c.messageDelete(row.uid, { uid: true });
    } catch {}
    return { threadId: "mid:" + messageKey, messageKey };
  });
}
export async function attachImap(a: MailAccess, id: string, filename: string, content: Buffer) {
  // Add to the exact MIME revision read by saveImapDraft, preserving alternatives, recipients and threading.
  return saveImapDraft(a,{draftId:id,to:[],cc:[],bcc:[],body:"",subject:""},{filename,content});
}
export async function imapAttachment(a: MailAccess, id: string, part: string) {
  return withClient(a, async (c) => {
    if (/^part:\d+(?:\.\d+)*$/.test(part)) {
      const { row } = await byId(c, id, false);
      return partBytes(c, row.uid, part.slice(5));
    }
    const parsed = await simpleParser((await byId(c, id)).row.source!);
    const file = parsed.attachments[Number(part)];
    if (!file) throw new MailError(404, "Attachment not found");
    return file.content;
  });
}
export async function imapMarkRead(a: MailAccess, id: string, read: boolean) {
  return withClient(a, async (c) => {
    const { row } = await byId(c, id, false);
    if (read) await c.messageFlagsAdd(row.uid, ["\\Seen"], { uid: true });
    else await c.messageFlagsRemove(row.uid, ["\\Seen"], { uid: true });
  });
}
export async function imapStar(a: MailAccess, id: string, starred: boolean) {
  return withClient(a, async (c) => {
    const { row } = await byId(c, id, false);
    const flags = ["\\Flagged"];
    const updated = starred
      ? await c.messageFlagsAdd(row.uid, flags, { uid: true })
      : await c.messageFlagsRemove(row.uid, flags, { uid: true });
    if (!updated) throw new MailError(409, "The message could not be updated. Refresh the mailbox.");
  });
}
export async function imapTrash(a: MailAccess, id: string, trashed: boolean) {
  return withClient(a, async (c, boxes) => {
    const { row, path } = await byId(c, id, false);
    const trash = box(boxes, "trash");
    const destination = trashed ? trash : box(boxes, "inbox");
    if (path === destination) return;
    if (boxes.find((b) => b.path === path)?.specialUse === "\\Drafts" || hasDraftFlag(row))
      throw new MailError(409, "Drafts cannot be moved to Trash from this view.");
    if (!trashed && path !== trash) throw new MailError(409, "Refresh Trash before restoring this message.");
    // Do not fall back to COPY followed by expunging a message in Trash.
    if (!c.capabilities.has("MOVE"))
      throw new MailError(409, "This mailbox does not support safely moving messages.");
    if (!(await c.messageMove(row.uid, destination, { uid: true })))
      throw new MailError(409, "The message could not be moved. Refresh the mailbox.");
  });
}
export async function imapFolders(a: MailAccess) {
  return withClient(a, async (_c, boxes) =>
    boxes
      .filter((b) => !b.specialUse && !b.flags.has("\\Noselect"))
      .map((b) => ({ id: b.path, name: b.name })),
  );
}
export async function imapFile(a: MailAccess, id: string, folder: string) {
  return withClient(a, async (c) => {
    const { row } = await byId(c, id, false);
    await c.messageCopy(row.uid, folder, { uid: true });
  });
}

export async function archiveImapThread(a: MailAccess, id: string) {
  await withClient(a, async (c, boxes) => {
    let thread = id.startsWith("tid:") ? id.slice(4) : "";
    if (!thread && id.startsWith("mid:")) {
      const mid = id.slice(4);
      await c.mailboxOpen(box(boxes, "all"), { readOnly: true });
      const candidates = await c.search({ header: { "message-id": mid } }, { uid: true });
      if (candidates && candidates.length) {
        const matches = await c.fetchAll(candidates, { envelope: true, threadId: true }, { uid: true });
        thread = matches.find((m) => m.envelope?.messageId === mid)?.threadId || "";
      }
    }
    if (!thread) return;
    await c.mailboxOpen(box(boxes, "inbox"));
    const rows = await c.search({ threadId: thread }, { uid: true });
    if (rows && rows.length) await c.messageFlagsRemove(rows, ["\\Inbox"], { uid: true, useLabels: true });
  });
}
