import { pool } from "./db";
import { rawRows, timeline, updateSignals } from "./lead-inbox-store";
import { stageKeys, type Stage, type Deal } from "../shared/lead-pipeline";

export type Evidence = {
  replied?: boolean;
  declined?: boolean;
  callback?: boolean;
  statuses: string[];
  signal: string | null;
  blocked: boolean;
  sent: boolean;
  booking: boolean;
  fdd: boolean;
  receipt: boolean;
  agreement: boolean;
  signed: boolean;
};

export function inferStage(e: Evidence): [Stage, string] {
  const has = (...values: string[]) =>
    values.some((v) => e.statuses.includes(v));
  if (
    e.blocked ||
    has(
      "closed",
      "declined",
      "unsubscribed",
      "dnc",
      "opted_out",
      "not_interested",
      "bounced",
    )
  )
    return ["closed", e.blocked ? "Contact suppressed" : "Closed in CRM"];
  if (has("active", "active_partner", "converted"))
    return ["active_partner", "Active in CRM"];
  if (has("wire_received")) return ["wire_received", "Payment recorded in CRM"];
  if (e.signed || has("agreement_signed"))
    return ["agreement_signed", "Signed franchise agreement"];
  if (e.signal === "declined" || (!e.signal && e.declined))
    return ["closed", "Lead declined"];
  if (e.agreement || has("agreement_sent", "franchise_agreement"))
    return ["agreement_sent", "Agreement issued"];
  if (e.receipt || has("fdd_signed", "receipt_signed"))
    return ["fdd_signed", "Signed FDD receipt"];
  if (e.fdd || has("fdd_sent", "fdd_reviewed"))
    return ["fdd_sent", "Disclosure issued"];
  if (e.booking || has("meeting_scheduled", "call_scheduled"))
    return [
      "call_scheduled",
      e.booking ? "Calendar booking" : "Meeting recorded in CRM",
    ];
  if (
    ["information_requested", "call_requested"].includes(e.signal || "") ||
    e.callback ||
    has("interested")
  )
    return [
      "interested",
      e.signal === "call_requested" ? "Requested a call" : "Expressed interest",
    ];
  if (e.signal || e.replied || has("responded", "replied"))
    return ["responded", "Inbound response"];
  if (
    e.sent ||
    has("contacted", "broker_outreach", "broker_introduced", "cold_drip")
  )
    return ["contacted", "Outreach recorded"];
  return ["new", "Awaiting first contact"];
}

