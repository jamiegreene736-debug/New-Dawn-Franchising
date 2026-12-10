import MailComposer from "nodemailer/lib/mail-composer";
import { simpleParser } from "mailparser";
import { pixelTag } from "../mail-read-status";
import { MailError } from "./access";

export function trackedBody(body: string, html: boolean, pixel: string) {
  const tag = pixelTag(pixel);
  if (!html)
    return (
      "<div>" +
      body
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\r?\n/g, "<br>") +
      "</div>" +
      tag
    );
  return /<\/body\s*>/i.test(body)
    ? body.replace(/<\/body\s*>/i, tag + "</body>")
    : body + tag;
}
// Rebuild the draft's MIME alternatives without dereferencing HTML or attachment URLs.
export async function trackedMime(
  raw: Buffer,
  pixel: string,
  keepBcc: boolean,
) {
  const parsed = await simpleParser(raw, { skipImageLinks: true });
  const contentType = parsed.headers.get("content-type");
  if (
    typeof contentType === "object" &&
    "value" in contentType &&
    /signed|encrypted|pkcs7/i.test(String(contentType.value))
  )
    throw new MailError(
      400,
      "Read tracking is unavailable for signed or encrypted drafts.",
    );
  const unique = new Set(
    [parsed.to, parsed.cc, parsed.bcc].flatMap((group) =>
      (Array.isArray(group) ? group : group ? [group] : []).flatMap((field) =>
        field.value
          .map((value) => value.address?.toLowerCase())
          .filter(Boolean),
      ),
    ),
  );
  if (unique.size !== 1)
    throw new MailError(409, "Choose one recipient for read tracking.");
  const fields = (group: typeof parsed.to) =>
    (Array.isArray(group) ? group : group ? [group] : [])
      .map((data) => data.text)
      .join(", ");
  const mime = new MailComposer({
    from: parsed.from?.text,
    to: fields(parsed.to),
    cc: fields(parsed.cc),
    bcc: fields(parsed.bcc),
    replyTo: parsed.replyTo?.text,
    messageId: parsed.messageId,
    references: parsed.references,
    inReplyTo: parsed.inReplyTo,
    subject: parsed.subject,
    text: parsed.text,
    html: trackedBody(parsed.html || parsed.text || "", !!parsed.html, pixel),
    attachments: parsed.attachments.map((file) => ({
      filename: file.filename || "attachment",
      content: file.content,
      contentType: file.contentType,
      cid: file.cid,
      contentDisposition:
        file.contentDisposition === "inline" ? "inline" : "attachment",
    })),
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  mime.keepBcc = keepBcc;
  return mime.build();
}
