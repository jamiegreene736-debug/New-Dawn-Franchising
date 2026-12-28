import { selectAll, selectOne } from "css-select";
import type { AnyNode, Document, Element, ParentNode } from "domhandler";
import { nextElementSibling, removeElement, textContent } from "domutils";
import { parse } from "parse5";
import { adapter } from "parse5-htmlparser2-tree-adapter";

export type { AnyNode, Element } from "domhandler";

// Read-only HTML queries for untrusted mail and web pages, built on the same parser and
// selector engine cheerio uses. Cheerio 1.2 pins releases of both with known
// denial-of-service advisories and cannot run on the patched ones.

export function parseHtml(html: string): Document {
  return parse(html, { treeAdapter: adapter });
}

export function select(selector: string, root: ParentNode): Element[] {
  return selectAll<AnyNode, Element>(selector, root);
}

export function selectFirst(selector: string, root: ParentNode): Element | null {
  return selectOne<AnyNode, Element>(selector, root);
}

/** Text of a node and its descendants; empty when there is no node. */
export function textOf(node: AnyNode | null | undefined): string {
  return node ? textContent(node) : "";
}

export function nextElement(node: Element | null): Element | null {
  return node ? nextElementSibling(node) : null;
}

export function removeAll(selector: string, root: ParentNode): void {
  for (const element of select(selector, root)) removeElement(element);
}
