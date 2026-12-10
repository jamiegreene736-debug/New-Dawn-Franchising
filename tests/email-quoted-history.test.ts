import test from "node:test";
import assert from "node:assert/strict";
import { splitEmailHistory } from "../client/src/lib/email-quoted-history";

test("recognizes nested Instantly, Gmail and Outlook reply history", () => {
  for (const history of [
    "On Wednesday, Dec 9, 2026 at 11:44 am a@example.test wrote:\nPrevious reply\n\nOn Tue, B wrote:\nOriginal",
    "On Wed, Dec 9, A <a@example.test>\nwrote:\n\n> Earlier message",
    "-----Original Message-----\nFrom: Example\nSent: Thursday\nEarlier message",
    "From: Example\nSent: Thursday\nTo: Staff\nSubject: A question\nEarlier message",
    "________________________________\nFrom: Example <a@example.test>\nDate: Thu, Dec 3\nTo: Staff\nSubject: Re: Details\n\nEarlier reply\n\nOn Tuesday, Staff wrote:\n> Original",
    "> First line\n>\n> Next line",
  ]) {
    assert.deepEqual(splitEmailHistory("New reply\n\r\r" + history), { current: "New reply", quoted: history });
  }
});

test("keeps standalone, forwarded, bottom-posted and inline responses readable", () => {
  for (const body of [
    "Please send details.\n\nBest,\nAvery",
    "----- Forwarded message -----\nFrom: Avery\nSubject: Introduction\nPlease connect.",
    "On Wednesday, Avery wrote:\n> Question one\nMy answer\n> Question two\nAnother answer",
    "> Question\n\nMy answer",
    "On Wednesday, Avery wrote:\n> Only surviving copy",
  ]) assert.deepEqual(splitEmailHistory(body), { current: body, quoted: "" });
});
