import nodemailer from "nodemailer";
import { createImapClient, closeImapClient } from "../imap-client";
import { MailError } from "./crypto";

export function googleCredentialError(error: unknown, email: string): MailError | undefined {
  if (!(error instanceof Error)) return;
  const rejected = ("authenticationFailed" in error && error.authenticationFailed) ||
    ("code" in error && error.code === "EAUTH");
  if (rejected) {
    return new MailError(
      409,
      `Google rejected the app password for ${email}. Reconnect this mailbox with a current Google app password.`,
      "gmail_credentials_rejected",
    );
  }
}

export async function verifyGoogleAppPassword(email: string, password: string): Promise<void> {
  const auth = { user: email, pass: password };
  try {
    const imap = createImapClient(
      { host: "imap.gmail.com", port: 993, secure: true, auth, logger: false },
      "mailbox verification",
    );
    try {
      await imap.connect();
    } finally {
      await closeImapClient(imap, "mailbox verification");
    }
    const smtp = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth,
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 20_000,
      logger: false,
      debug: false,
    });
    try {
      await smtp.verify();
    } finally {
      smtp.close();
    }
  } catch (error) {
    throw googleCredentialError(error, email) ?? new MailError(503, "Could not reach Google to verify this mailbox. Try again.");
  }
}
