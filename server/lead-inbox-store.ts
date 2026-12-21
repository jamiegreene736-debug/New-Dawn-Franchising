import { authoredPhone } from "./lead-intake-interest";
import { contactActivity } from "./directory-contact-activity";
import { htmlToPlainText } from "./unsubscribe-service";
import { directoryProfiles, inferredRole } from "./lead-directory-profiles";
import { pool } from "./db";
import { classifyReply } from "./outreach-signals";
import type {
  InboxEvent,
  InboxLead,
  InboxListLead,
  InboxFolder,
  InboxFolderCounts,
  RecentSummary,
  RecentPeriod,
  RecentView,
  Source,
  LeadStatus,
  LeadSort,
  LeadType,
  DirectoryContact,
  ContactRole,
} from "../shared/lead-inbox";

let ready: Promise<void> | undefined;
export function prepareInbox() {
  return (ready ??= pool
    .query(
      `
    CREATE TABLE IF NOT EXISTS pipeline_review_scans(
      kind text PRIMARY KEY, checked_at timestamptz, failed boolean NOT NULL DEFAULT false,
      payload jsonb NOT NULL DEFAULT '{}'::jsonb
    );
    CREATE TABLE IF NOT EXISTS lead_pipeline_labels(
      anchor text PRIMARY KEY, name text NOT NULL, role text NOT NULL, admin_id text NOT NULL,
      changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
    ALTER TABLE lead_pipeline_labels ADD COLUMN IF NOT EXISTS contact_email text;
    ALTER TABLE lead_pipeline_labels ADD COLUMN IF NOT EXISTS contact_phone text;
    CREATE TABLE IF NOT EXISTS lead_partner_outreach (
      lead_key text PRIMARY KEY, plan jsonb NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lead_stage_choices(
      anchor text NOT NULL, stage text NOT NULL, admin_id text NOT NULL, changed_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
    CREATE TABLE IF NOT EXISTS lead_mail_receipts(
      owner_id text NOT NULL, request_id uuid NOT NULL, token uuid UNIQUE NOT NULL,
      source text, message_key text, first_open timestamptz, last_open timestamptz, loads bigint NOT NULL DEFAULT 0,
      PRIMARY KEY(owner_id,request_id), UNIQUE(owner_id,source,message_key)
    );
    CREATE TABLE IF NOT EXISTS lead_mail_files(
      event_id text NOT NULL,file_no integer NOT NULL,filename text NOT NULL,content_type text NOT NULL,
      size_bytes integer NOT NULL,bytes bytea,PRIMARY KEY(event_id,file_no)
    );
    CREATE TABLE IF NOT EXISTS lead_mail_envelopes (
      event_id text PRIMARY KEY, recipients text[] NOT NULL, cc text[] NOT NULL, reply_to text[] NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_events (
      id text PRIMARY KEY, source text NOT NULL, name text NOT NULL DEFAULT '',
      email text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', at timestamptz NOT NULL,
      subject text NOT NULL DEFAULT '', body text NOT NULL DEFAULT '', outgoing boolean NOT NULL DEFAULT false,
      sender text NOT NULL DEFAULT '', thread text NOT NULL DEFAULT '', campaign text NOT NULL DEFAULT '',
      message_id text NOT NULL DEFAULT ''
    );
    ALTER TABLE lead_inbox_events ADD COLUMN IF NOT EXISTS intake_interest boolean, ADD COLUMN IF NOT EXISTS intake_phone text;
    CREATE INDEX IF NOT EXISTS lead_inbox_intake_pending ON lead_inbox_events(id) WHERE id LIKE 'inst:%' AND NOT outgoing AND (intake_interest IS NULL OR intake_phone IS NULL);
    CREATE INDEX IF NOT EXISTS lead_inbox_email ON lead_inbox_events(email, at);
    CREATE TABLE IF NOT EXISTS lead_inbox_phone_results (
      lead_key text PRIMARY KEY, name text NOT NULL, result jsonb NOT NULL, checked_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE lead_inbox_phone_results ADD COLUMN IF NOT EXISTS saved_mobile text,
      ADD COLUMN IF NOT EXISTS pending_search jsonb, ADD COLUMN IF NOT EXISTS poll_at timestamptz;
    CREATE INDEX IF NOT EXISTS lead_phone_due ON lead_inbox_phone_results(poll_at) WHERE poll_at IS NOT NULL;
    CREATE TABLE IF NOT EXISTS lead_inbox_triage (
      admin_id text NOT NULL, inbound_id text NOT NULL, folder text NOT NULL,
      snoozed_until timestamptz,
      PRIMARY KEY(admin_id, inbound_id),
      CHECK (folder IN ('inbox','done','snoozed')),
      CHECK ((folder='snoozed') = (snoozed_until IS NOT NULL))
    );
    CREATE TABLE IF NOT EXISTS lead_mail_outbox (
      id uuid PRIMARY KEY, admin_id text NOT NULL, fingerprint text NOT NULL,
      payload jsonb, recipient_key text NOT NULL, recipients text[] NOT NULL, subject text NOT NULL,
      state text NOT NULL DEFAULT 'pending'
        CHECK(state IN ('pending','checking','sending','sent','cancelled','failed','unconfirmed')),
      send_at timestamptz NOT NULL, remind_at timestamptz, started_at timestamptz, sent_at timestamptz,
      claim uuid, claimed_at timestamptz, attempts int NOT NULL DEFAULT 0, error text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE lead_mail_outbox ADD COLUMN IF NOT EXISTS automation_origin text, ADD COLUMN IF NOT EXISTS mailbox_id text,
      ADD COLUMN IF NOT EXISTS mailbox_owner text, ADD COLUMN IF NOT EXISTS mailbox_email text,
      ADD COLUMN IF NOT EXISTS track_reads boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS draft_id text, ADD COLUMN IF NOT EXISTS draft_version text,
      ADD COLUMN IF NOT EXISTS thread_id text, ADD COLUMN IF NOT EXISTS reminder_checked_at timestamptz,
      ADD COLUMN IF NOT EXISTS reminder_ready boolean NOT NULL DEFAULT false,
      ADD COLUMN IF NOT EXISTS reminder_replied boolean NOT NULL DEFAULT false;
    CREATE UNIQUE INDEX IF NOT EXISTS lead_mail_outbox_active_draft ON lead_mail_outbox(mailbox_id,draft_id)
      WHERE mailbox_id IS NOT NULL AND state IN ('pending','checking','sending','unconfirmed');
    CREATE INDEX IF NOT EXISTS lead_mail_outbox_checking ON lead_mail_outbox(claimed_at) WHERE state='checking';
    CREATE INDEX IF NOT EXISTS lead_mail_outbox_sending ON lead_mail_outbox(started_at) WHERE state='sending';
    CREATE INDEX IF NOT EXISTS lead_mail_outbox_reminders ON lead_mail_outbox(mailbox_id,remind_at)
      WHERE state='sent' AND remind_at IS NOT NULL AND NOT reminder_replied;
    CREATE INDEX IF NOT EXISTS lead_mail_outbox_due ON lead_mail_outbox(send_at,id) WHERE state='pending';
    CREATE INDEX IF NOT EXISTS lead_mail_outbox_owner ON lead_mail_outbox(admin_id,created_at DESC);
    CREATE TABLE IF NOT EXISTS lead_inbox_signals (
      id text PRIMARY KEY, fingerprint text NOT NULL, signal text NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_types (
      event_id text PRIMARY KEY, lead_type text NOT NULL CHECK (lead_type IN ('direct_client','broker','unassigned')),
      updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_notes (
      id uuid PRIMARY KEY, event_id text NOT NULL, body text NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS lead_inbox_notes_event ON lead_inbox_notes(event_id);
    CREATE TABLE IF NOT EXISTS lead_inbox_checkpoint (
      lane text PRIMARY KEY, cursor text, since_time timestamptz, window_end timestamptz
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_dispatch (
      id uuid PRIMARY KEY, fingerprint text NOT NULL, state text NOT NULL DEFAULT 'pending'
    );
    CREATE TABLE IF NOT EXISTS lead_inbox_connection (
      singleton boolean PRIMARY KEY CHECK(singleton), encrypted bytea NOT NULL, iv bytea NOT NULL, tag bytea NOT NULL
    );
    -- Disable the old scheduler on upgrade, including during a rolling deployment.
    DO $retire$
    BEGIN
      IF to_regclass('pipeline_followup_settings') IS NOT NULL THEN
        UPDATE pipeline_followup_settings SET enabled=false, approved_by=NULL WHERE id=1;
      END IF;
    END $retire$;
    UPDATE lead_mail_outbox SET state='cancelled',payload=NULL,remind_at=NULL,error=NULL
      WHERE state IN ('pending','checking','failed')
        AND (automation_origin='pipeline-followup' OR payload->>'origin'='pipeline-followup');
    CREATE TABLE IF NOT EXISTS directory_campaign_emails (
      id text PRIMARY KEY,email text NOT NULL,at timestamptz NOT NULL,subject text NOT NULL,body text NOT NULL,sender text NOT NULL
    );
    CREATE INDEX IF NOT EXISTS directory_campaign_recipient ON directory_campaign_emails(email,at DESC);
    CREATE TABLE IF NOT EXISTS directory_contact_roles (
      event_id text PRIMARY KEY, role text NOT NULL, updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
    );
    CREATE TABLE IF NOT EXISTS instantly_interest_sms (
      message_id text PRIMARY KEY, claimed_at timestamptz NOT NULL DEFAULT now(),
      delivered_at timestamptz
    );
    CREATE TABLE IF NOT EXISTS instantly_interest_alerts (
      email text PRIMARY KEY, name text NOT NULL, company text NOT NULL, received_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS directory_instantly_leads (
      id text PRIMARY KEY,email text NOT NULL,name text NOT NULL,phone text NOT NULL,company text NOT NULL,
      title text NOT NULL,blocked boolean NOT NULL,created_at timestamptz NOT NULL,seen_at timestamptz NOT NULL
    );
    ALTER TABLE directory_instantly_leads ADD COLUMN IF NOT EXISTS address text;
    CREATE INDEX IF NOT EXISTS directory_instantly_email ON directory_instantly_leads(email);
    CREATE TABLE IF NOT EXISTS lead_inbox_addresses (identity text PRIMARY KEY, email text NOT NULL);
  `,
    )
    .then(() => {})
    .catch((err) => {
      ready = undefined;
      throw err;
    }));
}

