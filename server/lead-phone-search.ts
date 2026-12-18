import { randomUUID } from "node:crypto";
import {
  singleMobile,
  type InboxLead,
  type InboxEvent,
  type LeadPhoneResult,
} from "../shared/lead-inbox";
import { pool } from "./db";
import { usableName } from "./pipeline-contacts";
import { invalidatePipeline } from "./lead-pipeline";
import { prepareInbox, readLead } from "./lead-inbox-store";
import {
  phoneResult,
  startPhoneChecks,
  pollPhoneChecks,
  type PhoneChecks,
} from "./lead-phone-lookup";

async function visibleNumbers(result: LeadPhoneResult) {
  if (!result.candidates.length) return withVisibleChecks(result);
  const digits = (n: string) => n.replace(/^\+1(?=\d{10}$)|^\+/, "");
  const { rows } = await pool.query(
    `SELECT DISTINCT digits FROM (
      SELECT regexp_replace(regexp_replace(phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') digits
      FROM agent_dnc WHERE phone IS NOT NULL
    ) suppressed WHERE digits=ANY($1::text[])`,
    [result.candidates.map((c) => digits(c.number))],
  );
  const blocked = new Set(rows.map((row) => row.digits));
  return withVisibleChecks({
    ...result,
    candidates: result.candidates.filter((c) => !blocked.has(digits(c.number))),
  });
}

function withVisibleChecks(result: LeadPhoneResult): LeadPhoneResult {
  return {
    ...result,
    checks: result.checks.map((check) =>
      check.status === "Number found" &&
      !result.candidates.some((c) => c.sources.includes(check.source))
        ? { ...check, status: "No eligible number" }
        : check,
    ),
  };
}

export async function recentPhones(
  lead: InboxLead,
  minutes: number,
): Promise<LeadPhoneResult | undefined> {
  if (["opt_out", "dnc"].includes(lead.status)) return;
  const { rows } = await pool.query(
    `SELECT result,saved_mobile FROM lead_inbox_phone_results WHERE lead_key=$1 AND name=$2
      AND (poll_at IS NOT NULL OR checked_at > now() - $3::int * interval '1 minute')`,
    [lead.key, lead.name || "", minutes],
  );
  if (!rows[0]) return;
  const result = await visibleNumbers(rows[0].result);
  // Searches from before background polling cannot resume without a request ID.
  if (!result.pending)
    for (const check of result.checks)
      if (check.status === "Still pending") check.status = "Check incomplete";
  if (
    rows[0].saved_mobile &&
    result.candidates.some((c) => c.number === rows[0].saved_mobile) &&
    (!lead.phone || lead.phone === rows[0].saved_mobile)
  )
    result.savedMobile = rows[0].saved_mobile;
  return result;
}

export async function lookupIdentity(lead: InboxLead, anchors: string[]) {
  const { rows } = await pool.query(
    "SELECT name,contact_email,contact_phone FROM lead_pipeline_labels WHERE anchor=ANY($1::text[]) ORDER BY changed_at DESC,anchor LIMIT 1",
    [anchors],
  );
  const email = rows[0]?.contact_email || lead.email;
  const name = rows[0]?.name || usableName(lead.name);
  const phone = rows[0]?.contact_phone || lead.phone;
  if (email === lead.email) return { ...lead, name, phone };
  // Do not reuse another address's cached matches or bypass suppression.
  const blocked = await pool.query(
    `SELECT 1 FROM agent_dnc WHERE lower(trim(email))=$1 OR lower(trim(domain))=split_part($1,'@',2)
     UNION ALL SELECT 1 FROM lead_inbox_events e JOIN lead_inbox_signals s ON s.id=e.id
       WHERE lower(trim(e.email))=$1 AND NOT e.outgoing AND s.signal='opt_out'
     UNION ALL SELECT 1 FROM crm_clients WHERE lower(trim(email))=$1 AND lower(status) IN ('unsubscribed','bounced','opted_out','dnc')
     UNION ALL SELECT 1 FROM contacts WHERE lower(trim(email))=$1 AND lower(status) IN ('unsubscribed','bounced','opted_out','dnc')
     UNION ALL SELECT 1 FROM directory_instantly_leads WHERE email=$1 AND blocked
     UNION ALL SELECT 1 FROM agent_leads WHERE lower(trim(email))=$1 AND dnc
     UNION ALL SELECT 1 FROM partner_leads WHERE lower(trim(email))=$1 AND opted_out
     UNION ALL SELECT 1 FROM outreach_leads WHERE lower(trim(email))=$1 AND opted_out LIMIT 1`,
    [email],
  );
  return {
    ...lead,
    name,
    phone,
    email,
    key: JSON.stringify([lead.key, email]),
    status: blocked.rows.length ? ("dnc" as const) : lead.status,
  };
}

type Search = {
  id: string;
  key: string;
  email: string;
  deadline: number;
  checks: PhoneChecks;
};

function nextPoll(search: Search) {
  return new Date(
    Math.min(
      search.deadline,
      ...search.checks.flatMap((c) => (c.job ? [c.job.next] : [])),
    ),
  );
}

