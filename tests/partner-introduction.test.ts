import assert from "node:assert/strict";
import { test } from "node:test";
import type { InboxEvent } from "../shared/lead-inbox";
import type { Deal } from "../shared/lead-pipeline";
import type { PartnerPlan } from "../shared/partner-outreach";
import type { Completion } from "../server/inbox-ai-model";
import { pool } from "../server/db";
import { invalidatePipeline, pipelineSQL } from "../server/lead-pipeline";
import { draftIntroduction } from "../server/partner-introduction";
import { changePartnerPlan } from "../server/partner-outreach";

const deal = { key: "email:sam@example.test", email: "sam@example.test", name: "Sam Rivera" } as Deal;
const mail = (at: string, body: string, extra: Partial<InboxEvent> = {}) =>
  ({ id: "inst:" + at, source: "Cold email", at, subject: "Franchise options", body, outgoing: false, ...extra }) as InboxEvent;
const asked = mail("2026-12-20T15:00:00Z", "Hi Dylan,\n\nHow involved is the owner in property management?\n\nOn Dec 18 Dylan wrote:\n> Quoted pitch");
const reply = { subject: "Re: The owner's role in property management", body: "Hi Sam,\n\nThe owner approves budgets and key decisions.\n\nWould an outline help?" };
const compose = (events: InboxEvent[], output: unknown = reply, track: "attorney" | "consultant" = "consultant", seen?: (data: any, prompt: string) => void) => {
  const run: Completion = async (prompt, data) => (seen?.(data, prompt), output);
  return draftIntroduction(deal, track, run, async () => events);
};

test("the introduction answers the latest personal email and keeps the required wrapper", async () => {
  let data: any;
  const draft = await compose(
    [
      mail("2026-12-22T15:00:00Z", "I am out of the office until Monday."),
      asked,
      mail("2026-12-18T15:00:00Z", "Our first note", { outgoing: true }),
      mail("2026-12-21T15:00:00Z", "Voicemail transcript", { source: "Phone call" }),
    ],
    reply, "consultant", (value) => (data = value),
  );
  assert.deepEqual(data.evidence.map((m: any) => [m.from, m.body]), [
    ["New Dawn", "Our first note"],
    ["Sam Rivera", "Hi Dylan,\n\nHow involved is the owner in property management?"],
  ]);
  assert.equal(data.approvedFacts.length, 4);
  assert.doesNotMatch(JSON.stringify(data), /example\.test/);
  assert.equal(draft.subject, "The owner's role in property management");
  assert.equal(draft.text, "Hi Sam,\n\nThe owner approves budgets and key decisions.\n\nWould an outline help?\n\nDylan\nNew Dawn Franchising\n\nFranchise advertisement");
  assert.equal(draft.ai?.at, "2026-12-20T15:00:00.000Z");
  assert.match(draft.ai!.excerpt, /How involved/);
  assert.doesNotMatch(draft.ai!.excerpt, /Quoted pitch/);
});

test("no AI request is made without a personal email or after a decline", async () => {
  const never = () => assert.fail("AI should not run");
  await assert.rejects(compose([], reply, "consultant", never), /no personal email/);
  await assert.rejects(compose([mail("2026-12-20T15:00:00Z", "Automatic reply: away")], reply, "consultant", never), /no personal email/);
  await assert.rejects(compose([asked, mail("2026-12-21T15:00:00Z", "Not interested, thanks.")], reply, "consultant", never), /decline/);
});

test("unsupported claims, attorney compensation and provider failures never become a draft", async () => {
  for (const body of ["It costs $50,000.", "Owners earn 5% more.", "See https://example.test", "Your visa is guaranteed."])
    await assert.rejects(compose([mail("2026-12-20T15:00:00Z", "We have $500,000 and 15% set aside.")], { subject: "Role", body }), /can’t support/);
  const budget = [mail("2026-12-20T15:00:00Z", "My client has $200,000 to invest.")];
  assert.match((await compose(budget, { subject: "Budget", body: "Thanks for sharing the $200,000 budget." })).text, /\$200,000/);
  const paid = { subject: "Terms", body: "Eligible referrals earn a commission." };
  assert.match((await compose([asked], paid)).text, /commission/);
  await assert.rejects(compose([asked], paid, "attorney"), /can’t support/);
  await assert.rejects(compose([asked], { body: "" }), /isn’t available/);
  await assert.rejects(draftIntroduction(deal, "consultant", async () => { throw new Error("down"); }, async () => [asked]), /isn’t available/);
  let prompts: string[] = [];
  for (const track of ["attorney", "consultant"] as const) await compose([asked], reply, track, (_data, prompt) => prompts.push(prompt));
  assert.match(prompts[0], /Never mention commissions/);
  assert.doesNotMatch(prompts[1], /Never mention commissions/);
});

test("AI drafting saves step 1 for review, joins duplicate requests and never sends", async (t) => {
  const lead = { ...deal, phone: "", company: "", country: "", contacts: [], statuses: [], anchor: "web:9", blocked: false, signal: null, inboundAt: null as string | null };
  let plan: PartnerPlan | undefined;
  invalidatePipeline();
  t.after(invalidatePipeline);
  t.mock.method(pool, "query", async (sql: string, args: unknown[] = []) => {
    if (sql === pipelineSQL) return { rows: [lead] };
    if (sql.startsWith("SELECT lead_key, plan")) return { rows: [{ plan }] };
    if (/^(INSERT INTO|UPDATE) lead_partner_outreach/.test(sql)) {
      if (plan?.revision !== (args[2] ?? undefined)) return { rowCount: 0 };
      plan = args[1] as PartnerPlan;
      return { rowCount: 1 };
    }
    return { rows: [] };
  });
  let written = 0;
  const ai = { at: "2026-12-20T15:00:00.000Z", excerpt: "How involved?" };
  const act = (input: object) =>
    changePartnerPlan({ email: deal.email, key: deal.key, revision: plan?.revision ?? null, ...input }, "staff",
      async () => assert.fail("Drafting must not send"),
      async () => { written++; await new Promise((r) => setTimeout(r, 10)); return { subject: "Role", text: "Reply", ai }; });
  await act({ action: "start", track: "consultant" });
  const [first, second] = await Promise.all([act({ action: "draft" }), act({ action: "draft" })]);
  assert.equal(written, 1);
  assert.equal(first.revision, second.revision);
  assert.deepEqual(plan!.draft, { subject: "Role", text: "Reply", ai });
  assert.equal(plan!.history.length, 0);

  // A new message makes an unedited AI reply stale. Staff edits are kept.
  const newMessage = () => { lead.inboundAt = new Date(Date.parse(plan!.reviewedAt) + 1).toISOString(); invalidatePipeline(); };
  newMessage();
  await assert.rejects(act({ action: "draft" }), /changed/);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await act({ action: "resume" })).draft, undefined);
  await act({ action: "draft" });
  const saved = await act({ action: "save", subject: "Mine", text: "Edited" });
  assert.equal(saved.draft?.ai, undefined);
  await new Promise((r) => setTimeout(r, 5));
  newMessage();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal((await act({ action: "resume" })).draft?.text, "Edited");
  await act({ action: "skip" });
  await assert.rejects(act({ action: "draft" }), /changed/);
  assert.equal(written, 2);
});