export async function saveMailEnvelope(eventId: string, envelope: Pick<InboxEvent,"to"|"cc"|"replyTo">) {
  await prepareInbox();
  await pool.query(`INSERT INTO lead_mail_envelopes(event_id,recipients,cc,reply_to) VALUES ($1,$2,$3,$4)
    ON CONFLICT(event_id) DO UPDATE SET recipients=excluded.recipients,cc=excluded.cc,reply_to=excluded.reply_to`,
    [eventId,envelope.to ?? [],envelope.cc ?? [],envelope.replyTo ?? []]);
}
export async function saveEvent(e: InboxEvent) {
  await prepareInbox();
  await pool.query(
    `INSERT INTO lead_inbox_events
    (id,source,name,email,phone,at,subject,body,outgoing,sender,thread,campaign,message_id,intake_interest,intake_phone)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
    ON CONFLICT(id) DO UPDATE SET body=excluded.body, subject=excluded.subject,
      campaign=excluded.campaign, source=excluded.source, name=excluded.name,
      outgoing=CASE WHEN excluded.id LIKE 'inst:%' THEN excluded.outgoing ELSE lead_inbox_events.outgoing END,
      sender=CASE WHEN excluded.id LIKE 'inst:%' THEN excluded.sender ELSE lead_inbox_events.sender END,
      email=CASE WHEN excluded.id LIKE 'inst:%' THEN excluded.email ELSE lead_inbox_events.email END,
      intake_interest=coalesce(excluded.intake_interest, lead_inbox_events.intake_interest), intake_phone=excluded.intake_phone`,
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
      e.intakeInterest ?? null,
      e.id.startsWith("inst:") && !e.outgoing ? authoredPhone(e.body) : null,
    ],
  );
  if (e.to || e.cc || e.replyTo) await saveMailEnvelope(e.id,e);
}

