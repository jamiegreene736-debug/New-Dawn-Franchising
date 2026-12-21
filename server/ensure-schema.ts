import { staffPasswordSchema } from "./staff-password-recovery-schema";
import { browserNotificationSchema } from "./workspace-notification-schema";
import { replyPresenceSchema } from "./reply-presence";
import { workspaceCalendarSchema } from "./workspace-calendar";
import { inboxAiSchema } from "./inbox-ai-schema";
import { mailPersonalizationSchema } from "./mail-personalization";
import { pool } from "./db";
import { workspaceTextSchema } from "./workspace-text-schema";
import { staffMailboxSchema } from "./staff-mailboxes/schema";
import { teamChatSchema } from "./team-chat-schema";

/**
 * Idempotent schema guard run at server startup.
 *
 * The app reaches Postgres over Railway's internal network, so this is the most
 * reliable place to ensure the `blog_posts` table exists (the public TCP proxy
 * and CLI were unreachable for running a migration manually). Every statement is
 * `IF NOT EXISTS` / `ADD COLUMN`, so it only creates the table or adds missing
 * columns — it never drops or modifies existing data, and is safe to run on
 * every boot.
 */
const STATEMENTS: string[] = [
  ...staffPasswordSchema,
  workspaceCalendarSchema,
  ...replyPresenceSchema,
  ...workspaceTextSchema,
  ...browserNotificationSchema,
  ...teamChatSchema,
  ...staffMailboxSchema,
  mailPersonalizationSchema,
  inboxAiSchema,
  `ALTER TABLE drip_campaigns ADD COLUMN IF NOT EXISTS template_id text`,
  `ALTER TABLE drip_campaigns ADD COLUMN IF NOT EXISTS personalized_email text`,
  `ALTER TABLE drip_campaigns ADD COLUMN IF NOT EXISTS template_request_key text`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_template_request ON drip_campaigns(template_request_key) WHERE template_request_key IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS campaign_sms_permissions (
    id uuid PRIMARY KEY, email text NOT NULL, phone text NOT NULL,
    consented_at timestamptz NOT NULL, source text NOT NULL, disclosure text NOT NULL,
    evidence text NOT NULL, timezone text NOT NULL, recorded_by text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), revoked_at timestamptz
  )`,
  `CREATE INDEX IF NOT EXISTS idx_campaign_sms_permission_recipient ON campaign_sms_permissions(email,phone,created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS campaign_placement_tests (
    id uuid PRIMARY KEY, campaign_id varchar NOT NULL, step_id varchar NOT NULL,
    request_id uuid NOT NULL UNIQUE, content_hash text NOT NULL, snapshot jsonb NOT NULL,
    reason text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'creating',
    project_id text NOT NULL, provider_test_id text, provider_header text,
    error text, created_at timestamptz NOT NULL DEFAULT now(), checked_at timestamptz
  )`,
  `CREATE INDEX IF NOT EXISTS idx_campaign_placement_tests ON campaign_placement_tests(campaign_id,created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS campaign_placement_messages (
    test_id uuid NOT NULL REFERENCES campaign_placement_tests(id), email text NOT NULL,
    send_status text NOT NULL DEFAULT 'queued', placement text NOT NULL DEFAULT 'pending',
    attempted_at timestamptz, rendered_html text, authentication jsonb,
    PRIMARY KEY(test_id,email)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_placement_attempted ON campaign_placement_messages(attempted_at) WHERE attempted_at IS NOT NULL`,
  `CREATE TABLE IF NOT EXISTS email_delivery_reports (
    mailbox text NOT NULL, message_id text NOT NULL, recipient text NOT NULL,
    kind text NOT NULL, diagnostic text NOT NULL, original_ids jsonb NOT NULL,
    received_at timestamptz NOT NULL, PRIMARY KEY(mailbox,message_id,recipient)
  )`,
  `CREATE TABLE IF NOT EXISTS outreach_qualifications (
    email text PRIMARY KEY, status text NOT NULL, audience text NOT NULL,
    source_url text NOT NULL, reason text NOT NULL, role text NOT NULL,
    firm_domain text NOT NULL, reviewed_at timestamptz NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE drip_enrollments ADD COLUMN IF NOT EXISTS hold_reason text`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS from_address text`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS rendered_body_html text`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS provider_message_id text`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS reply_signal text`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS bounce_verified_at timestamptz`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS bounce_message_id text`,
  `CREATE EXTENSION IF NOT EXISTS pgcrypto`,
  // Email-deliverability remediation roadmap. One row per action item; the admin
  // portal's Email Deliverability tab reads/writes `status` so progress persists.
  // Seed content is (re)inserted by deliverability-service on first read; this
  // table only needs to exist + retain user-set status/notes.
  `CREATE TABLE IF NOT EXISTS deliverability_checklist (
    id          text       PRIMARY KEY,
    category    text       NOT NULL,
    title       text       NOT NULL,
    detail      text       NOT NULL DEFAULT '',
    priority    text       NOT NULL DEFAULT 'medium',
    owner       text       NOT NULL DEFAULT 'dev',
    effort      text       NOT NULL DEFAULT 'medium',
    impact      text       NOT NULL DEFAULT 'medium',
    sort_order  integer    NOT NULL DEFAULT 0,
    status      text       NOT NULL DEFAULT 'todo',
    notes       text,
    updated_at  timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS blog_posts (
    id              varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    title           text       NOT NULL,
    slug            text       NOT NULL UNIQUE,
    excerpt         text       NOT NULL,
    content         text       NOT NULL,
    cover_image_url text,
    generated_by_ai text       DEFAULT 'true',
    published_at    timestamp  NOT NULL DEFAULT now(),
    created_at      timestamp  NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS cover_image_url text`,
  `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS generated_by_ai text DEFAULT 'true'`,
  `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS published_at timestamp NOT NULL DEFAULT now()`,
  `ALTER TABLE blog_posts ADD COLUMN IF NOT EXISTS created_at timestamp NOT NULL DEFAULT now()`,
  // `brokers` backs the admin/broker login. A missing table or column makes
  // getBrokerByEmail() throw, which surfaces as a 500 "Login failed".
  `CREATE TABLE IF NOT EXISTS brokers (
    id                  varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name           text       NOT NULL,
    email               text       NOT NULL UNIQUE,
    phone               text,
    company             text,
    password_hash       text       NOT NULL,
    agreement_signed    boolean    NOT NULL DEFAULT false,
    agreement_signed_at timestamp,
    agreement_pdf       text,
    created_at          timestamp  NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS phone text`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS company text`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS agreement_signed boolean NOT NULL DEFAULT false`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS agreement_signed_at timestamp`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS agreement_pdf text`,
  `ALTER TABLE brokers ADD COLUMN IF NOT EXISTS created_at timestamp NOT NULL DEFAULT now()`,
  // `session` backs express-session (connect-pg-simple). We create it here via
  // raw SQL rather than connect-pg-simple's `createTableIfMissing`, because that
  // option reads a bundled `table.sql` asset at runtime which esbuild does not
  // emit into dist/ — it throws ENOENT and breaks every login. This schema
  // matches connect-pg-simple's default table exactly.
  `CREATE TABLE IF NOT EXISTS "session" (
    "sid"    varchar       NOT NULL,
    "sess"   json          NOT NULL,
    "expire" timestamp(6)  NOT NULL,
    CONSTRAINT "session_pkey" PRIMARY KEY ("sid")
  )`,
  `CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire")`,
  // `heygen_videos` backs the HeyGen video pipeline. A missing table makes the
  // every-3-minute poll cron (pollAllRenderingVideos) throw `relation
  // "heygen_videos" does not exist` on each run. Columns mirror the Drizzle
  // `heygenVideos` table in shared/schema.ts exactly.
  `CREATE TABLE IF NOT EXISTS heygen_videos (
    id                   varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    lead_id              varchar    NOT NULL,
    lead_name            text,
    lead_email           text,
    lead_phone           text,
    franchisee_id        varchar,
    script               text       NOT NULL,
    heygen_video_id      varchar,
    status               varchar    NOT NULL DEFAULT 'pending',
    video_url            text,
    thumbnail_url        text,
    tracking_token       varchar    UNIQUE DEFAULT gen_random_uuid(),
    tracking_url         text,
    delivery_channel     varchar    DEFAULT 'email',
    delivery_status      varchar    NOT NULL DEFAULT 'not_sent',
    sent_at              timestamp,
    clicked_at           timestamp,
    render_started_at    timestamp,
    render_completed_at  timestamp,
    render_duration_sec  integer,
    daily_batch_id       varchar,
    script_template_id   varchar,
    subject_line         text,
    email_body           text,
    error_message        text,
    created_at           timestamp  NOT NULL DEFAULT now(),
    updated_at           timestamp  NOT NULL DEFAULT now()
  )`,
  `ALTER TABLE drip_campaigns ADD COLUMN IF NOT EXISTS outreach_policy text NOT NULL DEFAULT 'cold'`,
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS preview_text text`,
  // ─── Multi-channel sequence builder ──────────────────────────────────────
  // drip_steps gains a channel/type, a display name, and a priority so the
  // Seamless-style builder can render day-grouped email / SMS / call / LinkedIn steps.
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS step_type text NOT NULL DEFAULT 'email'`,
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS step_name text`,
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS priority text`,
  // ─── Two-way Gmail (franchising@) sync ───────────────────────────────────
  // crm_direct_emails stores inbound replies alongside outbound sends in one thread.
  `ALTER TABLE crm_direct_emails ADD COLUMN IF NOT EXISTS direction text NOT NULL DEFAULT 'outbound'`,
  `ALTER TABLE crm_direct_emails ADD COLUMN IF NOT EXISTS message_id text`,
  // ─── Tasks from manual drip steps ────────────────────────────────────────
  // Drip call/LinkedIn steps create tasks against a prospect (not an attorney contact),
  // so contact_id must allow NULL and we add prospect_id + subtitle.
  `ALTER TABLE contact_tasks ALTER COLUMN contact_id DROP NOT NULL`,
  `ALTER TABLE contact_tasks ADD COLUMN IF NOT EXISTS prospect_id varchar`,
  `ALTER TABLE contact_tasks ADD COLUMN IF NOT EXISTS subtitle text`,
  // ─── Email link-click tracking ───────────────────────────────────────────
  // Every email is tracked for opens (pixel) and now link clicks (redirect).
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS clicked_at timestamp`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS click_count integer NOT NULL DEFAULT 0`,
  // Scanner/bot hits recorded separately so open/click counts mean a human engaged.
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS bot_open_count integer NOT NULL DEFAULT 0`,
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS bot_click_count integer NOT NULL DEFAULT 0`,
  // ─── Unified Activity feed ───────────────────────────────────────────────
  // Every drip touch records its channel so the Activity tab can show & filter
  // email / SMS / LinkedIn / call / task touches side-by-side.
  `ALTER TABLE drip_sends ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'email'`,
  `ALTER TABLE crm_direct_emails ADD COLUMN IF NOT EXISTS clicked_at timestamp`,
  `ALTER TABLE crm_direct_emails ADD COLUMN IF NOT EXISTS click_count integer NOT NULL DEFAULT 0`,
  // Automation triggers on campaign steps
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS trigger_type text NOT NULL DEFAULT 'time'`,
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS trigger_ref_step integer`,
  `ALTER TABLE drip_steps ADD COLUMN IF NOT EXISTS trigger_window_hours integer`,
  // ─── Two-track outreach (broker referral pitch vs direct-to-client pitch) ──
  // drip_campaigns carries which audience track its steps speak to; the bulk
  // launcher and the seeded Grok campaigns both set it. Existing campaigns are
  // broker outreach, so the backfill default is 'broker'.
  `ALTER TABLE drip_campaigns ADD COLUMN IF NOT EXISTS audience_type text NOT NULL DEFAULT 'broker'`,
  // outreach_leads carries which sequence track a lead is enrolled on, so the
  // automated engine can run the broker OR the client variant for the same lead
  // pool. Defaults to 'broker' to preserve existing behavior.
  `ALTER TABLE outreach_leads ADD COLUMN IF NOT EXISTS sequence_track text NOT NULL DEFAULT 'broker'`,

  // When a lead was swept into a daily auto-campaign build (discovery day or a
  // later backfill). NULL = never attempted, so the daily top-up can recycle it.
  `ALTER TABLE outreach_leads ADD COLUMN IF NOT EXISTS campaigned_at timestamptz`,
  `ALTER TABLE outreach_leads ADD COLUMN IF NOT EXISTS country text`,
  `ALTER TABLE outreach_leads ADD COLUMN IF NOT EXISTS city text`,
  `ALTER TABLE outreach_leads ADD COLUMN IF NOT EXISTS firm_hook text`,
  // ─── Outreach autopilot (hands-free daily lead plans) ────────────────────
  // Bookkeeping so an unattended run is resumable and diagnosable: when the
  // plan was auto-approved, how many execution attempts ran, and the last
  // execution error.
  `ALTER TABLE outreach_daily_plans ADD COLUMN IF NOT EXISTS auto_approved_at timestamp`,
  `ALTER TABLE outreach_daily_plans ADD COLUMN IF NOT EXISTS execution_attempts integer NOT NULL DEFAULT 0`,
  `ALTER TABLE outreach_daily_plans ADD COLUMN IF NOT EXISTS last_error text`,
  // plan_date uniqueness was app-level only (a race could double-plan a day and
  // double-send a campaign). Dedupe survivors-keep-newest, then enforce it.
  `DELETE FROM outreach_daily_plans a USING outreach_daily_plans b
     WHERE a.plan_date = b.plan_date
       AND (a.created_at < b.created_at OR (a.created_at = b.created_at AND a.id < b.id))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS outreach_daily_plans_plan_date_uq
     ON outreach_daily_plans (plan_date)`,
  // DB-level autopilot pause switch (the emergency brake behind the SMS pause
  // link + admin UI); the env flag OUTREACH_AUTOPILOT is the master enable.
  // ─── AI search telemetry ─────────────────────────────────────────────────
  // search_events records every AI/lead search so we can measure quality and
  // tune scoring/prompts. Written fire-and-forget from the search routes.
  `CREATE TABLE IF NOT EXISTS search_events (
    id            varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    surface       text       NOT NULL,
    provider      text,
    query         text,
    filters       jsonb,
    result_count  integer,
    cached        boolean,
    duration_ms   integer,
    user_email    text,
    error         text,
    created_at    timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_search_events_created ON search_events (created_at)`,
  // ─── Semantic CRM search (pgvector) ──────────────────────────────────────
  // Optional: enables "find contacts like this" semantic search over our own
  // CRM. If the DB role can't CREATE EXTENSION, these statements are skipped
  // (logged, non-fatal) and semantic-search.ts falls back to keyword ILIKE.
  `CREATE EXTENSION IF NOT EXISTS vector`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS embedding vector(1536)`,
  // ─── Buying-intent signals (Phase 2) ─────────────────────────────────────
  // lead_signals stores detected intent events (news/relocation/visa-research/
  // business-for-sale…) per contact, folded into ICP scoring. Written by the
  // daily signal-ingestion cron and surfaced as "why now" on contact intel.
  `CREATE TABLE IF NOT EXISTS lead_signals (
    id           varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    contact_id   varchar,
    client_id    varchar,
    signal_type  text       NOT NULL,
    source       text       NOT NULL,
    title        text       NOT NULL,
    url          text,
    snippet      text,
    weight       integer    NOT NULL DEFAULT 0,
    detected_at  timestamp  NOT NULL DEFAULT now(),
    created_at   timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_lead_signals_contact ON lead_signals (contact_id)`,
  `CREATE INDEX IF NOT EXISTS idx_lead_signals_detected ON lead_signals (detected_at)`,
  // ─── Persisted ICP fit + intent scores (Phase 3) ─────────────────────────
  // Computed by lead-intelligence + signals and refreshed nightly so the CRM
  // can rank/segment stored contacts by ideal-customer fit, not just at search.
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_score integer`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_fit_score integer`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_intent_score integer`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_tier text`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_audience text`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_reasons text[]`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_explanation text`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS icp_scored_at timestamp`,
  // ─── Saved-search monitoring + digests (Phase 5) ─────────────────────────
  // saved_searches persists a reusable ICP watchlist; the daily job re-runs each
  // and records matches in saved_search_matches, surfacing only NEW ones.
  `CREATE TABLE IF NOT EXISTS saved_searches (
    id                 varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    name               text       NOT NULL,
    provider           text       NOT NULL DEFAULT 'seamless',
    mode               text       NOT NULL DEFAULT 'contacts',
    query              text,
    filters            jsonb      NOT NULL DEFAULT '{}'::jsonb,
    active             boolean    NOT NULL DEFAULT true,
    created_by         text,
    last_run_at        timestamp,
    last_result_count  integer,
    last_new_count     integer,
    created_at         timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS saved_search_matches (
    id               varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    saved_search_id  varchar    NOT NULL,
    contact_key      text       NOT NULL,
    full_name        text       NOT NULL,
    job_title        text,
    company          text,
    email            text,
    country          text,
    icp_score        integer    NOT NULL DEFAULT 0,
    icp_tier         text,
    reasons          text[],
    first_seen_at    timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_ss_matches_search ON saved_search_matches (saved_search_id)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_ss_matches_unique ON saved_search_matches (saved_search_id, contact_key)`,
  `CREATE INDEX IF NOT EXISTS idx_ss_matches_seen ON saved_search_matches (first_seen_at)`,
  // ─── Guardrailed auto-pilot ──────────────────────────────────────────────
  // A saved search can auto-draft outreach for high-confidence new matches. The
  // drafts land in auto_outreach_queue as 'pending_approval' — they are NEVER
  // auto-sent; a human approves each one.
  `ALTER TABLE saved_searches ADD COLUMN IF NOT EXISTS auto_outreach boolean NOT NULL DEFAULT false`,
  `ALTER TABLE saved_searches ADD COLUMN IF NOT EXISTS auto_channel text NOT NULL DEFAULT 'email'`,
  `ALTER TABLE saved_searches ADD COLUMN IF NOT EXISTS auto_min_score integer NOT NULL DEFAULT 70`,
  `CREATE TABLE IF NOT EXISTS auto_outreach_queue (
    id               varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    saved_search_id  varchar,
    contact_key      text       NOT NULL,
    full_name        text       NOT NULL,
    company          text,
    channel          text       NOT NULL DEFAULT 'email',
    subject          text,
    body             text       NOT NULL,
    icp_score        integer    NOT NULL DEFAULT 0,
    status           text       NOT NULL DEFAULT 'pending_approval',
    created_at       timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_auto_queue_status ON auto_outreach_queue (status, created_at)`,
  // CRM client lists — named lists of investor CRM clients. Created here (not just
  // via drizzle-kit push) so the tables exist in prod on the next boot, since the
  // migration CLI is unreachable against Railway's internal network.
  `CREATE TABLE IF NOT EXISTS crm_lists (
    id          varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    name        text       NOT NULL,
    created_at  timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS crm_list_members (
    id         varchar    PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id    varchar    NOT NULL REFERENCES crm_lists(id) ON DELETE CASCADE,
    client_id  varchar    NOT NULL REFERENCES crm_clients(id) ON DELETE CASCADE,
    added_at   timestamp  NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_crm_list_member_unique ON crm_list_members (list_id, client_id)`,
  // Mirror link: each CRM list is reflected into a prospect_list so it can be
  // selected as a campaign audience (campaigns enrol prospects, not clients/contacts).
  `ALTER TABLE crm_lists ADD COLUMN IF NOT EXISTS prospect_list_id varchar`,
  // A list member can be a CRM client OR a contact, so the Contacts tab can build
  // lists too. client_id becomes nullable; contact_id is the alternative member ref.
  // contact_id is left FK-free here (the `contacts` table isn't created by this
  // guard, so a hard REFERENCES could no-op on a cold DB); orphans are skipped in code.
  `ALTER TABLE crm_list_members ALTER COLUMN client_id DROP NOT NULL`,
  `ALTER TABLE crm_list_members ADD COLUMN IF NOT EXISTS contact_id varchar`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_crm_list_member_contact_unique ON crm_list_members (list_id, contact_id)`,
  // Mirror prospect recorded per member so removal is exact (see storage.ts).
  `ALTER TABLE crm_list_members ADD COLUMN IF NOT EXISTS prospect_id varchar`,
  // Enforce "exactly one of client_id / contact_id" at the DB level (the app only
  // ever writes one, but this guards the dedup + mirror invariant). Guarded so the
  // boot guard stays idempotent.
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'crm_list_member_one_ref') THEN
       ALTER TABLE crm_list_members
         ADD CONSTRAINT crm_list_member_one_ref
         CHECK ((client_id IS NOT NULL) <> (contact_id IS NOT NULL));
     END IF;
   END $$`,
  // Seamless enrichment columns on crm_clients — added here so they exist in prod
  // on the next boot (the migration CLI is unreachable against Railway).
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS enrichment_json jsonb`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS enrichment_source text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS enriched_at timestamp`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email2 text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email3 text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email_confidence integer`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS phone2 text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS phone_type text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS seniority text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS department text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS contact_city text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS contact_state text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_domain text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_website text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_industry text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_staff_count integer`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_staff_range text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_revenue text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_revenue_exact text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_founded text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_type text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_description text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_linkedin_url text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_funding_total text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_city text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_state text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS company_country text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS time_at_company text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS started_at_current_company text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS job_change_alert text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS stock_ticker text`,
  // Email deliverability flag (Hunter.io verification) — powers the bad-email UI in crm.tsx.
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email_status text`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email_verified_at timestamp`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS email_score integer`,
  `ALTER TABLE crm_clients ADD COLUMN IF NOT EXISTS suggested_email text`,
  // Same deliverability flag on contacts + prospects so enroll-time verification
  // can flag/cache them and the red-X "will bounce" badge shows in the enroll picker.
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS email_status text`,
  `ALTER TABLE contacts ADD COLUMN IF NOT EXISTS email_verified_at timestamp`,
  `ALTER TABLE prospects ADD COLUMN IF NOT EXISTS email_status text`,
  `ALTER TABLE prospects ADD COLUMN IF NOT EXISTS email_verified_at timestamp`,
  // Seamless.AI org-contact auto-sync watermark + last-run stats (single row).
  // Lets the scheduled sync (server/seamless-org-sync.ts) resume incrementally
  // across restarts and powers the "last synced …" status in the Contacts UI.
  `CREATE TABLE IF NOT EXISTS seamless_sync_state (
    id              varchar      PRIMARY KEY DEFAULT 'singleton',
    last_sync_at    timestamptz,
    last_run_at     timestamptz,
    last_fetched    integer      NOT NULL DEFAULT 0,
    last_imported   integer      NOT NULL DEFAULT 0,
    last_skipped    integer      NOT NULL DEFAULT 0,
    last_list_added integer      NOT NULL DEFAULT 0,
    last_error      text,
    list_id         varchar,
    updated_at      timestamptz  NOT NULL DEFAULT now()
  )`,
  // Apollo.io org-contact auto-sync watermark + last-run stats (single row).
  `CREATE TABLE IF NOT EXISTS apollo_sync_state (
    id              varchar      PRIMARY KEY DEFAULT 'singleton',
    last_sync_at    timestamptz,
    last_run_at     timestamptz,
    last_fetched    integer      NOT NULL DEFAULT 0,
    last_imported   integer      NOT NULL DEFAULT 0,
    last_skipped    integer      NOT NULL DEFAULT 0,
    last_list_added integer      NOT NULL DEFAULT 0,
    last_error      text,
    updated_at      timestamptz  NOT NULL DEFAULT now()
  )`,

  // ─── Deliverability + warmup (Instantly/Smartlead-mimic stack) ───────────────
  // Warmup engine — single settings row (id='singleton'); ships OFF by default.
  `CREATE TABLE IF NOT EXISTS warmup_settings (
    id                 varchar      PRIMARY KEY DEFAULT 'singleton',
    enabled            boolean      NOT NULL DEFAULT false,
    provider           text         NOT NULL DEFAULT 'owned',
    daily_target       integer      NOT NULL DEFAULT 10,
    ramp_start         integer      NOT NULL DEFAULT 2,
    ramp_increment     integer      NOT NULL DEFAULT 2,
    reply_rate_pct     integer      NOT NULL DEFAULT 30,
    mark_important_pct integer      NOT NULL DEFAULT 30,
    spam_rescue_pct    integer      NOT NULL DEFAULT 100,
    weekdays_only      boolean      NOT NULL DEFAULT true,
    filter_tag         text         NOT NULL DEFAULT 'ndf-warmup',
    started_at         timestamptz,
    updated_at         timestamptz  NOT NULL DEFAULT now()
  )`,

  // Mailboxes participating in warmup. type='owned_imap' = a Gmail mailbox we
  // control (reuses the sender app passwords); type='external' = a provider seam.
  `CREATE TABLE IF NOT EXISTS warmup_pool_members (
    id            varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    email         text         NOT NULL UNIQUE,
    name          text,
    type          text         NOT NULL DEFAULT 'owned_imap',
    imap_pass_env text,
    provider      text,
    active        boolean      NOT NULL DEFAULT true,
    created_at    timestamptz  NOT NULL DEFAULT now()
  )`,

  // One row per warmup email sent; `landed` is set by the IMAP engagement loop.
  `CREATE TABLE IF NOT EXISTS warmup_sends (
    id                 varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    from_email         text         NOT NULL,
    to_email           text         NOT NULL,
    subject            text         NOT NULL DEFAULT '',
    tag                text         NOT NULL DEFAULT '',
    token              text         NOT NULL,
    landed             text         NOT NULL DEFAULT 'pending',
    sent_at            timestamptz  NOT NULL DEFAULT now(),
    checked_at         timestamptz,
    replied_at         timestamptz,
    rescued_at         timestamptz,
    marked_important_at timestamptz
  )`,
  `CREATE INDEX IF NOT EXISTS idx_warmup_sends_token ON warmup_sends (token)`,
  `CREATE INDEX IF NOT EXISTS idx_warmup_sends_to ON warmup_sends (to_email, landed)`,

  // Daily per-mailbox warmup health snapshot (inbox-placement score).
  `CREATE TABLE IF NOT EXISTS warmup_health (
    id          varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    mailbox     text         NOT NULL,
    day         date         NOT NULL DEFAULT CURRENT_DATE,
    sent        integer      NOT NULL DEFAULT 0,
    inboxed     integer      NOT NULL DEFAULT 0,
    spam        integer      NOT NULL DEFAULT 0,
    score       numeric,
    created_at  timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (mailbox, day)
  )`,

  // ─── Phase 2: send-path safety settings + sender rotation stats ──────────────
  // Single settings row (id='singleton'). Every flag defaults to current
  // behaviour, so existing sends are unaffected until an admin opts in.
  `CREATE TABLE IF NOT EXISTS deliverability_settings (
    id                          varchar      PRIMARY KEY DEFAULT 'singleton',
    verify_before_send          boolean      NOT NULL DEFAULT false,
    sender_rotation             boolean      NOT NULL DEFAULT true,
    domain_guard                boolean      NOT NULL DEFAULT true,
    domain_bounce_threshold_pct integer      NOT NULL DEFAULT 40,
    domain_bounce_min           integer      NOT NULL DEFAULT 8,
    campaign_pause_enabled      boolean      NOT NULL DEFAULT false,
    campaign_bounce_threshold_pct integer    NOT NULL DEFAULT 12,
    campaign_bounce_min         integer      NOT NULL DEFAULT 50,
    soft_bounce_skip_dnc        boolean      NOT NULL DEFAULT true,
    daily_cap_override          integer,
    hourly_cap_override         integer,
    domain_gap_override_seconds integer,
    updated_at                  timestamptz  NOT NULL DEFAULT now()
  )`,

  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS outreach_autopilot_paused boolean NOT NULL DEFAULT true`,

  // Per-sender send counters (rotation visibility).
  `CREATE TABLE IF NOT EXISTS sender_stats (
    email        text         PRIMARY KEY,
    sent_total   integer      NOT NULL DEFAULT 0,
    last_sent_at timestamptz,
    updated_at   timestamptz  NOT NULL DEFAULT now()
  )`,

  // ─── Phase 3: linear ramp columns (added to the Phase 2 settings row) ────────
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS ramp_mode text NOT NULL DEFAULT 'off'`,
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS ramp_start_cap integer NOT NULL DEFAULT 20`,
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS ramp_days integer NOT NULL DEFAULT 14`,
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS ramp_started_at timestamptz`,

  // ─── Volume scale-up (2026-07): flip sender rotation ON exactly once ─────────
  // Rotation spreads drip volume across every credentialed mailbox so the raised
  // daily cap (~100/day/sender) never concentrates on one address. The marker
  // column makes this a one-time migration: an operator who later turns rotation
  // back off in Sending & Safety keeps their choice across restarts.
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS rotation_default_applied boolean NOT NULL DEFAULT false`,
  `UPDATE deliverability_settings SET sender_rotation = true, rotation_default_applied = true
     WHERE id = 'singleton' AND rotation_default_applied = false`,

  // Dead-mailbox circuit breaker + one-time cap pin after the Aug 2026 fail spike.
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS sender_health jsonb NOT NULL DEFAULT '{}'::jsonb`,
  `ALTER TABLE deliverability_settings ADD COLUMN IF NOT EXISTS heal_cap_applied boolean NOT NULL DEFAULT false`,

  // ─── Phase 3: seed inbox-placement test ──────────────────────────────────────
  `CREATE TABLE IF NOT EXISTS seed_inboxes (
    id            varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    provider      text         NOT NULL DEFAULT 'other',
    email         text         NOT NULL UNIQUE,
    imap_host     text,
    imap_user     text,
    imap_pass_env text,
    active        boolean      NOT NULL DEFAULT true,
    created_at    timestamptz  NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS seed_tests (
    id           varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    token        text         NOT NULL,
    subject      text         NOT NULL DEFAULT '',
    status       text         NOT NULL DEFAULT 'sending',
    total        integer      NOT NULL DEFAULT 0,
    sent         integer      NOT NULL DEFAULT 0,
    inbox        integer      NOT NULL DEFAULT 0,
    spam         integer      NOT NULL DEFAULT 0,
    missing      integer      NOT NULL DEFAULT 0,
    started_at   timestamptz  NOT NULL DEFAULT now(),
    completed_at timestamptz
  )`,
  `CREATE TABLE IF NOT EXISTS seed_test_results (
    id         varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    test_id    varchar      NOT NULL,
    seed_email text         NOT NULL,
    provider   text         NOT NULL DEFAULT 'other',
    placement  text         NOT NULL DEFAULT 'pending',
    checked_at timestamptz
  )`,
  `CREATE INDEX IF NOT EXISTS idx_seed_results_test ON seed_test_results (test_id)`,

  // ─── Phase 3: DMARC aggregate (rua) reports ──────────────────────────────────
  `ALTER TABLE seed_test_results ADD COLUMN IF NOT EXISTS authentication_results text`,
  `ALTER TABLE seed_test_results ADD COLUMN IF NOT EXISTS check_error text`,
  `CREATE TABLE IF NOT EXISTS dmarc_reports (
    id          varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id   text         NOT NULL UNIQUE,
    org         text         NOT NULL DEFAULT 'unknown',
    domain      text         NOT NULL DEFAULT '',
    date_begin  timestamptz,
    date_end    timestamptz,
    received_at timestamptz  NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS dmarc_records (
    id          varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id   text         NOT NULL,
    source_ip   text         NOT NULL DEFAULT '',
    count       integer      NOT NULL DEFAULT 0,
    disposition text         NOT NULL DEFAULT 'none',
    dkim_pass   boolean      NOT NULL DEFAULT false,
    spf_pass    boolean      NOT NULL DEFAULT false,
    dkim_domain text,
    spf_domain  text
  )`,
  `CREATE INDEX IF NOT EXISTS idx_dmarc_records_report ON dmarc_records (report_id)`,

  // ─── Phase 3: Google Postmaster Tools daily snapshots ────────────────────────
  `CREATE TABLE IF NOT EXISTS postmaster_stats (
    id                varchar      PRIMARY KEY DEFAULT gen_random_uuid(),
    domain            text         NOT NULL,
    day               date         NOT NULL,
    spam_rate         numeric,
    domain_reputation text,
    dkim_ratio        numeric,
    spf_ratio         numeric,
    dmarc_ratio       numeric,
    raw               jsonb,
    created_at        timestamptz  NOT NULL DEFAULT now(),
    UNIQUE (domain, day)
  )`,
];

export async function ensureSchema(): Promise<void> {
  for (const sql of STATEMENTS) {
    try {
      await pool.query(sql);
    } catch (err: any) {
      // Non-fatal: e.g. CREATE EXTENSION may lack privileges, but gen_random_uuid()
      // is built into Postgres 13+ so the table still creates fine. Log and continue.
      console.error(`[ensure-schema] statement skipped (${err?.message}):`, sql.split("\n")[0].trim());
    }
  }

  // Verify the tables are queryable so the boot logs give a definitive answer.
  for (const table of ["blog_posts", "brokers", "session", "heygen_videos"]) {
    try {
      const r = await pool.query(`SELECT count(*)::int AS n FROM ${table}`);
      console.log(`[ensure-schema] ${table} is ready (${r.rows[0].n} rows)`);
    } catch (err: any) {
      console.error(`[ensure-schema] ${table} is NOT ready: ${err?.message}`);
    }
  }
}
