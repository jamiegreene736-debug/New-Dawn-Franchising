import MailComposer from "nodemailer/lib/mail-composer";
import nodemailer, { type SendMailOptions } from "nodemailer";
import { InboxError } from "../lead-inbox-instantly";
import { getStaffMailboxAccess, MailError, type MailAccess } from "./access";
import { listStaffAccounts } from "./imap-access";
import { providerRequest } from "./provider";

// Never treat an address from the browser or a queued job as permission to send.
// Resolve the connection again at delivery in case it has been disconnected.
export async function resolveLeadSender(owner: string | undefined, requested: string) {
  const email = (owner === "admin" ? process.env.ADMIN_EMAIL : owner)?.trim().toLowerCase();
  if (!email || requested !== email || !email.endsWith("@newdawnfranchising.com"))
    throw new InboxError(403, "Select your own work email to reply.");
  const account = (await listStaffAccounts(email)).find(
    a => a.provider === "google" && a.email === email && !a.shared,
  );
  if (!account) throw new InboxError(409, "Connect your work Gmail before sending.");
  try {
    const access = await getStaffMailboxAccess(email, account.id);
    if (access.provider === "google" && access.email === email) return access;
  } catch (error) {
    if (!(error instanceof MailError)) throw error;
    if (error.status >= 500) throw new InboxError(503, "Gmail is temporarily unavailable.");
  }
  throw new InboxError(409, "Reconnect your work Gmail before sending.");
}

export async function sendStaffLeadMail(access: MailAccess, mail: SendMailOptions) {
  if (access.transport === "imap") {
    if (!access.imapPassword) throw new InboxError(409, "Reconnect your work Gmail.");
    const smtp = nodemailer.createTransport({
      host: "smtp.gmail.com", port: 465, secure: true,
      auth: { user: access.email, pass: access.imapPassword },
      connectionTimeout: 15000, socketTimeout: 30000,
      disableFileAccess: true, disableUrlAccess: true,
    });
    try {
      const result = await smtp.sendMail(mail);
      return { success: !!result.accepted.length && !result.rejected.length, messageId: result.messageId };
    } finally {
      smtp.close();
    }
  }
  // Gmail API derives the envelope from the MIME headers, including blind copies.
  const mime = new MailComposer(mail).compile();
  mime.keepBcc = true;
  const raw = await mime.build();
  const sent = await providerRequest(access, "/messages/send", "POST", { raw: raw.toString("base64url") });
  return { success: !!sent.id, messageId: mail.messageId };
}