// A phone is a durable fallback for this precise identity. Never overwrite an
// existing number or pick between competing mobiles. Wait for provider vetoes.
async function store(lead: InboxLead, search: Search, resuming = false) {
  const result = await visibleNumbers(phoneResult(search.checks));
  const mobile =
    !result.pending && !lead.phone?.trim() ? singleMobile(result) : undefined;
  const values = [
    lead.key,
    lead.name || "",
    result,
    mobile || null,
    result.pending ? search : null,
    result.pending ? nextPoll(search) : null,
  ];
  const { rows } = resuming
    ? await pool.query(
        `UPDATE lead_inbox_phone_results SET result=$3,saved_mobile=coalesce(saved_mobile,$4),
       pending_search=$5,poll_at=$6,checked_at=clock_timestamp()
       WHERE lead_key=$1 AND name=$2 AND pending_search->>'id'=$7 RETURNING saved_mobile`,
        [...values, search.id],
      )
    : await pool.query(
        `INSERT INTO lead_inbox_phone_results(lead_key,name,result,saved_mobile,pending_search,poll_at)
      VALUES($1,$2,$3,$4,$5,$6)
      ON CONFLICT(lead_key) DO UPDATE SET name=excluded.name,result=excluded.result,
        saved_mobile=coalesce(lead_inbox_phone_results.saved_mobile,excluded.saved_mobile),
        pending_search=excluded.pending_search,poll_at=excluded.poll_at,checked_at=clock_timestamp()
      RETURNING saved_mobile`,
        values,
      );
  if (mobile && rows[0]?.saved_mobile === mobile) {
    result.savedMobile = mobile;
    invalidatePipeline();
  }
  return result;
}

export async function runPhoneSearch(
  lead: InboxLead,
  events: InboxEvent[],
  key: string,
) {
  const recent = await recentPhones(lead, 1);
  if (recent) return recent;
  const checks = await startPhoneChecks(lead, events);
  return store(lead, {
    id: randomUUID(),
    key,
    email: lead.email,
    deadline: Date.now() + 180000,
    checks,
  });
}

// Recover a previously displayed result without paying to submit a new search.
// Accept only a server-stored candidate, rechecking identity, age and DNC.
export async function savePreviousMobile(lead: InboxLead, checkedAt: string) {
  const result = await recentPhones(lead, 24 * 60);
  if (
    lead.phone?.trim() ||
    !result ||
    result.pending ||
    result.checkedAt !== checkedAt
  )
    return;
  const mobile = singleMobile(result);
  if (!mobile) return;
  const saved = await pool.query(
    `UPDATE lead_inbox_phone_results SET saved_mobile=$3 WHERE lead_key=$1 AND name=$2
      AND saved_mobile IS NULL AND poll_at IS NULL AND result->>'checkedAt'=$4 RETURNING saved_mobile`,
    [lead.key, lead.name || "", mobile, checkedAt],
  );
  if (!saved.rows.length) return;
  invalidatePipeline();
  return { ...result, savedMobile: mobile };
}

export async function resumePhoneSearches() {
  await prepareInbox();
  // A short lease allows a replacement process to resume after a deployment.
  const { rows } = await pool.query<{
    lead_key: string;
    name: string;
    pending_search: Search;
  }>(
    `UPDATE lead_inbox_phone_results SET poll_at=clock_timestamp()+interval '45 seconds'
      WHERE lead_key IN (SELECT lead_key FROM lead_inbox_phone_results
        WHERE poll_at<=clock_timestamp() ORDER BY poll_at LIMIT 5 FOR UPDATE SKIP LOCKED)
      RETURNING lead_key,name,pending_search`,
  );
  await Promise.all(
    rows.map(async (row) => {
      const search = row.pending_search;
      const expired = Date.now() >= search.deadline;
      search.checks = expired
        ? search.checks.map((c) =>
            c.job
              ? { source: c.source, phones: c.phones, status: "Timed out" }
              : c,
          )
        : await pollPhoneChecks(
            { name: row.name, email: search.email },
            search.checks,
          );
      if (search.checks.some((c) => c.job)) {
        const result = await visibleNumbers(phoneResult(search.checks));
        await pool.query(
          `UPDATE lead_inbox_phone_results SET pending_search=$3,poll_at=$4,result=$5
        WHERE lead_key=$1 AND pending_search->>'id'=$2`,
          [row.lead_key, search.id, search, nextPoll(search), result],
        );
        return;
      }
      const conv = await readLead(search.key);
      const lead = conv && (await lookupIdentity(conv.lead, conv.anchors));
      if (
        !lead ||
        lead.key !== row.lead_key ||
        lead.name !== row.name ||
        ["opt_out", "dnc"].includes(conv!.lead.status) ||
        ["opt_out", "dnc"].includes(lead.status)
      ) {
        await pool.query(
          `UPDATE lead_inbox_phone_results SET pending_search=NULL,poll_at=NULL,
        result='{}',checked_at='-infinity' WHERE lead_key=$1 AND pending_search->>'id'=$2`,
          [row.lead_key, search.id],
        );
        return;
      }
      await store(lead, search, true);
    }),
  );
}
