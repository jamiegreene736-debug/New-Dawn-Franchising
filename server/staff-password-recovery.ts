import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { pool } from "./db";
import { googleAppPasswordInput } from "./staff-mailboxes/google-app-password-input";

const requestMessage =
  "If this email belongs to an eligible staff account, a password reset link will arrive shortly.";
const unavailable =
  "Password recovery is temporarily unavailable. Please try again shortly.";
const invalidLink =
  "This password reset link is invalid or expired. Request a new one.";
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const emailInput = z.string().trim().max(254).email();
const tokenInput = /^[A-Za-z0-9_-]{43}$/;
const resetLinkPrefix =
  "https://www.newdawnfranchising.com/login?portal=staff#staff-reset=";

type PasswordRecord = { passwordHash: string; version: number };
type Eligible = (email: string) => boolean;
type Deliver = (email: string, url: string, googleAppPassword?: string) => Promise<void>;

export async function staffPasswordRecord(
  email: string,
): Promise<PasswordRecord | null> {
  const { rows } = await pool.query<PasswordRecord>(
    'SELECT password_hash AS "passwordHash", version FROM staff_password_overrides WHERE email = $1',
    [email],
  );
  return rows[0] ?? null;
}

export async function namedStaffLoginVersion(
  email: string,
  password: string,
  configuredHash?: string,
): Promise<number | null> {
  const saved = await staffPasswordRecord(email);
  if (saved && Buffer.byteLength(password, "utf8") > 72) return null;
  const hash = saved?.passwordHash ?? configuredHash;
  if (!hash) return null;
  return (await bcrypt.compare(password, hash))
    ? (saved?.version ?? 0)
    : null;
}

export async function staffSessionIsCurrent(email: string, version = 0) {
  const { rows } = await pool.query<{ version: number }>(
    "SELECT version FROM staff_password_overrides WHERE email=$1",
    [email],
  );
  return (rows[0]?.version ?? 0) === version;
}

// The conditional upsert counts attempts atomically across web replicas.
async function takeAttempt(
  group: string,
  key: string,
  seconds: number,
  max: number,
) {
  const { rowCount } = await pool.query(
    `INSERT INTO staff_password_recovery_limits AS l (bucket, hits, expires_at)
     VALUES ($1, 1, now() + $2 * interval '1 second')
     ON CONFLICT (bucket) DO UPDATE SET
       hits = CASE WHEN l.expires_at <= now() THEN 1 ELSE l.hits + 1 END,
       expires_at = CASE WHEN l.expires_at <= now() THEN EXCLUDED.expires_at ELSE l.expires_at END
     WHERE l.expires_at <= now() OR l.hits < $3`,
    [group + ":" + digest(key), seconds, max],
  );
  return rowCount === 1;
}

let lastCleanup = 0;
async function pruneExpired() {
  if (Date.now() - lastCleanup < 10 * 60_000) return;
  lastCleanup = Date.now();
  await pool.query(
    "DELETE FROM staff_password_recovery_limits WHERE expires_at <= now()",
  );
  await pool.query(
    "DELETE FROM staff_password_reset_links WHERE expires_at <= now()",
  );
}

async function issueLink(email: string, eligible: Eligible, deliver: Deliver, requestId: string, googleAppPassword?: string) {
  if (!eligible(email)) return;
  // A failed normal delivery should not block an immediate retry with the personal Gmail credential.
  const bucket = googleAppPassword ? "personal-gmail" : "email";
  if (!(await takeAttempt(bucket + "-cooldown", email, 60, 1))) return;
  if (!(await takeAttempt(bucket + "-hour", email, 3600, 5))) return;
  const token = randomBytes(32).toString("base64url");
  const hash = digest(token);
  // Serialize issuance with reset, so previously issued links are always invalidated at reset.
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      "staff-recovery:" + email,
    ]);
    await db.query(
      "INSERT INTO staff_password_reset_links(token_hash, email, expires_at) VALUES ($1, $2, now() + interval '20 minutes')",
      [hash, email],
    );
    await db.query("COMMIT");
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  } finally {
    db.release();
  }

  try {
    await deliver(email, resetLinkPrefix + token, googleAppPassword);
    console.info(`[staff-recovery] Mail provider accepted reset email. requestId=${requestId}`);
  } catch {
    await pool.query(
      "DELETE FROM staff_password_reset_links WHERE token_hash = $1",
      [hash],
    );
    throw new Error("Staff reset email delivery failed.");
  }
}