// Rows in the old prospect lists are invitations to do outreach. Only an actual
// inquiry or an explicitly recorded inbound source earns a place in the inbox.
export const rawRows = `
  SELECT id,CASE WHEN source='Email' AND thread<>'' AND EXISTS (
    SELECT 1 FROM lead_inbox_events parent WHERE parent.email=e.email AND parent.thread=e.thread
      AND parent.sender=e.sender AND parent.campaign<>''
  ) THEN 'Cold email' ELSE source END source,name,email,phone,at,
    CASE WHEN id LIKE 'entry:%' AND subject=(source || ' inquiry') THEN 'Manual lead' ELSE subject END AS subject,
    body,outgoing,sender,thread,campaign,message_id FROM lead_inbox_events e
  UNION ALL
  SELECT 'web:'||id,'Website',full_name,CASE WHEN lower(email)='chat-widget@newdawnfranchising.com' THEN '' ELSE email END,
    phone,created_at,'Website inquiry',message,false,'','','','' FROM leads
    WHERE coalesce(message,'') NOT ILIKE '%[Newsletter Signup]%'
      AND NOT EXISTS (SELECT 1 FROM lead_inbox_events e WHERE e.id='web:'||leads.id)
  UNION ALL
  SELECT 'call:'||p.id,'Phone call',coalesce(c.full_name,p.caller_name),c.email,
    CASE WHEN p.direction IN ('inbound','incoming') THEN p.from_number ELSE p.to_number END,
    coalesce(p.openphone_created_at,p.synced_at),concat_ws(' · ','Phone call',p.status),
    coalesce(p.voicemail_transcript,p.ai_summary,p.transcript_text,''),p.direction IN ('outbound','outgoing'),'','','',''
    FROM phone_calls p LEFT JOIN crm_clients c ON c.id=p.crm_client_id
  UNION ALL
  SELECT 'mail:'||m.id,CASE WHEN m.direction='inbound' AND EXISTS (
      SELECT 1 FROM crm_client_activities a WHERE a.client_id=m.client_id AND a.activity_type='email_received'
        AND a.metadata->>'inboxSource'='Cold email' AND a.metadata->>'messageId'=m.message_id
    ) THEN 'Cold email' ELSE 'Email' END,c.full_name,c.email,c.phone,m.sent_at,m.subject,
    coalesce(nullif(m.body_text,''),regexp_replace(m.body_html,'<[^>]*>',' ','g')),
    m.direction<>'inbound',CASE WHEN m.direction='inbound' THEN m.to_email ELSE m.from_email END,'','',m.message_id
    FROM crm_direct_emails m JOIN crm_clients c ON c.id=m.client_id
    WHERE m.direction='inbound' OR coalesce(m.status,'sent') NOT IN ('failed','draft','pending','scheduled','bounced')
  UNION ALL
  SELECT 'profile:'||id,CASE WHEN lower(lead_source) LIKE '%linkedin%' THEN 'LinkedIn' ELSE 'Referral' END,
    full_name,email,phone,created_at,lead_source,notes,false,'','','','' FROM crm_clients
    WHERE lower(lead_source) LIKE '%linkedin%' OR lower(lead_source) IN ('referral','broker referral')
  UNION ALL
  SELECT 'contact:'||id,'LinkedIn',concat_ws(' ',first_name,last_name),email,phone,created_at,source,notes,false,'','','',''
    FROM contacts WHERE lower(source) IN ('linkedin inquiry','linkedin inbound','linkedin referral')
  UNION ALL
  SELECT 'activity:'||a.id,CASE WHEN a.kind='email_received' AND a.meta->>'inboxSource'='Cold email' THEN 'Cold email'
    WHEN a.kind='email_received' THEN 'Email' ELSE 'Text' END,
    a.name,a.email,CASE WHEN a.kind='sms_received' THEN coalesce(nullif(trim(a.meta->>'from'),''),a.phone)
      WHEN a.kind='sms_sent' THEN coalesce(nullif(trim(a.meta->>'to'),''),a.phone)
      ELSE a.phone END,a.at,
    coalesce(a.meta->>'subject','Text message'),coalesce(a.meta->>'replyText',a.meta->>'message',a.meta->>'body',''),
    a.kind='sms_sent',coalesce(CASE WHEN a.kind='sms_sent' THEN a.meta->>'from' ELSE a.meta->>'to' END,''),'','',a.meta->>'messageId'
    FROM (
      SELECT a.id,a.activity_type kind,a.metadata meta,a.created_at at,c.full_name name,c.email,c.phone
      FROM crm_client_activities a JOIN crm_clients c ON c.id=a.client_id WHERE a.activity_type IN ('sms_received','sms_sent')
      UNION ALL
      SELECT a.id,a.activity_type,a.metadata,a.created_at,concat_ws(' ',c.first_name,c.last_name),c.email,c.phone
      FROM contact_activities a JOIN contacts c ON c.id=a.contact_id WHERE a.activity_type IN ('sms_received','sms_sent','email_received')
    ) a WHERE NOT EXISTS (SELECT 1 FROM lead_inbox_events e WHERE e.id='sms:'||coalesce(nullif(a.meta->>'messageId',''),a.meta->>'id'))
 `;
// Lead conversations are grouped by recipient across providers. A matching inbound
// communication after delivery clears the private reminder, including late syncs.
export const replyToOutbox = `EXISTS (SELECT 1 FROM raw_activity e
  WHERE NOT e.outgoing AND e.source IN ('Cold email','Email','Text','Phone call')
    AND lower(trim(e.email))=ANY(o.recipients) AND e.at>=o.started_at)`;
