export interface ChatActivityItem {
  roomId: string;
  roomName: string;
  messageId: number;
  author: string;
  body: string;
  reason: "mention" | "thread" | "dm";
  unread: boolean;
  at: string;
}

// Full addresses and unique local handles resolve to the same stable member ID.
export function chatMentions(body: string, members: Iterable<string>) {
  const directory = new Map<string,string | null>();
  for (const member of members) {
    const email = member.toLowerCase(), handle = email.split("@")[0];
    directory.set(email,member);
    directory.set(handle,directory.has(handle) ? null : member);
  }
  const found = new Set<string>();
  for (const match of body.matchAll(/(?:^|[^\w.+@-])@([\w.+-]+(?:@[\w.-]+)?)(?![\w@-])/g)) {
    const member = directory.get(match[1].replace(/\.+$/,"").toLowerCase());
    if (member) found.add(member);
  }
  return Array.from(found);
}
