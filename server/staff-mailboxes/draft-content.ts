import { createHash } from "node:crypto";
import type { ParsedMail } from "mailparser";

export function fileDigest(name: string, bytes: Buffer) {
  return { name, sha256: createHash("sha256").update(bytes).digest("hex") };
}
export function mimeDraftContent(parsed: ParsedMail) {
  const addresses = (field: ParsedMail["to"]) =>
    [field]
      .flat()
      .flatMap((s) => s?.value ?? [])
      .map((s) => s.address?.trim().toLowerCase() || "")
      .filter(Boolean);
  return {
    recipientFields: {
      to: addresses(parsed.to),
      cc: addresses(parsed.cc),
      bcc: addresses(parsed.bcc),
    },
    plainBody: parsed.text,
    extraContent: !!parsed.html,
    files: parsed.attachments.map((f) =>
      fileDigest(f.filename || "", f.content),
    ),
  };
}
