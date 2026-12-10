export const mailTextTags = [
  "p",
  "div",
  "br",
  "strong",
  "em",
  "u",
  "s",
  "blockquote",
  "ul",
  "ol",
  "li",
  "pre",
  "code",
  "h1",
  "h2",
  "h3",
  "h4",
  "table",
  "tbody",
  "thead",
  "tr",
  "td",
  "th",
  "a",
] as const;
export type MailTextTag = (typeof mailTextTags)[number];
export type MailTextNode =
  string | { tag: MailTextTag; children: MailTextNode[]; href?: string };
export function publicMailLink(raw: string | undefined) {
  try {
    if (!raw || raw.length > 4096 || /[\x00-\x20]/.test(raw)) return;
    const url = new URL(raw);
    if (
      (url.protocol === "https:" || url.protocol === "http:") &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {}
}
export function bodyLinks(nodes: MailTextNode[] = []): string[] {
  const links = new Set<string>();
  const collect = (items: MailTextNode[]) => {
    for (const node of items) {
      if (typeof node === "string") continue;
      const href = node.tag === "a" && publicMailLink(node.href);
      if (href) links.add(href);
      if (links.size >= 30) return;
      collect(node.children);
    }
  };
  collect(nodes);
  return [...links].slice(0, 30);
}
