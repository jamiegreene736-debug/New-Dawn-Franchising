import type { Deal } from "./lead-pipeline";
import { partnerSteps, type PartnerTrack } from "./partner-templates";

export type PartnerPlan = {
  revision: string;
  email: string;
  track: PartnerTrack;
  paused: boolean;
  reviewedAt: string;
  dueAt: string;
  // `ai` marks an unedited AI reply and the message it answers. Saving edits clears it.
  draft?: { subject: string; text: string; ai?: { at: string; excerpt: string } };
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
