import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import { sendSmsViaQuo } from "./quo-service";

const own = "+13465979994";
const phone = /^\+[1-9]\d{6,14}$/;
const payload = z.object({
  type: z.enum(["message.received", "call.missed", "call.voicemail.completed"]),
  data: z.object({
    resource: z.object({
      id: z.string().min(1).max(160),
      direction: z.literal("incoming").optional(),
      from: z.string().nullish(),
      to: z.string().nullish(),
      callId: z.string().nullish(),
      transcript: z.string().nullish(),
    }),
    context: z.object({
      phoneNumberId: z.string(),
      conversationId: z.string().nullish(),
      senderIdentifier: z.string().nullish(),
      recipientIdentifiers: z.array(z.string()).nullish(),
      participants: z.object({
        workspace: z.array(z.string()),
        external: z.array(z.string()),
      }).nullish(),
    }),
  }),
});

export function lineAlert(body: unknown, line: string) {
  const event = payload.safeParse(body);
  if (!event.success || !/^PN\w+$/.test(line)) return;
  const { type, data: { resource: r, context: c } } = event.data;
  if (c.phoneNumberId !== line) return;
  // Quo emits call.missed only for unanswered inbound calls. Its minimal
  // resource omits direction, unlike messages and voicemails.
  if (type !== "call.missed" && r.direction !== "incoming") return;
  const text = type === "message.received";
  const vm = type === "call.voicemail.completed";
  const numbers = text ? c.recipientIdentifiers : c.participants?.workspace;
  if ((numbers?.length && !numbers.includes(own)) || (vm && r.to && r.to !== own)) return;
  const caller = text ? c.senderIdentifier : r.from || c.participants?.external[0];
  if (caller === own) return;
  const valid = caller && phone.test(caller);
  const callback = valid ? "Call or text back: " + caller : "Caller ID unavailable";
  const inbox = "https://my.quo.com/inbox/" + line;
  const link = c.conversationId && /^CN\w{1,100}$/.test(c.conversationId)
    ? inbox + "/c/" + c.conversationId : inbox;
  // Keep verification codes and private SMS bodies inside the signed-in inbox.
  if (text) return { key: "sms:" + r.id, content: "New Dawn - Incoming text\n" + callback + "\n" + link };
  if (vm) {
    const transcript = r.transcript?.trim() || "Transcript unavailable. Listen in Quo.";
    const excerpt = transcript.length > 1300 ? transcript.slice(0, 1299).replace(/[\uD800-\uDBFF]$/, "") + "..." : transcript;
    return {
      key: "voicemail:" + (r.callId || r.id),
      content: "New Dawn - Voicemail\n" + callback + "\n" + excerpt + "\nListen: " + link,
    };
  }
  return { key: "call:" + r.id, content: "New Dawn - Missed call\n" + callback };
}

function verified(req: Request, key: string) {
  const id = req.get("webhook-id");
  const time = req.get("webhook-timestamp") || "";
  const raw = (req as Request & { rawBody?: unknown }).rawBody;
  if (!id || !Buffer.isBuffer(raw) || !/^\d+$/.test(time) ||
      Math.abs(Date.now() / 1000 - Number(time)) > 300) return false;
  const secret = Buffer.from(key.slice(6), "base64");
  if (secret.length < 16) return false;
  const expected = createHmac("sha256", secret).update(id + "." + time + ".").update(raw).digest();
  return (req.get("webhook-signature") || "").split(" ").some(sig => {
    if (!sig.startsWith("v1,")) return false;
    const bytes = Buffer.from(sig.slice(3), "base64");
    return bytes.length === expected.length && timingSafeEqual(bytes, expected);
  });
}

// Use the provider's signed retries. Keep only opaque receipt keys and delivery
// state. Missed calls and voicemails have separate receipts.
export function quoLineAlerts(db = pool, send = sendSmsViaQuo): RequestHandler {
  let ready = false;
  return async (req, res) => {
    const key = process.env.QUO_LINE_ALERT_KEY;
    const line = process.env.QUO_PHONE_NUMBER_ID;
    const recipients = [...new Set(process.env.QUO_LINE_ALERT_TO?.split(",").map(s => s.trim()))];
    if (!key?.startsWith("whsec_") || !line || !process.env.QUO_API_KEY ||
        recipients.length !== 2 || recipients.some(n => !phone.test(n) || n === own)) {
      res.sendStatus(503);
      return;
    }
    if (!verified(req, key)) {
      res.sendStatus(401);
      return;
    }
    const alert = lineAlert(req.body, line);
    if (!alert) {
      res.sendStatus(204);
      return;
    }
    try {
      if (!ready) {
        await db.query(`CREATE TABLE IF NOT EXISTS quo_line_alert_receipts (
          receipt text PRIMARY KEY, claimed_at timestamptz NOT NULL DEFAULT now(),
          sent boolean NOT NULL DEFAULT false)`);
        ready = true;
      }
      const results = await Promise.all(recipients.map(async to => {
        const receipt = createHash("sha256").update([line, alert.key, to].join("|")).digest("hex");
        const claim = await db.query(`INSERT INTO quo_line_alert_receipts(receipt) VALUES ($1)
          ON CONFLICT(receipt) DO UPDATE SET claimed_at=now()
          WHERE NOT quo_line_alert_receipts.sent AND quo_line_alert_receipts.claimed_at < now()-interval '60 seconds'
          RETURNING receipt`, [receipt]);
        if (!claim.rowCount) {
          const result = await db.query("SELECT sent FROM quo_line_alert_receipts WHERE receipt=$1", [receipt]);
          return result.rows[0]?.sent === true;
        }
        const result = await send(to, alert.content, line, AbortSignal.timeout(6000));
        if (result.success) {
          await db.query("UPDATE quo_line_alert_receipts SET sent=true WHERE receipt=$1", [receipt]);
        } else if (!result.uncertain) {
          await db.query("DELETE FROM quo_line_alert_receipts WHERE receipt=$1 AND NOT sent", [receipt]);
        }
        return result.success;
      }));
      if (!results.every(Boolean)) console.warn("[line-alert] incomplete delivery, awaiting Quo retry");
      res.sendStatus(results.every(Boolean) ? 200 : 503);
    } catch {
      console.error("[line-alert] receipt or delivery error");
      res.sendStatus(503);
    }
  };
}
