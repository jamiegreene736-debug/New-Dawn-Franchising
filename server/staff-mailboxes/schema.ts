import { mailMcpSchema } from "./mcp-grants";
import { privateTriageSchema } from "./triage";
import { archiveRuleSchema } from "./archive-rules";

import { offlineSendSchema } from "./offline-send";

export const staffMailboxSchema = [
  offlineSendSchema,
  privateTriageSchema,
  ...archiveRuleSchema,
  `CREATE TABLE IF NOT EXISTS staff_gmail_passwords (
    email text PRIMARY KEY, password_ciphertext text NOT NULL, updated_by text NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS staff_gmail_verification_limits (
    owner_id text NOT NULL, email text NOT NULL, window_start timestamptz NOT NULL,
    attempts int NOT NULL, PRIMARY KEY(owner_id,email)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_mailboxes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, provider text NOT NULL,
    email text NOT NULL, tokens text NOT NULL, UNIQUE(owner_id,provider,email)
  )`,
  mailMcpSchema,
  `CREATE TABLE IF NOT EXISTS staff_mailbox_oauth (
    state_hash text PRIMARY KEY, session_hash text NOT NULL, owner_id text NOT NULL,
    provider text NOT NULL, verifier text NOT NULL, expires_at timestamptz NOT NULL
  )`,
];
