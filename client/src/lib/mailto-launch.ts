import { z } from "zod";

export type MailtoDraft = { to: string; cc: string; bcc: string; subject: string; body: string };
type Launch = { id: string; expires: number; draft: MailtoDraft | null };
const storageKey = "new-dawn:mailto-launch:v1";
const maxUri = 128000;
const address = z.string().email().max(320);
const controls = /[\u0000-\u001f\u007f]/;
const emptyFields = (): MailtoDraft => ({ to: "", cc: "", bcc: "", subject: "", body: "" });

export function parseMailto(value: string): MailtoDraft | null {
  if (!/^mailto:/i.test(value) || value.length > maxUri || /[\r\n#]/.test(value) || /^mailto:\/\//i.test(value)) return null;
  const content = value.slice(7);
  const cut = content.indexOf("?");
  const result = emptyFields();
  const recipients = { to: new Set<string>(), cc: new Set<string>(), bcc: new Set<string>() };
  const add = (kind: keyof typeof recipients, group: string) => {
    if (!group) return true;
    if (controls.test(group)) return false;
    for (const item of group.split(",")) {
      const email = item.trim();
      if (!address.safeParse(email).success) return false;
      recipients[kind].add(email);
    }
    return recipients[kind].size <= 100;
  };
  try {
    // mailto uses URI escapes, not HTML form encoding. A + in an address is literal.
    if (!add("to", decodeURIComponent(cut < 0 ? content : content.slice(0, cut)))) return null;
    if (cut >= 0) {
      const single = new Set<string>();
      for (const pair of content.slice(cut + 1).split("&")) {
        const index = pair.indexOf("=");
        if (index < 0) continue;
        const key = decodeURIComponent(pair.slice(0, index)).toLowerCase();
        const text = decodeURIComponent(pair.slice(index + 1));
        if (key === "to" || key === "cc" || key === "bcc") {
          if (!add(key, text)) return null;
        } else if (key === "subject" || key === "body") {
          if (single.has(key)) return null;
          single.add(key);
          if (key === "subject" && (controls.test(text) || text.length > 998)) return null;
          if (key === "body" && (/\u0000/.test(text) || text.length > 80000)) return null;
          result[key] = text.replace(/\r\n?/g, "\n");
        }
        // From, attachments, HTML, scheduling and other headers are never applied.
      }
    }
  } catch { return null; }
  for (const field of ["to", "cc", "bcc"] as const) result[field] = [...recipients[field]].join(", ");
  return result;
}

export function captureMailtoLaunch() {
  if (location.pathname !== "/crm/mailboxes" || !location.hash.startsWith("#mailto=")) return;
  const url = new URL(location.href);
  let draft: MailtoDraft | null = null;
  try {
    const encoded = url.hash.slice("#mailto=".length);
    if (encoded.length <= maxUri * 3) draft = parseMailto(decodeURIComponent(encoded));
  } catch { /* A malformed link shows a notice without creating a draft. */ }
  const id = crypto.randomUUID();
  url.hash = "";
  url.search = new URLSearchParams({ compose: "1", launch: id }).toString();
  // Only this opaque ID may travel through the login redirect or an HTTP request.
  history.replaceState(history.state, "", url);
  try { sessionStorage.setItem(storageKey, JSON.stringify({ id, expires: Date.now() + 15 * 60000, draft } satisfies Launch)); }
  catch { /* Storage can be disabled on this device. */ }
}

export function takeMailtoLaunch(id: string): MailtoDraft | null {
  try {
    const storage = sessionStorage;
    const item: Launch | null = JSON.parse(storage.getItem(storageKey) ?? "null");
    if (!item || item.id !== id) return null;
    storage.removeItem(storageKey);
    return item.expires > Date.now() ? item.draft : null;
  } catch { return null; }
}
