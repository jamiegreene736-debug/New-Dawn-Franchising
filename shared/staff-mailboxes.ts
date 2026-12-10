export type MailProvider = "google" | "microsoft";
export type MailFolder = "inbox" | "sent" | "drafts" | "all";
export interface StaffAccount {
  id: string;
  provider: MailProvider;
  email: string;
  transport?: "imap" | "oauth";
  shared?: boolean;
}
export interface MailAttachment {
  id: string;
  name: string;
  size: number;
}
export interface MailMessage {
  id: string;
  threadId: string;
  draftId?: string;
  subject: string;
  from: string;
  to: string;
  cc: string;
  bcc: string;
  replyTo: string;
  date: string;
  body: string;
  unread: boolean;
  attachments: MailAttachment[];
  messageId?: string;
  references?: string;
}
export interface MailCompose {
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body: string;
  draftId?: string;
  replyId?: string;
  forwardId?: string;
}
