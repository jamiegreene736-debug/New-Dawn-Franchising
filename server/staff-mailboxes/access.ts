import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import type { Request } from "express";
import type { MailProvider } from "../../shared/staff-mailboxes";
import { pool } from "../db";
import { configuredImapAccounts } from "./imap-access";

export class MailError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export interface MailAccess {
  accessToken: string;
  provider: MailProvider;
  email: string;
  transport?: "imap" | "oauth";
}
export interface MailTokens {
  access: string;
  refresh: string;
  expires: number;
}
export function staffMailboxOwner(req: Request): string {
  const id = req.session?.adminId;
  const owner = id === "admin" ? process.env.ADMIN_EMAIL : id;
  if (!owner) throw new MailError(401, "Staff login required");
  return owner.trim().toLowerCase();
}
function encryptionKey() {
  const key = Buffer.from(process.env.STAFF_MAILBOX_ENCRYPTION_KEY || "", "base64");
  if (key.length !== 32) throw new MailError(503, "Staff mailbox encryption is not configured");
  return key;
}
export function seal(text: string, binding: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(binding));
  const data = Buffer.concat([cipher.update(text, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}
export function unseal(text: string, binding: string): string {
  const [iv, tag, data] = text.split(".").map((part) => Buffer.from(part, "base64url"));
  const cipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(binding));
  cipher.setAuthTag(tag);
  return Buffer.concat([cipher.update(data), cipher.final()]).toString();
}
export function providerConfig(provider: MailProvider) {
  encryptionKey();
  const base = process.env.STAFF_OAUTH_BASE_URL;
  const prefix = provider === "google" ? "STAFF_GOOGLE" : "STAFF_MICROSOFT";
  const clientId = process.env[prefix + "_CLIENT_ID"],
    secret = process.env[prefix + "_CLIENT_SECRET"];
  if (!base || !clientId || !secret) throw new MailError(503, "Mailbox connection is not configured");
  const origin = new URL(base);
  if (
    origin.protocol !== "https:" &&
    !(origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname))
  ) {
    throw new MailError(503, "Mailbox redirect URL requires HTTPS");
  }
  const microsoft = "https://login.microsoftonline.com/common/oauth2/v2.0";
  return {
    clientId,
    secret,
    redirect: origin.origin + "/api/crm/mailboxes/oauth/" + provider,
    auth: provider === "google" ? "https://accounts.google.com/o/oauth2/v2/auth" : microsoft + "/authorize",
    token: provider === "google" ? "https://oauth2.googleapis.com/token" : microsoft + "/token",
    scope:
      provider === "google"
        ? "https://www.googleapis.com/auth/gmail.modify https://www.googleapis.com/auth/calendar.events"
        : "offline_access User.Read Mail.ReadWrite Mail.Send Calendars.ReadWrite",
  };
}
export async function tokenExchange(
  provider: MailProvider,
  fields: Record<string, string>,
  previous = "",
): Promise<MailTokens> {
  const cfg = providerConfig(provider);
  const res = await fetch(cfg.token, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    body: new URLSearchParams({ ...fields, client_id: cfg.clientId, client_secret: cfg.secret }),
  });
  if (!res.ok)
    throw new MailError(
      res.status >= 500 || res.status === 429 ? 503 : 409,
      res.status >= 500 || res.status === 429
        ? "Mailbox provider is temporarily unavailable"
        : "Reconnect this mailbox to restore access",
    );
  const data = await res.json();
  if (!data.access_token || !(data.refresh_token || previous))
    throw new MailError(409, "Mailbox provider did not grant offline access");
  return {
    access: data.access_token,
    refresh: data.refresh_token || previous,
    expires: Date.now() + Number(data.expires_in || 3600) * 1000,
  };
}
export function tokenBinding(owner: string, provider: MailProvider, email: string) {
  return JSON.stringify(["mailbox", owner, provider, email]);
}
export async function getStaffMailboxAccess(ownerId: string, mailboxId: string): Promise<MailAccess> {
  if (!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(mailboxId))
    throw new MailError(404, "Mailbox not found");
  const legacy = configuredImapAccounts(ownerId).find((a) => a.id === mailboxId);
  if (legacy) return { accessToken: "", provider: "google", email: legacy.email, transport: "imap" };
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT * FROM staff_mailboxes WHERE id=$1 AND owner_id=$2 FOR UPDATE",
      [mailboxId, ownerId],
    );
    if (!rows.length) throw new MailError(404, "Mailbox not found");
    const { provider, email } = rows[0];
    const binding = tokenBinding(ownerId, provider, email);
    let tokens: MailTokens = JSON.parse(unseal(rows[0].tokens, binding));
    if (tokens.expires < Date.now() + 60000) {
      tokens = await tokenExchange(
        provider,
        { grant_type: "refresh_token", refresh_token: tokens.refresh },
        tokens.refresh,
      );
      await client.query("UPDATE staff_mailboxes SET tokens=$2 WHERE id=$1", [
        mailboxId,
        seal(JSON.stringify(tokens), binding),
      ]);
    }
    await client.query("COMMIT");
    return { provider, email, accessToken: tokens.access, transport: "oauth" };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
