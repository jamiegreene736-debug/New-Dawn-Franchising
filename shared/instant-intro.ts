import parseAddress from "nodemailer/lib/addressparser";
import { z } from "zod";
import type { MailMessage } from "./staff-mailboxes";

export const defaultIntroTemplate = "Thanks for the introduction, {first_name}! Moving you to Bcc.";
export const introPreference = z.object({
  template: z.string().trim().min(1).max(12000),
}).strict();

type Source = Pick<MailMessage, "from" | "to" | "cc">;
type Fields = { to: string; cc: string; bcc: string; body: string };
export type AppliedIntro = { address: string; greeting: string };
const normalized = (address: string) => address.trim().toLowerCase();
const validAddress = (address: string) => /^[^\s<>@]+@[^\s<>@]+$/.test(address);
const peopleIn = (value: string) => parseAddress(value, { flatten: true })
  .filter(person => validAddress(person.address));

export function introPeople(message: Source, self: string) {
  const sender = peopleIn(message.from);
  if (sender.length !== 1 || normalized(sender[0].address) === normalized(self)) return [];
  const seen = new Set([normalized(self)]);
  return [...sender, ...peopleIn(message.to), ...peopleIn(message.cc)].filter(person => {
    const key = normalized(person.address);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function applyInstantIntro(
  message: Source, self: string, template: string,
  draft?: Fields, previous?: AppliedIntro, chosen?: string,
) {
  const people = introPeople(message, self);
  if (people.length < 2) return null;
  // Keep unfinished user input intact. Never drop an address to make a
  // partially typed recipient field parse.
  if (draft && [draft.to, draft.cc, draft.bcc].some(field =>
    parseAddress(field, { flatten: true }).some(person => !validAddress(person.address)))) return null;
  const keys = (value: string) => peopleIn(value).map(person => normalized(person.address));
  const original = people.map(person => normalized(person.address));
  const originalSender = original[0];
  const to = new Set(draft ? keys(draft.to) : original);
  const cc = new Set(keys(draft?.cc ?? ""));
  const bcc = new Set(keys(draft?.bcc ?? ""));
  // A plain Reply initially contains only the sender. Include the visible
  // introduction participants, as Reply All would. Never import source Bcc.
  if (to.size === 1 && to.has(originalSender) && !cc.size && !bcc.size && !previous)
    original.forEach(address => to.add(address));

  const previousKey = previous && normalized(previous.address);
  if (previousKey && original.includes(previousKey) && bcc.delete(previousKey))
    to.add(previousKey);
  for (const privateAddress of bcc) {
    to.delete(privateAddress);
    cc.delete(privateAddress);
  }
  const candidates = people.filter(({ address }) => {
    const key = normalized(address);
    return !bcc.has(key) && (to.has(key) || cc.has(key));
  });
  if (candidates.length < 2) return null;
  const index = candidates.findIndex(person => normalized(person.address) === previousKey);
  const person = chosen
    ? candidates.find(person => normalized(person.address) === normalized(chosen))
    : candidates[(index + 1) % candidates.length];
  if (!person) return null;
  const address = normalized(person.address);
  to.delete(address);
  cc.delete(address);
  bcc.add(address);
  // Keep the other participant visible in To, including CC-only introductions.
  if (!to.size && cc.size) {
    const next = Array.from(cc)[0];
    cc.delete(next);
    to.add(next);
  }
  const localName = address.split("@")[0].split(/[.+_-]/)[0];
  const displayName = person.name.trim();
  const givenName = displayName.includes(",") ? displayName.slice(displayName.indexOf(",") + 1).trim() : displayName;
  const name = givenName.split(/\s+/)[0] || localName;
  const greeting = template.replaceAll("{first_name}", () => name);
  let body = draft?.body || "";
  if (!previous) body = greeting + "\n\n" + body;
  else if (body === previous.greeting || body.startsWith(previous.greeting + "\n"))
    body = greeting + body.slice(previous.greeting.length);
  return {
    to: [...to].join(", "), cc: [...cc].filter(value => !to.has(value)).join(", "),
    bcc: [...bcc].join(", "), body, instantIntro: { address, greeting },
  };
}
