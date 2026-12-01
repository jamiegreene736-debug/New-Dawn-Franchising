import { pool } from "./db";
import type { InboxEvent, InboxLead, Source } from "../shared/lead-inbox";

let ready: Promise<void> | undefined;
export function prepareInbox() {
  return (ready ??= pool
    .query(
      `
    CREATE TABLE IF NOT EXISTS lead_inbox_events (
      id text PRIMARY KEY, source text NOT NULL, name text NOT NULL DEFAULT '',
      email text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', at timestamptz NOT NULL,
      subject text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '', outgoing boolean NOT NULL DEFAULT false,
      sender text NOT NULL DEFAULT '', thread text NOT NULL DEFAULT '', campaign text NOT NULL DEFAULT '',
      message_id text NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS lead_inbox_email ON lead_inbox_events(email, at);
    CREATE TABLE IF NOT EXISTS lead_inbox_checkpoint (
      lane text PRIMARY KEY, cursor text, since_time timestamptz, window_end timestamptz
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_dispatch (
      id uuid PRIMARY KEY, fingerprint text NOT NULL, state text NOT NULL DEFAULT 'pending'
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_connection (
      singleton boolean PRIMARY KEY CHECK(singleton), encrypted bytea NOT NULL, iv bytea NOT NULL, tag bytea NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_addresses (identity text PRIMARY KEY, email text NOT NULL);
  `,
    )
    .then(() => {})
    .catch((err) => {
      ready = undefined;
      throw err;
    }));
}

export async function saveEvent(e: InboxEvent) {
  await prepareInbox();
  await pool.query(
    `INSERT INTO lead_inbox_events
    (id,source,name,email,phone,at,subject,body,outgoing,sender,thread,campaign,message_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
    ON CONFLICT(id) DO UPDATE SET body=excluded.body, subject=excluded.subject,
      campaign=excluded.campaign, source=excluded.source, name=excluded.name`,
    [
      e.id,
      e.source,
      e.name,
      e.email,
      e.phone,
      e.at,
      e.subject,
      e.body,
      e.outgoing,
      e.sender,
      e.thread,
      e.campaign,
      e.messageId,
    ],
  );
}

