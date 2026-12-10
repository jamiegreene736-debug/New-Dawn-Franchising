import { createHash } from "node:crypto";
import { ALL_SENDER_PROFILES, FRANCHISING_MAILBOX, getSenderPassword } from "../email-service";
import type { StaffAccount } from "../../shared/staff-mailboxes";

export function configuredImapAccounts(owner: string): StaffAccount[] {
  return ALL_SENDER_PROFILES.filter(
    (p) => (p.email === owner || p.email === FRANCHISING_MAILBOX) && getSenderPassword(p),
  ).map((p) => {
    const hex = createHash("sha256")
      .update("new-dawn:imap:" + p.email)
      .digest("hex");
    return {
      id:
        hex.slice(0, 8) +
        "-" +
        hex.slice(8, 12) +
        "-5" +
        hex.slice(13, 16) +
        "-8" +
        hex.slice(17, 20) +
        "-" +
        hex.slice(20, 32),
      provider: "google",
      transport: "imap",
      email: p.email,
      shared: p.email === FRANCHISING_MAILBOX,
    };
  });
}
