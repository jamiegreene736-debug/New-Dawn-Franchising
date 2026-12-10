export const staffPasswordSchema = [
  `CREATE TABLE IF NOT EXISTS staff_password_overrides (
    email text PRIMARY KEY,
    password_hash text NOT NULL,
    version integer NOT NULL CHECK (version > 0)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_password_reset_links (
    token_hash text PRIMARY KEY,
    email text NOT NULL,
    expires_at timestamptz NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS staff_reset_email ON staff_password_reset_links(email)",
  "CREATE INDEX IF NOT EXISTS staff_reset_expiry ON staff_password_reset_links(expires_at)",
  `CREATE TABLE IF NOT EXISTS staff_password_recovery_limits (
    bucket text PRIMARY KEY,
    hits integer NOT NULL,
    expires_at timestamptz NOT NULL
  )`,
  "CREATE INDEX IF NOT EXISTS staff_recovery_limit_expiry ON staff_password_recovery_limits(expires_at)",
];
