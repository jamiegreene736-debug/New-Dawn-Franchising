import type { InboxEvent, LeadPhoneResult } from "../shared/lead-inbox";
import { authoredPhone } from "./lead-intake-interest";
import { authoredReply } from "./outreach-signals";

type Identity = { name: string; email: string };
type Phone = { value?: string; type?: string; blocked?: boolean };
type Check = { phones?: Phone[]; status?: string; job?: PhoneJob };
export type PhoneJob = {
  source: "Apollo" | "Seamless.AI";
  id: string;
  personId?: string;
  next: number;
};
export type PhoneChecks = (Check & { source: string })[];
type Provider = { source: string; run: () => Promise<Check> };

function canonical(value?: string) {
  if (!value || !/^\+?[\d\s.()-]+$/.test(value.trim())) return "";
  const digits = value.replace(/\D/g, "");
  if (value.trim().startsWith("+"))
    return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : "";
  return /^\d{10}$/.test(digits)
    ? "+1" + digits
    : /^1\d{10}$/.test(digits)
      ? "+" + digits
      : "";
}

function nameParts(name: string) {
  return (name || "")
    .split(/\s+[-–—|]\s+|,/)[0]
    .replace(/^(?:mr|mrs|ms|dr)\.?\s+/i, "")
    .replace(/\s+(?:jr|sr|esq|ii|iii)\.?$/i, "")
    .trim()
    .split(/\s+/);
}
function sameName(a: string, b: string) {
  const parts = (s: string) =>
    nameParts(
      s
        .toLowerCase()
        .normalize("NFKD")
        .replace(/[\u0300-\u036f'’.]/g, ""),
    );
  const x = parts(a),
    y = parts(b);
  return (
    x.length > 1 &&
    y.length > 1 &&
    x[0] === y[0] &&
    x.at(-1) === y.at(-1) &&
    (x.length < 3 ||
      y.length < 3 ||
      x[1] === y[1] ||
      (Math.min(x[1].length, y[1].length) === 1 && x[1][0] === y[1][0]))
  );
}

function matches(
  lead: Identity,
  name: string,
  emails: (string | undefined)[],
  domain?: string,
) {
  const exact = emails.some((e) => e?.trim().toLowerCase() === lead.email);
  const named =
    nameParts(lead.name).length > 1 && !(lead.name || "").includes("@");
  if (named && name && !sameName(lead.name, name)) return false;
  if (exact) return true;
  return (
    named &&
    sameName(lead.name, name) &&
    !!domain &&
    domain.toLowerCase().replace(/^www\./, "") === lead.email.split("@")[1] &&
    !/^(gmail|hotmail|yahoo|outlook|icloud|aol|live)\.com$/i.test(domain)
  );
}

const mismatch = { status: "Identity unclear" };
function pending(job: Omit<PhoneJob, "next">, seconds = 4): Check {
  return {
    status: "Still pending",
    job: { ...job, next: Date.now() + Math.max(3, seconds || 4) * 1000 },
  };
}
class LookupError extends Error {}
async function request(
  url: string,
  key: string,
  signal: AbortSignal,
  body?: object,
  token = "x-api-key",
) {
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    signal,
    redirect: "error",
    headers: { [token]: key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const polling = url.includes("/webhook_result/");
  if (polling && [400, 410].includes(response.status))
    throw new LookupError("Result unavailable");
  if (response.status === 404) {
    if (!polling) return null;
    const info = await response.json().catch(() => ({}));
    const code = info.error_details?.code || info.error_code;
    if (!/(^|\.)result_pending$/i.test(code || ""))
      throw new LookupError("Result unavailable");
    const hints = info.error_details?.suggestions;
    const wait = (
      Array.isArray(hints) ? hints.find((h) => h.retry_after_seconds) : hints
    )?.retry_after_seconds;
    return { retry: Number(wait || info.retry_after_seconds) || 5 };
  }
  if (!response.ok)
    throw new LookupError(
      [401, 403].includes(response.status)
        ? "Access denied"
        : [402, 422, 429].includes(response.status)
          ? "Check credits or limits"
          : "Unavailable",
    );
  // Apollo request IDs are signed 64-bit integers. Preserve their exact digits.
  const data = url.startsWith("https://api.apollo.io/")
    ? JSON.parse(
        (await response.text()).replace(
          /("request_id"\s*:\s*)(-?\d+)(?=\s*[,}])/g,
          '$1"$2"',
        ),
      )
    : await response.json();
  if (data.error || data.error_code) throw new LookupError("Unavailable");
  return data;
}

type ApolloNumber = {
  sanitized_number?: string;
  raw_number?: string;
  phone_number?: string;
  type?: string;
  type_cd?: string;
  status_cd?: string;
  dnc_status_cd?: string;
  is_valid?: boolean;
  dnc?: boolean;
};
async function apollo(lead: Identity, key: string): Promise<Check> {
  const base = "https://api.apollo.io/api/v1/";
  const signal = AbortSignal.timeout(18000);
  const result = await request(base + "people/match", key, signal, {
    email: lead.email,
    reveal_phone_number: true,
    poll_only: true,
  });
  const p = result?.person;
  if (!p) return {};
  if (
    !matches(
      lead,
      p.name || [p.first_name, p.last_name].filter(Boolean).join(" "),
      [p.email],
      p.organization?.primary_domain,
    )
  )
    return mismatch;
  const phones = apolloPhones(p.phone_numbers);
  const id = result.request_id_str ?? result.request_id;
  if (result.phone_enrichment?.status === "pending") {
    if (!p.id || id == null) return { phones, status: "Result unavailable" };
    return {
      phones,
      ...pending({ source: "Apollo", id: String(id), personId: p.id }),
    };
  }
  return {
    phones,
    status: /^(skipped|not_attempted)$/.test(result.phone_enrichment?.status)
      ? "Not checked"
      : undefined,
  };
}

function apolloPhones(numbers: ApolloNumber[] = []): Phone[] {
  return numbers
    .filter(
      (x) =>
        x.is_valid !== false &&
        !/invalid|disconnected/i.test(x.status_cd || ""),
    )
    .map((x) => ({
      value: x.sanitized_number || x.raw_number || x.phone_number,
      type: x.type_cd || x.type,
      blocked:
        x.dnc ||
        /^(found|listed|dnc|do_not_call|true)$/i.test(x.dnc_status_cd || ""),
    }));
}

async function pollApollo(job: PhoneJob, key: string): Promise<Check> {
  const poll = await request(
    "https://api.apollo.io/api/v1/webhook_result/" + encodeURIComponent(job.id),
    key,
    AbortSignal.timeout(10000),
  );
  if (poll.retry) return pending(job, poll.retry);
  const id = poll.request_id_str ?? poll.request_id;
  if (id != null && String(id) !== job.id) return mismatch;
  const payload =
    poll.webhook_result?.payload || poll.webhook_result || poll.payload || poll;
  if (payload.status === "pending")
    return pending(job, payload.retry_after_seconds);
  const match = payload.people?.find(
    (item: { id: string }) => item.id === job.personId,
  );
  if (!match)
    return payload.people?.length ? mismatch : { status: "Result unavailable" };
  if (/^(failed|error)$/i.test(match.status)) return { status: "Unavailable" };
  return { phones: apolloPhones(match.phone_numbers) };
}

async function whitepages(lead: Identity, key: string): Promise<Check> {
  const names = nameParts(lead.name);
  if (names.length < 2 || (lead.name || "").includes("@"))
    return { status: "Full name needed" };
  const params = new URLSearchParams({
    first_name: names[0],
    last_name: names.at(-1)!,
    email: lead.email,
  });
  const data = await request(
    "https://api.whitepages.com/v2/person/?" + params,
    key,
    AbortSignal.timeout(10000),
  );
  if (!data?.results?.length) return {};
  type RecordMatch = {
    name: string;
    is_dead?: boolean;
    emails?: { email: string }[];
    phones?: { number: string; type?: string; is_valid?: boolean }[];
  };
  const people: RecordMatch[] = data.results.filter(
    (p: RecordMatch) =>
      !p.is_dead &&
      sameName(lead.name, p.name || "") &&
      p.emails?.some((e) => e.email?.toLowerCase() === lead.email),
  );
  if (people.length !== 1 || data.metadata?.result_count > data.results.length)
    return mismatch;
  return {
    phones: people[0].phones
      ?.filter((p) => p.is_valid !== false)
      .map((p) => ({ value: p.number, type: p.type })),
  };
}

async function pdl(lead: Identity, key: string): Promise<Check> {
  const params = new URLSearchParams({
    email: lead.email,
    min_likelihood: "8",
    include_if_matched: "true",
  });
  const data = await request(
    "https://api.peopledatalabs.com/v5/person/enrich?" + params,
    key,
    AbortSignal.timeout(10000),
  );
  const p = data?.data;
  if (!p) return {};
  if (
    !(data.likelihood >= 8) ||
    !matches(lead, p.full_name || "", [
      p.work_email,
      ...(p.personal_emails || []),
      ...(p.emails || []).map((e: { address?: string }) => e.address),
      data.matched?.includes("email") ? lead.email : undefined,
    ])
  )
    return mismatch;
  return {
    phones: [
      { value: p.mobile_phone, type: "mobile" },
      ...(p.phone_numbers || [])
        .slice(0, 2)
        .map((value: string) => ({ value })),
    ],
  };
}

async function seamless(lead: Identity, key: string): Promise<Check> {
  const url = "https://api.seamless.ai/api/client/v1/contacts/research";
  const signal = AbortSignal.timeout(14000);
  const job = await request(
    url,
    key,
    signal,
    { contacts: [{ email: lead.email }] },
    "Token",
  );
  const id = job?.requestIds?.[0];
  if (!id) return {};
  return pending({ source: "Seamless.AI", id }, 3);
}

async function pollSeamless(
  lead: Identity,
  job: PhoneJob,
  key: string,
): Promise<Check> {
  const result = await request(
    "https://api.seamless.ai/api/client/v1/contacts/research/poll?requestIds=" +
      encodeURIComponent(job.id),
    key,
    AbortSignal.timeout(10000),
    undefined,
    "Token",
  );
  const item = result?.data?.find(
    (r: { requestId: string }) => r.requestId === job.id,
  );
  if (!item || /^(queued|pending|processing|in_progress)$/i.test(item.status))
    return pending(job);
  if (/^(failed|error)$/i.test(item.status)) return { status: "Unavailable" };
  const p = item.contact;
  if (!p) return {};
  if (
    !matches(
      lead,
      p.fullName ||
        p.name ||
        [p.firstName, p.lastName].filter(Boolean).join(" "),
      [p.email, p.email1, p.email2, p.email3, p.personalEmail],
      p.companyDomain,
    )
  )
    return mismatch;
  return {
    phones: [1, 2].map((n) => ({
      value: p["contactPhone" + n],
      type: p["contactPhone" + n + "DataType"],
      blocked: p["contactPhone" + n + "IsDnc"],
    })),
  };
}

export async function pollPhoneChecks(
  lead: Identity,
  checks: PhoneChecks,
  env = process.env,
): Promise<PhoneChecks> {
  return Promise.all(
    checks.map(async (check) => {
      const { job, source, phones } = check;
      if (!job || job.next > Date.now()) return check;
      const key =
        job.source === "Apollo" ? env.APOLLO_API_KEY : env.SEAMLESS_API_KEY;
      if (!key) return { source, phones, status: "Unavailable" };
      try {
        const next = await (job.source === "Apollo"
          ? pollApollo(job, key)
          : pollSeamless(lead, job, key));
        return {
          source,
          ...next,
          phones: [...(phones || []), ...(next.phones || [])],
        };
      } catch (err) {
        if (err instanceof LookupError && err.message !== "Unavailable")
          return { source, phones, status: err.message };
        return { source, phones, ...pending(job, 10) };
      }
    }),
  );
}

export async function startPhoneChecks(
  lead: Identity & { phone: string },
  events: InboxEvent[],
  env = process.env,
): Promise<PhoneChecks> {
  const providers: Provider[] = [];
  const local: Phone[] = [{ value: lead.phone }];
  for (const event of events) {
    if (
      event.outgoing ||
      !["Email", "Cold email"].includes(event.source) ||
      event.email.toLowerCase() !== lead.email
    )
      continue;
    const value = authoredPhone(event.body);
    if (value) local.push({ value });
    const reply = authoredReply(event.body);
    for (const m of reply.matchAll(
      /(?:^|\n)\s*(?:my )?(?:mobile|cell)(?: phone)?(?: number)?(?:\s+is\s+|\s*[:.-]\s*|\s+)(\+?[\d(][\d ().-]{7,24}\d)(?=\s|[.,;]|$)/gi,
    ))
      local.push({ value: m[1], type: "mobile" });
  }
  providers.push({
    source: "Contact & replies",
    run: async () => ({ phones: local }),
  });
  const services = [
    [
      "Whitepages",
      env.LEAD_WHITEPAGES_API_KEY || env.WHITEPAGES_API_KEY,
      whitepages,
    ],
    ["Apollo", env.APOLLO_API_KEY, apollo],
    [
      "People Data Labs",
      env.LEAD_PDL_API_KEY || env.PEOPLE_DATA_LABS_API_KEY,
      pdl,
    ],
    ["Seamless.AI", env.SEAMLESS_API_KEY, seamless],
  ] as const;
  for (const [source, key, lookup] of services) {
    if (key && lead.email)
      providers.push({ source, run: () => lookup(lead, key) });
  }
  return Promise.all(
    providers.map(async ({ source, run }) => {
      try {
        return { source, ...(await run()) };
      } catch (err) {
        return {
          source,
          status: err instanceof LookupError ? err.message : "Unavailable",
          phones: [],
        };
      }
    }),
  );
}

export function phoneResult(results: PhoneChecks): LeadPhoneResult {
  type Candidate = LeadPhoneResult["candidates"][number];
  const rank = { Mobile: 0, Direct: 1, "Unknown type": 2 };
  const candidates = new Map<string, Candidate>();
  const blocked = new Set<string>();
  const checks = results.map(({ source, phones, status }) => {
    let found = false;
    for (const phone of phones || []) {
      const number = canonical(phone.value);
      if (!number) continue;
      const type = phone.type || "";
      // A conflicting non-personal or suppressed result vetoes the number
      // even if a different source describes it as a mobile.
      if (
        phone.blocked ||
        /company|fax|switchboard|headquarter|hq|toll.?free|land.?line|fixed|voip|wireline/i.test(
          type,
        )
      ) {
        blocked.add(number);
        continue;
      }
      const kind = /cell|mobile|wireless/i.test(type)
        ? "Mobile"
        : /direct/i.test(type)
          ? "Direct"
          : "Unknown type";
      const c: Candidate = candidates.get(number) || {
        number,
        kind,
        sources: [],
      };
      if (rank[kind] < rank[c.kind]) c.kind = kind;
      if (!c.sources.includes(source)) c.sources.push(source);
      candidates.set(number, c);
      found = true;
    }
    return { source, status: status || (found ? "Number found" : "No match") };
  });
  return {
    checkedAt: new Date().toISOString(),
    pending: results.some((r) => !!r.job),
    checks,
    candidates: [...candidates.values()]
      .filter((c) => !blocked.has(c.number))
      .sort(
        (a, b) =>
          rank[a.kind] - rank[b.kind] || b.sources.length - a.sources.length,
      )
      .slice(0, 5),
  };
}
