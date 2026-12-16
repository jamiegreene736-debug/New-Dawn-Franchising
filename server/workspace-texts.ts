import { intakeExternalActionsEnabled,intakePausedMessage } from "./team-rollout";
import { Router } from "express";
import { z } from "zod";
import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { directoryProfiles } from "./lead-directory-profiles";
import { classifyReply } from "./outreach-signals";
import { templateRecipientOptedOut } from "./campaign-template-dispatch";
import { smsPermissionIssue } from "./campaign-template-safety";
import { sendSmsViaQuo, toSmsE164 } from "./quo-service";
import { TextProvider } from "./workspace-text-provider";
import type { StaffText, TextConversation } from "../shared/workspace-texts";

class TextError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
const normalize = (column: string) =>
  `regexp_replace(regexp_replace(coalesce(${column},''),'[^0-9]','','g'),'^1([0-9]{10})$','\\1')`;
const cursorField = z.string().min(1).max(4000).optional();
function phoneValue(value: unknown) {
  const normalized = toSmsE164(z.string().min(1).max(50).parse(value));
  if (!normalized.ok)
    throw new TextError(400, "Enter a valid phone number with country code.");
  return normalized.e164;
}

const optedOut = (body: string) =>
  /^(?:stop(?:all)?|cancel|end|quit|unsubscribe|optout)\s*[.!]?$/i.test(
    body.trim(),
  ) || classifyReply(body) === "opt_out";

export async function rememberVerifiedTexts(line: string, texts: StaffText[]) {
  if (!texts.length) return;
  await prepareInbox();
  const rows = texts.map((m) => ({
    ...m,
    opt_out: !m.outgoing && optedOut(m.body),
  }));
  await pool.query(
    `WITH verified AS (INSERT INTO staff_text_messages (line,id,phone,body,outgoing,at,status,opt_out)
    SELECT $1,id,phone,body,outgoing,at,status,opt_out FROM jsonb_to_recordset($2)
    AS m(id text,phone text,body text,outgoing boolean,at timestamptz,status text,opt_out boolean)
    ON CONFLICT (line,id) DO UPDATE SET status=excluded.status,body=excluded.body,opt_out=excluded.opt_out
    RETURNING id,phone,at,body,outgoing)
    INSERT INTO lead_inbox_events(id,source,phone,at,subject,body,outgoing,message_id)
      SELECT 'sms:'||id,'Text',phone,at,'Text message',body,outgoing,id FROM verified
      ON CONFLICT(id) DO NOTHING`,
    [line, JSON.stringify(rows)],
  );
}

async function sendBlock(line: string, phone: string) {
  await prepareInbox();
  const {
    rows: [facts],
  } = await pool.query(
    `WITH ${directoryProfiles},
    matches AS (SELECT * FROM all_profiles WHERE ${normalize("phone")}=${normalize("$2::text")}),
    addresses AS (SELECT DISTINCT lower(trim(email)) email FROM matches WHERE nullif(trim(email),'') IS NOT NULL
      UNION SELECT lower(email) FROM campaign_sms_permissions WHERE phone=$2
      UNION SELECT lower(email) FROM lead_inbox_events WHERE ${normalize("phone")}=${normalize("$2::text")} AND email<>''),
    permission AS (SELECT * FROM campaign_sms_permissions WHERE phone=$2 ORDER BY created_at DESC,id DESC LIMIT 1)
    SELECT EXISTS(SELECT 1 FROM matches WHERE blocked
      UNION ALL SELECT 1 FROM all_profiles WHERE blocked AND lower(trim(email)) IN (SELECT email FROM addresses)
      UNION ALL SELECT 1 FROM agent_dnc WHERE ${normalize("phone")}=${normalize("$2::text")}
        OR lower(email) IN (SELECT email FROM addresses) OR lower(domain) IN (SELECT split_part(email,'@',2) FROM addresses)
      UNION ALL SELECT 1 FROM lead_inbox_events e LEFT JOIN lead_inbox_signals s ON s.id=e.id
        WHERE NOT e.outgoing AND (${normalize("e.phone")}=${normalize("$2::text")} OR lower(e.email) IN (SELECT email FROM addresses))
        AND (s.signal='opt_out' OR (e.source='Text' AND e.body ~* '^\\s*(STOP|STOPALL|UNSUBSCRIBE|OPTOUT|CANCEL|END|QUIT)\\s*[.!]?\\s*$'))
      UNION ALL SELECT 1 FROM staff_text_messages WHERE line=$1 AND phone=$2 AND opt_out) blocked,
      EXISTS(SELECT 1 FROM staff_text_messages WHERE line=$1 AND phone=$2 AND NOT outgoing AND NOT opt_out) inbound,
      (SELECT row_to_json(permission) FROM permission) permission, ARRAY(SELECT email FROM addresses) emails`,
    [line, phone],
  );
  if (facts.blocked || facts.permission?.revoked_at)
    return "This contact has opted out or is on the do-not-contact list.";
  for (const email of facts.emails.length ? facts.emails : ["__no_email__"]) {
    if (await templateRecipientOptedOut(email, phone))
      return "This contact has opted out.";
  }
  return facts.inbound ||
    (facts.permission && !smsPermissionIssue(facts.permission))
    ? null
    : "A new outbound text requires recorded SMS permission. Record permission in Campaigns before sending.";
}

