export const inboxAiSchema = `CREATE TABLE IF NOT EXISTS staff_mail_ai_categories (
  owner_id text NOT NULL, scope text NOT NULL, thread_id text NOT NULL, fingerprint text NOT NULL, category text NOT NULL,
  PRIMARY KEY(owner_id,scope,thread_id)
);
CREATE TABLE IF NOT EXISTS staff_mail_ai_settings (
  owner_id text NOT NULL, scope text NOT NULL, auto_labels boolean NOT NULL DEFAULT false,
  auto_replies boolean NOT NULL DEFAULT false, PRIMARY KEY(owner_id,scope)
)`;
