import { authoredReply, classifyReply } from "./outreach-signals";

// These signals only route incoming messages to staff. They never authorize outreach.
export function intakeInterest(body: string, subject: string, status?: number | null, autoReply?: boolean) {
  if (autoReply) return false;
  const signal = classifyReply(body, subject);
  if (["opt_out", "declined", "automated"].includes(signal)) return false;
  if (status != null) return [1, 2, 3, 4].includes(status);
  if (signal === "information_requested" || signal === "call_requested") return true;
  const opening = authoredReply(body).replace(/^(?:hi|hello|hey)\b[^\n]{0,60}\n+/i, "").split(/\n\s*\n/)[0];
  if (/\b(?:not|no|don't|never|unless|if|might|maybe|client|they|he|she)\b/i.test(opening)) return false;
  return /^(?:yes[,!. ]+)?(?:i(?:'m| am)|we(?:'re| are)) (?:very |definitely )?interested\b|^(?:yes[,!. ]+)?interested[.!\s]*$|\b(?:i'd|we'd|i would|we would) (?:love|like) to (?:learn|hear) more\b/i.test(opening);
}

// Only explicit first-person contact wording qualifies. Numbers in quoted mail,
// signatures and third-party introductions must never silently become recipients.
export function authoredPhone(body: string): string {
  const text = authoredReply(body).split(/\n\s*(?:regards|best regards|thanks and regards|sincerely)[,!]?\s*\n/i)[0];
  const matches = [...text.matchAll(/(?:^|[.!?\n]\s*)(?:my (?:cell(?: phone)?|mobile|phone|number)(?: number)?(?:\s+is\s+|\s*:\s*)|(?:please )?(?:call|text|reach) me (?:at|on)\s+)(\+?\d[\d ().-]{7,24}\d|\(\d{3}\)[ -]?\d{3}[- ]?\d{4})(?=[.,!;\s]|$)/gi)];
  const numbers = new Set(matches.map(m => {
    const digits = m[1].replace(/\D/g,"");
    if (m[1].startsWith("+")) return /^[1-9]\d{10,14}$/.test(digits) ? "+" + digits : "";
    if (digits.length === 10) return "+1" + digits;
    return /^1\d{10}$/.test(digits) ? "+" + digits : "";
  }).filter(Boolean));
  return numbers.size === 1 ? [...numbers][0] : "";
}
