import assert from "node:assert/strict";
import { test } from "node:test";
import { partnerSteps, partnerTemplate, type PartnerTrack } from "../shared/partner-templates";

function messages(track: PartnerTrack) {
  return partnerSteps.map((_, index) => partnerTemplate(track, index, "Sofía Cruz", "Dylan"));
}

test("each audience has four distinct editable emails with suggested gaps of 0, 3, 4 and 7 days", () => {
  assert.deepEqual(partnerSteps.map(step => step.delayDays), [0, 3, 4, 7]);
  const drafts = [...messages("attorney"), ...messages("consultant")];
  assert.equal(new Set(drafts.map(draft => draft.subject)).size, 8);
  for (const { subject, body } of drafts) {
    assert.match(body, /^Hi Sofía,\n\n/);
    assert.match(body, /\n\nDylan\nNew Dawn Franchising\n\nFranchise advertisement$/);
    assert.doesNotMatch(subject + body, /{{|}}|\$|guaranteed|passive income/i);
  }
  drafts[0].body = "My edits";
  assert.notEqual(messages("attorney")[0].body, drafts[0].body);
});

test("commission terms are confined to consultant franchise referrals", () => {
  for (const { subject, body } of messages("attorney")) {
    assert.doesNotMatch(subject + body, /commission|referral fee|compensation/i);
  }
  const consultant = messages("consultant");
  assert.match(consultant[0].body, /commission on eligible referrals for those two franchises/);
  assert.match(consultant[3].body, /commission/);
  assert.doesNotMatch(consultant[2].body, /commission|referral fee/i);
});

test("both tracks distinguish owner duties from daily support and present EB-5 hiring as proposed", () => {
  for (const track of ["attorney", "consultant"] as const) {
    const [intro, owners, plan] = messages(track);
    assert.match(intro.body, /E-2.*pool.*property management.*EB-5/s);
    assert.match(owners.body, /pool license/);
    assert.match(owners.body, /owner directs the business/);
    assert.match(plan.subject, /EB-5/);
    assert.match(plan.body, /El Paso/);
    assert.match(plan.body, /plan calls for 10 full-time W-2 positions/);
  }
});

test("blank, organization and untrusted names get a neutral greeting without inventing a sender", () => {
  for (const name of ["", "Example Immigration LLC", "contact@example.test", "<script>"]) {
    const { body } = partnerTemplate("attorney", 0, name, "");
    assert.match(body, /^Hi there,\n\n/);
    assert.doesNotMatch(body, /Dylan|script|@/);
    assert.match(body, /\n\nNew Dawn Franchising\n/);
  }
  assert.throws(() => partnerTemplate("consultant", 4, "", ""), RangeError);
});
