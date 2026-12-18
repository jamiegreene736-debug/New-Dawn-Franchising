export const sources = [
  "Cold email",
  "Email",
  "Phone call",
  "Text",
  "Website",
  "LinkedIn",
  "Referral",
  "Other",
] as const;
export type Source = (typeof sources)[number];
export type InboxEvent = {
  intakeInterest?: boolean;
  files?: Array<{id:number;name:string;size:number;available:boolean}>;
  to?: string[];
  cc?: string[];
  replyTo?: string[];
  id: string;
  source: Source;
  name: string;
  email: string;
  phone: string;
  at: string;
  subject: string;
  body: string;
  outgoing: boolean;
  sender: string;
  thread: string;
  campaign: string;
  messageId: string;
};
export const leadTypes = ["direct_client", "broker", "unassigned"] as const;
export type LeadType = (typeof leadTypes)[number];
export const leadTypeLabels: Record<LeadType, string> = {
  direct_client: "Direct client",
  broker: "Broker",
  unassigned: "Unassigned",
};
export const leadStatuses = [
  "needs_reply",
  "interested",
  "waiting",
  "declined",
  "automated",
  "opt_out",
  "dnc",
] as const;
export type LeadStatus = (typeof leadStatuses)[number];
export const statusLabels: Record<LeadStatus, string> = {
  needs_reply: "Needs introduction from Dylan",
  interested: "Requested follow-up",
  waiting: "Awaiting the lead’s reply",
  declined: "Not interested",
  automated: "Automatic reply",
  opt_out: "Opted out",
  dnc: "Do not contact",
};
export const leadSorts = ["newest", "oldest", "name"] as const;
export type LeadSort = (typeof leadSorts)[number];
export const inboxFolders = ["inbox", "done", "snoozed"] as const;
export type InboxFolder = (typeof inboxFolders)[number];
export type InboxFolderCounts = Record<InboxFolder, number>;
export type InboxLead = Pick<
  InboxEvent,
  "name" | "email" | "phone" | "at" | "source" | "subject"
> & {
  key: string;
  folder?: InboxFolder;
  latestInboundId?: string | null;
  snoozedUntil?: string | null;
  status: LeadStatus;
  leadType: LeadType;
  preview: string;
  outgoing: boolean;
};
export const recentPeriods = ["30 days", "90 days", "6 months", "8 months", "12 months"] as const;
export type RecentPeriod = (typeof recentPeriods)[number];
export const recentViews = ["", "recent", "unanswered", "interested", "history"] as const;
export type RecentView = (typeof recentViews)[number];
export type RecentMessage = {
  key: string;
  name: string;
  receivedAt: string;
  needsReply: boolean;
};
export type RecentSummary = {
  total: number;
  unanswered: number;
  history: number;
  interested: number;
  preview: RecentMessage[];
};
export type InboxListLead = InboxLead & {
  receivedAt?: string;
  needsReply?: boolean;
  inboundCount?: number;
  interest?: string | null;
  declined?: boolean;
  folder: InboxFolder;
  latestInboundId: string;
  snoozedUntil: string | null;
};
export type Conversation = {
  replyTicket?: string;
  lead: InboxLead;
  events: InboxEvent[];
  sender: string;
  senderConfigured: boolean;
  warning: string | null;
  campaigns: Record<string, string>;
  blocked: boolean;
};

export type LeadCard = {
  phoneResult?: LeadPhoneResult;
  role: ContactRole;
  directoryOrigins: string[];
  lead: InboxLead;
  firstSeen: string;
  campaigns: string[];
  details: {
    company: string | null;
    address: string | null;
    role: string | null;
    country: string | null;
    linkedin: string | null;
    phone: string | null;
    investment: string | null;
    timeline: string | null;
  }[];
  notes: { id: string; body: string; origin: string; at: string }[];
};

export type SentPage = {
  messages: {
    id: string;
    recipient: string;
    name: string;
    sender: string;
    subject: string;
    at: string;
    campaign: string;
  }[];
  next: string | null;
};

export const contactRoles = [
  "Attorney",
  "Broker",
  "Real estate agent",
  "Consultant",
  "Financial advisor",
  "Investor",
  "Unclassified",
] as const;
export type ContactRole = (typeof contactRoles)[number];
export type DirectoryContact = Pick<
  InboxLead,
  "key" | "name" | "email" | "phone"
> & {
  company: string;
  role: ContactRole;
  origins: string[];
  lastContact: { id: string; at: string; channel: string } | null;
};
export type DirectoryPage = {
  contacts: DirectoryContact[];
  total: number;
  syncMessage: string | null;
};

export type LeadPhoneResult = {
  pending?: boolean;
  savedMobile?: string;
  checkedAt: string;
  candidates: {
    number: string;
    kind: "Mobile" | "Direct" | "Unknown type";
    sources: string[];
  }[];
  checks: { source: string; status: string }[];
};

export function singleMobile(result: LeadPhoneResult) {
  const mobiles = result.candidates.filter(c => c.kind === "Mobile");
  return mobiles.length === 1 ? mobiles[0].number : undefined;
}