// Include CRM profiles without admitting entire purchased prospect lists.
// Keep stable event IDs for overrides when a phone-only conversation gains email.
export const pipelineSQL = `WITH raw AS (${rawRows}
  UNION ALL SELECT 'dir:client:'||id,'CRM',full_name,email,phone,created_at,'','',false,'','','','' FROM crm_clients
  UNION ALL SELECT 'dir:contact:'||id,'CRM',concat_ws(' ',first_name,last_name),email,phone,created_at,'','',false,'','','','' FROM contacts
)${timeline}, docs AS (
  SELECT client_id,bool_or(document_type='fdd_receipt') fdd,
    bool_or(document_type='fdd_receipt' AND signed_at IS NOT NULL) receipt,
    bool_or(document_type='franchise_agreement') agreement,
    bool_or(document_type='franchise_agreement' AND signed_at IS NOT NULL) signed
  FROM signature_requests GROUP BY client_id
), meetings AS (
  SELECT DISTINCT lower(trim(b.guest_email)) email FROM staff_booking_receipts b
  JOIN staff_calendar_events e ON e.owner_id=b.owner_id AND e.id=b.event_id WHERE e.ends_at>now()
), outreach AS (
  SELECT email,max(at) at,bool_or(replied) replied FROM (
    SELECT email,at,false replied FROM directory_campaign_emails
    UNION ALL SELECT lower(trim(recipient_email)),sent_at,status='replied' FROM drip_sends
      WHERE sent_at IS NOT NULL AND status IN ('sent','delivered','opened','clicked','replied')
  ) deliveries WHERE email<>'' GROUP BY email
), calls AS (
  SELECT DISTINCT ON (identity) identity,outcome,attempted_at FROM (
    SELECT CASE WHEN coalesce(trim(q.email),'')<>'' THEN 'email:'||lower(trim(q.email))
      ELSE 'tel:'||regexp_replace(regexp_replace(q.phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') END identity,
      a.attempted_at,a.outcome FROM call_queue q JOIN call_queue_attempts a ON a.queue_id=q.id
  ) attempts ORDER BY identity,attempted_at DESC
), history AS (
  SELECT anchor,stage,changed_at FROM lead_stage_choices
  UNION ALL SELECT 'dir:contact:'||contact_id,stage,moved_at FROM pipeline_deals
), latest AS (
  SELECT DISTINCT ON (anchor) anchor,stage,changed_at FROM history ORDER BY anchor,changed_at DESC
), facts AS (
  SELECT t.key,max(t.address) email,max(t.phone) phone,greatest(max(t.at),max(o.at),max(k.attempted_at)) at,
    (array_agg(t.id ORDER BY t.at,t.id))[1] anchor,
    (array_agg(nullif(trim(t.name),'') ORDER BY (t.id LIKE 'dir:%') DESC,t.at DESC,t.id)
      FILTER (WHERE trim(t.name)<>'' AND lower(t.name)<>t.address))[1] name,
    max(coalesce(c.company_name,p.firm_name,'')) company,max(coalesce(c.country,p.country,'')) country,
    array_remove(array_agg(DISTINCT p.id),NULL) contacts,
    array_remove(array_agg(DISTINCT lower(coalesce(c.status,p.status))),NULL) statuses,
    (array_agg(h.stage ORDER BY h.changed_at DESC,h.anchor) FILTER (WHERE h.stage IS NOT NULL))[1] choice,
    bool_or(o.at IS NOT NULL OR k.attempted_at IS NOT NULL OR t.outgoing OR c.last_contacted_at IS NOT NULL OR a.contact_id IS NOT NULL) sent,
    bool_or(s.signal='opt_out' OR k.outcome='dnc') opted,
    bool_or(k.outcome='booked') booked,
    bool_or(o.replied OR k.outcome='connected') replied,
    bool_or(k.outcome='not_interested') declined,
    bool_or(k.outcome='callback') callback,
    (array_agg(coalesce(s.signal,'reply_received') ORDER BY t.at DESC,t.id DESC)
      FILTER (WHERE NOT t.outgoing AND t.id NOT LIKE 'entry:%' AND t.id NOT LIKE 'dir:%'
        AND (s.signal IN ('reply_received','information_requested','call_requested','declined')
          OR t.source='Phone call' AND t.subject ~* '(answered|completed|connected)' AND t.subject !~* 'unanswered')))[1] signal,
    bool_or(c.fdd_sent OR d.fdd) fdd,bool_or(c.receipt_signed OR d.receipt) receipt,
    bool_or(d.agreement) agreement,bool_or(d.signed) signed
  FROM timeline t LEFT JOIN outreach o ON o.email=t.address LEFT JOIN calls k ON k.identity=t.key
  LEFT JOIN lead_inbox_signals s ON s.id=t.id AND NOT t.outgoing
  LEFT JOIN crm_clients c ON 'dir:client:'||c.id=t.id LEFT JOIN docs d ON d.client_id=c.id
  LEFT JOIN contacts p ON 'dir:contact:'||p.id=t.id
  LEFT JOIN (SELECT DISTINCT contact_id FROM contact_activities WHERE activity_type='email_sent') a ON a.contact_id=p.id
  LEFT JOIN latest h ON h.anchor=t.id GROUP BY t.key
)
SELECT f.*,(m.email IS NOT NULL OR coalesce(booked,false)) booking,coalesce(opted,false) OR
  (email<>'' AND (email IN (SELECT lower(email) FROM agent_dnc WHERE email IS NOT NULL)
    OR split_part(email,'@',2) IN (SELECT lower(domain) FROM agent_dnc WHERE domain IS NOT NULL)))
  OR (phone<>'' AND regexp_replace(phone,'[^0-9]','','g') IN
    (SELECT regexp_replace(phone,'[^0-9]','','g') FROM agent_dnc WHERE phone IS NOT NULL)) blocked
FROM facts f LEFT JOIN meetings m USING(email) ORDER BY at DESC NULLS LAST,key`;

type Facts = Evidence &
  Deal & { anchor: string; contacts: string[]; choice: string };
async function load() {
  await updateSignals();
  const { rows } = await pool.query<Facts>(pipelineSQL);
  return rows.map((f) => {
    const [automatic, reason] = inferStage(f);
    const manual = stageKeys.includes(f.choice as Stage);
    const { key, email, phone, company, country, at } = f;
    const deal: Deal = {
      key,
      email,
      phone,
      company,
      country,
      at,
      name: f.name || email || phone || "Website visitor",
      automatic,
      reason,
      manual,
      stage: manual ? (f.choice as Stage) : automatic,
    };
    return { deal, anchor: f.anchor, contacts: f.contacts };
  });
}

// Coalesce simultaneous inbox, directory and board reads across staff.
let snapshot: ReturnType<typeof load> | undefined;
let expires = 0;
export function pipeline() {
  if (!snapshot || Date.now() >= expires) {
    expires = Infinity;
    const pending = (snapshot = load());
    pending.then(
      () => {
        if (snapshot === pending) expires = Date.now() + 15000;
      },
      () => {
        if (snapshot === pending) snapshot = undefined;
      },
    );
  }
  return snapshot;
}
export async function chooseStage(
  key: string,
  stage: Stage | "auto",
  admin: string,
) {
  const row = (await pipeline()).find((r) => r.deal.key === key);
  if (!row) return false;
  await pool.query(
    "INSERT INTO lead_stage_choices(anchor,stage,admin_id) VALUES($1,$2,$3)",
    [row.anchor, stage, admin],
  );
  snapshot = undefined;
  return true;
}
