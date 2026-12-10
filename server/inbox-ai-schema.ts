export const inboxAiSchema = `CREATE TABLE IF NOT EXISTS staff_mail_ai_categories (
  owner_id text NOT NULL, scope text NOT NULL, thread_id text NOT NULL, fingerprint text NOT NULL, category text NOT NULL,
  PRIMARY KEY(owner_id,scope,thread_id)
);
CREATE TABLE IF NOT EXISTS staff_mail_ai_settings (
  owner_id text NOT NULL, scope text NOT NULL, auto_labels boolean NOT NULL DEFAULT false,
  auto_replies boolean NOT NULL DEFAULT false, PRIMARY KEY(owner_id,scope)
 );
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS auto_drafts boolean NOT NULL DEFAULT false;
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS writing_style text NOT NULL DEFAULT '';
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS custom_labels jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS proactive boolean NOT NULL DEFAULT false;
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS scan_at timestamptz;
ALTER TABLE staff_mail_ai_settings ADD COLUMN IF NOT EXISTS scan_index integer NOT NULL DEFAULT 0;
CREATE TABLE IF NOT EXISTS staff_mail_auto_drafts (
  owner_id text NOT NULL, scope text NOT NULL, thread_id text NOT NULL, version text NOT NULL,
  state text NOT NULL, body text, lease uuid, attempted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY(owner_id,scope,thread_id)
);
ALTER TABLE staff_mail_auto_drafts ADD COLUMN IF NOT EXISTS source_at timestamptz;
ALTER TABLE staff_mail_auto_drafts ADD COLUMN IF NOT EXISTS context_version text;
ALTER TABLE staff_mail_auto_drafts ADD COLUMN IF NOT EXISTS reviewed_at timestamptz;
ALTER TABLE staff_mail_auto_drafts ADD COLUMN IF NOT EXISTS subject text;
ALTER TABLE staff_mail_auto_drafts ADD COLUMN IF NOT EXISTS purpose text;
CREATE INDEX IF NOT EXISTS staff_mail_auto_draft_lease ON staff_mail_auto_drafts(owner_id,attempted_at) WHERE state='pending';
CREATE TABLE IF NOT EXISTS staff_mail_auto_draft_budget (
  owner_id text PRIMARY KEY, hour timestamptz NOT NULL, attempts integer NOT NULL
)`;
