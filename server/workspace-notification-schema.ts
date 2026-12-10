export const browserNotificationSchema = [
  `CREATE TABLE IF NOT EXISTS staff_browser_alert_keys (id boolean PRIMARY KEY CHECK(id), public_key text NOT NULL, secret text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS staff_browser_alert_devices (id uuid PRIMARY KEY, owner text NOT NULL, session_hash text NOT NULL,
    subscription jsonb, kinds text[] NOT NULL, cursor jsonb NOT NULL, enabled_at timestamptz NOT NULL DEFAULT date_trunc('milliseconds',now()),
    next_check timestamptz NOT NULL DEFAULT now())`,
  `CREATE UNIQUE INDEX IF NOT EXISTS staff_browser_alert_endpoint ON staff_browser_alert_devices((subscription->>'endpoint')) WHERE subscription IS NOT NULL`,
];
