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
  `ALTER TABLE staff_mail_mcp_grants ADD COLUMN IF NOT EXISTS allow_drafts boolean NOT NULL DEFAULT false`,
  `CREATE TABLE IF NOT EXISTS staff_mail_mcp_draft_requests (
    account_id uuid NOT NULL REFERENCES staff_mail_mcp_grants(account_id) ON DELETE CASCADE,
    request_key uuid NOT NULL, content_hash text NOT NULL, draft_id text,
    PRIMARY KEY(account_id, request_key)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_mailbox_oauth (
    state_hash text PRIMARY KEY, session_hash text NOT NULL, owner_id text NOT NULL,
    provider text NOT NULL, verifier text NOT NULL, expires_at timestamptz NOT NULL
  )`,
  `ALTER TABLE staff_mailbox_oauth ADD COLUMN IF NOT EXISTS expected_email text`,
];
