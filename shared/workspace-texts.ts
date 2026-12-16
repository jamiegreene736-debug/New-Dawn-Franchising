export interface StaffText {
  id: string;
  phone: string;
  body: string;
  outgoing: boolean;
  at: string;
  status: string;
}
export interface TextConversation {
  phone: string;
  name: string;
  preview: string;
  outgoing: boolean;
  at: string;
  unread: number;
}
export interface TextList {
  configured: boolean;
  line: string | null;
  warning: string | null;
  conversations: TextConversation[];
  more: boolean;
  providerCursor: string | null;
}
export interface TextHistory {
  line: string | null;
  messages: StaffText[];
  cursor: string | null;
  blocked: string | null;
  warning: string | null;
}
