export const workspaceTextSchema = [
  `CREATE TABLE IF NOT EXISTS staff_text_messages (
    line text NOT NULL, id text NOT NULL, phone text NOT NULL, body text NOT NULL,
    outgoing boolean NOT NULL, at timestamptz NOT NULL, status text NOT NULL, opt_out boolean NOT NULL,
    PRIMARY KEY(line,id)
  )`,
  `CREATE INDEX IF NOT EXISTS staff_text_threads ON staff_text_messages(line,phone,at DESC)`,
  `CREATE TABLE IF NOT EXISTS staff_text_reads (
    line text NOT NULL, staff text NOT NULL, phone text NOT NULL, seen timestamptz NOT NULL, PRIMARY KEY(line,staff,phone)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_text_sends (
    request_id uuid PRIMARY KEY, staff text NOT NULL, line text NOT NULL, phone text NOT NULL,
    body text NOT NULL, state text NOT NULL, message_id text, created_at timestamptz NOT NULL DEFAULT now()
  )`,
];
