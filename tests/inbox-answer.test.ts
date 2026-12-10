import assert from "node:assert/strict";
import test from "node:test";
import { synthesize } from "../server/inbox-answer";
import {
  classify,
  learnVoice,
  personalizedFollowup,
} from "../server/inbox-ai-model";
import { waitingForReply } from "../server/inbox-auto-drafts";
import { answerInbox, rankMailEvidence } from "../server/inbox-answer-sources";
import type { MailMessage } from "../shared/staff-mailboxes";

test("evidence ranking promotes a strong older match beyond the first six and preserves order on ties", () => {
  const hits = Array.from({length: 22}, (_, i) => ({
    id: String(i), name: "Teammate", date: "", subject: "Conversation", preview: "Follow-up",
  }));
  hits[18].preview = "Orlando lease";
  hits[20].subject = "Orlando lease";
  const ranked = rankMailEvidence(hits, ["Orlando", "lease"]);
  assert.deepEqual(ranked.slice(0, 4).map(h => h.id), ["20", "18", "0", "1"]);
  assert.equal(hits[0].id, "0");
  assert.deepEqual(rankMailEvidence(hits, []), hits);
});

test("answers cite exact source text, discard claims with invented citations, and keep model-provided links out", async () => {
  const docs = [
    {
      kind: "Mail" as const,
      title: "Meeting",
      threadId: "mine",
      body: "Avery chose Thursday.",
    },
  ];
  const claims = await synthesize("When is the meeting?", docs, async () => ({
    claims: [
      {
        text: "Avery chose Thursday.",
        citations: [
          { index: 0, quote: "chose Thursday", url: "https://invented.test" },
        ],
      },
      {
        text: "Avery chose Friday.",
        citations: [{ index: 0, quote: "chose Friday" }],
      },
      { text: "Other claims.", citations: [{ index: 99, quote: "unknown" }] },
    ],
  }));
  assert.deepEqual(claims, [
    {
      text: "Avery chose Thursday.",
      sources: [
        {
          kind: "Mail",
          title: "Meeting",
          threadId: "mine",
          quote: "chose Thursday",
        },
      ],
    },
  ]);
  assert.deepEqual(
    await synthesize("empty", [], async () =>
      assert.fail("empty evidence must skip the provider"),
    ),
    [],
  );
});

test("search sends only staff-entered public terms to Brave, checks the configured endpoint, and cites a returned link", async (t) => {
  const old = {
    brave: process.env.BRAVE_SEARCH_API_KEY,
    anthropic: process.env.ANTHROPIC_API_KEY,
  };
  process.env.BRAVE_SEARCH_API_KEY = "fixture";
  process.env.ANTHROPIC_API_KEY = "fixture";
  t.after(() => {
    for (const [name, value] of [
      ["BRAVE_SEARCH_API_KEY", old.brave],
      ["ANTHROPIC_API_KEY", old.anthropic],
    ]) {
      if (value === undefined) delete process.env[name!];
      else process.env[name!] = value;
    }
  });
  let calls = 0;
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string | URL, options: RequestInit) => {
      calls++;
      const endpoint = new URL(url);
      if (endpoint.hostname === "api.search.brave.com") {
        assert.equal(endpoint.searchParams.get("q"), "conference dates");
        assert.equal(options.body, undefined);
        assert.equal(endpoint.href.includes("sensitive"), false);
        return Response.json({
          web: {
            results: [
              {
                url: "https://conference.example.test/date",
                title: "Agenda",
                description: "Opens July 1.",
              },
            ],
          },
        });
      }
      assert.equal(endpoint.hostname, "api.anthropic.com");
      const data = JSON.parse(
        JSON.parse(String(options.body)).messages[0].content,
      );
      assert.equal(data.question, "sensitive staff question");
      assert.equal(data.evidence.length, 1);
      return Response.json({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              claims: [
                {
                  text: "The conference opens July 1.",
                  citations: [{ index: 0, quote: "Opens July 1." }],
                },
              ],
            }),
          },
        ],
      });
    },
  );
  const input = {
    question: "sensitive staff question",
    owner: "staff",
    adminId: "staff",
    hits: [],
    canSearchTeam: false,
    options: {
      team: true,
      attachments: false,
      calendar: false,
      publicQuery: "conference dates",
    },
    criteria: {
      terms: [],
      source: null,
      status: null,
      leadType: null,
      folder: null,
      after: null,
      before: null,
    },
  };
  const result = await answerInbox(input);
  assert.equal(
    result.claims[0].sources[0].url,
    "https://conference.example.test/date",
  );
  assert.equal(calls, 2);
  delete process.env.BRAVE_SEARCH_API_KEY;
  const offline = await answerInbox(input);
  assert.deepEqual(offline.claims, []);
  assert.equal(calls, 2);
  assert.match(offline.notices.join(" "), /Public web search was unavailable/);
});

