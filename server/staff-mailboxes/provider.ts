import {composeHtml} from "../../shared/mail-compose-format";
import {readFormattedMail} from "./formatted-body";
import { automaticHeader } from "./automatic-headers";
import { mailingListAction } from "../../shared/mail-list";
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
  imapStar,
  imapTrash,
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
  options?: { html?: boolean; nativeBody?:boolean; ifMatch?: string },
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
              options?.nativeBody ? 'IdType="ImmutableId"' : 'outlook.body-content-type="' + (options?.html ? "html" : "text") + '", IdType="ImmutableId"',
          }
        : {}),
      ...(options?.ifMatch ? { "If-Match": options.ifMatch } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    if(response.status===412 && options?.ifMatch)throw new MailError(409,"This draft changed. Reopen it before saving.");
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
  const formatted:NonNullable<MailMessage["formattedBody"]>=[];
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
        const part=readFormattedMail(value);
        html.push(part.text);
        if(formatted.length<1200)formatted.push(...part.nodes.slice(0,1200-formatted.length));
      }
    }
    (p.parts || []).forEach(visit);
  };
  visit(part);
  return {
    id: m.id,
    threadId: m.threadId,
    draftId,
    draftVersion: draftId || m.labelIds?.includes("DRAFT") ? m.id : undefined,
    subject: header(part, "subject"),
    mailingList: mailingListAction(header(part, "list-unsubscribe")),
    from: header(part, "from"),
    to: header(part, "to"),
    cc: header(part, "cc"),
    bcc: header(part, "bcc"),
    replyTo: header(part, "reply-to"),
    date: new Date(Number(m.internalDate || 0)).toISOString(),
    ...(formatted.length && {formattedBody:formatted}),
    body: plain.join("\n") || html.join("\n") || m.snippet || "",
    unread: (m.labelIds || []).includes("UNREAD"),
    starred: (m.labelIds || []).includes("STARRED"),
    trashed: (m.labelIds || []).includes("TRASH"),
    isDraft: Boolean(draftId || m.labelIds?.includes("DRAFT")),
    sentByMailbox: Boolean(m.labelIds?.includes("SENT")),
    automated: (part.headers || []).some((h: Json) => automaticHeader(h.name, h.value || "")),
    attachments,
    messageId: header(part, "message-id"),
    references: header(part, "references"),
  };
}
const graphFields =
  "id,changeKey,conversationId,subject,from,toRecipients,ccRecipients,bccRecipients,replyTo,receivedDateTime,bodyPreview,hasAttachments,isRead,isDraft,flag,parentFolderId";
