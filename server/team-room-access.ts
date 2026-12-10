// Both arguments are application-owned SQL expressions. Member values are bound by callers.
export function teamRoomVisible(room: string, member: string): string {
  return `((${room}.kind='dm' AND ${member} IN (${room}.member_a,${room}.member_b))
    OR (${room}.kind='channel' AND (${room}.access_mode='public' OR EXISTS (
      SELECT 1 FROM team_chat_room_members acl WHERE acl.room_id=${room}.id AND acl.member_id=${member}))))`;
}

export function teamRoomAudience(room: string): string {
  return `CASE WHEN ${room}.kind='dm' THEN ARRAY[${room}.member_a,${room}.member_b]
    WHEN ${room}.access_mode='public' THEN NULL::text[]
    ELSE ARRAY(SELECT acl.member_id FROM team_chat_room_members acl WHERE acl.room_id=${room}.id) END`;
}

export class ChatError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
