import { pool } from "../db";
import { MailError, seal, unseal } from "./crypto";

const binding = (email: string) => JSON.stringify(["gmail-app-password", email]);

export async function readManagedGmailPassword(email: string): Promise<string | undefined> {
  const { rows } = await pool.query(
    "SELECT password_ciphertext FROM staff_gmail_passwords WHERE email=$1", [email],
  );
  if (!rows.length) return undefined;
  try {
    return unseal(rows[0].password_ciphertext, binding(email));
  } catch {
    throw new MailError(503, "The saved mailbox credential could not be opened.");
  }
}

export async function saveVerifiedGmailPassword(email: string, password: string, actor: string): Promise<void> {
  await pool.query(
    `INSERT INTO staff_gmail_passwords(email,password_ciphertext,updated_by) VALUES($1,$2,$3)
     ON CONFLICT(email) DO UPDATE SET password_ciphertext=EXCLUDED.password_ciphertext,
     updated_by=EXCLUDED.updated_by, updated_at=now()`,
    [email, seal(password, binding(email)), actor],
  );
}

export async function limitGmailVerification(owner: string, email: string): Promise<void> {
  const { rowCount } = await pool.query(
    `INSERT INTO staff_gmail_verification_limits AS limits(owner_id,email,window_start,attempts)
     VALUES($1,$2,now(),1)
     ON CONFLICT(owner_id,email) DO UPDATE SET
       attempts=CASE WHEN limits.window_start <= now()-interval '15 minutes' THEN 1 ELSE limits.attempts+1 END,
       window_start=CASE WHEN limits.window_start <= now()-interval '15 minutes' THEN now() ELSE limits.window_start END
     WHERE limits.attempts < 5 OR limits.window_start <= now()-interval '15 minutes'`,
    [owner, email],
  );
  if (!rowCount) throw new MailError(429, "Too many connection attempts. Try again in 15 minutes.");
}
