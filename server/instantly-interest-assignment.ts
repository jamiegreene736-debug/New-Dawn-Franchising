import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import { directoryTimeline, prepareInbox } from "./lead-inbox-store";
import { latestInterestReply } from "./lead-inbox-instantly";
import { authoredReply } from "./outreach-signals";
import type { InboxEvent } from "../shared/lead-inbox";

// Keep the existing Zap's field names. Do not forward a quoted conversation,
// the provider's HTML, or its summary as if written by the verified sender.
async function relayAlert(event: InboxEvent, payload: Record<string, unknown>) {
  const target = new URL(process.env.INSTANTLY_INTEREST_ZAP_URL || "");
  if (target.origin !== "https://hooks.zapier.com" || !target.pathname.startsWith("/hooks/")) {
    throw new Error("Invalid alert destination");
  }
  const reply = authoredReply(event.body);
  const html = reply.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("\n", "<br>");
  const claim = await pool.query(
    "INSERT INTO instantly_interest_sms(message_id) VALUES($1) ON CONFLICT DO NOTHING RETURNING message_id",
    [event.id],
  );
  if (!claim.rowCount) return;
  // A timeout after acceptance is ambiguous. Keep that claim for review
  // rather than risk a second text. Release only explicit rejections.
  const response = await fetch(target, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      event_type: "lead_interested", timestamp: payload.timestamp, workspace: payload.workspace,
      campaign_id: event.campaign, campaign_name: payload.campaign_name, unibox_url: payload.unibox_url,
      firstName: payload.firstName, lastName: payload.lastName, companyName: payload.companyName,
      jobTitle: payload.jobTitle, linkedIn: payload.linkedIn, companyDomain: payload.companyDomain,
      location: payload.location, phone: payload.phone, lead_email: event.email, email: event.email,
      reply_subject: event.subject, reply_text: reply, reply_text_snippet: reply.slice(0, 250), reply_html: html,
    }),
  });
  if (!response.ok) {
    await pool.query("DELETE FROM instantly_interest_sms WHERE message_id=$1", [event.id]);
    throw new Error("Alert destination rejected request");
  }
  await pool.query("UPDATE instantly_interest_sms SET delivered_at=now() WHERE message_id=$1", [event.id]);
}

const normalize = (value: string) => value.trim().replace(/\s+/g, " ");

const interestPayload = z.object({
  lead_email: z.string().trim().email().max(320).toLowerCase(),
  firstName: z.string().nullish(),
  lastName: z.string().nullish(),
  reply_text: z.string().nullish(),
  campaign_id: z.string().nullish(),
  companyName: z.string().nullish(),
});

export function instantlyInterestAssignment(staff: ReadonlySet<string>, delivery: "assignment" | "sms" = "assignment"): RequestHandler {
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
    const { reply_text, campaign_id } = parsed.data;
    if (!reply_text?.trim() || staff.has(email)) {
      res.sendStatus(204);
      return;
    }
    try {
      const event = await latestInterestReply(email, workspace);
      if (!event || !authoredReply(event.body) || normalize(event.body) !== normalize(reply_text) ||
          (campaign_id && event.campaign !== campaign_id)) {
        console.info("[Instantly] Suppressed unverified interest", delivery);
        res.sendStatus(204);
        return;
      }
      if (delivery === "sms") {
        await prepareInbox();
        await relayAlert(event, req.body);
        res.sendStatus(204);
        return;
      }
    } catch {
      console.warn("[Instantly] Interest verification or delivery unavailable", delivery);
      res.sendStatus(503);
      return;
    }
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
