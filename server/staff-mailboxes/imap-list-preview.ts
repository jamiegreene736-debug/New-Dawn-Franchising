import type { FetchMessageObject, ImapFlow, MessageStructureObject } from "imapflow";
import { isStaffRecoveryMail } from "../../shared/staff-recovery-mail";
import { readFormattedMail } from "./formatted-body";

/** Select a body representation without descending into attached messages or files. */
function previewPart(node: MessageStructureObject | undefined, depth = 0): MessageStructureObject | undefined {
  if (!node || depth > 24 || node.disposition?.toLowerCase() === "attachment" ||
      node.dispositionParameters?.filename || node.parameters?.name) return;
  const type = node.type.toLowerCase();
  if (type === "text/plain" || type === "text/html") return node.size === 0 ? undefined : node;
  if (!type.startsWith("multipart/") || type === "multipart/encrypted") return;
  const children = node.childNodes || [];
  if (type === "multipart/related" || type === "multipart/signed") {
    const root = children.find(part => node.parameters?.start && part.id === node.parameters.start) || children[0];
    return previewPart(root, depth + 1);
  }
  let fallback;
  for (const child of children) {
    const part = previewPart(child, depth + 1);
    if (!part) continue;
    if (type !== "multipart/alternative" || part.type.toLowerCase() === "text/plain") return part;
    fallback ??= part;
  }
  return fallback;
}

function decodeSnippet(raw: Buffer, part: MessageStructureObject) {
  let bytes = raw;
  switch (part.encoding?.toLowerCase()) {
    case "base64":
      bytes = Buffer.from(raw.toString("ascii"), "base64");
      break;
    case "quoted-printable":
      bytes = Buffer.from(raw.toString("latin1").replace(/=\r?\n/g, "")
        .replace(/=[\da-f]?$/i, "").replace(/=([\da-f]{2})/gi, (_, n) => String.fromCharCode(parseInt(n, 16))), "latin1");
      break;
  }
  let text: string;
  try {
    text = new TextDecoder(part.parameters?.charset || "utf-8").decode(bytes);
  } catch {
    text = bytes.toString("utf8");
  }
  if (part.type.toLowerCase() === "text/html") text = readFormattedMail(text).text;
  return text.replace(/[\s\u0000]+/g, " ").trim().slice(0, 280);
}

export async function imapListPreviews(client: ImapFlow, rows: FetchMessageObject[]) {
  const groups = new Map<string, Map<number, MessageStructureObject>>();
  for (const row of rows) {
    if (isStaffRecoveryMail(row.envelope?.subject || "")) continue;
    const part = previewPart(row.bodyStructure);
    if (!part) continue;
    const key = part.part || "1";
    if (!/^\d+(?:\.\d+)*$/.test(key)) continue;
    const group = groups.get(key) || new Map<number, MessageStructureObject>();
    group.set(row.uid, part);
    groups.set(key, group);
  }
  const previews = new Map<number, string>();
  // One partial BODY.PEEK fetch per common part number, addressed by immutable
  // UID. A page contains at most 25 messages; even an all-HTML page is <=400 KiB.
  for (const [key, group] of groups) {
    const limit = [...group.values()].some(part => part.type.toLowerCase() === "text/html") ? 16384 : 1536;
    const batch = await client.fetchAll([...group.keys()], {
      uid: true, bodyParts: [{ key, start: 0, maxLength: limit }],
    }, { uid: true });
    for (const row of batch) {
      const raw = row.bodyParts?.get(key);
      const part = group.get(row.uid);
      if (raw && part) {
        const snippet = decodeSnippet(raw.subarray(0, limit), part);
        if (!isStaffRecoveryMail("", snippet)) previews.set(row.uid, snippet);
      }
    }
  }
  return previews;
}

export function envelopeDisplayName(addresses?: { address?: string; name?: string }[]) {
  if (!addresses?.some(person => person.name?.trim())) return;
  return addresses.map(person => (person.name?.trim() || person.address || "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")).filter(Boolean).join(", ");
}
