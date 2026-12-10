export const aiCategories = [
  "Needs reply",
  "Follow-up",
  "Scheduling",
  "Referral",
  "Information",
] as const;
export type AiCategory = (typeof aiCategories)[number];
export type AiTarget =
  | { compose: true; accountId?: string }
  | { leadKey: string }
  | { accountId: string; threadId: string };
export type AiDraftMode = "compose" | "rewrite" | "follow-up" | "continue";
export interface AiEvidence {
  subject: string;
  date: string;
  quote: string;
}
export interface AiBrief {
  summary: string;
  evidence: AiEvidence[];
  replies: string[];
  category: AiCategory;
}
export interface AiHit {
  id: string;
  name: string;
  subject: string;
  preview: string;
  date: string;
}
export interface AiGroupHit extends AiHit {
  category: string;
}

export interface AiPreferences {
  autoLabels: boolean;
  autoReplies: boolean;
}

export interface AutoDraftSettings {
  enabled: boolean;
  writingStyle: string;
  proactive?: boolean;
}
export type AutoDraftResult =
  | { state: "ready"; sourceId: string; version: string; text: string }
  | { state: "pending" | "none" };

export interface AnswerSource {
  kind: "Mail" | "Attachment" | "Calendar" | "Team channel" | "Public web";
  title: string;
  threadId?: string;
  url?: string;
}
export interface AnswerClaim {
  text: string;
  sources: (AnswerSource & { quote: string })[];
}
export interface InboxAnswer {
  claims: AnswerClaim[];
  notices: string[];
}
export interface CustomAiLabel { name: string; description: string }