export const outboxActivity = `raw_activity AS (${rawRows})`;
function personalEvents(adminParam: string) {
  return `SELECT * FROM raw_activity
    UNION ALL SELECT 'reminder:'||o.id,'Other','',substring(o.recipient_key from 7),'',o.remind_at,
      'Follow up · '||o.subject,'No reply received to your email: '||o.subject,false,'','','',''
    FROM lead_mail_outbox o WHERE o.admin_id=${adminParam} AND o.mailbox_id IS NULL AND o.state='sent' AND o.remind_at<=now()
      AND NOT ${replyToOutbox}`;
}
function personalTimeline(adminParam: string) {
  return `WITH ${outboxActivity}, raw AS (${personalEvents(adminParam)})` + timeline;
}
const raw = `WITH raw AS (${rawRows})`;
export const timeline = `, clean AS (
  SELECT id,source,coalesce(name,'') name,lower(trim(coalesce(email,''))) email,coalesce(phone,'') phone,at,
    coalesce(subject,'') subject,coalesce(body,'') body,outgoing,coalesce(sender,'') sender,thread,campaign,
    coalesce(message_id,'') AS "messageId",regexp_replace(regexp_replace(coalesce(phone,''),'[^0-9]','','g'),'^1([0-9]{10})$','\\1') digits FROM raw
), phones AS (
  SELECT digits,min(email) email FROM clean WHERE digits<>'' AND email<>'' AND id NOT LIKE 'dir:%' GROUP BY digits HAVING count(DISTINCT email)=1
), resolved AS (
  SELECT c.*,coalesce(nullif(c.email,''),a.email,p.email,'') address FROM clean c
  LEFT JOIN phones p USING(digits)
  LEFT JOIN lead_inbox_addresses a ON a.identity=CASE WHEN c.digits<>'' THEN 'tel:'||c.digits ELSE 'record:'||c.id END
), saved_mobiles AS (
  -- Keep the fallback independent of cache age and historical events. Enrichment
  -- must not merge unrelated text threads or change a conversation's activity.
  SELECT lead_key,saved_mobile FROM lead_inbox_phone_results
  WHERE saved_mobile IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM agent_dnc d WHERE d.phone IS NOT NULL AND
    regexp_replace(regexp_replace(d.phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') =
      regexp_replace(substr(saved_mobile,2),'^1([0-9]{10})$','\\1')
  )
), timeline AS (
  SELECT *,CASE WHEN address<>'' THEN 'email:'||address WHEN digits<>'' THEN 'tel:'||digits ELSE 'record:'||id END key FROM resolved
)`;
// Use the same resolved identities as the inbox, excluding directory-only prospects.
export async function leadMailIndex() {
  await prepareInbox();
  const { rows } = await pool.query<{
    address: string; outgoing: boolean; subject: string; at: Date;
    messageId: string; sender: string; id: string;
  }>(raw + timeline + `
    SELECT address,outgoing,subject,at,"messageId",sender,id FROM timeline
    WHERE address<>'' AND key IN (SELECT key FROM timeline WHERE NOT outgoing)`);
  return rows;
}
const ranking = `, incoming AS (
  SELECT DISTINCT ON (t.key) t.key,
    first_value(t.id) OVER (PARTITION BY t.key ORDER BY (t.id LIKE 'dir:%'),t.at DESC NULLS LAST,t.id DESC) AS "latestInboundId",
    t.source
    FROM timeline t WHERE NOT t.outgoing ORDER BY t.key,(t.id LIKE 'dir:%'),
      (t.id LIKE 'entry:%' AND t.source='Other' AND EXISTS (
        SELECT 1 FROM timeline c WHERE c.key=t.key AND NOT c.outgoing AND c.source='Cold email'
      )),t.at,t.id
), ranked AS (
  SELECT DISTINCT ON (t.key) t.key,t.address email,date_trunc('milliseconds',t.at) at,t.subject,t.outgoing,i.source,i."latestInboundId",left(t.body,180) preview,
    sg.signal latest_signal,
    bool_or(sg.signal='opt_out') OVER (PARTITION BY t.key) opted_out,
    -- A copied participant can be the latest sender on someone else's lead.
    -- Prefer an established name whose surname matches the lead address.
    first_value(nullif(t.name,'')) OVER (PARTITION BY t.key ORDER BY (t.name<>'') DESC,
      coalesce(position(lower(substring(trim(t.name) from ' ([[:alpha:]]{4,})$'))
        in split_part(t.address,'@',1))>0,false) DESC,
      (t.id LIKE 'gmail:%'),t.at DESC,t.id) name,
    coalesce(nullif(first_value(t.phone) OVER (PARTITION BY t.key ORDER BY (trim(t.phone)<>'') DESC,t.at DESC,t.id),''),sm.saved_mobile,'') phone
  FROM timeline t JOIN incoming i USING(key) LEFT JOIN saved_mobiles sm ON sm.lead_key=t.key LEFT JOIN lead_inbox_signals sg ON sg.id=t.id AND NOT t.outgoing
  ORDER BY t.key,(t.id LIKE 'dir:%'),(t.id LIKE 'gmail:ack:%'),t.at DESC,t.id DESC
), tagged AS (
  SELECT DISTINCT ON (t.key) t.key, a.lead_type FROM lead_inbox_types a JOIN timeline t ON a.event_id IN (t.id,'directory:'||t.key)
    ORDER BY t.key,a.updated_at DESC,a.event_id
), summary AS (
  SELECT r.*,coalesce(tagged.lead_type,'unassigned') AS "leadType",lower(coalesce(nullif(name,''),nullif(email,''),nullif(phone,''),'Website visitor')) sort_name,
    CASE WHEN opted_out THEN 'opt_out'
      WHEN EXISTS (SELECT 1 FROM agent_dnc d WHERE
        (r.email<>'' AND (lower(d.email)=r.email OR lower(d.domain)=split_part(r.email,'@',2))) OR
        (r.phone<>'' AND regexp_replace(d.phone,'[^0-9]','','g')=regexp_replace(r.phone,'[^0-9]','','g'))) THEN 'dnc'
      WHEN outgoing THEN 'waiting' WHEN latest_signal='declined' THEN 'declined'
      WHEN latest_signal='automated' THEN 'automated'
      WHEN latest_signal IN ('call_requested','information_requested') THEN 'interested'
      ELSE 'needs_reply' END status FROM ranked r LEFT JOIN tagged USING(key)
)`;

const events = raw + timeline + ranking;

// Both the inbox page and a direct contact link resolve the same personal state.
const folderProjection = `CASE WHEN a.folder='done' THEN 'done'
  WHEN a.snoozed_until>now() THEN 'snoozed' ELSE 'inbox' END AS folder,
  CASE WHEN a.snoozed_until>now() THEN a.snoozed_until END AS "snoozedUntil"`;
