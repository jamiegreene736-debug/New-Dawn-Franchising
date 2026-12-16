import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SentEmailBody } from "../client/src/pages/sent-email-body";
import { buildEmailSignature } from "../server/email-service";
import { htmlToPlainText } from "../server/unsubscribe-service";

const site = "https://www.newdawnfranchising.com";
const signature = buildEmailSignature("dylan@newdawnfranchising.com", site);
const render = (text: string) => renderToStaticMarkup(createElement(SentEmailBody, { text }));

test("displays the existing generated plain-text alternative as a compact email", () => {
  const body = htmlToPlainText(
    '<h2>Thank you, Alex!</h2>\n    <p>Next steps</p>\n    <ul><li>One</li>\n    <li>Two</li></ul>\n    ' +
    '<a href="' + site + '">Explore the Opportunity →</a>\n' + signature +
    '<p>New Dawn Franchising LLC &middot; 2601 N Zaragoza Rd, El Paso, TX 79938<br/>\n' +
    'Don\'t want these emails? <a href="' + site + '/api/unsubscribe">Unsubscribe</a> and we won\'t email you again.</p>'
  ) + "\n\n—\nNot interested? Unsubscribe: " + site + "/api/unsubscribe?e=sample&t=example";
  const markup = render(body.replace(/\n/g, "\r\n"));
  assert.match(markup, /Thank you, Alex!/);
  assert.match(markup, /• One\n• Two/);
  assert.match(markup, /<strong>Dylan Delaney<\/strong>/);
  assert.match(markup, /mailto:dylan@newdawnfranchising.com/);
  assert.match(markup, /tel:\+13465979994/);
  assert.match(markup, /2601 N Zaragoza/);
  assert.equal(markup.match(/Unsubscribe/g)?.length, 1);
  for (const link of ["Explore the Opportunity →", "Book a Call", "WhatsApp", "LinkedIn", "Our Website"])
    assert.ok(markup.includes(">" + link + "</a>"));
  assert.doesNotMatch(markup, /api\/unsubscribe|<img|\n +|\(https:/);
});

test("leaves regular email, indentation and unrecognized text intact", () => {
  const body = "A note\n    indented\n\n\nDylan Delaney\n\nBook a Call (https://calendly.com)";
  assert.equal(render(body), body);
  const extra = "P.S. Call tomorrow.";
  assert.ok(render(htmlToPlainText(signature) + "\n\n" + extra).includes(extra));
});

test("never interprets arbitrary markup or disguises untrusted links as template buttons", () => {
  const text = '<img src="bad">\nExplore the Opportunity → (https://newdawnfranchising.com.example.org)\n' +
    "Our Website (https://www.newdawnfranchising.com/api/track/click/123)\nBook a Call (https://[)\n";
  const markup = render(text + htmlToPlainText(signature));
  assert.doesNotMatch(markup, /<img|href="[^"]*(?:example\.org|track\/click)/);
  assert.match(markup, /&lt;img/);
  assert.match(markup, /example\.org/);
});
