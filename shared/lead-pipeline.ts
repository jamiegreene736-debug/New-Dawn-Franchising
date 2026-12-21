import type { PartnerPlan } from "./partner-outreach";
export const stages = {
  new: "New",
  contacted: "Contacted",
  responded: "Responded",
  interested: "Interested",
  not_interested: "Not Interested",
  call_scheduled: "Meeting scheduled",
  fdd_sent: "FDD sent",
  fdd_signed: "FDD signed",
  agreement_sent: "Agreement sent",
  agreement_signed: "Agreement signed",
  wire_received: "Wire received",
  active_partner: "Active partner",
  closed: "Closed",
};
export type Stage = keyof typeof stages;
export const stageKeys = Object.keys(stages) as Stage[];
export type Deal = {
  sources?: string[];
  outreach?: PartnerPlan;
  lastInboundAt?: string;
  key: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  at: string;
  firstAt: string;
  stage: Stage;
  automatic: Stage;
  manual: boolean;
  manualBy?: string;
  manualAt?: string;
  reason: string;
  role?: string;
  originalName?: string;
  displayName?: string;
  inboxEmail?: string;
  displayRole?: string;
  suppressed?: boolean;
  historicalInterest?: string;
  previousMessage?: Deal["interestMessage"];
  auditedMessage?: Deal["interestMessage"];
  responseMessage?: Deal["interestMessage"];
  risks?: string[];
  riskContext?: {
    missedInMessage: boolean;
    inboundAt?: string;
    reminderAt?: string;
    activityAt?: string;
  };
  meetings?: MeetingNotice[];
  auditedReplies?: number;
  reviewOnly?: boolean;
  lastContact?: {
    id: string;
    at: string;
    channel: string;
    outgoing: boolean;
    preview: string;
  };
  interestMessage?: {
    id: string;
    source: string;
    receivedAt: string;
    preview: string;
  };
};
export type Board = {
  outreachCounts?: { due: number; all: number };
  review?: ReviewSummary;
  counts: Record<Stage, number>;
  total: number;
  rows: Deal[];
};

export type ReviewView = "history" | "risk" | "audit";
export type HistoryScope = "all" | "current" | "other";
export const reviewViews = {
  history: "Interest history",
  risk: "Leads at Risk",
  audit: "Instantly replies",
};
export type MeetingNotice = {
  at: string;
  from: string;
  subject: string;
  spam: boolean;
  kind:
    | "Missed meeting"
    | "Calendar invitation"
    | "Meeting reminder"
    | "Meeting confirmation"
    | "Meeting change";
  possible?: boolean;
};
export type AuditReply = {
  id: string;
  email: string;
  receivedAt: string;
  preview: string;
};
export type ReviewSummary = {
  history: number;
  historyCurrent: number;
  risk: number;
  audit: number;
  checkedAt?: string;
  scanned: number;
  positives: number;
  excluded: number;
  matched: number;
  missing: AuditReply[];
  mailCheckedAt?: string;
  unmatchedCount?: number;
  unmatched: MeetingNotice[];
  mailError?: boolean;
  auditError?: boolean;
};
