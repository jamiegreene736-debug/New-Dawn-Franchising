export type MailProvider = "google" | "microsoft";
export type MailFolder = "inbox" | "sent" | "drafts" | "all" | "starred" | "trash";
export interface StaffAccount {
  id: string;
  provider: MailProvider;
  email: string;
  transport?: "imap" | "oauth";
  shared?: boolean;
  credentialSource?: "managed" | "environment";
  environmentFallback?: boolean;
}
export interface MailAttachment {
  id: string;
  name: string;
  size: number;
}
export interface MailMessage {
  draftVersion?:string;
  formattedBody?:import("./mail-formatted-body").MailTextNode[];
  mailingList?: import("./mail-list").MailingListAction;
  id: string;
  threadId: string;
  draftId?: string;
  subject: string;
  from: string;
  fromName?: string;
  to: string;
  toName?: string;
  cc: string;
  bcc: string;
  replyTo: string;
  date: string;
  body: string;
  unread: boolean;
  starred?: boolean;
  trashed?: boolean;
  isDraft?: boolean;
  automated?: boolean;
  sentByMailbox?: boolean;
  attachments: MailAttachment[];
  messageId?: string;
  references?: string;
}
export interface MailCompose {
  expectedVersion?:string;
  preserveBody?:boolean;
  format?:import("./mail-compose-format").FormatSpan[];
  to: string[];
  cc: string[];
  bcc: string[];
  subject: string;
  body: string;
  draftId?: string;
  replyId?: string;
  forwardId?: string;
}
