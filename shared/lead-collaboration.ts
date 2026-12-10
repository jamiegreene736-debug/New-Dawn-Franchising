import type { TeamChatMember } from "./team-chat";

export type LeadUpdateKind = "comment" | "assignment";
export interface LeadTeamUpdate {
  id: string;
  sequence: number;
  kind: LeadUpdateKind;
  author: string;
  body: string;
  owner: string | null;
  mentions: string[];
  at: string;
}
export interface LeadDiscussion {
  key: string;
  owner: string | null;
  members: TeamChatMember[];
  updates: LeadTeamUpdate[];
  highlight?: LeadTeamUpdate;
  before: number | null;
}
