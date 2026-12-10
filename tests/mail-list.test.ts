import assert from "node:assert/strict";
import { test } from "node:test";
import { mailingListAction } from "../shared/mail-list";

test("list management offers a web page or a reviewable email to a single address", () => {
  assert.deepEqual(mailingListAction("<mailto:list@example.test?subject=Stop&body=Please+remove+me&cc=stranger@example.test>"),
    { kind:"email", address:"list@example.test", subject:"Stop", body:"Please remove me" });
  assert.deepEqual(mailingListAction("<mailto:list@example.test>, <https://list.example.test/prefs?t=123>"),
    { kind:"website", host:"list.example.test", href:"https://list.example.test/prefs?t=123" });
  for (const raw of ["<javascript:alert(1)>","<https://user:pass@list.example.test/>","<mailto:list@example.test?subject=Stop%0ABcc%3A%20outsider>", "<mailto:list@example.test,second@example.test>"]) {
    assert.equal(mailingListAction(raw), undefined);
  }
});
