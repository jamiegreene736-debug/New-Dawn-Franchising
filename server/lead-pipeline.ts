import { reviewPipeline, type ReviewFacts } from "./pipeline-review";
import { pipelineContacts, usableName } from "./pipeline-contacts";
import { pool } from "./db";
import {
  rawRows,
  timeline,
  updateSignals,
  rankedMessages,
} from "./lead-inbox-store";
import { stageKeys, type Stage, type Deal } from "../shared/lead-pipeline";

export type Evidence = {
  legacy_interest?: boolean;
  interest?: string | null;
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
  if (e.interest) return ["interested", e.interest];
  if (e.signal === "call_requested") return ["interested", "Requested a call"];
  if (e.signal === "information_requested")
    return ["interested", "Requested details"];
  if (e.callback) return ["interested", "Callback recorded in the call queue"];
  if (has("interested")) return ["interested", "Marked interested in CRM"];
  if (!e.signal && e.legacy_interest)
    return ["interested", "Imported interest status"];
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
// Only bring in historical lists when there is evidence of engagement.
// Reuse directory IDs so opening a historical lead resolves the same profile.
export const pipelineSQL = `WITH legacy(id,name,email,phone,at,state,blocked,first_seen) AS (
  SELECT 'dir:agent:'||l.id,concat_ws(' ',l.first_name,l.last_name),l.email,l.phone,
    greatest(l.created_at,a.at),l.stage,l.dnc,l.created_at FROM agent_leads l
    LEFT JOIN (SELECT lead_id,max(coalesce(replied_at,sent_at)) at FROM agent_messages
      WHERE replied_at IS NOT NULL OR status='replied' GROUP BY lead_id) a ON a.lead_id=l.id
    WHERE a.lead_id IS NOT NULL OR l.stage IN ('replied','responded','interested','booked','call_scheduled','converted','active_partner')
  UNION ALL SELECT 'dir:partner:'||l.id,l.full_name,l.email,l.phone,greatest(l.created_at,a.at),l.status,l.opted_out,l.created_at
    FROM partner_leads l LEFT JOIN (SELECT lead_id,max(executed_at) at FROM partner_sequence_events
      WHERE status='replied' GROUP BY lead_id) a ON a.lead_id=l.id
    WHERE a.lead_id IS NOT NULL OR l.status IN ('replied','interested','booked','converted')
  UNION ALL SELECT 'dir:outreach:'||l.id,l.full_name,l.email,l.phone,greatest(l.created_at,a.at),l.status,l.opted_out,l.created_at
    FROM outreach_leads l LEFT JOIN (SELECT lead_id,max(executed_at) at FROM outreach_sequence_events
      WHERE status='replied' GROUP BY lead_id) a ON a.lead_id=l.id
    WHERE a.lead_id IS NOT NULL OR l.status IN ('replied','interested','booked','converted')
  UNION ALL SELECT coalesce('dir:inst:'||d.id,'dir:inst:alert:'||a.email),a.name,a.email,d.phone,
    a.received_at,'interested',d.blocked,least(d.created_at,a.received_at)
    FROM instantly_interest_alerts a LEFT JOIN directory_instantly_leads d ON d.email=a.email
), raw AS (${rawRows}
  UNION ALL SELECT id,'CRM',name,email,phone,at,'','',false,'','','','' FROM legacy
  UNION ALL SELECT 'dir:client:'||id,'CRM',full_name,email,phone,created_at,'','',false,'','','','' FROM crm_clients
  UNION ALL SELECT 'dir:contact:'||id,'CRM',concat_ws(' ',first_name,last_name),email,phone,created_at,'','',false,'','','','' FROM contacts
)${timeline}${rankedMessages(true, true)}, docs AS (
  SELECT client_id,bool_or(document_type='fdd_receipt') fdd,
    bool_or(document_type='fdd_receipt' AND signed_at IS NOT NULL) receipt,
    bool_or(document_type='franchise_agreement') agreement,
    bool_or(document_type='franchise_agreement' AND signed_at IS NOT NULL) signed
  FROM signature_requests GROUP BY client_id
), meetings AS (
  SELECT DISTINCT lower(trim(b.guest_email)) email FROM staff_booking_receipts b
  JOIN staff_calendar_events e ON e.owner_id=b.owner_id AND e.id=b.event_id WHERE e.ends_at>now()
), outreach AS (
  SELECT email,min(at) first_at,max(at) at,bool_or(replied) replied FROM (
    SELECT email,at,false replied FROM directory_campaign_emails
    UNION ALL SELECT lower(trim(recipient_email)),sent_at,status='replied' FROM drip_sends
      WHERE sent_at IS NOT NULL AND status IN ('sent','delivered','opened','clicked','replied')
  ) deliveries WHERE email<>'' GROUP BY email
), calls AS (
  SELECT DISTINCT ON (identity) identity,outcome,attempted_at,min(attempted_at) OVER (PARTITION BY identity) first_at FROM (
    SELECT CASE WHEN coalesce(trim(q.email),'')<>'' THEN 'email:'||lower(trim(q.email))
      ELSE 'tel:'||regexp_replace(regexp_replace(q.phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') END identity,
      a.attempted_at,a.outcome FROM call_queue q JOIN call_queue_attempts a ON a.queue_id=q.id
  ) attempts ORDER BY identity,attempted_at DESC
), history AS (
  SELECT anchor,stage,changed_at,admin_id FROM lead_stage_choices
  UNION ALL SELECT 'dir:contact:'||contact_id,stage,moved_at,NULL FROM pipeline_deals
), first_interest AS (
  SELECT DISTINCT ON (key) key,interest, json_build_object(
    'id',"eventId",'source',source,'receivedAt',"receivedAt",'preview',preview) evidence
  FROM eligible_messages
  WHERE NOT outgoing AND interest IS NOT NULL AND NOT declined
    AND coalesce(signal,'') NOT IN ('declined','opt_out','automated')
  ORDER BY key,at,id
), reminders AS (
  SELECT DISTINCT ON (recipient_key) recipient_key,remind_at FROM lead_mail_outbox
  WHERE state='sent' AND remind_at IS NOT NULL AND NOT reminder_replied AND mailbox_id IS NULL
  ORDER BY recipient_key,sent_at DESC
), latest AS (
  SELECT DISTINCT ON (anchor) anchor,stage,changed_at,admin_id,
    bool_or(stage='interested') OVER (PARTITION BY anchor) was_interested FROM history ORDER BY anchor,changed_at DESC
), facts AS (
  SELECT t.key,least(min(t.at),min(l.first_seen),min(o.first_at),min(k.first_at)) AS "firstAt",
    bool_and(l.id IS NOT NULL) legacy_only,
    bool_and(c.id IS NOT NULL AND coalesce(
      lower(trim(c.lead_source))='newsletter' OR (nullif(trim(c.lead_source),'') IS NULL AND lower(trim(c.full_name))='newsletter subscriber'),false)) newsletter_only,
    bool_or(t.id LIKE 'inst:%' OR t.id LIKE 'dir:inst:%' OR
      coalesce(c.lead_source,p.source,'') ILIKE '%instantly%') instantly,
    array_remove(array_agg(DISTINCT CASE
      WHEN t.source='Website' OR lower(c.lead_source) IN ('website','brochure-investor','partner-broker') THEN 'Website'
      WHEN t.source IN ('LinkedIn','Referral') THEN t.source
      WHEN coalesce(c.lead_source,p.source,'') ILIKE '%apollo%' THEN 'Apollo'
      WHEN coalesce(c.lead_source,p.source,'') ILIKE '%seamless%' THEN 'Seamless.AI'
      WHEN coalesce(c.lead_source,p.source,'') ILIKE '%origami%' THEN 'Origami'
      WHEN c.id IS NOT NULL AND lower(trim(c.lead_source)) IS DISTINCT FROM 'newsletter' OR p.id IS NOT NULL THEN 'CRM'
      WHEN t.source IN ('Email','Cold email','Phone call','Text') THEN t.source END),NULL) sources,
    bool_or(h.was_interested) "manualInterest",
    array_agg(t.id) FILTER (WHERE NOT t.outgoing AND t.id LIKE 'inst:%') "instantIds",
    bool_or(l.state='interested') legacy_interest,
    max(t.address) email,max(t.phone) phone,greatest(max(t.at),max(o.at),max(k.attempted_at)) at,
    (array_agg(t.id ORDER BY t.at,t.id))[1] anchor,
    (array_agg(nullif(trim(t.name),'') ORDER BY (t.id LIKE 'dir:%') DESC,t.at DESC,t.id)
      FILTER (WHERE trim(t.name)<>'' AND lower(trim(t.name)) NOT IN (t.address,'newsletter subscriber')))[1] name,
    max(coalesce(c.company_name,p.firm_name,'')) company,max(coalesce(c.country,p.country,'')) country,
    array_remove(array_agg(DISTINCT p.id),NULL) contacts,
    array_remove(array_agg(DISTINCT lower(coalesce(c.status,p.status,CASE WHEN l.state IN ('converted','active_partner','opted_out','closed','declined') THEN l.state END))),NULL) statuses,
    (array_agg(h.stage ORDER BY h.changed_at DESC,h.anchor) FILTER (WHERE h.stage IS NOT NULL))[1] choice,
    (array_agg(split_part(h.admin_id,'@',1) ORDER BY h.changed_at DESC,h.anchor) FILTER (WHERE h.stage IS NOT NULL))[1] "manualBy",
    max(h.changed_at) FILTER (WHERE h.stage IS NOT NULL) "manualAt",
    bool_or(o.at IS NOT NULL OR k.attempted_at IS NOT NULL OR t.outgoing OR c.last_contacted_at IS NOT NULL OR a.contact_id IS NOT NULL) sent,
    bool_or(s.signal='opt_out' OR k.outcome='dnc' OR l.blocked) opted,
    bool_or(k.outcome='booked' OR l.state IN ('booked','call_scheduled')) booked,
    bool_or(o.replied OR k.outcome='connected' OR l.id IS NOT NULL) replied,
    bool_or(k.outcome='not_interested') declined,
    bool_or(k.outcome='callback') callback,
    bool_or(NOT t.outgoing AND t.source='Phone call' AND t.subject ~* '(^|[^a-z])(answered|completed|connected)($|[^a-z])') connected,
    bool_or(c.fdd_sent OR d.fdd) fdd,bool_or(c.receipt_signed OR d.receipt) receipt,
    bool_or(d.agreement) agreement,bool_or(d.signed) signed
  FROM timeline t LEFT JOIN legacy l ON l.id=t.id LEFT JOIN outreach o ON o.email=t.address LEFT JOIN calls k ON k.identity=t.key
  LEFT JOIN lead_inbox_signals s ON s.id=t.id AND NOT t.outgoing
  LEFT JOIN crm_clients c ON 'dir:client:'||c.id=t.id LEFT JOIN docs d ON d.client_id=c.id
  LEFT JOIN contacts p ON 'dir:contact:'||p.id=t.id
  LEFT JOIN (SELECT DISTINCT contact_id FROM contact_activities WHERE activity_type='email_sent') a ON a.contact_id=p.id
  LEFT JOIN latest h ON h.anchor=t.id GROUP BY t.key
)${pipelineContacts}
SELECT f.*,sm.saved_mobile AS "savedMobile",prior.interest "pastInterest",prior.evidence "previousMessage",
  msg."receivedAt" "inboundAt",msg.preview "inboundText",r.remind_at reminder,labels.anchor AS "labelAnchor",labels.contact_email AS "contactEmail",labels.contact_phone AS "contactPhone",msg.interest,touch."lastContact",labels.name "displayName",labels.role "displayRole",
  coalesce(nullif(labels.role,''),nullif(sr.role,'Unclassified'),roles.profession,st.kind) role,
  roles.suppressed,roles."instantlyName",coalesce(f.instantly,false) OR coalesce(roles.instantly,false) "fromInstantly",
  CASE WHEN msg.declined OR msg.signal IS NOT NULL THEN json_build_object(
    'id',msg."eventId",'source',msg.source,'receivedAt',msg."receivedAt",'preview',msg.preview
  ) END AS "responseMessage",
  CASE WHEN msg.interest IS NOT NULL THEN json_build_object(
    'id',msg."eventId",'source',msg.source,'receivedAt',msg."receivedAt",'preview',msg.preview
  ) END AS "interestMessage",
  CASE WHEN msg.declined THEN 'declined' WHEN msg.signal IS NOT NULL THEN msg.signal
    WHEN connected THEN 'reply_received' END signal,
  (m.email IS NOT NULL OR coalesce(booked,false)) booking,coalesce(opted,false) OR
  (email<>'' AND (email IN (SELECT lower(email) FROM agent_dnc WHERE email IS NOT NULL)
    OR split_part(email,'@',2) IN (SELECT lower(domain) FROM agent_dnc WHERE domain IS NOT NULL)))
  OR (phone<>'' AND regexp_replace(phone,'[^0-9]','','g') IN
    (SELECT regexp_replace(phone,'[^0-9]','','g') FROM agent_dnc WHERE phone IS NOT NULL)) blocked
FROM facts f LEFT JOIN meetings m USING(email)
LEFT JOIN messages msg ON msg.key=f.key AND NOT msg.outgoing
LEFT JOIN first_interest prior ON prior.key=f.key
LEFT JOIN reminders r ON r.recipient_key=f.key
LEFT JOIN last_touch touch ON touch.key=f.key
LEFT JOIN roles ON roles.key=f.key
LEFT JOIN labels ON labels.key=f.key
LEFT JOIN saved_mobiles sm ON sm.lead_key=CASE
  WHEN nullif(labels.contact_email,'') IS NOT NULL AND labels.contact_email<>f.email
  THEN '['||to_json(f.key)::text||','||to_json(labels.contact_email)::text||']' ELSE f.key END
LEFT JOIN saved_roles sr ON sr.key=f.key
LEFT JOIN saved_types st ON st.key=f.key
WHERE NOT f.newsletter_only OR coalesce(roles.instantly,false)
ORDER BY f.at DESC NULLS LAST,f.key`;

type Facts = Evidence & ReviewFacts &
  Deal & {
    legacy_only: boolean;
    labelAnchor: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
    savedMobile: string | null;
    anchor: string;
    contacts: string[];
    choice: string;
    fromInstantly?: boolean;
    instantlyName?: string;
  };
async function load() {
  await updateSignals();
  const { rows } = await pool.query<Facts>(pipelineSQL);
  const result = rows.map((f) => {
    const [automatic, reason] = inferStage(f);
    const manual = stageKeys.includes(f.choice as Stage);
    const { key, email, company, country, at } = f;
    const phone = f.contactPhone || f.phone || f.savedMobile || "";
    const sources = (f.sources || []).sort();
    if (f.fromInstantly) sources.unshift("Instantly");
    const deal: Deal = {
      key,
      email: f.contactEmail || email,
      inboxEmail:
        f.contactEmail && f.contactEmail !== email ? email : undefined,
      phone,
      company,
      country,
      at,
      firstAt: f.firstAt ?? at,
      sources,
      name:
        f.displayName ||
        usableName(f.name) ||
        usableName(f.instantlyName) ||
        usableName(company) ||
        f.contactEmail ||
        email ||
        phone ||
        "Website visitor",
      originalName: f.name || undefined,
      displayName: f.displayName || undefined,
      displayRole: f.displayRole || undefined,
      role: f.role || undefined,
      suppressed: Boolean(f.blocked || f.suppressed),
      lastContact: f.lastContact || undefined,
      lastInboundAt: f.inboundAt ? new Date(f.inboundAt).toISOString() : undefined,
      automatic,
      reason,
      manual,
      stage: manual ? (f.choice as Stage) : automatic,
      ...(manual ? { manualAt: f.manualAt, manualBy: f.manualBy || undefined } : {}),
      ...(!manual && f.responseMessage &&
        (automatic === "responded" || (automatic === "closed" && reason === "Lead declined"))
        ? { responseMessage: f.responseMessage }
        : {}),
      // Only the ranked inbound event can explain an automatic interest decision.
      ...(!manual && automatic === "interested" && f.interestMessage
        ? { interestMessage: f.interestMessage }
        : {}),
    };
    return {
      deal,
      anchor: f.anchor,
      labelAnchor: f.labelAnchor || f.anchor,
      sourcePhone: f.phone || f.savedMobile || "",
      contacts: f.contacts,
    };
  });
  const scans = await pool.query("SELECT kind,checked_at,failed,payload FROM pipeline_review_scans");
  const review=reviewPipeline(result.map(row=>row.deal),rows,scans.rows);
  if (!audited && process.env.NODE_ENV === "production") {
    audited = true;
    const stages = Object.fromEntries(stageKeys.map((stage) => [stage, 0]));
    let manual = 0,
      recovered = 0,
      conflicts = 0,
      earliest = Infinity;
    result.forEach(({ deal }, i) => {
      const f = rows[i];
      stages[deal.stage]++;
      if (f.legacy_only) recovered++;
      if (deal.manual) manual++;
      else if (
        (f.blocked && deal.stage !== "closed") ||
        (f.interest &&
          ["new", "contacted", "responded"].includes(deal.stage)) ||
        (f.signed &&
          ![
            "agreement_signed",
            "wire_received",
            "active_partner",
            "closed",
          ].includes(deal.stage)) ||
        (f.receipt &&
          [
            "new",
            "contacted",
            "responded",
            "interested",
            "call_scheduled",
            "fdd_sent",
          ].includes(deal.stage)) ||
        ((f.booking || f.sent || f.replied || f.signal) && deal.stage === "new")
      )
        conflicts++;
      const time = new Date(deal.firstAt).getTime();
      if (Number.isFinite(time)) earliest = Math.min(earliest, time);
    });
    // Only aggregate health indicators. Never log identities or message content.
    console.info(
      "[pipeline-audit]",
      JSON.stringify({
        total: result.length,
        manual,
        recovered,
        interestSignals: rows.filter((f) => f.interest).length,
        suppressed: rows.filter((f) => f.blocked).length,
        signedDocuments: rows.filter((f) => f.signed || f.receipt).length,
        bookings: rows.filter((f) => f.booking).length,
        conflicts,
        earliest: Number.isFinite(earliest)
          ? new Date(earliest).toISOString().slice(0, 10)
          : null,
        stages,
      }),
    );
  }
  return Object.assign(result,{review});
}
let audited = false;

// Coalesce simultaneous inbox, directory and board reads across staff.
let snapshot: ReturnType<typeof load> | undefined;
let expires = 0;
export function invalidatePipeline() {
  snapshot = undefined;
  expires = 0;
}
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

// Store contact corrections on an existing event, independently of the
// inbox routing key. Overlapping blur requests must only touch their own field.
export async function editPipelineLabel(
  key: string,
  fields: { name?: string; role?: string; email?: string; phone?: string },
  admin: string,
) {
  const row = (await pipeline()).find((r) => r.deal.key === key);
  if (!row) return false;
  const source = row.deal.inboxEmail ?? row.deal.email;
  await pool.query(
    `INSERT INTO lead_pipeline_labels(anchor,name,role,admin_id,contact_email,contact_phone)
     VALUES($1,coalesce($2::text,''),coalesce($3::text,''),$4,nullif($5::text,''),nullif($6::text,''))
     ON CONFLICT(anchor) DO UPDATE SET
       name=coalesce($2,lead_pipeline_labels.name),
       role=coalesce($3,lead_pipeline_labels.role),
       contact_email=CASE WHEN $5 IS NULL THEN lead_pipeline_labels.contact_email ELSE excluded.contact_email END,
       contact_phone=CASE WHEN $6 IS NULL THEN lead_pipeline_labels.contact_phone ELSE excluded.contact_phone END,
       admin_id=excluded.admin_id,changed_at=clock_timestamp()`,
    [
      row.labelAnchor,
      fields.name ?? null,
      fields.role ?? null,
      admin,
      fields.email === source ? "" : (fields.email ?? null),
      fields.phone === row.sourcePhone ? "" : (fields.phone ?? null),
    ],
  );
  snapshot = undefined;
  return true;
}
