import { teamEventFanoutEnabled } from "./team-rollout";
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import type { Express, RequestHandler } from "express";
import * as webpush from "web-push";
import { z } from "zod";
import { pool } from "./db";
import {
  alertKinds,
  notificationSnapshot,
  newAlertKinds,
  type AlertKind,
  type Snapshot,
} from "./workspace-notification-feed";

const base = "/api/crm/browser-notifications";
const deviceId = z.string().uuid();
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
export function validPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      !url.hash &&
      url.pathname !== "/" &&
      (url.hostname === "fcm.googleapis.com" ||
        url.hostname === "updates.push.services.mozilla.com" ||
        url.hostname === "web.push.apple.com" ||
        url.hostname.endsWith(".push.apple.com") ||
        url.hostname.endsWith(".notify.windows.com"))
    );
  } catch {
    return false;
  }
}
const key = (bytes: number) =>
  z
    .string()
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+={0,2}$/)
    .refine((s) => Buffer.from(s, "base64url").length === bytes);
const setup = z.object({
  id: deviceId,
  kinds: z.array(z.enum(alertKinds)).nonempty().max(alertKinds.length),
  subscription: z
    .object({
      endpoint: z.string().max(4096).refine(validPushEndpoint),
      keys: z.object({ p256dh: key(65), auth: key(16) }),
    })
    .nullable(),
});
let keyLoad: Promise<{ publicKey: string; privateKey: string }> | undefined;
function keys() {
  return (keyLoad ??= (async () => {
    if (!process.env.SESSION_SECRET)
      throw Error("Session signing secret unavailable");
    const wrapping = createHash("sha256")
      .update("new-dawn-browser-push-v1\0")
      .update(process.env.SESSION_SECRET)
      .digest();
    const existing = await pool.query(
      "SELECT public_key,secret FROM staff_browser_alert_keys WHERE id",
    );
    if (!existing.rows.length) {
      const pair = webpush.generateVAPIDKeys(),
        iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", wrapping, iv);
      const body = Buffer.concat([
        cipher.update(pair.privateKey, "utf8"),
        cipher.final(),
      ]);
      await pool.query(
        "INSERT INTO staff_browser_alert_keys(id,public_key,secret) VALUES(true,$1,$2) ON CONFLICT DO NOTHING",
        [
          pair.publicKey,
          [iv, cipher.getAuthTag(), body]
            .map((b) => b.toString("base64url"))
            .join("."),
        ],
      );
    }
    const row =
      existing.rows[0] ||
      (
        await pool.query(
          "SELECT public_key,secret FROM staff_browser_alert_keys WHERE id",
        )
      ).rows[0];
    const [iv, tag, body] = row.secret
      .split(".")
      .map((s: string) => Buffer.from(s, "base64url"));
    const cipher = createDecipheriv("aes-256-gcm", wrapping, iv);
    cipher.setAuthTag(tag);
    return {
      publicKey: row.public_key,
      privateKey: Buffer.concat([cipher.update(body), cipher.final()]).toString(
        "utf8",
      ),
    };
  })().catch((err) => {
    keyLoad = undefined;
    throw err;
  }));
}
type Device = {
  id: string;
  owner: string;
  session_hash: string;
  kinds: AlertKind[];
  subscription: webpush.PushSubscription | null;
  cursor: Snapshot;
  enabled_at: Date;
};
const activeSession = `EXISTS(SELECT 1 FROM session s WHERE s.expire>now() AND s.sess->>'adminId'=d.owner
  AND encode(sha256(convert_to(s.sid,'UTF8')),'hex')=d.session_hash)`;

