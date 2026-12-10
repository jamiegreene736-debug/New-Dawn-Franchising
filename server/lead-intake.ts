import { intakeCandidates } from "./lead-intake-context";
import { teamRoomVisible } from "./team-room-access";
import { intakeExternalActionsEnabled } from "./team-rollout";
import { z } from "zod";
import type { RequestHandler } from "express";
import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { authoredPhone, intakeInterest } from "./lead-intake-interest";
import { LEAD_INTAKE_ROOM_ID, type LeadIntakeCard } from "../shared/lead-intake";

export const intakeEnabled = () => process.env.LEAD_INTAKE_ENABLED !== "false";

async function backfillInterest() {
  // Historical rows lacked provider classification. Lock a small batch so concurrent
  // servers neither double-process the batch nor overwrite a newer provider verdict.
  const conn = await pool.connect();
  try {
    await conn.query("BEGIN");
    const { rows } = await conn.query(
      `SELECT id,body,subject FROM lead_inbox_events WHERE id LIKE 'inst:%' AND NOT outgoing
       AND (intake_interest IS NULL OR intake_phone IS NULL) ORDER BY id LIMIT 500 FOR UPDATE SKIP LOCKED`,
    );
    if (rows.length) {
      await conn.query(
        `UPDATE lead_inbox_events e SET intake_interest=coalesce(e.intake_interest,v.interested), intake_phone=v.phone FROM
         unnest($1::text[],$2::boolean[],$3::text[]) v(id,interested,phone) WHERE e.id=v.id`,
        [rows.map(r => r.id), rows.map(r => intakeInterest(r.body, r.subject)), rows.map(r => authoredPhone(r.body))],
      );
    }
    await conn.query("COMMIT");
    return rows.length;
  } catch (error) {
    await conn.query("ROLLBACK");
    throw error;
  } finally {
    conn.release();
  }
}

let backfilling: Promise<void> | undefined;
function classifyHistory() {
  return backfilling ??= (async () => {
    while (await backfillInterest() === 500) { /* commit each batch separately */ }
  })().finally(() => { backfilling = undefined; });
}

export async function prepareIntake() {
  await prepareInbox();
  await classifyHistory();
}