export function directoryTimeline(single: boolean, personal = false) {
  // Keep full historical inbox identities; only add profiles for the requested person on card reads.
  const filter = single
    ? `WHERE lower(trim(p.email))=substring($1 from 7) OR nullif(trim(p.email),'') IS NULL`
    : "";
  const profiles =
    directoryProfiles +
    `, profiles AS (SELECT * FROM all_profiles p ${filter})`;
  return (
    `WITH ${profiles}, ${personal ? outboxActivity + "," : ""} raw AS (${personal ? personalEvents("$2") : rawRows}
    UNION ALL SELECT p.id, CASE WHEN origin='Instantly' THEN 'Cold email' ELSE 'Other' END,
      name,email,phone,at,'Contact profile','',false,'','','','' FROM profiles p)` +
    timeline
  );
}
const directoryGroups = (single: boolean) => `, grouped AS (
  SELECT t.key, max(t.address) email, min(nullif(t.name,'')) FILTER (WHERE t.name<>t.email) AS name,
    max(t.phone) phone, min(nullif(p.company,'')) company, string_agg(DISTINCT replace(p.evidence,'_',' '),' ') evidence,
    array_agg(DISTINCT coalesce(p.origin,CASE WHEN t.id LIKE 'inst:%' THEN 'Instantly' ELSE 'CRM' END)) origins,
    (array_agg(r.role ORDER BY r.updated_at DESC,r.event_id) FILTER (WHERE r.role IS NOT NULL))[1] AS override_role
  FROM timeline t LEFT JOIN profiles p USING(id) LEFT JOIN directory_contact_roles r ON r.event_id IN (t.id,'directory:'||t.key)
  ${single ? "WHERE t.key=$1" : ""} GROUP BY t.key
), people AS (
  SELECT key,email,coalesce(name,'') name,coalesce(nullif(phone,''),sm.saved_mobile,'') phone,coalesce(company,'') company,origins,coalesce(override_role,${inferredRole}) role FROM grouped LEFT JOIN saved_mobiles sm ON sm.lead_key=grouped.key
)`;
export async function listDirectory(
  q: string,
  role: ContactRole | "",
  origin: string,
  offset: number,
) {
  await prepareInbox();
  const result = await pool.query<DirectoryContact & { total: number }>(
    directoryTimeline(false) +
      directoryGroups(false) +
      `
    , targets AS (SELECT *,count(*) OVER()::int total FROM people WHERE ($1='' OR position(lower($1) in lower(concat_ws(' ',name,email,phone,company)))>0 OR key='tel:'||$1)
    AND ($2='' OR role=$2) AND ($3='' OR $3=ANY(origins))
    ORDER BY lower(coalesce(nullif(name,''),nullif(email,''),phone)),key LIMIT 50 OFFSET $4)
    ${contactActivity}, latest AS (SELECT DISTINCT ON (key) key,id,at,channel FROM activity ORDER BY key,at DESC,id)
    SELECT targets.*, CASE WHEN latest.id IS NOT NULL THEN json_build_object('id',latest.id,'at',latest.at,'channel',latest.channel) END AS "lastContact"
    FROM targets LEFT JOIN latest USING(key) ORDER BY lower(coalesce(nullif(name,''),nullif(email,''),phone)),key`,
    [q, role, origin, offset],
  );
  return {
    contacts: result.rows.map(({ total, ...contact }) => contact),
    total: result.rows[0]?.total || 0,
  };
}

export async function readDirectoryActivity(key: string, id: string, direction: "inbound" | "outbound" = "outbound") {
  await prepareInbox();
  if (direction === "inbound") {
    // Resolve the exact shared event behind the card without refreshing providers
    // or exposing unrelated events, drafts or personal reminders.
    const { rows } = await pool.query(
      raw + timeline + `
        SELECT id, at, source AS channel, subject, body FROM timeline
        WHERE key=$1 AND id=$2 AND NOT outgoing AND source IN
          ('Email','Cold email','Website','Text','Phone call','LinkedIn')
        LIMIT 1`,
      [key,id],
    );
    return rows[0] ?? null;
  }
  const { rows } = await pool.query(
    directoryTimeline(true) +
      `, targets AS (SELECT $1::text key)` +
      contactActivity +
      `SELECT id,at,channel,subject,body,sender,recipient,is_html FROM activity WHERE key=$1 AND id=$2 LIMIT 1`,
    [key, id],
  );
  if (!rows.length) return null;
  const { is_html, body, ...record } = rows[0];
  return {
    ...record,
    body: is_html ? htmlToPlainText(body || "") : body || "",
  };
}

// Cache classification by message content. Historical replies and changes from
// any connected mailbox follow the same intent policy as the send guard.
let classifying: Promise<void> | undefined;
export async function updateSignals() {
  await prepareInbox();
  return (classifying ??= (async () => {
    while (true) {
      const { rows } = await pool.query(
        raw +
          `,
        messages AS (SELECT id,subject,body,md5(concat_ws(chr(31),'v2',subject,body)) fingerprint
          FROM raw WHERE NOT outgoing AND source IN ('Cold email','Email','Text'))
        SELECT m.* FROM messages m LEFT JOIN lead_inbox_signals s USING(id)
        WHERE s.fingerprint IS DISTINCT FROM m.fingerprint LIMIT 500`,
      );
      if (!rows.length) return;
      const records = rows.map(({ id, subject, body, fingerprint }) => ({
        id,
        fingerprint,
        signal: classifyReply(body || "", subject || ""),
      }));
      await pool.query(
        `INSERT INTO lead_inbox_signals(id,fingerprint,signal)
        SELECT id,fingerprint,signal FROM jsonb_to_recordset($1::jsonb) AS r(id text,fingerprint text,signal text)
        ON CONFLICT(id) DO UPDATE SET fingerprint=excluded.fingerprint,signal=excluded.signal`,
        [JSON.stringify(records)],
      );
      if (rows.length < 500) return;
    }
  })().finally(() => {
    classifying = undefined;
  }));
}

