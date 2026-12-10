export type OutboxState =
  | "pending"
  | "checking"
  | "sending"
  | "sent"
  | "cancelled"
  | "failed"
  | "unconfirmed";

export type OutboxItem = {
  id: string;
  key: string;
  subject: string;
  recipients: string[];
  state: OutboxState;
  sendAt: string;
  remindAt: string | null;
  sentAt: string | null;
  error: string | null;
  reminderReplied: boolean;
  mailboxId: string | null;
  mailboxEmail: string | null;
  threadId: string | null;
};

export const MAIL_UNDO_SECONDS = 10;
