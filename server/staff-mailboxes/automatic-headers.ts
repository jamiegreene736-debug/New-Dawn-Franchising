// Keep only the automated-mail signal. Raw Internet headers are never exposed to the client.
export const automaticHeaders = ["auto-submitted", "precedence", "list-id", "list-unsubscribe"];
export function automaticHeader(name: string, value: string): boolean {
  switch (name.toLowerCase()) {
    case "list-id":
    case "list-unsubscribe":
      return Boolean(value.trim());
    case "auto-submitted":
      return Boolean(value.trim()) && !/^no(?:\s*;|\s*$)/i.test(value.trim());
    case "precedence":
      return /^(?:bulk|list|junk)\b/i.test(value.trim());
    default:
      return false;
  }
}
export function automaticHeaderBlock(headers?: Buffer) {
  if (!headers) return false;
  return headers
    .toString("latin1")
    .replace(/\r?\n[ \t]+/g, " ")
    .split(/\r?\n/)
    .some((line) => {
      const colon = line.indexOf(":");
      return colon > 0 && automaticHeader(line.slice(0, colon), line.slice(colon + 1));
    });
}
