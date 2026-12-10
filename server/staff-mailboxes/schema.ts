import { privateTriageSchema } from "./triage";

export const staffMailboxSchema = [
  privateTriageSchema,
  `CREATE TABLE IF NOT EXISTS staff_mailboxes (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, provider text NOT NULL,
    email text NOT NULL, tokens text NOT NULL, UNIQUE(owner_id,provider,email)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_mailbox_oauth (
    state_hash text PRIMARY KEY, session_hash text NOT NULL, owner_id text NOT NULL,
    provider text NOT NULL, verifier text NOT NULL, expires_at timestamptz NOT NULL
  )`,
];
