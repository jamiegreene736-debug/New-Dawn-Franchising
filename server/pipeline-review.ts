import type {
  AuditReply,
  Deal,
  MeetingNotice,
  ReviewSummary,
} from "../shared/lead-pipeline";
import { authoredReply } from "./outreach-signals";

export type ReviewFacts = {
  key: string;
  email: string;
  instantIds?: string[];
  inboundAt?: string;
  inboundText?: string;
  manualInterest?: boolean;
  pastInterest?: string;
  previousMessage?: Deal["interestMessage"];
  legacy_interest?: boolean;
  statuses: string[];
  signal: string | null;
  reminder?: string;
  booking: boolean;
};
type Scan = {
  kind: string;
  checked_at?: Date;
  failed: boolean;
  payload: {
    scanned?: number;
    excluded?: number;
    replies?: AuditReply[];
    notices?: Record<string, MeetingNotice>;
  };
};
const hour = 3600000;
function time(at?: string) {
  return at ? new Date(at).getTime() : 0;
}

// Apply only to the unanswered timer. Keep the original record, evidence,
// missed meetings and explicit follow-up reminders available to staff.
function isNonInquiry(preview: string) {
  const text = authoredReply(preview).trim();
  if (/^(?:\[Chat Widget\]\s*)?test(?:ing)?[. !]*$/i.test(text)) return true;
  if (
    /\b(?:fdd|franchise|referral|e-?2|investment|call me|meet with|interested)\b/i.test(
      text,
    )
  )
    return false;
  return (
    !text.includes("?") &&
    /^(?:thank you for your (?:email|message)[.!,\s]+)?(?:please note that )?i(?: am|'m) no longer (?:working (?:with|at|for)|employed (?:at|by)|with) (?:this|the|our) (?:organization|company|firm)\b/i.test(
      text,
    )
  );
}

