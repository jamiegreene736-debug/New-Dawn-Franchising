import type { Deal } from './lead-pipeline';

export const followupHours = 72;
export const followupMaxDays = 30;
export const followupText = "Hi there,\n\nI wanted to follow up on our previous conversation about New Dawn Franchising. Are you still interested in discussing this, or is there anything we can clarify for you?\n\nBest,\nNew Dawn Franchising";

const hour = 3600000;
export function warmFollowup(deal: Deal, now = Date.now()) {
  const interest = deal.interestMessage ?? deal.previousMessage;
  const last = deal.lastContact;
  // Past interest alone cannot authorize outreach. Require recent, message-backed
  // current interest, a staff email, and no meeting or suppression evidence.
  if (deal.stage !== 'interested' || deal.automatic !== 'interested' || deal.reviewOnly || deal.suppressed || deal.meetings?.length || deal.inboxEmail || !interest || !/^(?:inst:|mail:|gmail:(?!ack:)|activity:)/.test(interest.id) || !last?.outgoing || last.channel !== 'Email' || !/^(?:inst:|mail:|gmail:(?!ack:))/.test(last.id)) return null;
  if (!deal.key.startsWith('email:') || deal.key !== 'email:' + deal.email.toLowerCase()) return null;
  const contacted = Date.parse(last.at), interested = Date.parse(interest.receivedAt);
  if (!Number.isFinite(contacted) || !Number.isFinite(interested) || interested > contacted || contacted > now || now - contacted > followupMaxDays * 24 * hour || now - interested > followupMaxDays * 24 * hour) return null;
  return { eventId: last.id, interestId: interest.id, dueAt: new Date(contacted + followupHours * hour).toISOString(), eligible: now - contacted >= followupHours * hour };
}