export function registerBrowserAlerts(
  app: Express,
  auth: RequestHandler,
  primary: string,
  named: Set<string>,
  sources = {
    snapshot: notificationSnapshot,
    send: webpush.sendNotification.bind(webpush),
  },
) {
  const email = (id: string) => (id === "admin" ? primary : id);
  const route = (
    method: "get" | "post",
    path: string,
    handler: RequestHandler,
  ) =>
    app[method](base + path, auth, async (req, res, next) => {
      res.set("Cache-Control", "private, no-store");
      if (method === "post" && !req.is("application/json"))
        return res.sendStatus(415);
      try {
        await handler(req, res, next);
      } catch (err) {
        if (err instanceof z.ZodError)
          return res
            .status(400)
            .json({ message: "Invalid device preferences." });
        res
          .status(503)
          .json({ message: "Browser alerts are temporarily unavailable." });
      }
    });
  route("get", "/key", async (_req, res) => {
    res.json({ publicKey: (await keys()).publicKey });
  });
  route("post", "/enable", async (req, res) => {
    const p = setup.parse(req.body),
      owner = req.session.adminId!,
      session = digest(req.sessionID);
    const cap = await pool.query(
      "SELECT count(*)::int AS count FROM staff_browser_alert_devices WHERE owner=$1 AND id<>$2",
      [owner, p.id],
    );
    if (cap.rows[0].count >= 12)
      return res
        .status(429)
        .json({ message: "Too many devices have alerts enabled." });
    if (p.subscription) {
      const duplicate = await pool.query(
        "SELECT 1 FROM staff_browser_alert_devices WHERE subscription->>'endpoint'=$1 AND (id<>$2 OR owner<>$3)",
        [p.subscription.endpoint, p.id, owner],
      );
      if (duplicate.rowCount)
        return res
          .status(409)
          .json({ message: "Reset browser alerts and try again." });
    }
    const cursor = await sources.snapshot(email(owner), p.kinds);
    const saved = await pool.query(
      `INSERT INTO staff_browser_alert_devices(id,owner,session_hash,subscription,kinds,cursor)
      VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(id) DO UPDATE SET session_hash=excluded.session_hash,subscription=excluded.subscription,
      kinds=excluded.kinds,cursor=excluded.cursor,enabled_at=date_trunc('milliseconds',clock_timestamp()),next_check=now()
      WHERE staff_browser_alert_devices.owner=excluded.owner`,
      [p.id, owner, session, p.subscription, p.kinds, cursor],
    );
    if (!saved.rowCount) return res.sendStatus(409);
    res.json({ enabled: true });
  });
  route("post", "/disable", async (req, res) => {
    const id = deviceId.parse(req.body?.id);
    await pool.query(
      "DELETE FROM staff_browser_alert_devices WHERE id=$1 AND owner=$2 AND session_hash=$3",
      [id, req.session.adminId, digest(req.sessionID)],
    );
    res.json({ enabled: false });
  });
  route("get", "/status", async (req, res) => {
    const id = deviceId.parse(req.query.id);
    const { rows } = await pool.query(
      "SELECT kinds,(subscription IS NOT NULL) AS push FROM staff_browser_alert_devices WHERE id=$1 AND owner=$2 AND session_hash=$3",
      [id, req.session.adminId, digest(req.sessionID)],
    );
    if (rows.length && !teamEventFanoutEnabled()) rows[0].kinds = rows[0].kinds.filter((kind:AlertKind)=>kind!=="dm" && kind!=="activity");
    res.json(rows.length ? { enabled: true, ...rows[0] } : { enabled: false });
  });
  async function advance(d: Device) {
    const snapshot = await sources.snapshot(email(d.owner), d.kinds);
    const changed = newAlertKinds(d.cursor, snapshot, d.enabled_at);
    // Never regress a cursor when an unread item disappears or a source fails.
    const cursor = { ...d.cursor };
    for (const [k, v] of Object.entries(snapshot))
      if (!cursor[k] || v.stamp >= cursor[k].stamp) cursor[k] = v;
    return { cursor, changed };
  }
  route("post", "/poll", async (req, res) => {
    const id = deviceId.parse(req.body?.id);
    const { rows } = await pool.query<Device>(
      `UPDATE staff_browser_alert_devices SET next_check=now()+interval '40 seconds'
      WHERE id=$1 AND owner=$2 AND session_hash=$3 AND subscription IS NULL AND next_check<=now() RETURNING *`,
      [id, req.session.adminId, digest(req.sessionID)],
    );
    if (!rows.length) return res.json({ kinds: [] });
    const { cursor, changed } = await advance(rows[0]);
    const saved = await pool.query(
      "UPDATE staff_browser_alert_devices SET cursor=$1 WHERE id=$2 AND session_hash=$3 AND enabled_at=$4",
      [cursor, id, rows[0].session_hash, rows[0].enabled_at],
    );
    res.json({ kinds: saved.rowCount ? changed : [] });
  });
  let busy = false;
  const sweep = async () => {
    if (busy) return;
    busy = true;
    try {
      await pool.query(
        `DELETE FROM staff_browser_alert_devices d WHERE NOT ${activeSession}`,
      );
      const { rows } =
        await pool.query<Device>(`WITH due AS (SELECT id FROM staff_browser_alert_devices d WHERE subscription IS NOT NULL
        AND next_check<=now() AND ${activeSession} ORDER BY next_check LIMIT 12 FOR UPDATE SKIP LOCKED)
        UPDATE staff_browser_alert_devices d SET next_check=now()+interval '60 seconds' FROM due WHERE d.id=due.id RETURNING d.*`);
      await Promise.allSettled(
        rows.map(async (d) => {
          if (d.owner !== "admin" && !named.has(d.owner)) {
            await pool.query(
              "DELETE FROM staff_browser_alert_devices WHERE id=$1",
              [d.id],
            );
            return;
          }
          const { cursor, changed } = await advance(d);
          if (
            changed.length &&
            d.subscription &&
            validPushEndpoint(d.subscription.endpoint)
          ) {
            const pair = await keys();
            try {
              await sources.send(
                d.subscription,
                JSON.stringify({ device: d.id, kinds: changed }),
                {
                  TTL: 120,
                  timeout: 12000,
                  vapidDetails: {
                    subject: "mailto:" + primary,
                    publicKey: pair.publicKey,
                    privateKey: pair.privateKey,
                  },
                },
              );
            } catch (err) {
              const code = (err as { statusCode?: number }).statusCode;
              if (code === 404 || code === 410)
                await pool.query(
                  "DELETE FROM staff_browser_alert_devices WHERE id=$1 AND session_hash=$2",
                  [d.id, d.session_hash],
                );
              return;
            }
          }
          await pool.query(
            "UPDATE staff_browser_alert_devices SET cursor=$1 WHERE id=$2 AND session_hash=$3 AND enabled_at=$4",
            [cursor, d.id, d.session_hash, d.enabled_at],
          );
        }),
      );
    } catch (err) {
      console.error(
        "[Browser alerts] Worker unavailable",
        err instanceof Error ? err.name : "",
      );
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(sweep, 30000);
  timer.unref();
  return { sweep, stop: () => clearInterval(timer) };
}