export function reviewPipeline(
  deals: Deal[],
  facts: ReviewFacts[],
  scans: Scan[],
  now = Date.now(),
) {
  const audit = scans.find((s) => s.kind === "instant");
  const mail = scans.find((s) => s.kind === "mail");
  const replies = audit?.payload.replies || [];
  const summary: ReviewSummary = {
    history: 0,
    historyCurrent: 0,
    risk: 0,
    audit: 0,
    scanned: audit?.payload.scanned || 0,
    excluded: audit?.payload.excluded || 0,
    positives: replies.length,
    matched: 0,
    missing: [],
    unmatched: [],
    checkedAt: audit?.checked_at?.toISOString(),
    mailCheckedAt: mail?.checked_at?.toISOString(),
    auditError:
      audit?.failed ||
      (!!audit?.checked_at && now - +audit.checked_at > 26 * hour),
    mailError:
      mail?.failed || (!!mail?.checked_at && now - +mail.checked_at > hour / 3),
  };
  const byKey = new Map(deals.map((d, i) => [d.key, { d, f: facts[i] }]));
  const authors = new Map<string, Set<Deal>>();
  const provider =
    /^(gmail|googlemail|yahoo|outlook|hotmail|icloud|aol|live|msn|me|protonmail|proton|calendly|zoom|google|microsoft)\./i;
  // Never use a display correction to redirect another person's evidence.
  for (const { d, f } of byKey.values()) {
    const domain = f.email?.split("@")[1];
    if (
      domain &&
      domain.includes(".") &&
      !provider.test(domain) &&
      f.inboundAt
    ) {
      if (!authors.has(domain)) authors.set(domain, new Set());
      authors.get(domain)!.add(d);
    }
    d.historicalInterest =
      f.pastInterest ||
      (f.manualInterest || (d.manual && d.stage === "interested")
        ? "Manual stage history"
        : f.legacy_interest || f.statuses.includes("interested")
          ? "CRM interest history"
          : d.automatic === "interested"
            ? d.reason
            : undefined);
    d.previousMessage = f.previousMessage;
  }
  for (const reply of replies) {
    const row = byKey.get("email:" + reply.email);
    if (!row || !row.f.instantIds?.includes(reply.id)) {
      summary.missing.push(reply);
      continue;
    }
    const d = row.d;
    d.auditedReplies = (d.auditedReplies || 0) + 1;
    if (!d.auditedMessage || time(reply.receivedAt) > time(d.auditedMessage.receivedAt))
      d.auditedMessage = { ...reply, source: "Instantly" };
    d.historicalInterest ||= "Instantly reply";
    d.previousMessage ||= { ...reply, source: "Instantly" };
    summary.matched++;
  }
  const notices = Object.values(mail?.payload.notices || {}).sort(
    (a, b) => time(b.at) - time(a.at),
  );
  for (const n of notices) {
    const exact = byKey.get("email:" + n.from);
    // A scheduling sender on a subdomain can only suggest an association.
    // Never pick one of several leads, or match on a name or an email in the body.
    const domain = n.from.split("@")[1] || "";
    const possible = authors.get(domain.replace(/^[^.]+\./, ""));
    const candidate =
      exact?.d ?? (possible?.size === 1 ? [...possible][0] : undefined);
    if (candidate)
      (candidate.meetings ||= []).push({
        ...n,
        possible: candidate !== exact?.d,
      });
    else summary.unmatched.push(n);
  }
  for (const { d, f } of byKey.values()) {
    const risks: string[] = [];
    const last = d.lastContact;
    const inactive =
      d.suppressed ||
      ["closed", "not_interested"].includes(d.stage) ||
      d.automatic === "closed" ||
      ["declined", "opt_out"].includes(f.signal || "");
    const completed = [
      "agreement_signed",
      "wire_received",
      "active_partner",
    ].includes(d.stage);
    if (d.historicalInterest) {
      summary.history++;
      if (d.stage === "interested") summary.historyCurrent++;
    }
    if (d.auditedReplies) summary.audit++;
    if (inactive) d.reviewOnly = true;
    const missed =
      /\b(no[- ]show|missed (?:our |the |your |scheduled )?(meeting|call|appointment)|did(?:n't| not) (?:show up|join))\b/i.test(
        authoredReply(f.inboundText || ""),
      );
    const meeting = d.meetings?.[0];
    if (missed || d.meetings?.some((m) => m.kind === "Missed meeting"))
      risks.push("Missed meeting reported");
    if (d.meetings?.some((m) => m.spam)) risks.push("Meeting mail in Spam");
    const inbound = time(f.inboundAt);
    const lastAt = time(last?.at);
    const activity = Math.max(lastAt || time(d.at), inbound);
    if (!inactive && !completed) {
      if (
        meeting &&
        !f.booking &&
        meeting.kind !== "Missed meeting" &&
        !risks.length
      )
        risks.push("Check external meeting");
      if (
        inbound &&
        inbound >= lastAt &&
        now - inbound >= 24 * hour &&
        !isNonInquiry(f.inboundText || "") &&
        !f.booking
      )
        risks.push("Unanswered for 24h+");
      else if (
        f.reminder &&
        time(f.reminder) <= now &&
        time(f.reminder) >= lastAt
      )
        risks.push("Follow-up reminder overdue");
      else if (
        (!f.reminder || time(f.reminder) < lastAt) &&
        !f.booking &&
        d.stage !== "call_scheduled" &&
        d.historicalInterest &&
        now - activity >= 72 * hour
      )
        risks.push("Follow-up overdue · 72h+");
      if (
        d.historicalInterest &&
        ["new", "contacted", "responded"].includes(d.stage)
      )
        risks.push("Earlier interest outside Interested");
    }
    if (risks.length) {
      d.risks = risks;
      // Use the same events as the timers, even when the card preview is a different message.
      d.riskContext = {
        missedInMessage: missed,
        inboundAt: f.inboundAt,
        reminderAt: f.reminder,
        activityAt: activity ? new Date(activity).toISOString() : undefined,
      };
      summary.risk++;
    }
  }
  summary.unmatchedCount = summary.unmatched.length;
  return summary;
}
