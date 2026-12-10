export const sharedDraftSchema = [
  `CREATE TABLE IF NOT EXISTS staff_shared_drafts (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id text NOT NULL, client_id uuid NOT NULL, creation_hash text NOT NULL,
    editor_ids text[] NOT NULL DEFAULT '{}', subject text NOT NULL, body text NOT NULL,
    version integer NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    removed_at timestamptz, UNIQUE(owner_id,client_id)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_shared_draft_comments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    draft_id uuid NOT NULL REFERENCES staff_shared_drafts(id) ON DELETE CASCADE,
    author_id text NOT NULL, client_id uuid NOT NULL, body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(), UNIQUE(draft_id,author_id,client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS staff_shared_draft_editors ON staff_shared_drafts USING gin(editor_ids) WHERE removed_at IS NULL`,
];
