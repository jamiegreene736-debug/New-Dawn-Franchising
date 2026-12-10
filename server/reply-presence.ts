import { createHmac, timingSafeEqual } from "node:crypto";
import { Router, type Request } from "express";
import { z } from "zod";
import { pool } from "./db";
import { staffMailboxOwner } from "./staff-mailboxes/access";
import { FRANCHISING_MAILBOX } from "./email-service";

export const replyPresenceSchema = [
  `CREATE TABLE IF NOT EXISTS staff_reply_presence (
    room text NOT NULL, staff text NOT NULL, editor uuid NOT NULL, expires_at timestamptz NOT NULL,
    PRIMARY KEY(room,staff,editor)
  )`,
  "CREATE INDEX IF NOT EXISTS staff_reply_presence_expiry ON staff_reply_presence(expires_at)",
];

// Issue a capability only after an existing authenticated reader has resolved a shared conversation.
// Its stable room hash lets teammates meet without persisting thread or lead identifiers.
function sign(parts: string[], key: string) {
  return createHmac("sha256", key).update(JSON.stringify(["reply-presence-v1", ...parts])).digest("hex");
}

function ticket(req: Request, scope: string, conversation: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || !req.sessionID || !req.session?.adminId) return undefined;
  const room = sign(["room", scope, conversation], secret);
  return room + "." + sign(["session", req.sessionID, req.session.adminId, room], secret);
}

export function sharedLeadReplyTicket(req: Request, lead: {lead: {key: string}; anchors: string[]}) {
  // The CRM timeline can include a staff member's private follow-up as its only real event.
  if (!lead.anchors.some((id) => !id.startsWith("reminder:") && id !== "directory:" + lead.lead.key)) return;
  return ticket(req, "lead", lead.lead.key);
}

export function sharedMailReplyTicket(req: Request, access: {transport?: string;email: string}, threadId?: string) {
  if (access.transport === "imap" && access.email === FRANCHISING_MAILBOX && threadId)
    return ticket(req, "franchising", threadId);
}

const input = z.object({
  ticket: z.string().regex(/^[0-9a-f]{64}\.[0-9a-f]{64}$/),
  state: z.enum(["view", "reply", "leave"]),
  editor: z.string().uuid(),
}).strict();

export function replyPresenceRouter() {
  const router = Router();
  router.post("/", async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    if (!req.session?.adminId || !req.sessionID) return res.sendStatus(401);
    if (!req.is("application/json")) return res.sendStatus(415);
    const parsed = input.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid reply indicator." });
    const { ticket, state, editor } = parsed.data;
    const [room, signature] = ticket.split(".");
    const key = process.env.SESSION_SECRET;
    if (!key || !timingSafeEqual(Buffer.from(signature), Buffer.from(sign(["session", req.sessionID, req.session.adminId, room], key)))) {
      return res.sendStatus(403);
    }
    const staff = staffMailboxOwner(req);
    if (state === "leave") {
      await pool.query("DELETE FROM staff_reply_presence WHERE room=$1 AND staff=$2 AND editor=$3", [room, staff, editor]);
      return res.sendStatus(204);
    }
    if (state === "reply") {
      await pool.query("DELETE FROM staff_reply_presence WHERE expires_at <= now()");
      await pool.query(
        `INSERT INTO staff_reply_presence(room,staff,editor,expires_at) VALUES($1,$2,$3,now()+interval '18 seconds')
         ON CONFLICT(room,staff,editor) DO UPDATE SET expires_at=EXCLUDED.expires_at`,
        [room, staff, editor],
      );
    }
    const { rows } = await pool.query<{staff: string}>(
      "SELECT DISTINCT staff FROM staff_reply_presence WHERE room=$1 AND staff<>$2 AND expires_at>now() ORDER BY staff",
      [room, staff],
    );
    res.json({ replying: rows.map((row) => row.staff) });
  });
  return router;
}
