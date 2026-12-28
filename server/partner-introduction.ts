import { z } from "zod";
import type { InboxEvent } from "../shared/lead-inbox";
import type { Deal } from "../shared/lead-pipeline";
import type { PartnerPlan } from "../shared/partner-outreach";
import { partnerEmailBody, partnerFacts, type PartnerTrack } from "../shared/partner-templates";
import { complete, context, type Completion } from "./inbox-ai-model";
import { InboxError } from "./lead-inbox-instantly";
import { readLead } from "./lead-inbox-store";
import { authoredReply, classifyReply } from "./outreach-signals";

const written = ["Email", "Cold email", "Website"];
const output = z.object({
  subject: z
    .string()
    .trim()
    .regex(/^[^\r\n]+$/)
    // This goes out as a new email, so a reply prefix would be misleading.
    .transform((value) => value.replace(/^(?:(?:re|fwd?):\s*)+/i, ""))
    .pipe(z.string().min(1).max(150)),
  body: z
    .string()
    .trim()
    .transform((value) => value.replace(/^(?:hi|hello|dear)\b[^\n]{0,60}\n+/i, ""))
    .pipe(z.string().min(1).max(3000)),
});

const instructions = (track: PartnerTrack) =>
  `You are writing as Dylan at New Dawn Franchising, in the first person, to an immigration ${track}. Answer the lead's most recent message in evidence. Messages from "New Dawn" are ours; all others are theirs.
Respond first to what they actually said or asked. Then add only the approvedFacts that help with it, and end with one easy question that moves their request forward. If they already agreed to something or asked for something, act on that instead of pitching again. If approvedFacts cannot answer a question, name that question and say "I need to confirm that". Do not guess, and never refer to Dylan by name.
Write 40 to 120 words in short plain paragraphs, in a warm and direct voice. No greeting, sign-off, links, lists or dashes used as punctuation. Do not claim anything is attached or already sent. Do not state prices, returns, deadlines, visa outcomes or legal advice.${
    track === "attorney" ? " Never mention commissions, referral fees or any compensation. If they ask about that, say only that you need to confirm their other question." : ""
  }
The subject is specific to their message, under 70 characters, without Re or Fwd. Return {subject, body}.`;

const figures = (text: string) =>
  (text.match(/[$€£]\s?\d[\d,.]*|\d[\d,.]*\s?%/g) ?? []).map((figure) => figure.replace(/\s|[.,]$/g, ""));
function unsupported(text: string, track: PartnerTrack, evidence: string) {
  const known = new Set(figures(evidence));
  return (
    /https?:|www\.|\S@\S|\bguaranteed\b|passive income|risk[- ]free/i.test(text) ||
    (track === "attorney" && /commission|referral fee|compensat/i.test(text)) ||
    figures(text).some((figure) => !known.has(figure))
  );
}

async function leadEvents(deal: Deal) {
  // A corrected address can have its own thread as well as the original one.
  const keys = new Set([deal.key, "email:" + deal.email.toLowerCase()]);
  const conversations = await Promise.all([...keys].map((key) => readLead(key)));
  return conversations.flatMap((conversation) => conversation?.events ?? []);
}

/** Draft step 1 as an answer to the lead's own message. Staff review it before anything is sent. */
export async function draftIntroduction(
  deal: Deal,
  track: PartnerTrack,
  run: Completion = complete,
  read: (deal: Deal) => Promise<InboxEvent[]> = leadEvents,
): Promise<NonNullable<PartnerPlan["draft"]>> {
  const events = (await read(deal))
    .filter((event) => written.includes(event.source) && event.body.trim())
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const latest = events.findLastIndex(
    (event) =>
      !event.outgoing &&
      !!authoredReply(event.body) &&
      classifyReply(event.body, event.subject) !== "automated",
  );
  if (latest < 0)
    throw new InboxError(422, "There’s no personal email from this lead to answer. Showing the standard introduction.");
  const message = events[latest];
  if (["declined", "opt_out"].includes(classifyReply(message.body, message.subject)))
    throw new InboxError(409, "Their latest email reads as a decline, so no AI reply was written. Review the conversation before sending.");

  const evidence = context(
    events.slice(0, latest + 1).map((event) => ({
      subject: event.subject,
      from: event.outgoing ? "New Dawn" : deal.name,
      date: event.at,
      body: event.outgoing ? event.body : authoredReply(event.body),
    })),
  );
  const approvedFacts = partnerFacts(track);
  let draft: z.infer<typeof output>;
  try {
    draft = output.parse(await run(instructions(track), { evidence, approvedFacts }));
  } catch (error) {
    console.warn("[Partner outreach] AI draft failed", error instanceof Error ? error.name : "");
    throw new InboxError(503, "The AI draft isn’t available right now. Showing the standard introduction.");
  }
  if (unsupported(draft.subject + "\n" + draft.body, track, JSON.stringify([evidence, approvedFacts])))
    throw new InboxError(422, "The AI draft included claims we can’t support, so it was discarded. Showing the standard introduction.");
  return {
    subject: draft.subject,
    text: partnerEmailBody(deal.name, "Dylan", draft.body),
    ai: {
      at: new Date(message.at).toISOString(),
      excerpt: authoredReply(message.body).slice(0, 600),
    },
  };
}
