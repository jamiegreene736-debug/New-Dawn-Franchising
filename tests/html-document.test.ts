import assert from "node:assert/strict";
import { test } from "node:test";
import { simpleParser } from "mailparser";
import { fetchFirmHook } from "../server/firm-hook";
import { readFormattedMail } from "../server/staff-mailboxes/formatted-body";
import { extractEmailsFromPage, scrapeUrl } from "../server/website-scraper";

const HEADINGS = `<div><h2>John Smith</h2><p>Managing Partner</p> <p>john@firm.test</p></div>`;
const PAGE = `<!doctype html><html><head>
<meta name="description" content="E-2 investor visa counsel for international owners and their families.">
<script type="application/ld+json">{"@type":"Person","name":"Ana Ruiz","jobTitle":"Managing Partner","email":"mailto:ana@firm.test"}</script>
</head><body>${HEADINGS}
<div itemscope itemtype="http://schema.org/Person"><span itemprop="name">Lee Park</span><b itemprop="jobTitle">Attorney</b></div>
</body></html>`;

function servePage(t: { after(fn: () => void): void }, html: string) {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response(html, { status: 200 });
  t.after(() => { globalThis.fetch = original; });
}

test("website pages still yield people, addresses and an opening hook", async (t) => {
  servePage(t, PAGE);
  const names = async () => (await scrapeUrl("https://firm.test")).map((person) => person.fullName);
  assert.deepEqual(await names(), ["Ana Ruiz", "Lee Park"]);
  assert.ok(extractEmailsFromPage(PAGE).includes("john@firm.test"));
  assert.match((await fetchFirmHook("firm.test")) ?? "", /^E-2 investor visa counsel/);
  servePage(t, HEADINGS);
  assert.deepEqual(await names(), ["John Smith"]);
});

test("deeply nested pages and mail are read without exhausting the stack", () => {
  const html = "<div>".repeat(20000) + "deep@firm.test";
  assert.deepEqual(extractEmailsFromPage(html), ["deep@firm.test"]);
  assert.doesNotThrow(() => readFormattedMail(html));
});

test("an HTML-only email yields plain text and safe formatted nodes", async () => {
  const mail = await simpleParser(
    'Subject: Hi\r\nContent-Type: text/html; charset=utf-8\r\n\r\n<p>Hello <b>Dylan</b></p><script>steal()</script><a href="javascript:x()">bad</a> <a href="https://ok.test/">good</a>',
  );
  assert.match(mail.text ?? "", /Hello Dylan/);
  const formatted = readFormattedMail(mail.html || "");
  assert.match(formatted.text, /Hello Dylan/);
  const json = JSON.stringify(formatted.nodes);
  assert.doesNotMatch(json, /steal|javascript:/);
  assert.match(json, /https:\/\/ok\.test/);
});
