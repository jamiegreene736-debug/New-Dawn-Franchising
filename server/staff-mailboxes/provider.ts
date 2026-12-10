import { load } from "cheerio";
import MailComposer from "nodemailer/lib/mail-composer";
import { simpleParser } from "mailparser";
import type { MailAttachment, MailCompose, MailFolder, MailMessage } from "../../shared/staff-mailboxes";
import { MailError, type MailAccess, seal, unseal } from "./access";

import {
  attachImap,
  imapAttachment,
  imapFile,
  imapFolders,
  imapMarkRead,
  imapThread,
  listImap,
  saveImapDraft,
  sendImapDraft,
} from "./imap";

const gmail = "https://gmail.googleapis.com/gmail/v1/users/me";
const graph = "https://graph.microsoft.com/v1.0/me";
const enc = encodeURIComponent;
type Json = Record<string, any>;
export async function providerRequest(
  a: MailAccess,
  path: string,
  method = "GET",
  body?: unknown,
  options?: { html?: boolean; ifMatch?: string },
): Promise<Json> {
  if (a.transport === "imap") throw new MailError(409, "This action requires an OAuth mailbox connection");
  const response = await fetch((a.provider === "google" ? gmail : graph) + path, {
    method,
    redirect: "error",
    signal: AbortSignal.timeout(25000),
    headers: {
      Authorization: "Bearer " + a.accessToken,
      "Content-Type": "application/json",
      ...(a.provider === "microsoft"
        ? {
            Prefer:
              'outlook.body-content-type="' + (options?.html ? "html" : "text") + '", IdType="ImmutableId"',
          }
        : {}),
      ...(options?.ifMatch ? { "If-Match": options.ifMatch } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 404) throw new MailError(404, "Message or folder no longer exists");
    if (response.status === 401 || response.status === 403)
      throw new MailError(409, "Reconnect the mailbox and grant the requested permissions");
    if (response.status === 429) throw new MailError(429, "Mailbox is busy. Try again shortly.");
    throw new MailError(502, "The mailbox provider could not complete this action");
  }
  const text = await response.text();
  return text ? JSON.parse(text) : {};
}
function header(part: Json, name: string) {
  return String(part.headers?.find((h: Json) => h.name.toLowerCase() === name)?.value || "");
}
function summarizeGoogle(m: Json, draftId?: string): MailMessage {
  const part = m.payload || {};
  const attachments: MailAttachment[] = [],
    plain: string[] = [],
    html: string[] = [];
  const visit = (p: Json) => {
    if (p.filename && (p.body?.attachmentId || typeof p.body?.data === "string"))
      attachments.push({
        id: p.body.attachmentId || "part:" + (p.partId ?? ""),
        name: p.filename,
        size: p.body.size,
      });
    else if (!p.filename && p.body?.data && ["text/plain", "text/html"].includes(p.mimeType)) {
      const value = Buffer.from(p.body.data, "base64url").toString("utf8");
      if (p.mimeType === "text/plain") plain.push(value);
      else {
        const $ = load(value);
        $("style,script,head").remove();
        $("br,p,div,tr").append("\n");
        html.push($.text());
      }
    }
    (p.parts || []).forEach(visit);
  };
  visit(part);
  return {
    id: m.id,
    threadId: m.threadId,
    draftId,
    subject: header(part, "subject"),
    from: header(part, "from"),
    to: header(part, "to"),
    cc: header(part, "cc"),
    bcc: header(part, "bcc"),
    replyTo: header(part, "reply-to"),
    date: new Date(Number(m.internalDate || 0)).toISOString(),
    body: plain.join("\n") || html.join("\n") || m.snippet || "",
    unread: (m.labelIds || []).includes("UNREAD"),
    attachments,
    messageId: header(part, "message-id"),
    references: header(part, "references"),
  };
}
const graphFields =
  "id,conversationId,subject,from,toRecipients,ccRecipients,bccRecipients,replyTo,receivedDateTime,bodyPreview,hasAttachments,isRead,isDraft";
function summarizeMicrosoft(m: Json): MailMessage {
  const list = (people: Json[]) =>
    (people || [])
      .map((p) => p.emailAddress?.address)
      .filter(Boolean)
      .join(", ");
  return {
    id: m.id,
    threadId: m.conversationId || m.id,
    draftId: m.isDraft ? m.id : undefined,
    subject: m.subject || "",
    from: m.from?.emailAddress?.address || "",
    to: list(m.toRecipients),
    cc: list(m.ccRecipients),
    bcc: list(m.bccRecipients),
    replyTo: list(m.replyTo),
    date: m.receivedDateTime || "",
    body: m.body?.content ?? m.bodyPreview ?? "",
    unread: !m.isRead,
    attachments: (m.attachments || [])
      .filter((v: Json) => v["@odata.type"] === "#microsoft.graph.fileAttachment")
      .map((v: Json) => ({ id: v.id, name: v.name, size: v.size })),
  };
}
const folders = { inbox: "inbox", sent: "sentitems", drafts: "drafts", all: "" } as const;
function cursorBinding(a: MailAccess, folder: string, q: string) {
  return JSON.stringify(["mailpage", a.email, a.provider, folder, q]);
}
function graphPath(next: string) {
  const url = new URL(next);
  const path = url.pathname.replace(/^\/v1\.0\/(?:me|users\/[^/]+)(?=\/)/, "");
  if (url.origin !== "https://graph.microsoft.com" || path === url.pathname)
    throw new MailError(502, "Invalid mailbox page");
  return path + url.search;
}
export async function listMail(
  a: MailAccess,
  {
    folder,
    q = "",
    cursor,
    nativeFolder,
    imapCriteria,
  }: {
    folder: MailFolder;
    q?: string;
    cursor?: string;
    nativeFolder?: string;
    imapCriteria?: { terms: string[]; since?: Date; before?: Date };
  },
) {
  if (a.transport === "imap") return listImap(a, { folder, q, cursor, nativeFolder, imapCriteria });
  const binding = cursorBinding(a, nativeFolder || folder, q);
  let page = "";
  if (cursor) {
    try {
      page = unseal(cursor, binding);
    } catch {
      throw new MailError(400, "Invalid mailbox page");
    }
  }
  let messages: MailMessage[] = [],
    next: string | undefined;
  if (a.provider === "google") {
    const drafts = folder === "drafts";
    const query = new URLSearchParams({
      maxResults: "16",
      ...(page ? { pageToken: page } : {}),
      ...(q ? { q } : {}),
    });
    if (nativeFolder) query.set("labelIds", nativeFolder);
    else if (!drafts && folder !== "all") query.set("labelIds", folder.toUpperCase());
    const items = await providerRequest(a, (drafts ? "/drafts?" : "/messages?") + query);
    const rows: Json[] = drafts ? items.drafts || [] : items.messages || [];
    for (let i = 0; i < rows.length; i += 4) {
      const group = await Promise.all(
        rows.slice(i, i + 4).map(async (row) => {
          const id = drafts ? row.message.id : row.id;
          try {
            return summarizeGoogle(
              await providerRequest(a, "/messages/" + enc(id) + "?format=metadata"),
              drafts ? row.id : undefined,
            );
          } catch (err) {
            if (err instanceof MailError && err.status === 404) return null;
            throw err;
          }
        }),
      );
      messages.push(...group.filter((m): m is MailMessage => m !== null));
    }
    next = items.nextPageToken;
  } else {
    const query = new URLSearchParams({ $top: "25", $select: graphFields });
    if (q) query.set("$search", '"' + q.replace(/["\\]/g, " ") + '"');
    else query.set("$orderby", "receivedDateTime desc");
    const folderPath = nativeFolder
      ? "/mailFolders/" + enc(nativeFolder)
      : folder === "all"
        ? ""
        : "/mailFolders/" + folders[folder];
    const path = folderPath + "/messages?" + query;
    const data = await providerRequest(a, page ? graphPath(page) : path);
    messages = data.value.map(summarizeMicrosoft);
    next = data["@odata.nextLink"];
  }
  return { messages, next: next ? seal(next, binding) : null };
}
export async function readMailThread(a: MailAccess, threadId: string): Promise<MailMessage[]> {
  if (a.transport === "imap") return imapThread(a, threadId);
  if (a.provider === "google") {
    const data = await providerRequest(a, "/threads/" + enc(threadId) + "?format=full");
    return (data.messages || []).map((m: Json) => summarizeGoogle(m));
  }
  const params = new URLSearchParams({
    $filter: "conversationId eq '" + threadId.replace(/'/g, "''") + "'",
    $select: graphFields + ",body",
    $top: "50",
    $expand: "attachments($select=id,name,size)",
  });
  const all: MailMessage[] = [];
  let path = "/messages?" + params;
  while (path) {
    const data = await providerRequest(a, path);
    all.push(...data.value.map(summarizeMicrosoft));
    path = data["@odata.nextLink"] ? graphPath(data["@odata.nextLink"]) : "";
  }
  return all.sort((a, b) => a.date.localeCompare(b.date));
}

const recipients = (list: string[]) => list.map((address) => ({ emailAddress: { address } }));
type DraftFile = { filename: string; content: Buffer; contentType?: string; cid?: string };
async function googleDraft(a: MailAccess, data: MailCompose) {
  let files: DraftFile[] = [];
  let threadId: string | undefined, inReplyTo: string | undefined, references: string | undefined;
  if (data.draftId) {
    const old = await providerRequest(a, "/drafts/" + enc(data.draftId) + "?format=raw");
    const parsed = await simpleParser(Buffer.from(old.message.raw, "base64url"));
    files = parsed.attachments.map((x) => ({
      filename: x.filename || "attachment",
      content: x.content,
      contentType: x.contentType,
      cid: x.cid,
    }));
    threadId = old.message.threadId;
    inReplyTo = parsed.inReplyTo;
    references = Array.isArray(parsed.references) ? parsed.references.join(" ") : parsed.references;
  }
  if (!data.draftId && data.forwardId) {
    const original = await providerRequest(a, "/messages/" + enc(data.forwardId) + "?format=raw");
    const parsed = await simpleParser(Buffer.from(original.raw, "base64url"));
    files = parsed.attachments.map((x) => ({
      filename: x.filename || "attachment",
      content: x.content,
      contentType: x.contentType,
      cid: x.cid,
    }));
  }
  if (data.replyId) {
    const source = summarizeGoogle(
      await providerRequest(a, "/messages/" + enc(data.replyId) + "?format=metadata"),
    );
    threadId = source.threadId;
    inReplyTo = source.messageId;
    references = [source.references, source.messageId].filter(Boolean).join(" ");
  }
  const mime = new MailComposer({
    from: a.email,
    to: data.to,
    cc: data.cc,
    bcc: data.bcc,
    subject: data.subject,
    text: data.body,
    inReplyTo,
    references,
    attachments: files,
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  // Gmail delivers the literal RFC 822 envelope including its Bcc recipients.
  mime.keepBcc = true;
  const raw = (await mime.build()).toString("base64url");
  return providerRequest(
    a,
    data.draftId ? "/drafts/" + enc(data.draftId) : "/drafts",
    data.draftId ? "PUT" : "POST",
    { message: { threadId, raw } },
  );
}
export async function saveMailDraft(a: MailAccess, data: MailCompose) {
  if (a.transport === "imap") return saveImapDraft(a, data);
  if (a.provider === "google") return (await googleDraft(a, data)).id as string;
  let draftId = data.draftId;
  if (!draftId && data.replyId)
    draftId = (await providerRequest(a, "/messages/" + enc(data.replyId) + "/createReply", "POST", {})).id;
  if (!draftId && data.forwardId)
    draftId = (await providerRequest(a, "/messages/" + enc(data.forwardId) + "/createForward", "POST", {}))
      .id;
  const payload = {
    subject: data.subject,
    body: { contentType: "Text", content: data.body },
    toRecipients: recipients(data.to),
    ccRecipients: recipients(data.cc),
    bccRecipients: recipients(data.bcc),
  };
  return (
    await providerRequest(
      a,
      draftId ? "/messages/" + enc(draftId) : "/messages",
      draftId ? "PATCH" : "POST",
      payload,
    )
  ).id as string;
}
export async function sendMailDraft(a: MailAccess, id: string) {
  if (a.transport === "imap") return sendImapDraft(a, id);
  if (a.provider === "google") await providerRequest(a, "/drafts/send", "POST", { id });
  else await providerRequest(a, "/messages/" + enc(id) + "/send", "POST");
}
export async function markMailRead(a: MailAccess, id: string, read: boolean) {
  if (a.transport === "imap") return imapMarkRead(a, id, read);
  if (a.provider === "google")
    await providerRequest(
      a,
      "/messages/" + enc(id) + "/modify",
      "POST",
      read ? { removeLabelIds: ["UNREAD"] } : { addLabelIds: ["UNREAD"] },
    );
  else await providerRequest(a, "/messages/" + enc(id), "PATCH", { isRead: read });
}
export async function attachmentBytes(a: MailAccess, message: string, id: string) {
  if (a.transport === "imap") return imapAttachment(a, message, id);
  if (a.provider === "google" && id.startsWith("part:")) {
    const msg = await providerRequest(a, "/messages/" + enc(message) + "?format=full");
    const pending = [msg.payload];
    while (pending.length) {
      const part = pending.pop();
      if (part?.filename && (part.partId ?? "") === id.slice(5) && typeof part.body?.data === "string")
        return Buffer.from(part.body.data, "base64url");
      pending.push(...(part?.parts || []));
    }
    throw new MailError(404, "Attachment unavailable");
  }
  const data = await providerRequest(a, "/messages/" + enc(message) + "/attachments/" + enc(id));
  if (typeof (data.data ?? data.contentBytes) !== "string")
    throw new MailError(404, "Attachment unavailable");
  return Buffer.from(data.data ?? data.contentBytes, "base64url");
}

export async function attachToMailDraft(a: MailAccess, draftId: string, filename: string, bytes: Buffer) {
  if (a.transport === "imap") {
    await attachImap(a, draftId, filename, bytes);
    return;
  }
  if (a.provider === "microsoft") {
    await providerRequest(a, "/messages/" + enc(draftId) + "/attachments", "POST", {
      "@odata.type": "#microsoft.graph.fileAttachment",
      name: filename,
      contentType: "application/octet-stream",
      contentBytes: bytes.toString("base64"),
    });
    return;
  }
  const draft = await providerRequest(a, "/drafts/" + enc(draftId) + "?format=raw");
  const original = await simpleParser(Buffer.from(draft.message.raw, "base64url"));
  const attachments = original.attachments.map((f) => ({
    filename: f.filename || "attachment",
    content: f.content,
    contentType: f.contentType,
    cid: f.cid,
  }));
  const addressText = (field: typeof original.to) =>
    Array.isArray(field) ? field.map((v) => v.text).join(", ") : field?.text;
  const mime = new MailComposer({
    from: a.email,
    to: addressText(original.to),
    cc: addressText(original.cc),
    bcc: addressText(original.bcc),
    subject: original.subject,
    text: original.text,
    html: original.html || undefined,
    inReplyTo: original.inReplyTo,
    references: original.references,
    attachments: [...attachments, { filename, content: bytes }],
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  mime.keepBcc = true;
  await providerRequest(a, "/drafts/" + enc(draftId), "PUT", {
    message: { threadId: draft.message.threadId, raw: (await mime.build()).toString("base64url") },
  });
}

export async function mailFolders(a: MailAccess): Promise<{ id: string; name: string }[]> {
  if (a.transport === "imap") return imapFolders(a);
  if (a.provider === "google") {
    const data = await providerRequest(a, "/labels");
    return data.labels.filter((v: Json) => v.type === "user").map((v: Json) => ({ id: v.id, name: v.name }));
  }
  const folders: { id: string; name: string }[] = [];
  let path = "/mailFolders?$select=id,displayName&$top=100";
  while (path) {
    const data = await providerRequest(a, path);
    folders.push(...data.value.map((v: Json) => ({ id: v.id, name: v.displayName })));
    path = data["@odata.nextLink"] ? graphPath(data["@odata.nextLink"]) : "";
  }
  return folders;
}
export async function fileMail(a: MailAccess, id: string, folder: string) {
  if (a.transport === "imap") return imapFile(a, id, folder);
  if (a.provider === "google")
    await providerRequest(a, "/messages/" + enc(id) + "/modify", "POST", { addLabelIds: [folder] });
  else await providerRequest(a, "/messages/" + enc(id) + "/move", "POST", { destinationId: folder });
}

export async function archiveMailThread(a: MailAccess, id: string): Promise<void> {
  if (a.transport === "imap") {
    const { archiveImapThread } = await import("./imap");
    return archiveImapThread(a, id);
  }
  if (a.provider === "google") {
    await providerRequest(a, "/threads/" + enc(id) + "/modify", "POST", { removeLabelIds: ["INBOX"] });
    return;
  }
  const inbox = await providerRequest(a, "/mailFolders/inbox?$select=id");
  const query = new URLSearchParams({
    $filter: "conversationId eq '" + id.replace(/'/g, "''") + "'",
    $select: "id,parentFolderId",
  });
  let path = "/messages?" + query;
  const messages: string[] = [];
  while (path) {
    const data = await providerRequest(a, path);
    for (const m of data.value) if (m.parentFolderId === inbox.id) messages.push(m.id);
    path = data["@odata.nextLink"] ? graphPath(data["@odata.nextLink"]) : "";
  }
  for (const message of messages)
    await providerRequest(a, "/messages/" + enc(message) + "/move", "POST", { destinationId: "archive" });
}