async function accountForLink(hash: string) {
  const { rows } = await pool.query<{ email: string }>(
    "SELECT email FROM staff_password_reset_links WHERE token_hash = $1 AND expires_at > clock_timestamp()",
    [hash],
  );
  return rows[0]?.email;
}

async function consumeLink(
  token: string,
  password: string,
  eligible: Eligible,
) {
  const hash = digest(token);
  const email = await accountForLink(hash);
  if (!email || !eligible(email)) return false;
  // Avoid running bcrypt on bogus links and holding a DB connection during password hashing.
  const passwordHash = await bcrypt.hash(password, 12);
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [
      "staff-recovery:" + email,
    ]);
    const consumed = await db.query(
      "DELETE FROM staff_password_reset_links WHERE token_hash = $1 AND email = $2 AND expires_at > clock_timestamp()",
      [hash, email],
    );
    if (!consumed.rowCount || !eligible(email)) {
      await db.query("ROLLBACK");
      return false;
    }
    await db.query(
      `INSERT INTO staff_password_overrides AS p (email, password_hash, version) VALUES ($1, $2, 1)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash, version = p.version + 1`,
      [email, passwordHash],
    );
    await db.query("DELETE FROM staff_password_reset_links WHERE email = $1", [
      email,
    ]);
    await db.query("DELETE FROM \"session\" WHERE sess->>'adminId' = $1", [
      email,
    ]);
    await db.query("COMMIT");
    return true;
  } catch (err) {
    await db.query("ROLLBACK");
    throw err;
  } finally {
    db.release();
  }
}

export function staffPasswordRecoveryRouter(
  eligible: Eligible,
  deliver: Deliver,
) {
  const router = Router();
  router.use((req, res, next) => {
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    if (req.get("sec-fetch-site") === "cross-site") return res.sendStatus(403);
    if (!req.is("application/json")) return res.sendStatus(415);
    next();
  });

  router.post("/request", async (req, res) => {
    const parsed = emailInput.safeParse(req.body?.email);
    if (!parsed.success)
      return res
        .status(400)
        .json({ message: "Enter a valid staff email address." });
    const credential = googleAppPasswordInput.optional().safeParse(req.body?.googleAppPassword);
    if (!credential.success) return res.status(400).json({ message: "Enter the 16-character Google app password." });
    if (credential.data) {
      const site = req.get("sec-fetch-site");
      const origin = req.get("origin");
      if ((site && site !== "same-origin") || (origin && origin !== req.protocol + "://" + req.get("host")))
        return res.sendStatus(403);
    }
    try {
      await pruneExpired();
      const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
      const allowed = await takeAttempt("request-ip", ip, 900, 20);
      const email = parsed.data.toLowerCase();
      // Email lookup, account cooldown and provider latency must not identify staff addresses.
      res.status(202).json({ message: requestMessage });
      if (allowed)
        void issueLink(email, eligible, deliver, res.locals.requestId, credential.data).catch(() => {
          console.error(
            `[staff-recovery] Could not issue or deliver reset email. requestId=${res.locals.requestId}`,
          );
        });
    } catch {
      res.status(503).json({ message: unavailable });
    }
  });

  router.post("/reset", async (req, res) => {
    const { token, password } = req.body ?? {};
    if (typeof token !== "string" || !tokenInput.test(token))
      return res.status(400).json({ message: invalidLink });
    if (
      typeof password !== "string" ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72 ||
      Array.from(password).length < 12
    ) {
      return res.status(400).json({
        message:
          "Choose a password of at least 12 characters and at most 72 UTF-8 bytes.",
      });
    }
    try {
      await pruneExpired();
      const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";
      if (!(await takeAttempt("reset-ip", ip, 900, 30)))
        return res
          .status(429)
          .json({ message: "Too many attempts. Try again in 15 minutes." });
      if (!(await consumeLink(token, password, eligible)))
        return res.status(400).json({ message: invalidLink });
      res.json({
        message: "Password updated. Sign in with your new password.",
      });
    } catch {
      console.error("[staff-recovery] Could not complete password reset.");
      res.status(503).json({ message: unavailable });
    }
  });
  return router;
}
