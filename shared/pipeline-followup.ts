import type { Deal } from './lead-pipeline';

export const followupHours = 72;
export const followupMaxDays = 30;
const hour = 3600000;
export function followupReminder(deal: Deal, now = Date.now()) {
  const interest = deal.interestMessage ?? deal.previousMessage;
  const last = deal.lastContact;
  // Display a staff reminder only for recent, verified interest after a staff email.
  if (deal.stage !== 'interested' || deal.automatic !== 'interested' || deal.reviewOnly || deal.suppressed || deal.meetings?.length || deal.inboxEmail || !interest || !/^(?:inst:|mail:|gmail:(?!ack:)|activity:)/.test(interest.id) || !last?.outgoing || last.channel !== 'Email' || !/^(?:inst:|mail:|gmail:(?!ack:))/.test(last.id)) return null;
  if (!deal.key.startsWith('email:') || deal.key !== 'email:' + deal.email.toLowerCase()) return null;
  const contacted = Date.parse(last.at), interested = Date.parse(interest.receivedAt);
  if (!Number.isFinite(contacted) || !Number.isFinite(interested) || interested > contacted || contacted > now || now - contacted > followupMaxDays * 24 * hour || now - interested > followupMaxDays * 24 * hour) return null;
  return { dueAt: new Date(contacted + followupHours * hour).toISOString(), due: now - contacted >= followupHours * hour };
}