test("unanswered reminders require the staff member's latest outgoing message, valid age and an external recipient", async () => {
  const now = Date.parse("2030-01-20T00:00:00Z");
  const message = {
    from: "Staff <staff@example.test>",
    to: "prospect@example.test",
    date: "2030-01-15",
    body: "Would you like to meet?",
    subject: "Meeting",
  } as MailMessage;
  assert.equal(waitingForReply([message], "staff@example.test", now), true);
  for (const patch of [
    { to: "staff@example.test" },
    { isDraft: true },
    { trashed: true },
    { automated: true },
    { date: "2030-01-19" },
    { date: "2029-11-01" },
    { from: "prospect@example.test" },
  ]) {
    assert.equal(
      waitingForReply([{ ...message, ...patch }], "staff@example.test", now),
      false,
    );
  }
  assert.equal(
    await personalizedFollowup([message], "short", async () => ({
      text: null,
    })),
    null,
  );
  assert.equal(
    await learnVoice(
      ["Hello there.\nOn Thursday Fred wrote:\nPRIVATE QUOTE"],
      async (_system, payload) => {
        assert.deepEqual((payload as { samples: string[] }).samples, [
          "Hello there.",
        ]);
        return { style: "Use a greeting." };
      },
    ),
    "Use a greeting.",
  );
});

test("custom AI label assignments are limited to this staff member's configured labels", async () => {
  const item = {
    id: "1",
    name: "Avery",
    preview: "franchise agreement",
    subject: "Agreement",
    date: "2030-01-01",
  };
  const labels = [
    { name: "Contracts", description: "Messages discussing agreements" },
  ];
  const result = await classify(
    [item],
    async () => ({ labels: [{ index: 0, category: "Contracts" }] }),
    labels,
  );
  assert.equal(result[0].category, "Contracts");
  await assert.rejects(
    classify(
      [item],
      async () => ({ labels: [{ index: 0, category: "Other Staff Label" }] }),
      labels,
    ),
  );
});

test("connected Ask reads matched threads and selected bounded text attachments and calendar with the authorized account", async (t) => {
  const key = process.env.ANTHROPIC_API_KEY;
  process.env.ANTHROPIC_API_KEY = "fixture";
  t.after(() => {
    if (key === undefined) delete process.env.ANTHROPIC_API_KEY;
    else process.env.ANTHROPIC_API_KEY = key;
  });
  const downloaded: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const u = new URL(url);
    if (u.hostname === "api.anthropic.com") {
      const input = JSON.parse(
        JSON.parse(String(init.body)).messages[0].content,
      );
      assert.deepEqual(
        input.evidence.map((s: { kind: string }) => s.kind),
        ["Mail", "Attachment", "Calendar"],
      );
      assert.match(input.evidence[0].body, /Orlando terms/);
      assert.match(input.evidence[1].body, /deposit due Friday/);
      assert.match(input.evidence[2].body, /Contract review/);
      return Response.json({
        content: [
          {
            type: "text",
            text: JSON.stringify({
              claims: [
                {
                  text: "The deposit is due Friday.",
                  citations: [{ index: 1, quote: "deposit due Friday" }],
                },
              ],
            }),
          },
        ],
      });
    }
    assert.equal(
      new Headers(init.headers).get("Authorization"),
      "Bearer scoped-mailbox",
    );
    assert.ok(!init.method || init.method === "GET");
    if (u.hostname === "www.googleapis.com") {
      return Response.json({
        items: [
          {
            id: "cal",
            summary: "Contract review",
            start: { dateTime: "2026-07-01T12:00:00Z" },
            end: { dateTime: "2026-07-01T13:00:00Z" },
          },
        ],
      });
    }
    if (u.pathname.endsWith("/threads/thread-1"))
      return Response.json({
        messages: [
          {
            id: "msg-1",
            threadId: "thread-1",
            internalDate: "1782864000000",
            payload: {
              headers: [{ name: "Subject", value: "Orlando terms" }],
              parts: [
                {
                  mimeType: "text/plain",
                  body: {
                    data: Buffer.from(
                      "Review the attached Orlando terms",
                    ).toString("base64url"),
                  },
                },
                {
                  filename: "contract.txt",
                  body: { attachmentId: "text-1", size: 40 },
                },
                {
                  filename: "unsafe.exe",
                  body: { attachmentId: "binary", size: 24 },
                },
                {
                  filename: "large.csv",
                  body: { attachmentId: "large", size: 65536 },
                },
              ],
            },
          },
        ],
      });
    downloaded.push(u.pathname);
    assert.ok(u.pathname.endsWith("/messages/msg-1/attachments/text-1"));
    return Response.json({
      data: Buffer.from("Orlando deposit due Friday.").toString("base64url"),
    });
  });
  const result = await answerInbox({
    question: "When is the deposit due?",
    owner: "owner",
    adminId: "owner",
    access: {
      email: "staff@example.test",
      provider: "google",
      accessToken: "scoped-mailbox",
    },
    hits: [
      {
        subject: "Orlando",
        preview: "",
        name: "Staff",
        date: "2026-07-01",
        id: "thread-1",
      },
    ],
    criteria: {
      terms: ["Orlando"],
      after: "2026-07-01",
      before: "2026-07-10",
      source: null,
      folder: null,
      status: null,
      leadType: null,
    },
    canSearchTeam: false,
    options: {
      attachments: true,
      team: false,
      calendar: true,
      publicQuery: "",
    },
  });
  assert.equal(result.claims[0].sources[0].threadId, "thread-1");
  assert.equal(result.claims[0].sources[0].title, "contract.txt");
  assert.equal(downloaded.length, 1);
});