export async function createManualLead(
  id: string,
  input: Pick<InboxEvent, "name" | "email" | "phone" | "source"> & {
    note: string;
    leadType: LeadType;
  },
) {
  await prepareInbox();
  const eventId = "entry:" + id;
  await pool.query(
    `WITH created AS (
      INSERT INTO lead_inbox_events(id,name,email,phone,source,at,subject,body)
      VALUES($1,$2,$3,$4,$5,now(),$6,$7)
      ON CONFLICT(id) DO NOTHING RETURNING id)
     INSERT INTO lead_inbox_types(event_id,lead_type)
     SELECT id,$8 FROM created WHERE $8 <> 'unassigned'`,
    [
      eventId,
      input.name,
      input.email,
      input.phone,
      input.source,
      "Manual lead",
      input.note,
      input.leadType,
    ],
  );
  // Phone-only entries may already resolve to a contact with an email address.
  const { rows } = await pool.query<{ key: string }>(
    events + " SELECT key FROM timeline WHERE id=$1",
    [eventId],
  );
  return rows[0].key;
}

// Sort incoming messages first to keep each person's latest inbound, while the
// window still sees later staff replies. Ignore calls, notes and acknowledgments.
export const rankedMessages = (includePreview: boolean, allHistory = false) => `, eligible_messages AS (
  SELECT t.key, t.outgoing, sg.signal,t.at,t.id,
    count(*) FILTER (WHERE NOT t.outgoing) OVER (PARTITION BY t.key)::int AS "inboundCount",
    -- Use the latest substantive inbound text, even if staff have replied.
    -- Don't infer interest from copied content, sender names or opens.
    CASE WHEN t.source='Website' AND position('[FDD Request]' in t.body)>0 THEN 'Requested details'
         WHEN sg.signal='call_requested' THEN 'Requested a call'
         WHEN sg.signal='information_requested' THEN 'Requested details'
         WHEN t.id LIKE 'inst:%' AND EXISTS (
           SELECT 1 FROM lead_inbox_events i WHERE i.id=t.id AND i.intake_interest
         ) THEN 'Instantly interest'
         WHEN left(trim(regexp_replace(t.body,'^Visitor type:[^\n]*\n','','i')),220)
           ~* '^((hi|hello|dear)[^\n]{0,50}\n[[:space:]]*)?((yes[,.!]?[[:space:]]+)?(i am|i’m|i''m|we are|we’re|we''re) (very )?interested([[:space:].,!]|$)|yes[ ,]+please([.!]|$)|can we (meet|talk|schedule a call)([ ?.!]|$)|i would like (more information|to learn more))'
           AND left(t.body,220) !~* '(not interested|no thanks|do not contact|unsubscribe|no longer|not a fit)'
         THEN 'Expressed interest' END AS interest,
    -- A clear refusal supersedes prior interest. Apply this after ranking so
    -- removing a decline cannot resurface a previous message as unanswered.
    left(trim(t.body),300) ~* '^(no([.!]([[:space:]]|$)|[[:space:]]*$|[[:space:]]+interest([.![:space:]]|$)|[[:space:]]+from:)|(please[[:space:]]+)?remove (this|my) (email|address) from|unsubscribe([.![:space:]]|$))' AS declined,
    ${includePreview ? 't.id AS "eventId", t.source, t.subject, left(t.body,180) AS preview,' : ""}
    date_trunc('milliseconds', t.at) AS "receivedAt",
    coalesce(max(t.at) FILTER (WHERE t.outgoing) OVER (PARTITION BY t.key) <= t.at, true) AS "needsReply"
  FROM timeline t LEFT JOIN lead_inbox_signals sg ON sg.id=t.id AND NOT t.outgoing
  WHERE ${allHistory ? "t.at <= now()" : "t.at BETWEEN now() - $9::interval AND now()"}
    AND t.source IN ('Email','Cold email','Text','Website')
    AND t.id NOT LIKE 'entry:%' AND t.id NOT LIKE 'gmail:ack:%'
    AND sg.signal IS DISTINCT FROM 'automated'
    AND (t.outgoing OR CASE
      WHEN t.source='Website' THEN NOT (
        -- Random mixed-case strings submitted in place of the visitor's message.
        trim(t.body) ~ '^Visitor type:[^\n]+\n[[:space:]]*[a-zA-Z]{14,}$'
        AND split_part(t.body,chr(10),2) ~ '([A-Z]+[a-z]+){3}'
      )
      WHEN t.source='Text' THEN left(t.body,120) !~* '(verification|one.time|security) (pass)?code'
      ELSE t.email !~* '^(mailer-daemon|postmaster|no[._-]?reply|do[._-]?not[._-]?reply)@'
        AND t.subject !~* '^(undeliverable:|delivery status notification|mail delivery (failed|subsystem)|returned mail:)'
        AND left(t.body,240) !~* '(this email confirms (the )?receipt of your|thank you for submitting your request|thank you for contacting .{1,90}(customer servi|will (be|get|respond|reply)))'
    END)
), messages AS (
  SELECT DISTINCT ON (key) * FROM eligible_messages ORDER BY key,outgoing,at DESC,id DESC
)`;
const recentMessages = (includePreview: boolean) => rankedMessages(includePreview) + `, recent_leads AS (
  SELECT f.key, coalesce(nullif(f.name,''),nullif(f.email,''),nullif(f.phone,''),'Website visitor') AS name,
    ${includePreview ? 'm.source, m.subject, m.preview,' : ""}
    m."receivedAt", m."needsReply", m."inboundCount",
    (m.declined OR m.signal IS NOT DISTINCT FROM 'declined') AS declined,
    (f.folder='inbox' AND f.status NOT IN ('dnc','opt_out') AND NOT m.declined
      AND m.signal IS DISTINCT FROM 'declined') AS active,
    CASE WHEN f.status NOT IN ('dnc','opt_out') AND NOT m.declined AND m.signal IS DISTINCT FROM 'declined'
      THEN m.interest END AS interest
  FROM filtered f JOIN messages m USING(key)
  WHERE NOT m.outgoing
)`;

