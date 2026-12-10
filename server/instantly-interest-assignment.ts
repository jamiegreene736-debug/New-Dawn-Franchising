import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import { directoryTimeline, prepareInbox } from "./lead-inbox-store";

const interestPayload = z.object({
  lead_email: z.string().trim().email().max(320).toLowerCase(),
  firstName: z.string().nullish(),
  lastName: z.string().nullish(),
  companyName: z.string().nullish(),
});

export function instantlyInterestAssignment(staff: ReadonlySet<string>): RequestHandler {
  return async (req, res) => {
    const token = process.env.INSTANTLY_INTEREST_WEBHOOK_TOKEN;
    const workspace = process.env.INSTANTLY_INTEREST_WORKSPACE;
    const owner = process.env.INSTANTLY_INTEREST_OWNER?.trim().toLowerCase();
    if (!token || !workspace || !owner || !staff.has(owner)) {
      res.sendStatus(503);
      return;
    }
    const digest = (value: string) => createHash("sha256").update(value).digest();
    if (!timingSafeEqual(digest(req.get("Authorization") ?? ""), digest("Bearer " + token)) ||
        req.body?.workspace !== workspace) {
      res.sendStatus(403);
      return;
    }
    if (req.body.event_type !== "lead_interested") {
      res.sendStatus(204);
      return;
    }
    const parsed = interestPayload.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "The interested lead must have a valid lead_email." });
      return;
    }
    const { lead_email: email, firstName, lastName, companyName } = parsed.data;
    const name = [firstName, lastName].filter(Boolean).join(" ").trim().slice(0, 250);
    const key = "email:" + email;
    await prepareInbox();
    const conn = await pool.connect();
    try {
      await conn.query("BEGIN");
      // Manual claims use the same lock. Whichever claim commits first is visible to the other.
      await conn.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["lead-discussion:" + key]);
      const receipt = await conn.query(
        "INSERT INTO instantly_interest_alerts(email,name,company) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING email",
        [email, name, (companyName ?? "").slice(0, 250)],
      );
      if (receipt.rowCount) {
        // Use the same canonical anchors as the shared discussion, including linked phones.
        // An earlier deliberate unassignment also takes precedence over automation.
        await conn.query(directoryTimeline(true) + `
          INSERT INTO lead_team_updates(id,event_id,kind,author,body,owner,label)
          SELECT gen_random_uuid(),'directory:'||$1,'assignment','Instantly lead alert','',$2,$3
          WHERE NOT EXISTS (
            SELECT 1 FROM lead_team_updates u WHERE kind='assignment'
            AND (u.event_id='directory:'||$1 OR u.event_id IN (SELECT id FROM timeline WHERE key=$1))
          )`, [key, owner, name || email]);
      }
      await conn.query("COMMIT");
      res.sendStatus(204);
    } catch (error) {
      await conn.query("ROLLBACK");
      throw error;
    } finally {
      conn.release();
    }
  };
}
