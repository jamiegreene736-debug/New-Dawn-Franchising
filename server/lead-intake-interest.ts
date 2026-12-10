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