export async function listLeads(
  search: string,
  source: Source | "",
  cursor?: { at: string; key: string; name?: string },
  status: LeadStatus | "" = "",
  sort: LeadSort = "newest",
  leadType: LeadType | "" = "",
  adminId: string | null = null,
  folder: InboxFolder = "inbox",
  view: RecentView = "",
  period: RecentPeriod = "90 days",
) {
  await updateSignals();
  const byName = sort === "name";
  const recent = folder === "inbox" ? view : "";
  const showRecent = folder === "inbox" && (!cursor || !!recent);
  const column = byName ? "sort_name" : recent ? '"receivedAt"' : "at";
  const direction = sort === "newest" ? "DESC" : "ASC";
  const comparison = sort === "newest" ? "<" : ">";
  const cursorType = byName ? "text" : "timestamptz";
  const { rows } = await pool.query<
    InboxListLead & { sort_name: string; counts: InboxFolderCounts; recent: RecentSummary | null }
  >(
    personalTimeline("$7") + ranking +
      `
    , filtered AS (
      SELECT s.*, ${folderProjection}
      FROM summary s LEFT JOIN lead_inbox_triage a
        ON a.admin_id=$7 AND a.inbound_id=s."latestInboundId"
      WHERE ($1='' OR source=$1) AND
        ($2='' OR position(lower($2) in lower(concat_ws(' ',name,email,phone,subject,preview)))>0)
        AND ($5='' OR status=$5) AND ($6='' OR "leadType"=$6)
    )
    ${showRecent ? recentMessages(!!recent) : ""}
    , counts AS (
      SELECT json_build_object(
        'inbox', count(*) FILTER (WHERE folder='inbox'),
        'done', count(*) FILTER (WHERE folder='done'),
        'snoozed', count(*) FILTER (WHERE folder='snoozed')
      ) AS counts,
      ${showRecent && !cursor ? `(SELECT json_build_object(
        'history', count(*), 'total', count(*) FILTER (WHERE active),
        'interested', count(*) FILTER (WHERE active AND interest IS NOT NULL),
        'unanswered', count(*) FILTER (WHERE active AND "needsReply"),
        'preview', ARRAY(SELECT json_build_object('key',key,'name',name,'receivedAt',"receivedAt",'needsReply',"needsReply")
          FROM recent_leads WHERE active
          ORDER BY "needsReply" DESC, "receivedAt" DESC, key DESC LIMIT 3)
      ) FROM recent_leads)` : "NULL"} AS recent FROM filtered
    ), page AS (
      SELECT ${recent ? `f.key, f.name, f.email, f.phone, f.at, f.status, f."leadType", f.folder,
        f."latestInboundId", f."snoozedUntil", f.sort_name, r."receivedAt", r."needsReply",
        r.source, r.subject, r.preview, r."inboundCount", r.interest, r.declined, false AS outgoing` : "f.*"}
      FROM filtered f ${recent ? "JOIN recent_leads r USING(key)" : ""}
      WHERE (folder=$8 OR ${recent === "history" ? "true" : "false"})
        ${recent && recent !== "history" ? "AND r.active" : ""}
        ${recent === "unanswered" ? 'AND r."needsReply"' : ""}
        ${recent === "interested" ? "AND r.interest IS NOT NULL" : ""}
        AND ($3::${cursorType} IS NULL OR (${column},key)${comparison}($3::${cursorType},$4))
      ORDER BY ${column} ${direction},key ${direction} LIMIT 51
    )
    SELECT page.*,counts.counts,counts.recent
      FROM counts LEFT JOIN page ON true
      ORDER BY page.${column} ${direction},page.key ${direction}`,
    [
      source,
      search,
      (byName ? cursor?.name : cursor?.at) ?? null,
      cursor?.key ?? "",
      status,
      leadType,
      adminId,
      folder,
      ...(showRecent ? [period] : []),
    ],
  );
  const leads = rows
    .slice(0, 50)
    .filter((row) => row.key)
    .map(({ counts, recent, ...lead }) => lead);
  const last = leads.at(-1);
  const more = rows.length > 50;
  return {
    leads,
    counts: rows[0].counts,
    recent: rows[0].recent,
    more,
    next:
      more && last
        ? { at: last.receivedAt ?? last.at, key: last.key, name: last.sort_name }
        : null,
  };
}

// Triage follows the most recent inbound event, so a new reply reopens the
// conversation even if it arrives concurrently with the user's action.
export async function setInboxFolder(
  adminId: string,
  key: string,
  folder: InboxFolder,
  snoozedUntil: string | null,
  latestInboundId?: string,
) {
  await prepareInbox();
  const { rows } = await pool.query<{ applied: boolean }>(
    personalTimeline("$1") + `
    , latest AS (
      SELECT id FROM timeline WHERE key=$2 AND NOT outgoing
      ORDER BY at DESC NULLS LAST,id DESC LIMIT 1
    ), changed AS (
      INSERT INTO lead_inbox_triage(admin_id,inbound_id,folder,snoozed_until)
      SELECT $1,id,$3,$4::timestamptz FROM latest WHERE $5::text IS NULL OR id=$5
      ON CONFLICT(admin_id,inbound_id) DO UPDATE SET folder=excluded.folder,snoozed_until=excluded.snoozed_until
      RETURNING inbound_id
    )
    SELECT EXISTS(SELECT 1 FROM changed) AS applied FROM latest`,
    [adminId, key, folder, snoozedUntil, latestInboundId ?? null],
  );
  if (!rows.length) return "missing";
  return rows[0].applied ? "ok" : "stale";
}

// Resolve all copied recipients in one pass over the same canonical identities and opt-out signals as the reader.
export async function mailRecipientLeads(addresses: string[]) {
  if (!addresses.length) return [];
  await updateSignals();
  const { rows } = await pool.query<InboxLead>(
    directoryTimeline(false) + ranking + `
    SELECT s.*, CASE WHEN s.status='opt_out' THEN s.status WHEN EXISTS (
      SELECT 1 FROM timeline t JOIN profiles p ON p.id=t.id WHERE t.key=s.key AND p.blocked
    ) THEN 'dnc' ELSE s.status END AS status FROM summary s WHERE s.key=ANY($1::text[])`,
    [addresses.map(address => "email:" + address)]
  );
  return rows;
}

