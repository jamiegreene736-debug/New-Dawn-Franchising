import { pool } from "../db";
import { createHash } from "node:crypto";
import { FRANCHISING_MAILBOX, getSenderPassword, getSenderProfile } from "../email-service";
import type { StaffAccount } from "../../shared/staff-mailboxes";

export function environmentImapPassword(email: string) {
  const profile = getSenderProfile(email);
  return profile && getSenderPassword(profile);
}

export function permittedImapAccounts(owner: string): StaffAccount[] {
  return Array.from(new Set([FRANCHISING_MAILBOX, owner])).map((email) => {
    // Match the original environment-backed mailbox UUID so links, reminders, and drafts survive rotation.
    const hex = createHash("sha256").update("new-dawn:imap:" + email).digest("hex");
    return {
      id: [
        hex.slice(0, 8), hex.slice(8, 12), "5" + hex.slice(13, 16),
        "8" + hex.slice(17, 20), hex.slice(20, 32),
      ].join("-"),
      provider: "google",
      transport: "imap",
      email,
      shared: email === FRANCHISING_MAILBOX,
    };
  });
}

export function configuredImapAccounts(owner: string, managedEmails: string[] = []): StaffAccount[] {
  return permittedImapAccounts(owner).flatMap((account): StaffAccount[] => {
    const environment = Boolean(environmentImapPassword(account.email));
    if (managedEmails.includes(account.email)) {
      return [{ ...account, credentialSource: "managed", environmentFallback: environment }];
    }
    return environment ? [{ ...account, credentialSource: "environment" }] : [];
  });
}

export async function listStaffAccounts(owner: string): Promise<StaffAccount[]> {
  const [oauth, managed] = await Promise.all([
    pool.query("SELECT id,provider,email FROM staff_mailboxes WHERE owner_id=$1 ORDER BY email", [owner]),
    pool.query("SELECT email FROM staff_gmail_passwords WHERE email IN ($1,$2)", [owner, FRANCHISING_MAILBOX]),
  ]);
  const native = configuredImapAccounts(owner, managed.rows.map((row) => row.email));
  return [
    ...oauth.rows.map((row) => ({ ...row, transport: "oauth" })),
    ...native.filter((a) => a.credentialSource === "managed" ||
      !oauth.rows.some((row) => row.provider === a.provider && row.email === a.email)),
  ];
}