// Rows in the old prospect lists are invitations to do outreach. Only an actual
// inquiry or an explicitly recorded inbound source earns a place in the inbox.
const events = `WITH raw AS (
  SELECT id,source,name,email,phone,at,subject,body,outgoing,sender,thread,campaign,message_id FROM lead_inbox_events
  UNION ALL
  SELECT 'web:'||id,'Website',full_name,CASE WHEN lower(email)='chat-widget@newdawnfranchising.com' THEN '' ELSE email END,
    phone,created_at,'Website inquiry',message,false,'','','','' FROM leads
    WHERE coalesce(message,'') NOT ILIKE '[Newsletter Signup]%'
      AND NOT EXISTS (SELECT 1 FROM lead_inbox_events e WHERE e.id='web:'||leads.id)
  UNION ALL
  SELECT 'call:'||p.id,'Phone call',coalesce(c.full_name,p.caller_name),c.email,
    CASE WHEN p.direction IN ('inbound','incoming') THEN p.from_number ELSE p.to_number END,
    coalesce(p.openphone_created_at,p.synced_at),concat_ws(' · ','Phone call',p.status),
    coalesce(p.voicemail_transcript,p.ai_summary,p.transcript_text,''),p.direction NOT IN ('inbound','incoming'),'','','',''
    FROM phone_calls p LEFT JOIN crm_clients c ON c.id=p.crm_client_id
  UNION ALL
  SELECT 'mail:'||m.id,'Email',c.full_name,c.email,c.phone,m.sent_at,m.subject,
    coalesce(nullif(m.body_text,''),regexp_replace(m.body_html,'<[^>]*>',' ','g')),
    m.direction<>'inbound',CASE WHEN m.direction='inbound' THEN m.to_email ELSE m.from_email END,'','',m.message_id
    FROM crm_direct_emails m JOIN crm_clients c ON c.id=m.client_id
  UNION ALL
  SELECT 'profile:'||id,CASE WHEN lower(lead_source) LIKE '%linkedin%' THEN 'LinkedIn' ELSE 'Referral' END,
    full_name,email,phone,created_at,lead_source,notes,false,'','','','' FROM crm_clients
    WHERE lower(lead_source) LIKE '%linkedin%' OR lower(lead_source) IN ('referral','broker referral')
  UNION ALL
  SELECT 'contact:'||id,'LinkedIn',concat_ws(' ',first_name,last_name),email,phone,created_at,source,notes,false,'','','',''
    FROM contacts WHERE lower(source) IN ('linkedin inquiry','linkedin inbound','linkedin referral')
  UNION ALL
  SELECT 'activity:'||a.id,CASE WHEN a.kind='email_received' THEN 'Email' ELSE 'Text' END,
    a.name,a.email,coalesce(nullif(a.phone,''),a.meta->>'from'),a.at,
    coalesce(a.meta->>'subject','Text message'),coalesce(a.meta->>'replyText',a.meta->>'message',a.meta->>'body',''),
    a.kind='sms_sent',coalesce(a.meta->>'to',''),'','',a.meta->>'messageId'
    FROM (
      SELECT a.id,a.activity_type kind,a.metadata meta,a.created_at at,c.full_name name,c.email,c.phone
      FROM crm_client_activities a JOIN crm_clients c ON c.id=a.client_id WHERE a.activity_type IN ('sms_received','sms_sent')
      UNION ALL
      SELECT a.id,a.activity_type,a.metadata,a.created_at,concat_ws(' ',c.first_name,c.last_name),c.email,c.phone
      FROM contact_activities a JOIN contacts c ON c.id=a.contact_id WHERE a.activity_type IN ('sms_received','sms_sent','email_received')
    ) a WHERE NOT EXISTS (SELECT 1 FROM lead_inbox_events e WHERE e.id='sms:'||(a.meta->>'messageId'))
), clean AS (
  SELECT id,source,coalesce(name,'') name,lower(trim(coalesce(email,''))) email,coalesce(phone,'') phone,at,
    coalesce(subject,'') subject,coalesce(body,'') body,outgoing,coalesce(sender,'') sender,thread,campaign,
    coalesce(message_id,'') AS "messageId",regexp_replace(regexp_replace(coalesce(phone,''),'[^0-9]','','g'),'^1([0-9]{10})$','\\1') digits FROM raw
), phones AS (
  SELECT digits,min(email) email FROM clean WHERE digits<>'' AND email<>'' GROUP BY digits HAVING count(DISTINCT email)=1
), resolved AS (
  SELECT c.*,coalesce(nullif(c.email,''),a.email,p.email,'') address FROM clean c
  LEFT JOIN phones p USING(digits)
  LEFT JOIN lead_inbox_addresses a ON a.identity=CASE WHEN c.digits<>'' THEN 'tel:'||c.digits ELSE 'record:'||c.id END
), timeline AS (
  SELECT *,CASE WHEN address<>'' THEN 'email:'||address WHEN digits<>'' THEN 'tel:'||digits ELSE 'record:'||id END key FROM resolved
), incoming AS (
  SELECT DISTINCT ON (t.key) t.key, CASE WHEN t.source='Email' AND t.thread<>'' AND EXISTS
    (SELECT 1 FROM lead_inbox_events e WHERE e.thread=t.thread AND e.email=t.email AND e.campaign<>'') THEN 'Cold email' ELSE t.source END source
    FROM timeline t WHERE NOT t.outgoing ORDER BY t.key,t.at,t.id
), summary AS (
  SELECT DISTINCT ON (t.key) t.key,t.address email,date_trunc('milliseconds',t.at) at,t.subject,t.outgoing,i.source,left(t.body,180) preview,
    first_value(nullif(t.name,'')) OVER (PARTITION BY t.key ORDER BY (t.name<>'') DESC,t.at DESC,t.id) name,
    first_value(t.phone) OVER (PARTITION BY t.key ORDER BY (t.phone<>'') DESC,t.at DESC,t.id) phone
  FROM timeline t JOIN incoming i USING(key) ORDER BY t.key,t.at DESC,t.id DESC
)`;

export async function listLeads(
  search: string,
  source: Source | "",
  cursor?: { at: string; key: string },
) {
  await prepareInbox();
  const { rows } = await pool.query<InboxLead>(
    events +
      `
    SELECT * FROM summary WHERE ($1='' OR source=$1) AND
      ($2='' OR position(lower($2) in lower(concat_ws(' ',name,email,phone,subject,preview)))>0)
      AND ($3::timestamptz IS NULL OR (at,key)<($3::timestamptz,$4))
      ORDER BY at DESC,key DESC LIMIT 51`,
    [source, search, cursor?.at ?? null, cursor?.key ?? ""],
  );
  return { leads: rows.slice(0, 50), more: rows.length > 50 };
}

export async function readLead(key: string) {
  await prepareInbox();
  const { rows } = await pool.query<InboxEvent & { lead: InboxLead }>(
    events +
      `
    SELECT t.id,t.source,t.name,t.address email,t.phone,t.at,t.subject,t.body,t.outgoing,t.sender,t.thread,t.campaign,t."messageId",
      row_to_json(s) lead FROM timeline t JOIN summary s USING(key) WHERE t.key=$1 ORDER BY t.at,t.id`,
    [key],
  );
  if (!rows.length) return null;
  return {
    lead: rows[0].lead,
    events: rows.map(({ lead, ...event }) => event),
  };
}
