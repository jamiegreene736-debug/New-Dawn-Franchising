export interface TeamChatMember {
  id: string;
  name: string;
}

export interface TeamChatRoom {
  id: string;
  kind: "channel" | "dm";
  name: string;
  description: string;
  unread: number;
  lastMessageId: number | null;
}

export interface TeamChatWorkspace {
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
}

export interface TeamChatPage {
  messages: TeamChatMessage[];
  hasMore: boolean;
}


export interface TeamChatSearchHit extends TeamChatMessage {
  roomName: string;
  roomKind: TeamChatRoom["kind"];
}