export async function readLead(key: string, adminId: string | null = null) {
  await updateSignals();
  const { rows } = await pool.query<
    InboxEvent & {
      lead: InboxLead;
      company: string | null;
      address: string | null;
      title: string | null;
      note: string | null;
      origin: string;
      role: ContactRole;
      suppressed: boolean;
    }
  >(
    directoryTimeline(true, true) +
      ranking +
      directoryGroups(true) +
      `
    SELECT t.id,t.source,t.name,t.address email,t.phone,t.at,t.subject,t.outgoing,t.body,t.sender,t.thread,t.campaign,t."messageId",
      env.recipients "to",env.cc,env.reply_to "replyTo",
      (SELECT jsonb_agg(jsonb_build_object('id',f.file_no,'name',f.filename,'size',f.size_bytes,'available',f.bytes IS NOT NULL) ORDER BY f.file_no)
        FROM lead_mail_files f WHERE f.event_id=t.id) AS files,
      (to_jsonb(s) || to_jsonb(personal)) lead,p.company,p.title,p.note,p.origin,p.address,people.role,
      bool_or(coalesce(p.blocked,false)) OVER () suppressed
      FROM timeline t JOIN summary s USING(key) JOIN people USING(key) LEFT JOIN profiles p ON p.id=t.id
      LEFT JOIN lead_mail_envelopes env ON env.event_id=t.id
      LEFT JOIN lead_inbox_triage a ON a.admin_id=$2 AND a.inbound_id=s."latestInboundId"
      CROSS JOIN LATERAL (SELECT ${folderProjection},
        CASE WHEN s."latestInboundId" NOT LIKE 'dir:%' THEN s."latestInboundId" END AS "latestInboundId") personal
      WHERE t.key=$1 ORDER BY t.at,t.id`,
    [key, adminId],
  );
  if (!rows.length) return null;
  const lead = rows[0].lead;
  if (rows[0].suppressed && lead.status !== "opt_out") lead.status = "dnc";
  const activity = rows.filter((r) => !r.id.startsWith("dir:"));
  const visible = activity.length ? activity : rows.slice(0, 1);
  return {
    lead,
    role: rows[0].role,
    editAnchor:
      !activity.length && key.startsWith("email:")
        ? "directory:" + key
        : visible[0].id,
    anchors: [...rows.map((r) => r.id), "directory:" + key],
    directoryProfiles: rows
      .filter((r) => r.origin)
      .map((r) => ({
        id: r.id,
        company: r.company,
        phone: r.phone,
        address: r.address,
        role: r.title,
        note: r.note,
        origin: r.origin,
        at: r.at,
      })),
    events: visible.map(
      ({
        id,
        source,
        name,
        email,
        phone,
        at,
        subject,
        body,
        outgoing,
        sender,
        thread,
        campaign,
        messageId, to, cc, replyTo, files,
      }) => ({
        id,
        source,
        name,
        email,
        phone,
        at,
        subject,
        body,
        outgoing,
        sender,
        thread,
        campaign,
        messageId, ...(to ? {to,cc,replyTo} : {}), ...(files ? {files} : {}),
      }),
    ),
  };
}

// Search the authorized timeline, including earlier message bodies. The model only
// supplies typed filter values; it cannot supply a SQL expression or identifier.
export async function searchLeadMail(adminId: string, criteria: import("./inbox-ai-model").SearchCriteria, timezone: string) {
  await updateSignals();
  const { rows } = await pool.query<import("../shared/inbox-assistant").AiHit>(
    personalTimeline("$1") + ranking + `
    , filtered AS (
      SELECT s.*, ${folderProjection} FROM summary s
      LEFT JOIN lead_inbox_triage a ON a.admin_id=$1 AND a.inbound_id=s."latestInboundId"
      WHERE ($2::text IS NULL OR s.status=$2) AND ($3::text IS NULL OR s."leadType"=$3)
    ), hits AS (
      SELECT DISTINCT ON (s.key) s.key AS id, coalesce(nullif(s.name,''),nullif(s.email,''),s.phone,'Lead') AS name,
        t.subject, left(t.body,240) AS preview, t.at AS date
      FROM filtered s JOIN timeline t ON t.key=s.key
      WHERE ($4::text IS NULL OR s.folder=$4) AND ($5::text IS NULL OR t.source=$5)
      AND ($6::date IS NULL OR (t.at AT TIME ZONE $8)::date >= $6::date)
      AND ($7::date IS NULL OR (t.at AT TIME ZONE $8)::date < $7::date)
      AND NOT EXISTS (SELECT 1 FROM unnest($9::text[]) AS words(word)
        WHERE strpos(lower(concat_ws(' ',s.name,s.email,t.subject,t.body,t.phone)),lower(word))=0)
      ORDER BY s.key,t.at DESC,t.id DESC
    ) SELECT * FROM hits ORDER BY date DESC,id LIMIT 40`,
    [adminId, criteria.status, criteria.leadType, criteria.folder, criteria.source, criteria.after, criteria.before, timezone, criteria.terms],
  );
  return rows;
}

// Staff notifications pin an event rather than the current contact key. Linking a
// phone-only lead to an email changes its key, while the original event survives.
export async function resolveSharedLeadAnchor(anchor: string): Promise<string | null> {
  await prepareInbox();
  if (anchor.startsWith("directory:email:")) {
    const key = anchor.slice("directory:".length);
    return (await readLead(key)) ? key : null;
  }
  const { rows } = await pool.query(directoryTimeline(false) + " SELECT key FROM timeline WHERE id=$1 LIMIT 1", [anchor]);
  return rows[0]?.key ?? null;
}

export async function listSharedLeadWork(member: string, kind: "assigned" | "mentions", before?: number) {
  await prepareInbox();
  // Fold updates onto today's canonical key before selecting the latest owner.
  // A phone-to-email merge can bring formerly separate update histories together.
  const { rows } = await pool.query(
    directoryTimeline(false) + `
    , linked AS (
      SELECT u.*,coalesce(t.key,substring(u.event_id FROM 11)) AS key
      FROM lead_team_updates u LEFT JOIN timeline t ON t.id=u.event_id
      WHERE t.key IS NOT NULL OR u.event_id LIKE 'directory:email:%'
    ), latest AS (
      SELECT DISTINCT ON (key) id,sequence,key,owner,author,at,label FROM linked
      WHERE CASE WHEN $2='assigned' THEN kind='assignment' ELSE kind='comment' AND $1=ANY(mentions) END
      ORDER BY key,sequence DESC
    )
    SELECT id,key,at,author,label,sequence FROM latest WHERE ($2<>'assigned' OR owner=$1)
      AND ($3::int IS NULL OR sequence<$3) ORDER BY sequence DESC LIMIT 41`,
    [member, kind, before ?? null],
  );
  return {items:rows.slice(0,40),before:rows.length>40?rows[39].sequence:null};
}