export async function listIntake(line: string, me: string, before?: string, key?: string) {
  await prepareIntake();
  // Anchor delivery, assignment and notes to the shared CRM timeline. A contact
  // linked to an email after an SMS arrived automatically folds into one card.
  const result = await pool.query<LeadIntakeCard & { cursor: string }>(intakeCandidates() + `
    , cards AS (
      SELECT key,max(at) at,(array_agg(id ORDER BY at,id))[1] anchor,
        (array_agg(id ORDER BY at DESC,id DESC))[1] AS "latestSignal",(array_agg(phone ORDER BY at DESC,id DESC) FILTER (WHERE phone IS NOT NULL))[1] provided_phone,array_agg(DISTINCT source ORDER BY source) sources,
        (array_agg(body ORDER BY at DESC,id DESC))[1] preview,
        (array_agg(subject ORDER BY at DESC,id DESC))[1] subject,
        (array_agg(id ORDER BY at DESC,id DESC) FILTER (WHERE source='Instantly'))[1] AS "emailAnchor"
      FROM candidates GROUP BY key
    ), page AS (
      SELECT * FROM cards WHERE $2::timestamptz IS NULL OR (at,key)<($2::timestamptz,$3::text)
      ORDER BY at DESC,key DESC LIMIT 26
    )
    SELECT p.key,p.at,p.at::text cursor,p.anchor,p."latestSignal",
      audit.status,coalesce(audit.resolved AND audit.signal_id<>p."latestSignal",false) AS "newInbound",p.sources,left(p.preview,320) preview,p.subject,p."emailAnchor",
      coalesce(identity.name,'') name,coalesce(identity.email,'') email,coalesce(sms.phone,p.provided_phone,identity.phone) phone,
      CASE WHEN sms.phone IS NOT NULL THEN 'Inbound Quo text' WHEN p.provided_phone IS NOT NULL THEN 'Provided in email reply' WHEN identity.phone IS NOT NULL THEN 'CRM contact record' END AS "phoneEvidence",
      latest.owner,latest.note,mail.state AS "emailStatus",last_text.status AS "smsStatus"
    FROM page p
    CROSS JOIN LATERAL (
      SELECT (array_agg(name ORDER BY at DESC,id DESC) FILTER (WHERE name<>''))[1] name,
        max(address) email,(array_agg(phone ORDER BY at DESC,id DESC) FILTER (WHERE phone<>''))[1] phone,
        array_append(array_agg(id),'directory:'||p.key) anchors FROM timeline WHERE key=p.key
    ) identity
    LEFT JOIN LATERAL (
      SELECT (array_agg(owner ORDER BY sequence DESC) FILTER (WHERE kind='assignment'))[1] owner,
        (array_agg(left(body,200) ORDER BY sequence DESC) FILTER (WHERE kind='comment'))[1] note
      FROM lead_team_updates WHERE event_id=ANY(identity.anchors)
    ) latest ON true
    LEFT JOIN LATERAL (
      SELECT json_build_object('id',s.id,'resolved',s.resolved,'actor',s.actor,'at',s.at) status,s.resolved,s.signal_id
      FROM lead_intake_transitions s WHERE s.anchor=ANY(identity.anchors) ORDER BY s.sequence DESC LIMIT 1
    ) audit ON true
    LEFT JOIN LATERAL (SELECT m.phone FROM staff_text_messages m WHERE m.line=$1 AND NOT m.outgoing
      AND ('sms:'||m.id)=ANY(identity.anchors) ORDER BY m.at DESC,m.id DESC LIMIT 1) sms ON true
    LEFT JOIN LATERAL (SELECT state FROM lead_mail_outbox WHERE mailbox_id IS NULL AND recipient_key=p.key
      ORDER BY created_at DESC,id DESC LIMIT 1) mail ON true
    LEFT JOIN LATERAL (
      SELECT status FROM (
        SELECT m.at,m.id,m.status FROM staff_text_messages m WHERE m.line=$1 AND m.outgoing AND ('sms:'||m.id)=ANY(identity.anchors)
        UNION ALL SELECT s.created_at,s.request_id::text,s.state FROM staff_text_sends s
        WHERE s.line=$1 AND s.phone=coalesce(sms.phone,p.provided_phone,identity.phone) AND s.state<>'sent'
      ) attempts ORDER BY at DESC,id DESC LIMIT 1
     ) last_text ON true
    WHERE EXISTS(SELECT 1 FROM team_chat_rooms r WHERE r.id=$4 AND ${teamRoomVisible("r","$5")})
    ORDER BY p.at DESC,p.key DESC`,
    [line, before ?? null, key ?? null, LEAD_INTAKE_ROOM_ID, me]);
  const page = result.rows.slice(0, 25), last = page.at(-1);
  return {
    externalActionsEnabled:intakeExternalActionsEnabled(),
    cards: page.map(({ cursor, ...card }) => card),
    next: result.rows.length > page.length && last ? { before: last.cursor, key: last.key } : null,
  };
}

export const readLeadIntake: RequestHandler = async (req, res) => {
  if (!intakeEnabled() || req.params.roomId !== LEAD_INTAKE_ROOM_ID) {
    res.status(404).json({ message: "Lead intake is unavailable in this conversation." });
    return;
  }
  const { before, key } = z.object({
    before: z.string().max(64).refine(value => Number.isFinite(Date.parse(value))).optional(),
    key: z.string().min(1).max(400).optional(),
  }).refine(v => Boolean(v.before) === Boolean(v.key)).parse(req.query);
  res.json(await listIntake(process.env.QUO_PHONE_NUMBER_ID ?? "", res.locals.memberId, before, key));
};