async function listConversations(
  line: string,
  staff: string,
  query: string,
  offset: number,
) {
  return (
    await pool.query<TextConversation>(
      `WITH phones AS (
    SELECT m.phone,max(at) at,count(*) FILTER(WHERE NOT outgoing AND at>coalesce(r.seen,'-infinity'))::int unread
    FROM staff_text_messages m LEFT JOIN staff_text_reads r ON r.line=m.line AND r.phone=m.phone AND r.staff=$2
    WHERE m.line=$1 GROUP BY m.phone
  ), named AS (
    SELECT p.*,coalesce((SELECT nullif(full_name,'') FROM crm_clients c WHERE ${normalize("c.phone")}=${normalize("p.phone")} ORDER BY created_at DESC LIMIT 1),
    (SELECT nullif(trim(concat_ws(' ',first_name,last_name)),'') FROM contacts c WHERE ${normalize("c.phone")}=${normalize("p.phone")} ORDER BY created_at DESC LIMIT 1),'') name
    FROM phones p
  ) SELECT n.*,left(m.body,160) preview,m.outgoing FROM named n CROSS JOIN LATERAL (
    SELECT * FROM staff_text_messages t WHERE t.line=$1 AND t.phone=n.phone ORDER BY at DESC,id DESC LIMIT 1) m
    WHERE $3='' OR n.name ILIKE '%'||$3||'%' OR n.phone LIKE '%'||$3||'%' OR EXISTS (SELECT 1 FROM staff_text_messages t WHERE t.line=$1 AND t.phone=n.phone AND t.body ILIKE '%'||$3||'%')
    ORDER BY n.at DESC,n.phone OFFSET $4 LIMIT 41`,
      [line, staff, query, offset],
    )
  ).rows;
}

