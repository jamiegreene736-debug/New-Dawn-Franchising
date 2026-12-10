export const LEAD_INTAKE_ROOM_ID = "26aca26d-bac3-4451-a79a-b20ec0f02aea";

export interface IntakeTransition {
  id:string;
  resolved:boolean;
  actor:string;
  at:string;
}

export interface LeadIntakeCard {
  anchor:string;
  latestSignal:string;
  status:IntakeTransition | null;
  newInbound:boolean;
  key: string;
  name: string;
  at: string;
  preview: string;
  email: string;
  phone: string | null;
  phoneEvidence: "Inbound Quo text" | "Provided in email reply" | "CRM contact record" | null;
  sources: string[];
  owner: string | null;
  note: string | null;
  subject: string;
  emailAnchor: string | null;
  emailStatus: string | null;
  smsStatus: string | null;
}
export interface LeadIntakePage {
  externalActionsEnabled: boolean;
  cards: LeadIntakeCard[];
  next: { before: string; key: string } | null;
}
