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
export type AiDraftMode = "compose" | "rewrite" | "follow-up";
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
  category: AiCategory;
}

export interface AiPreferences {
  autoLabels: boolean;
  autoReplies: boolean;
}

export interface AutoDraftSettings {
  enabled: boolean;
  writingStyle: string;
}
export type AutoDraftResult =
  | { state: "ready"; sourceId: string; version: string; text: string }
  | { state: "pending" | "none" };
