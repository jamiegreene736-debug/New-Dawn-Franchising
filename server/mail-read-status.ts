import { randomUUID } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { isBotUserAgent } from "./tracking-bot-filter";

const image = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);
export async function prepareReadPixel(
  owner: string,
  requestId: string,
): Promise<string> {
  await prepareInbox();
  const { rows } = await pool.query(
    `INSERT INTO lead_mail_receipts(owner_id,request_id,token) VALUES($1,$2,$3)
    ON CONFLICT(owner_id,request_id) DO UPDATE SET request_id=excluded.request_id RETURNING token`,
    [owner, requestId, randomUUID()],
  );
  const origin = new URL(
    process.env.BASE_URL || "https://www.newdawnfranchising.com",
  ).origin;
  return origin + "/l/mail/" + rows[0].token + ".gif";
}
export function bindReadReceipt(
  owner: string,
  requestId: string,
  source: string,
  messageKey: string,
) {
  return pool
    .query(
      "UPDATE lead_mail_receipts SET source=$3,message_key=$4 WHERE owner_id=$1 AND request_id=$2",
      [owner, requestId, source, messageKey],
    )
    .then(() => {});
}
export function pixelTag(url: string) {
  return (
    '<img alt="" width="1" height="1" src="' +
    url.replace(/&/g, "&amp;").replace(/"/g, "&quot;") +
    '">'
  );
}
export function registerMailReceipts(app: Express, auth: RequestHandler) {
  app.get("/l/mail/:token.gif", async (req, res) => {
    try {
      if (
        req.method === "GET" &&
        /^[a-f0-9-]{36}$/i.test(String(req.params.token)) &&
        !isBotUserAgent(req.headers["user-agent"])
      ) {
        await pool.query(
          `UPDATE lead_mail_receipts SET first_open=coalesce(first_open,now()),last_open=now(),loads=loads+1 WHERE token=$1`,
          [req.params.token],
        );
      }
    } catch {
      /* Every request returns the same image, independent of receipt state. */
    }
    res
      .set({
        "Content-Type": "image/gif",
        "Cache-Control": "private, no-store, max-age=0",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      })
      .send(image);
  });
  app.get("/api/crm/inbox/recent-opens", auth, async (req,res,next) => {
    try {
      await prepareInbox();
      const {rows} = await pool.query(`SELECT o.subject,r.last_open AS "lastOpen",r.loads::float8 AS loads
        FROM lead_mail_receipts r JOIN lead_mail_outbox o ON o.id=r.request_id AND o.admin_id=r.owner_id
        WHERE r.owner_id=$1 AND r.last_open IS NOT NULL ORDER BY r.last_open DESC LIMIT 50`,[req.session.adminId]);
      res.set("Cache-Control","private, no-store").json({items:rows});
    } catch(error) { next(error); }
  });
  app.get("/api/crm/inbox/read-status", auth, async (req, res, next) => {
    try {
      const { source, messageKey } = req.query;
      if (
        typeof source !== "string" ||
        !source ||
        source.length > 400 ||
        typeof messageKey !== "string" ||
        !messageKey ||
        messageKey.length > 1024
      ) {
        res.status(400).json({ message: "Choose a sent message." });
        return;
      }
      await prepareInbox();
      const { rows } = await pool.query(
        'SELECT first_open AS "firstOpen",last_open AS "lastOpen",loads::float8 AS loads FROM lead_mail_receipts WHERE owner_id=$1 AND source=$2 AND message_key=$3',
        [req.session.adminId, source, messageKey],
      );
      res
        .set("Cache-Control", "private, no-store")
        .json({ receipt: rows[0] ?? null });
    } catch (error) {
      next(error);
    }
  });
}
