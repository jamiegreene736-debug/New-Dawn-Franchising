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

export const normalizePhone = (value: string) => {
  if (!/^\+?[\d(). -]+$/.test(value.trim())) return "";
  const digits = value.replace(/\D/g, "");
  const normalized =
    !value.trim().startsWith("+") && digits.length === 10
      ? "1" + digits
      : digits;
  return /^[1-9]\d{10,14}$/.test(normalized) ? "+" + normalized : "";
};
