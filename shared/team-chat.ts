import type { ChatFile, ChatReaction } from "./team-chat-tools";
export interface TeamChatMember {
  id: string;
  name: string;
}

export type RoomRole = "owner" | "manager" | "member";
export interface RoomMember extends TeamChatMember { role: RoomRole }
export interface TeamChatRoom {
  id: string;
  kind: "channel" | "dm";
  accessMode: "public" | "private" | "group" | "pair";
  name: string;
  description: string;
  participantIds?: string[] | null;
  muted?: boolean;
  unread: number;
  lastMessageId: number | null;
}

export interface TeamChatWorkspace {
  liveUpdates?: boolean;
  me: string;
  members: TeamChatMember[];
  rooms: TeamChatRoom[];
}

export interface TeamChatMessage {
  id: number;
  roomId: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  parentId: number | null;
  replyCount: number;
  pinned?:boolean;
  reactions?:ChatReaction[];
  file?:ChatFile | null;
}

export interface TeamChatPage {
  messages: TeamChatMessage[];
  hasMore: boolean;
}


export interface TeamChatSearchHit extends TeamChatMessage {
  roomName: string;
  roomKind: TeamChatRoom["kind"];
}
