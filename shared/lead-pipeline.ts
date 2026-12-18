export const stages = {
  new: "New",
  contacted: "Contacted",
  responded: "Responded",
  interested: "Interested",
  not_interested: "Not Interested",
  call_scheduled: "Meeting scheduled",
  fdd_sent: "FDD sent",
  fdd_signed: "FDD signed",
  agreement_sent: "Agreement sent",
  agreement_signed: "Agreement signed",
  wire_received: "Wire received",
  active_partner: "Active partner",
  closed: "Closed",
};
export type Stage = keyof typeof stages;
export const stageKeys = Object.keys(stages) as Stage[];
export type Deal = {
  key: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  at: string;
  firstAt: string;
  stage: Stage;
  automatic: Stage;
  manual: boolean;
  reason: string;
  role?: string;
  originalName?: string;
  displayName?: string;
  inboxEmail?: string;
  displayRole?: string;
  suppressed?: boolean;
  lastContact?: {
    id: string;
    at: string;
    channel: string;
    outgoing: boolean;
    preview: string;
  };
  interestMessage?: {
    id: string;
    source: string;
    receivedAt: string;
    preview: string;
  };
};
export type Board = {
  counts: Record<Stage, number>;
  total: number;
  rows: Deal[];
};
