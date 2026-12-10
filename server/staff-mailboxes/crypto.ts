import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

export class MailError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}
export function encryptionKey() {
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
