export const MAX_MAIL_BYTES = 5 * 1024 * 1024;
export type MailAttachment = {
  filename: string;
  contentType: string;
  data: string;
};
export type MailMode = "new" | "reply" | "replyAll" | "forward";
