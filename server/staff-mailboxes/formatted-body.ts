import { parseHtml, selectFirst, type AnyNode } from "../html-document";
import {
  mailTextTags,
  publicMailLink,
  type MailTextNode,
  type MailTextTag,
} from "../../shared/mail-formatted-body";

const tags = new Set<string>(mailTextTags);
const blocked = new Set([
  "script",
  "style",
  "head",
  "template",
  "noscript",
  "iframe",
  "object",
  "embed",
  "svg",
  "math",
  "form",
  "input",
  "button",
  "audio",
  "video",
  "source",
  "canvas",
  "link",
  "base",
  "meta",
]);
const renamed: Record<string, MailTextTag> = {
  b: "strong",
  i: "em",
  del: "s",
  section: "div",
  article: "div",
  h5: "h4",
  h6: "h4",
};
const blocks = new Set([
  "p",
  "div",
  "br",
  "li",
  "tr",
  "blockquote",
  "pre",
  "h1",
  "h2",
  "h3",
  "h4",
]);

// Return only text and known structural tags. No original element, style or attribute reaches the browser.
export function readFormattedMail(html: string): {
  nodes: MailTextNode[];
  text: string;
} {
  const body = selectFirst("body", parseHtml(html.slice(0, 300000)));
  let count = 0,
    remaining = 80000;
  function convert(source: AnyNode[], depth: number): MailTextNode[] {
    const output: MailTextNode[] = [];
    for (const node of source) {
      if (count >= 1200 || remaining <= 0 || depth > 32) break;
      count++;
      if (node.type === "text") {
        const text = node.data.slice(0, remaining);
        remaining -= text.length;
        if (text) output.push(text);
        continue;
      }
      if (node.type !== "tag" || blocked.has(node.name)) continue;
      if (node.name === "img") {
        const alt = node.attribs.alt?.trim().slice(0, 180);
        if (alt) output.push("[" + alt + "]");
        continue;
      }
      let children = convert(node.children, depth + 1);
      // Some providers normalize semantic marks into inline spans. Translate only these CSS declarations into structure.
      const inline=(node.attribs.style || "").slice(0,2048);
      for(const token of inline.split(";")){
        const [property,value]=token.toLowerCase().trim().split(/\s*:\s*/,2);
        const mark=property==="font-weight" && /^(bold|[6-9]00)$/.test(value) ? "strong" :
          property==="font-style" && value==="italic" ? "em" :
          property==="text-decoration" && value==="underline" ? "u" : undefined;
        if(mark)children=[{tag:mark,children}];
      }
      const name = Object.hasOwn(renamed, node.name)
        ? renamed[node.name]
        : node.name;
      const href = name === "a" ? publicMailLink(node.attribs.href) : undefined;
      if (!tags.has(name) || (name === "a" && !href)) output.push(...children);
      else
        output.push({
          tag: name as MailTextTag,
          children,
          ...(href ? { href } : {}),
        });
    }
    return output;
  }
  const nodes = convert(body?.children ?? [], 0);
  const text = (parts: MailTextNode[]): string =>
    parts
      .map((p) =>
        typeof p === "string"
          ? p
          : text(p.children) +
            (blocks.has(p.tag)
              ? "\n"
              : p.tag === "td" || p.tag === "th"
                ? "\t"
                : ""),
      )
      .join("");
  return { nodes, text: text(nodes).trim() };
}
