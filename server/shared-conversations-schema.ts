export const sharedConversationSchema = [
  `CREATE TABLE IF NOT EXISTS staff_shared_conversations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, account_id uuid NOT NULL,
    thread_id text NOT NULL, viewers text[] NOT NULL, subject text NOT NULL, version int NOT NULL DEFAULT 1,
    updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(owner_id,account_id,thread_id)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_conversation_notes (
    id uuid PRIMARY KEY, conversation_id uuid NOT NULL REFERENCES staff_shared_conversations(id) ON DELETE CASCADE,
    author text NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
  )`,
  "CREATE INDEX IF NOT EXISTS staff_notes_conversation ON staff_conversation_notes(conversation_id,created_at)",
];