export function createWorkspaceTextRouter(
  provider = new TextProvider(
    process.env.QUO_PHONE_NUMBER_ID || "",
    process.env.QUO_API_KEY || "",
  ),
  send: typeof sendSmsViaQuo = sendSmsViaQuo,
) {
  const router = Router();
  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    if (!req.session?.adminId)
      return res.status(401).json({ message: "Admin login required." });
    if (req.method === "POST" && !req.is("application/json"))
      return res.status(415).json({ message: "Send a JSON request." });
    next();
  });
  let latest: Promise<string | null> | undefined;
  let until = 0;
  async function refreshFeed(cursor?: string) {
    if (!cursor && latest && Date.now() < until) return latest;
    const request = provider.messages(undefined, cursor).then(async (page) => {
      await rememberVerifiedTexts(provider.lineId, page.messages);
      return page.cursor;
    });
    if (!cursor) {
      latest = request;
      until = Date.now() + 8000;
    }
    return request;
  }
  router.get("/", async (req, res) => {
    const { q, offset, cursor } = z
      .object({
        q: z.string().trim().max(180).default(""),
        offset: z.coerce.number().int().min(0).default(0),
        cursor: cursorField,
      })
      .parse(req.query);
    if (!provider.configured)
      return res.json({
        configured: false,
        line: null,
        warning: "Connect Quo to view and send texts.",
        conversations: [],
        more: false,
        providerCursor: null,
      });
    let line: string | null = null,
      warning: string | null = null,
      providerCursor: string | null = null;
    try {
      line = await provider.line();
      providerCursor = await refreshFeed(cursor);
    } catch {
      warning = "Quo could not refresh this line. Showing saved texts.";
    }
    const rows = await listConversations(
      provider.lineId,
      req.session.adminId!,
      q,
      offset,
    );
    res.json({
      configured: true,
      line,
      warning,
      conversations: rows.slice(0, 40),
      more: rows.length > 40,
      providerCursor,
    });
  });
  router.get("/thread", async (req, res) => {
    const phone = phoneValue(req.query.phone);
    const cursor = cursorField.parse(req.query.cursor);
    if (!provider.configured)
      throw new TextError(503, "Connect Quo to view and send texts.");
    let line: string | null = null, next: string | null = null,
      warning: string | null = null;
    try {
      line = await provider.line();
      const page = await provider.messages(phone, cursor);
      await rememberVerifiedTexts(provider.lineId, page.messages);
      next = page.cursor;
    } catch {
      warning = "Quo could not refresh this conversation. Showing saved texts.";
    }
    const messages = (
      await pool.query<StaffText>(
        `SELECT id,phone,body,outgoing,at,status FROM staff_text_messages
      WHERE line=$1 AND phone=$2 ORDER BY at,id`,
        [provider.lineId, phone],
      )
    ).rows;
    res.json({
      messages,
      line,
      cursor: next,
      blocked: await sendBlock(provider.lineId, phone),
      warning,
    });
  });
  router.post("/read", async (req, res) => {
    const phone = phoneValue(req.body.phone),
      id = z.string().max(200).parse(req.body.id);
    await pool.query(
      `INSERT INTO staff_text_reads(line,staff,phone,seen)
      SELECT line,$2,phone,at FROM staff_text_messages WHERE line=$1 AND phone=$3 AND id=$4 AND NOT outgoing
      ON CONFLICT(line,staff,phone) DO UPDATE SET seen=greatest(staff_text_reads.seen,excluded.seen)`,
      [provider.lineId, req.session.adminId, phone, id],
    );
    res.json({ ok: true });
  });
  router.post("/send", async (req, res) => {
    const { id, body, origin } = z
      .object({ origin:z.literal("lead-intake").optional(), id: z.uuid(), body: z.string().trim().min(1).max(1600) })
      .parse(req.body);
    if (origin === "lead-intake" && !intakeExternalActionsEnabled()) throw new TextError(409,intakePausedMessage);
    const phone = phoneValue(req.body.phone),
      staff = req.session.adminId!;
    if (!provider.configured)
      throw new TextError(503, "Connect Quo before sending.");
    const checkExisting = async () => {
      const {
        rows: [old],
      } = await pool.query(
        "SELECT * FROM staff_text_sends WHERE request_id=$1",
        [id],
      );
      if (!old) return false;
      if (
        old.staff !== staff ||
        old.line !== provider.lineId ||
        old.phone !== phone ||
        old.body !== body
      )
        throw new TextError(409, "This request belongs to another text.");
      if (old.state === "sent") {
        res.json({ id: old.message_id, sent: true });
        return true;
      }
      if (old.state === "failed")
        throw new TextError(
          422,
          "Quo declined this text. Review the number and message before starting a new send.",
        );
      throw new TextError(
        409,
        "Delivery is unconfirmed. Check the conversation before sending again.",
      );
    };
    if (await checkExisting()) return;
    const own = await provider.line();
    if (own === phone)
      throw new TextError(
        400,
        "Choose a different recipient from the sending line.",
      );
    // Recheck the latest verified inbound history and the CRM suppression state at dispatch.
    await rememberVerifiedTexts(provider.lineId, (await provider.messages(phone)).messages);
    const blocked = await sendBlock(provider.lineId, phone);
    if (blocked) throw new TextError(403, blocked);
    const claim = await pool.query(
      `INSERT INTO staff_text_sends(request_id,staff,line,phone,body,state)
      VALUES($1,$2,$3,$4,$5,'pending') ON CONFLICT DO NOTHING RETURNING request_id`,
      [id, staff, provider.lineId, phone, body],
    );
    if (!claim.rowCount) {
      await checkExisting();
      return;
    }
    const result = await send(
      phone,
      body,
      provider.lineId,
      AbortSignal.timeout(12000),
    );
    if (!result.success || !result.id) {
      const uncertain = result.success || result.uncertain;
      await pool.query(
        "UPDATE staff_text_sends SET state=$2 WHERE request_id=$1",
        [id, uncertain ? "unknown" : "failed"],
      );
      throw new TextError(
        uncertain ? 409 : 422,
        uncertain
          ? "Delivery is unconfirmed. Check the conversation before sending again."
          : "Quo declined this text. Check the number and message.",
      );
    }
    const conn = await pool.connect();
    try {
      await conn.query("BEGIN");
      const at = new Date().toISOString();
      await conn.query(
        "UPDATE staff_text_sends SET state='sent',message_id=$2 WHERE request_id=$1",
        [id, result.id],
      );
      await conn.query(
        `INSERT INTO staff_text_messages(line,id,phone,body,outgoing,at,status,opt_out)
        VALUES($1,$2,$3,$4,true,$5,'queued',false) ON CONFLICT DO NOTHING`,
        [provider.lineId, result.id, phone, body, at],
      );
      await conn.query(
        `INSERT INTO lead_inbox_events(id,source,phone,at,subject,body,outgoing,sender,message_id)
        VALUES($1,'Text',$2,$3,'Text message',$4,true,$5,$6) ON CONFLICT DO NOTHING`,
        ["sms:" + result.id, phone, at, body, own, result.id],
      );
      await conn.query("COMMIT");
    } catch (error) {
      await conn.query("ROLLBACK");
      throw error;
    } finally {
      conn.release();
    }
    res.status(201).json({ sent: true, id: result.id });
  });
  router.use(((err, _req, res, _next) => {
    if (err instanceof z.ZodError)
      return res
        .status(400)
        .json({ message: "Check the number, text and request details." });
    if (err instanceof TextError)
      return res.status(err.status).json({ message: err.message });
    console.warn(
      "[Staff texts]",
      err instanceof Error ? err.name : "Request failed",
    );
    res
      .status(503)
      .json({
        message:
          "Texts could not complete this request. Refresh the conversation and try again.",
      });
  }) as import("express").ErrorRequestHandler);
  return router;
}
