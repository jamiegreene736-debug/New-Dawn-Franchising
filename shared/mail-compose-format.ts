import { z } from "zod";
import { publicMailLink, type MailTextNode } from "./mail-formatted-body";
const span = z
  .object({
    start: z.number().int().nonnegative(),
    end: z.number().int().positive(),
    bold: z.literal(true).optional(),
    italic: z.literal(true).optional(),
    underline: z.literal(true).optional(),
    href: z
      .string()
      .max(4096)
      .refine((s) => Boolean(publicMailLink(s)))
      .optional(),
  })
  .strict();
export const mailFormat = z.array(span).max(150);
export type FormatSpan = z.infer<typeof span>;
type Style = Omit<FormatSpan, "start" | "end">;
export type FormatName = keyof Style;
const styleOf = ({ bold, italic, underline, href }: Style): Style => ({
  ...(bold && { bold }),
  ...(italic && { italic }),
  ...(underline && { underline }),
  ...(href && { href }),
});
const equals = (a: Style, b: Style) =>
  a.bold === b.bold &&
  a.italic === b.italic &&
  a.underline === b.underline &&
  a.href === b.href;
export const validFormat = (body: string, spans: FormatSpan[] = []) =>
  spans.every(
    (s, i) =>
      s.start < s.end &&
      s.end <= body.length &&
      (!i || s.start >= spans[i - 1].end) &&
      Object.keys(styleOf(s)).length > 0,
  );
function add(out: FormatSpan[], start: number, end: number, style: Style) {
  if (end <= start || !Object.keys(styleOf(style)).length) return;
  const last = out.at(-1);
  if (last && last.end === start && equals(last, style)) last.end = end;
  else out.push({ start, end, ...styleOf(style) });
}
export function setFormat(
  spans: FormatSpan[],
  start: number,
  end: number,
  field: FormatName | "clear",
  value?: string,
) {
  const cuts = [
    ...new Set([start, end, ...spans.flatMap((s) => [s.start, s.end])]),
  ].sort((a, b) => a - b);
  const selected = cuts
    .slice(0, -1)
    .filter((lo, i) => lo >= start && cuts[i + 1] <= end);
  const toggled =
    field !== "clear" &&
    selected.length > 0 &&
    selected.every((lo) =>
      spans.some((s) => s.start <= lo && s.end > lo && s[field]),
    );
  const out: FormatSpan[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const lo = cuts[i],
      hi = cuts[i + 1],
      style = styleOf(spans.find((s) => s.start <= lo && s.end >= hi) || {});
    if (lo >= start && hi <= end) {
      if (field === "clear") continue;
      if (field === "href") {
        if (value) style.href = value;
        else delete style.href;
      } else if (toggled) delete style[field];
      else style[field] = true;
    }
    add(out, lo, hi, style);
  }
  return out;
}
export function rebaseFormat(
  before: string,
  after: string,
  spans: FormatSpan[] = [],
) {
  if (!spans.length || before === after) return spans;
  let head = 0,
    tail = 0;
  while (
    head < before.length &&
    head < after.length &&
    before[head] === after[head]
  )
    head++;
  while (
    tail < before.length - head &&
    tail < after.length - head &&
    before[before.length - tail - 1] === after[after.length - tail - 1]
  )
    tail++;
  const removedEnd = before.length - tail,
    insertEnd = after.length - tail,
    shift = after.length - before.length;
  const out: FormatSpan[] = [];
  for (const s of spans) add(out, s.start, Math.min(head, s.end), s);
  // Typing inside a styled run keeps its formatting. A replacement covering mixed styles begins unformatted.
  const inherited = spans.find(
    (s) =>
      s.start <= head &&
      s.end >= removedEnd &&
      (s.start < head || removedEnd > head),
  );
  if (inherited) add(out, head, insertEnd, inherited);
  for (const s of spans)
    add(out, Math.max(s.start, removedEnd) + shift, s.end + shift, s);
  return out;
}
export function composeParts(body: string, spans: FormatSpan[]) {
  const parts: { text: string; style: Style }[] = [];
  let cursor = 0;
  for (const s of spans) {
    if (s.start > cursor)
      parts.push({ text: body.slice(cursor, s.start), style: {} });
    parts.push({ text: body.slice(s.start, s.end), style: s });
    cursor = s.end;
  }
  if (cursor < body.length) parts.push({ text: body.slice(cursor), style: {} });
  return parts;
}
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
export function composeHtml(body: string, spans?: FormatSpan[]) {
  if (!spans?.length) return;
  if (!mailFormat.safeParse(spans).success || !validFormat(body, spans))
    throw Error("Invalid formatting.");
  return (
    "<div>" +
    composeParts(body, spans)
      .map(({ text, style }) => {
        let html = escape(text).replace(/\r\n?|\n/g, "<br>");
        if (style.bold) html = "<strong>" + html + "</strong>";
        if (style.italic) html = "<em>" + html + "</em>";
        if (style.underline) html = "<u>" + html + "</u>";
        if (style.href)
          html =
            '<a href="' +
            escape(publicMailLink(style.href)!) +
            '">' +
            html +
            "</a>";
        return html;
      })
      .join("") +
    "</div>"
  );
}
export function editableDraft(
  body: string,
  nodes?: MailTextNode[],
): { body: string; format?: FormatSpan[] } {
  if (!nodes?.length) return { body };
  let text = "",
    lastBlock = false;
  const spans: FormatSpan[] = [];
  function append(s: string, style: Style) {
    add(spans, text.length, text.length + s.length, style);
    text += s;
    lastBlock = false;
  }
  function visit(parts: MailTextNode[], style: Style) {
    for (const node of parts) {
      if (typeof node === "string") {
        append(node, style);
        continue;
      }
      if (node.tag === "br") {
        append("\n", style);
        continue;
      }
      const next = { ...style };
      if (node.tag === "strong") next.bold = true;
      if (node.tag === "em") next.italic = true;
      if (node.tag === "u") next.underline = true;
      if (node.tag === "a" && publicMailLink(node.href)) next.href = node.href;
      visit(node.children, next);
      if (
        [
          "p",
          "div",
          "li",
          "tr",
          "blockquote",
          "pre",
          "h1",
          "h2",
          "h3",
          "h4",
        ].includes(node.tag) &&
        !lastBlock
      ) {
        text += "\n";
        lastBlock = true;
      }
    }
  }
  visit(nodes, {});
  if (lastBlock) text = text.slice(0, -1);
  if (!spans.length || spans.length > 150) return { body };
  return { body: text, format: spans };
}
