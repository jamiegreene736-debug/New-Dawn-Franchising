import type { Deal } from "./lead-pipeline";
import { partnerSteps, type PartnerTrack } from "./partner-templates";

export type PartnerPlan = {
  revision: string;
  email: string;
  track: PartnerTrack;
  paused: boolean;
  reviewedAt: string;
  dueAt: string;
  // `ai` marks an unedited AI draft and the lead's message behind it. Saving edits clears it.
  draft?: {
    subject: string;
    text: string;
    ai?: { at: string; excerpt: string; writtenAt?: string; followUp?: boolean };
  };
  sendingAt?: string;
  history: {
    track: PartnerTrack;
    kind: "sent" | "skipped" | "verified";
    by: string;
    at: string;
  }[];
};

export type OutreachFilter = "due" | "all";

export function contactRestriction(deal: Deal) {
  if (
    deal.suppressed ||
    deal.reviewOnly ||
    [deal.stage, deal.automatic].some((stage) => stage === "closed" || stage === "not_interested")
  )
    return "Do not contact. Outreach is disabled for this lead.";
  if (!deal.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(deal.email))
    return "Add a valid email address on the lead before starting outreach.";
}

/** An AI draft is out of date once another email has gone out since it was written. */
export function needsAiDraft(deal: Deal, plan: PartnerPlan) {
  if (!deal.lastInboundAt) return false;
  if (!plan.draft) return true;
  const written = plan.draft.ai?.writtenAt;
  const last = deal.lastContact;
  return !!written && !!last?.outgoing && last.channel === "Email" && Date.parse(last.at) > Date.parse(written);
}

export function partnerStatus(deal: Deal, plan: PartnerPlan, now = Date.now()) {
  if (plan.sendingAt) return "sending";
  if (plan.history.length >= partnerSteps.length) return "complete";
  if (contactRestriction(deal)) return "blocked";
  if (plan.email !== deal.email) return "changed";
  if (deal.lastInboundAt && Date.parse(deal.lastInboundAt) > Date.parse(plan.reviewedAt))
    return "reply";
  if (plan.paused) return "paused";
  return Date.parse(plan.dueAt) <= now ? "due" : "upcoming";
}
