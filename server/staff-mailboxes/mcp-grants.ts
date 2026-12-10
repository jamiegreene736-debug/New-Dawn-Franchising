import { createHash, randomBytes } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { pool } from "../db";
import { staffMailboxOwner } from "./access";

export const mailMcpSchema = `CREATE TABLE IF NOT EXISTS staff_mail_mcp_grants (
  account_id uuid PRIMARY KEY REFERENCES staff_mailboxes(id) ON DELETE CASCADE,
  owner_id text NOT NULL, token_hash text UNIQUE NOT NULL, expires_at timestamptz NOT NULL,
  window_start timestamptz NOT NULL DEFAULT now(), requests integer NOT NULL DEFAULT 0)`;

export const digestMailToken = (secret: string) =>
  createHash("sha256").update(secret).digest("hex");
export const mintMailToken = () =>
  "ndm_" + randomBytes(32).toString("base64url");
export function mailMcpGrantRouter(directory: ReadonlySet<string>) {
  const r = Router();
  r.use("/:account", async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const owner = staffMailboxOwner(req);
    if (!directory.has(owner)) return res.sendStatus(403);
    const id = z.uuid().safeParse(req.params.account);
    if (!id.success) return res.sendStatus(404);
    const result = await pool.query(
      "SELECT id FROM staff_mailboxes WHERE owner_id=$1 AND id=$2",
      [owner, id.data],
    );
    if (!result.rowCount) return res.sendStatus(404);
    if (
      req.method === "POST" &&
      (!req.is("application/json") ||
        req.get("sec-fetch-site") === "cross-site")
    )
      return res.sendStatus(403);
    res.locals.owner = owner;
    next();
  });
  r.get("/:account", async (req, res) => {
    const { rows } = await pool.query(
      'SELECT expires_at AS "expiresAt", allow_drafts AS "allowDrafts" FROM staff_mail_mcp_grants WHERE owner_id=$1 AND account_id=$2 AND expires_at>now()',
      [res.locals.owner, req.params.account],
    );
    res.json({ expiresAt: rows[0]?.expiresAt ?? null, allowDrafts: rows[0]?.allowDrafts ?? false });
  });
  r.post("/:account", async (req, res) => {
    const operation = z
      .discriminatedUnion("action", [
        z
          .object({
            action: z.literal("issue"),
            allowDrafts: z.boolean().default(false),
            days: z.union([z.literal(1), z.literal(7), z.literal(30)]),
          })
          .strict(),
        z.object({ action: z.literal("revoke") }).strict(),
      ])
      .safeParse(req.body);
    if (!operation.success)
      return res
        .status(400)
        .json({ message: "Choose an expiry and an action." });
    const keys = [res.locals.owner, req.params.account];
    if (operation.data.action === "revoke") {
      await pool.query(
        "DELETE FROM staff_mail_mcp_grants WHERE owner_id=$1 AND account_id=$2",
        keys,
      );
      return res.json({ expiresAt: null });
    }
    const token = mintMailToken();
    const result = await pool.query(
      `INSERT INTO staff_mail_mcp_grants(owner_id,account_id,token_hash,expires_at,allow_drafts)
      SELECT owner_id,id,$3,now()+$4::integer*interval '1 day',$5 FROM staff_mailboxes WHERE owner_id=$1 AND id=$2
      ON CONFLICT(account_id) DO UPDATE SET token_hash=EXCLUDED.token_hash, allow_drafts=EXCLUDED.allow_drafts, expires_at=EXCLUDED.expires_at,requests=0,window_start=now()
      WHERE staff_mail_mcp_grants.owner_id=EXCLUDED.owner_id RETURNING expires_at AS "expiresAt"`,
      [...keys, digestMailToken(token), operation.data.days, operation.data.allowDrafts],
    );
    if (!result.rowCount) return res.sendStatus(404);
    res.status(201).json({ token, expiresAt: result.rows[0].expiresAt });
  });
  return r;
}
export interface MailGrant {
  allow_drafts: boolean;
  owner_id: string;
  account_id: string;
}
export async function resolveMailGrant(
  hash: string,
  directory: ReadonlySet<string>,
): Promise<MailGrant | undefined> {
  const result = await pool.query<MailGrant>(
    `SELECT g.owner_id,g.account_id,g.allow_drafts FROM staff_mail_mcp_grants g
    JOIN staff_mailboxes a ON a.id=g.account_id AND a.owner_id=g.owner_id
    WHERE g.token_hash=$1 AND g.expires_at>now() AND g.owner_id=ANY($2::text[])`,
    [hash, [...directory]],
  );
  return result.rows[0];
}
export async function spendMailRequest(hash: string) {
  const result = await pool.query(
    `UPDATE staff_mail_mcp_grants SET requests=CASE WHEN window_start<=now()-interval '1 minute' THEN 1 ELSE requests+1 END,
    window_start=CASE WHEN window_start<=now()-interval '1 minute' THEN now() ELSE window_start END
    WHERE token_hash=$1 AND expires_at>now() AND (requests<60 OR window_start<=now()-interval '1 minute')`,
    [hash],
  );
  return !!result.rowCount;
}
