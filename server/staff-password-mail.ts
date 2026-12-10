import nodemailer from "nodemailer";
import { staffResetSubject } from "../shared/staff-recovery-mail";
import { getStaffMailboxAccess } from "./staff-mailboxes/access";
import { listStaffAccounts } from "./staff-mailboxes/imap-access";
import { providerRequest } from "./staff-mailboxes/provider";

export async function deliverStaffPasswordReset(email: string, url: string, googleAppPassword?: string) {
  const body = [
    "Someone requested a password reset for your New Dawn staff portal account.",
    "Open this link within 20 minutes to choose a new portal password:",
    url,
    "If you did not request this change, you can ignore this email.",
  ].join("\n\n");

  if (googleAppPassword) {
    await sendSmtp(email, body, email, "smtp.gmail.com", email, googleAppPassword);
    return;
  }

  // The relay is optional. A personal mailbox can deliver its own reset link without
  // copying it to a shared sender's Sent folder, lead history, or marketing tools.
  const relay = process.env.STAFF_RECOVERY_SMTP_HOST?.trim();
  if (relay) {
    const user = process.env.STAFF_RECOVERY_SMTP_USER?.trim();
    const pass = process.env.STAFF_RECOVERY_SMTP_PASSWORD;
    const from = process.env.STAFF_RECOVERY_SMTP_FROM?.trim() || user;
    if (!user || !pass || !from)
      throw new Error("Staff recovery relay configuration is incomplete.");
    await sendSmtp(email, body, from, relay, user, pass);
    return;
  }
  const accounts = await listStaffAccounts(email);
  const account = accounts.find(
    (a) => a.email.toLowerCase() === email && !a.shared,
  );
  if (!account)
    throw new Error(
      "No personal staff recovery delivery method is configured.",
    );
  const access = await getStaffMailboxAccess(email, account.id);
  if (access.email.toLowerCase() !== email)
    throw new Error("Staff recovery delivery identity mismatch.");
  if (access.transport === "imap") {
    if (!access.imapPassword)
      throw new Error("Personal staff mail credentials are unavailable.");
    await sendSmtp(
      email,
      body,
      email,
      "smtp.gmail.com",
      email,
      access.imapPassword,
    );
  } else if (access.provider === "microsoft") {
    await providerRequest(access, "/sendMail", "POST", {
      message: {
        subject: staffResetSubject,
        body: { contentType: "Text", content: body },
        toRecipients: [{ emailAddress: { address: email } }],
      },
      saveToSentItems: false,
    });
  } else {
    const mime = await nodemailer
      .createTransport({
        streamTransport: true,
        buffer: true,
        newline: "windows",
      })
      .sendMail({
        from: email,
        to: email,
        subject: staffResetSubject,
        text: body,
      });
    if (!Buffer.isBuffer(mime.message))
      throw new Error("Recovery email could not be prepared.");
    await providerRequest(access, "/messages/send", "POST", {
      raw: mime.message.toString("base64url"),
    });
  }
}

async function sendSmtp(
  email: string,
  body: string,
  from: string,
  host: string,
  user: string,
  pass: string,
) {
  const transport = nodemailer.createTransport({
    host,
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });
  try {
    const result = await transport.sendMail({
      from,
      to: email,
      subject: staffResetSubject,
      text: body,
    });
    if (
      !result.accepted.some(
        (address) => String(address).toLowerCase() === email,
      )
    )
      throw new Error("Recovery email was not accepted.");
  } finally {
    transport.close();
  }
}