function summarizeMicrosoft(m: Json, trashId?: string): MailMessage {
  const formatted=m.body?.contentType?.toLowerCase()==="html" ? readFormattedMail(m.body.content || "") : null;
  const list = (people: Json[]) =>
    (people || [])
      .map((p) => p.emailAddress?.address)
      .filter(Boolean)
      .join(", ");
  return {
    id: m.id,
    threadId: m.conversationId || m.id,
    draftId: m.isDraft ? m.id : undefined,
    draftVersion: m.isDraft ? m.changeKey : undefined,
    subject: m.subject || "",
    mailingList: mailingListAction(header({ headers: m.internetMessageHeaders }, "list-unsubscribe")),
    from: m.from?.emailAddress?.address || "",
    to: list(m.toRecipients),
    cc: list(m.ccRecipients),
    bcc: list(m.bccRecipients),
    replyTo: list(m.replyTo),
    date: m.receivedDateTime || "",
    ...(formatted && {formattedBody:formatted.nodes}),
    body: formatted?.text ?? m.body?.content ?? m.bodyPreview ?? "",
    unread: !m.isRead,
    starred: m.flag?.flagStatus === "flagged",
    trashed: Boolean(trashId && m.parentFolderId === trashId),
    isDraft: Boolean(m.isDraft),
    automated: (m.internetMessageHeaders || []).some((h: Json) => automaticHeader(h.name, h.value || "")),
    attachments: (m.attachments || [])
      .filter((v: Json) => v["@odata.type"] === "#microsoft.graph.fileAttachment")
      .map((v: Json) => ({ id: v.id, name: v.name, size: v.size })),
  };
}
const folders = { inbox: "inbox", sent: "sentitems", drafts: "drafts", trash: "deleteditems" } as const;
async function graphTrashId(a: MailAccess) {
  const { id } = await providerRequest(a, "/mailFolders/deleteditems?$select=id");
  if (!id) throw new MailError(502, "Could not identify the mailbox Trash folder");
  return String(id);
}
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
  if (a.transport === "imap") return listImap(a, { folder, q, cursor, nativeFolder, imapCriteria, field, unread, priority });
  const binding = cursorBinding(a, nativeFolder || folder, priority ? JSON.stringify([field,unread,q,priority]) : field==="text" && !unread ? q : JSON.stringify([field,unread,q]));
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
    const normalizedQ=field==="text" || !q ? q : field+':"'+q.replace(/["\\]/g," ")+'"';
    const gmailQ=[normalizedQ,unread?"is:unread":"",priority==="important"?"is:important":priority==="other"?"-is:important":""].filter(Boolean).join(" ");
    const query = new URLSearchParams({
      maxResults: "16",
      ...(page ? { pageToken: page } : {}),
      ...(gmailQ ? { q:gmailQ } : {}),
    });
    if (nativeFolder) query.set("labelIds", nativeFolder);
    else if (!drafts && folder !== "all") query.set("labelIds", folder.toUpperCase());
    if (query.get("labelIds") === "TRASH") query.set("includeSpamTrash", "true");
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
    const starred = !nativeFolder && folder === "starred";
    if (q) query.set("$search", '"' + (field==="text"?"":field+":") + q.replace(/["\\]/g, " ") + '"');
    else if (starred || unread || priority) query.set("$filter", [priority ? "inferenceClassification eq '" + (priority === "important" ? "focused" : "other") + "'" : "", starred?"flag/flagStatus eq 'flagged'":"", unread?"isRead eq false":""].filter(Boolean).join(" and "));
    else query.set("$orderby", "receivedDateTime desc");
    const folderPath = nativeFolder
      ? "/mailFolders/" + enc(nativeFolder)
      : folder === "all" || folder === "starred"
        ? ""
        : "/mailFolders/" + folders[folder];
    const path = folderPath + "/messages?" + query;
    const data = await providerRequest(a, page ? graphPath(page) : path);
    // Graph does not combine message $search with $filter. Apply the flag condition to each search page.
    const rows: Json[] = starred ? data.value.filter((m: Json) => m.flag?.flagStatus === "flagged") : data.value;
    const lookupTrash = nativeFolder || folder === "all" || starred;
    const trashId = lookupTrash && rows.some((m) => m.parentFolderId) ? await graphTrashId(a) : undefined;
    messages = rows.map((m) => {
      const result = summarizeMicrosoft(m, trashId);
      if (!nativeFolder && folder === "trash") result.trashed = true;
      return result;
    }).filter((m) => (!starred || !m.trashed) && (!unread || m.unread));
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
    $select: graphFields + ",body,internetMessageHeaders",
    $top: "50",
    $expand: "attachments($select=id,name,size)",
  });
  const all: Json[] = [];
  let path = "/messages?" + params;
  while (path) {
    const data = await providerRequest(a, path,"GET",undefined,{nativeBody:true});
    all.push(...data.value);
    path = data["@odata.nextLink"] ? graphPath(data["@odata.nextLink"]) : "";
  }
  const trashId = all.some((m) => m.parentFolderId) ? await graphTrashId(a) : undefined;
  return all.map((m) => summarizeMicrosoft(m, trashId)).sort((a, b) => a.date.localeCompare(b.date));
}

const recipients = (list: string[]) => list.map((address) => ({ emailAddress: { address } }));
type DraftFile = { filename: string; content: Buffer; contentType?: string; cid?: string };
async function googleDraft(a: MailAccess, data: MailCompose) {
  let files: DraftFile[] = [];
  let text=data.body,html=composeHtml(data.body,data.format);
  let threadId: string | undefined, inReplyTo: string | undefined, references: string | undefined;
  if (data.draftId) {
    const old = await providerRequest(a, "/drafts/" + enc(data.draftId) + "?format=raw");
    if(data.expectedVersion && data.expectedVersion!==old.message.id) throw new MailError(409,"This draft changed. Reopen it before saving.");
    const parsed = await simpleParser(Buffer.from(old.message.raw, "base64url"),{skipImageLinks:true});
    if(data.preserveBody){text=parsed.text || "";html=parsed.html || undefined;}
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
    text, html,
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
  let draftId = data.draftId,etag:string|undefined;
  if(draftId && data.expectedVersion){
    const current=await providerRequest(a,"/messages/"+enc(draftId)+"?$select=isDraft,changeKey");
    if(!current.isDraft || current.changeKey!==data.expectedVersion || !current["@odata.etag"])
      throw new MailError(409,"This draft changed. Reopen it before saving.");
    etag=current["@odata.etag"];
  }
  if (!draftId && data.replyId)
    draftId = (await providerRequest(a, "/messages/" + enc(data.replyId) + "/createReply", "POST", {})).id;
  if (!draftId && data.forwardId)
    draftId = (await providerRequest(a, "/messages/" + enc(data.forwardId) + "/createForward", "POST", {}))
      .id;
  const html=composeHtml(data.body,data.format);
  const payload = {
    subject: data.subject,
    ...(!(data.draftId && data.preserveBody) && {body:html ? {contentType:"HTML",content:html} : { contentType: "Text", content: data.body }}),
    toRecipients: recipients(data.to),
    ccRecipients: recipients(data.cc),
    bccRecipients: recipients(data.bcc),
  };
  return (
    await providerRequest(
      a,
      draftId ? "/messages/" + enc(draftId) : "/messages",
      draftId ? "PATCH" : "POST",
      payload, etag?{ifMatch:etag}:undefined,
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
export async function starMail(a: MailAccess, id: string, starred: boolean) {
  if (a.transport === "imap") return imapStar(a, id, starred);
  const path = "/messages/" + enc(id);
  if (a.provider === "google") {
    await providerRequest(a, path + "/modify", "POST", starred ? { addLabelIds: ["STARRED"] } : { removeLabelIds: ["STARRED"] });
  } else {
    await providerRequest(a, path, "PATCH", { flag: { flagStatus: starred ? "flagged" : "notFlagged" } });
  }
}
export async function trashMail(a: MailAccess, id: string, trashed: boolean) {
  if (a.transport === "imap") return imapTrash(a, id, trashed);
  const path = "/messages/" + enc(id);
  if (a.provider === "google") {
    const { labelIds = [] } = await providerRequest(a, path + "?format=minimal");
    if (labelIds.includes("DRAFT")) throw new MailError(409, "Drafts cannot be moved to Trash from this view.");
    if (trashed) {
      if (!labelIds.includes("TRASH")) await providerRequest(a, path + "/trash", "POST");
    } else {
      const labels = labelIds.includes("TRASH")
        ? (await providerRequest(a, path + "/untrash", "POST")).labelIds || []
        : labelIds;
      if (!labels.includes("INBOX")) await providerRequest(a, path + "/modify", "POST", { addLabelIds: ["INBOX"] });
    }
    return;
  }
  const [message, trashId] = await Promise.all([
    providerRequest(a, path + "?$select=isDraft,parentFolderId"),
    graphTrashId(a),
  ]);
  if (message.isDraft) throw new MailError(409, "Drafts cannot be moved to Trash from this view.");
  if ((message.parentFolderId === trashId) !== trashed) {
    await providerRequest(a, path + "/move", "POST", { destinationId: trashed ? "deleteditems" : "inbox" });
  }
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
  const original = await simpleParser(Buffer.from(draft.message.raw, "base64url"),{skipImageLinks:true});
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
