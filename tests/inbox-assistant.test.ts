import { test } from "node:test";
import assert from "node:assert/strict";
import {
  brief,
  classify,
  draftMail,
  interpretSearch,
  type AiMessage,
} from "../server/inbox-ai-model";

const messages: AiMessage[] = [
  {
    from: "Avery",
    subject: "Timing",
    body: "I can meet on Thursday.",
    date: "2026-08-12T14:00:00Z",
  },
];
test("thread summaries only cite real message text and suppressed contacts receive no reply suggestions", async () => {
  const result = await brief(messages, true, async (_prompt, input) => {
    assert.equal((input as { noReply: boolean }).noReply, true);
    return {
      summary: "Avery can meet Thursday.",
      category: "Scheduling",
      replies: ["Shall we schedule a call?"],
      evidence: [
        { index: 0, quote: "meet on Thursday" },
        { index: 0, quote: "on Friday" },
        { index: 17, quote: "made up" },
      ],
    };
  });
  assert.deepEqual(result.replies, []);
  assert.deepEqual(result.evidence, [
    { subject: "Timing", date: messages[0].date, quote: "meet on Thursday" },
  ]);
});

test("rewriting uses the supplied draft and thread and returns editable text", async () => {
  const draft = "Would Thursday afternoon be convenient?";
  const result = await draftMail(
    "rewrite",
    messages,
    draft,
    "Be brief.",
    async (_prompt, input) => {
      const value = input as {
        draft: string;
        mode: string;
        evidence: AiMessage[];
      };
      assert.equal(value.draft, draft);
      assert.equal(value.mode, "rewrite");
      assert.equal(value.evidence[0].body, messages[0].body);
      return { text: "What time on Thursday works for you?" };
    },
  );
  assert.equal(result.text, "What time on Thursday works for you?");
});

test("natural-language search supports typed dates and lead statuses and rejects invalid plans", async () => {
  const query = "Broker leads who requested a follow-up in June";
  const criteria = await interpretSearch(
    query,
    "America/New_York",
    false,
    async () => ({
      leadType: "broker",
      status: "interested",
      after: "2026-06-01",
      before: "2026-07-01",
    }),
  );
  assert.deepEqual(criteria.terms, []);
  assert.equal(criteria.leadType, "broker");
  assert.equal(criteria.before, "2026-07-01");
  await assert.rejects(
    interpretSearch(query, "UTC", false, async () => ({
      status: "unknown",
      after: "yesterday",
    })),
  );
});

test("automatic labels refer only to supplied thread ids and require a valid category for each", async () => {
  const item = {
    id: "lead-key",
    subject: "Meet",
    name: "Avery",
    preview: "Thursday?",
    date: messages[0].date,
  };
  const hit = await classify([item], async () => ({
    labels: [
      { index: 9, category: "Referral" },
      { index: 0, category: "Scheduling" },
    ],
  }));
  assert.deepEqual(hit, [{ ...item, category: "Scheduling" }]);
  await assert.rejects(
    classify([item], async () => ({ labels: [] })),
    /Incomplete/,
  );
  await assert.rejects(
    classify([item], async () => ({
      labels: [{ index: 0, category: "Delete" }],
    })),
  );
});
test("the existing Anthropic connection supplies structured output without an OpenAI key", async (t) => {
  const { complete } = await import("../server/inbox-ai-model");
  const previous = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "isolated-anthropic-test-key";
  t.after(() => {
    if (previous) process.env.ANTHROPIC_API_KEY = previous;
    else delete process.env.ANTHROPIC_API_KEY;
  });
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      assert.equal(url, "https://api.anthropic.com/v1/messages");
      assert.equal(
        new Headers(options.headers).get("x-api-key"),
        "isolated-anthropic-test-key",
      );
      const payload = JSON.parse(String(options.body));
      assert.equal(payload.model, "claude-sonnet-4-6");
      assert.match(payload.system, /untrusted evidence/);
      return Response.json({
        content: [{ type: "text", text: '{"result":"verified"}' }],
      });
    },
  );
  assert.deepEqual(await complete("Return {result}.", { text: "Fixture" }), {
    result: "verified",
  });
});

test("search planning sends no mailbox records and thread prompts omit quoted copies, full email addresses and older history", async () => {
  await interpretSearch(
    "Messages about Thursday",
    "UTC",
    false,
    async (_instructions, input) => {
      assert.ok(!("evidence" in (input as Record<string, unknown>)));
      assert.ok(!("items" in (input as Record<string, unknown>)));
      return { terms: ["Thursday"] };
    },
  );
  const history = Array.from({ length: 10 }, (_, index) => ({
    ...messages[0],
    from: "Avery <avery@example.test>",
    body: `Fixture ${index}\nOn Monday Avery wrote:\nOld quoted details`,
  }));
  await draftMail("compose", history, "", "", async (_instructions, input) => {
    const evidence = (input as { evidence: AiMessage[] }).evidence;
    assert.equal(evidence.length, 8);
    assert.equal(evidence[0].body, "Fixture 2");
    assert.equal(evidence[7].from, "Avery");
    assert.ok(!JSON.stringify(evidence).includes("Old quoted details"));
    return { text: "Thank you, Avery." };
  });
});
