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
export type InboxLead = Pick<
  InboxEvent,
  "name" | "email" | "phone" | "at" | "source" | "subject"
> & {
  key: string;
  preview: string;
  outgoing: boolean;
};
export type Conversation = {
  lead: InboxLead;
  events: InboxEvent[];
  sender: string;
  warning: string | null;
  campaigns: Record<string, string>;
  blocked: boolean;
};
