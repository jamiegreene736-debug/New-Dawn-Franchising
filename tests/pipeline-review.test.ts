import { test } from "node:test";
import assert from "node:assert/strict";
import { auditInstantly } from "../server/lead-inbox-instantly";
import { meetingNotice } from "../server/pipeline-scans";
import { reviewPipeline, type ReviewFacts } from "../server/pipeline-review";
import type { Deal } from "../shared/lead-pipeline";

const now = Date.parse("2026-12-17T18:00:00Z");
const ago = (h: number) => new Date(now - h * 3600000).toISOString();
const email = "lead@brokers.test";
const key = "email:" + email;
function deal(fields: Partial<Deal> = {}): Deal {
  return {
    key,
    email,
    name: "Lead",
    phone: "",
    company: "",
    country: "",
    at: ago(96),
    firstAt: ago(150),
    stage: "interested",
    automatic: "interested",
    manual: false,
    reason: "Requested a call",
    ...fields,
  };
}
function facts(fields: Partial<ReviewFacts> = {}): ReviewFacts {
  return { key, email, statuses: [], signal: null, booking: false, ...fields };
}
const received = {
  organization_id: "org",
  ue_type: 2,
  eaccount: "staff@usenewdawn.com",
  id: "1",
  lead: email,
  timestamp_email: ago(100),
  from_address_email: email,
  ai_interest_value: 1,
  body: {
    text: "Let's schedule a conversation about a potential referral agreement.",
  },
};

test("positive replies are matched by event ID and author across every page, even after withdrawal", async () => {
  const audit = await auditInstantly("org", async (params) =>
    params.has("starting_after")
      ? {
          items: [
            received,
            {
              ...received,
              id: "3",
              from_address_email: "staff@newdawnfranchising.com",
              to_address_email_list: email,
            },
            { ...received, id: "4", is_auto_reply: 1 },
            {
              ...received,
              id: "5",
              ai_interest_value: -1,
              i_status: 1,
              body: { text: "Respectfully, I am out." },
            },
          ],
        }
      : {
          items: [{ ...received, id: "2" }, received],
          next_starting_after: "next",
        },
  );
  assert.equal(audit.scanned, 5);
  assert.equal(audit.excluded, 2);
  assert.equal(audit.replies.length, 2);
  const d = deal({
    stage: "closed",
    automatic: "closed",
    reason: "Lead declined",
  });
  const report = reviewPipeline(
    [d],
    [
      facts({
        instantIds: ["inst:1"],
        signal: "declined",
        inboundAt: ago(23),
        inboundText:
          "Apparently another no-show today.\n\nRespectfully, I am out.",
      }),
    ],
    [
      {
        kind: "instant",
        checked_at: new Date(now),
        failed: false,
        payload: audit,
      },
    ],
    now,
  );
  assert.equal(report.matched, 1);
  assert.equal(report.missing[0].id, "inst:2");
  assert.equal(report.history, 1);
  assert.equal(d.stage, "closed");
  assert.equal(d.reviewOnly, true);
  assert.deepEqual(d.risks, ["Missed meeting reported"]);
  assert.equal(d.riskContext?.missedInMessage, true);
  assert.equal(d.riskContext?.inboundAt, ago(23));
  assert.equal(d.previousMessage?.id, "inst:1");
  assert.equal(
    reviewPipeline(
      [deal()],
      [facts({ instantIds: ["inst:1"] })],
      [
        {
          kind: "instant",
          failed: false,
          payload: {
            replies: [{ ...audit.replies[1], email: "other@example.test" }],
          },
        },
      ],
      now,
    ).matched,
    0,
  );
  await assert.rejects(
    auditInstantly("org", async () => ({
      items: [],
      next_starting_after: "repeat",
    })),
    /Repeated/,
  );
});

test("meeting headers are review evidence only, and ambiguous domains remain unlinked", () => {
  const raw = {
    envelope: {
      from: [{ address: "info@wf.brokers.test" }],
      subject: "Missed Scheduled Meeting | Next Steps?",
    },
    internalDate: new Date(now),
  };
  const notice = meetingNotice(raw as any, true)!;
  assert.equal(notice.kind, "Missed meeting");
  assert.equal(
    meetingNotice(
      {
        ...raw,
        envelope: { ...raw.envelope, subject: "Monthly newsletter" },
      } as any,
      true,
    ),
    undefined,
  );
  assert.equal(
    meetingNotice(
      {
        ...raw,
        envelope: { ...raw.envelope, subject: "Session" },
        bodyStructure: {
          type: "multipart/mixed",
          childNodes: [{ type: "text/calendar" }],
        },
      } as any,
      false,
    )?.kind,
    "Calendar invitation",
  );
  const scans = [
    {
      kind: "mail",
      failed: false,
      checked_at: new Date(now),
      payload: { notices: { a: notice } },
    },
  ];
  const d = deal();
  const f = facts({ inboundAt: ago(2) });
  assert.equal(reviewPipeline([d], [f], scans, now).unmatched.length, 0);
  assert.equal(d.meetings?.[0].possible, true);
  assert.equal(d.riskContext?.missedInMessage, false);
  assert.equal(d.stage, "interested");
  assert.ok(d.risks?.includes("Meeting mail in Spam"));
  const second = "other@brokers.test";
  assert.equal(
    reviewPipeline(
      [deal(), deal({ email: second, key: "email:" + second })],
      [f, { ...f, email: second, key: "email:" + second }],
      scans,
      now,
    ).unmatched.length,
    1,
  );
});

test("time thresholds, reminders and suppression only surface appropriate review tasks", () => {
  function risks(
    hours: number,
    extra: Partial<ReviewFacts> = {},
    changes: Partial<Deal> = {},
  ) {
    const d = deal({
      lastContact: {
        id: "a",
        at: ago(hours),
        outgoing: true,
        channel: "Email",
        preview: "Reply",
      },
      ...changes,
    });
    reviewPipeline([d], [facts(extra)], [], now);
    return d.risks;
  }
  assert.equal(risks(71), undefined);
  assert.match(risks(72)![0], /72h/);
  assert.equal(risks(100, { booking: true }), undefined);
  assert.equal(risks(100, { reminder: ago(-1) }), undefined);
  assert.match(risks(60, { reminder: ago(1) })![0], /reminder overdue/);
  assert.equal(risks(5, { inboundAt: ago(30) }), undefined);
  assert.match(risks(30, { inboundAt: ago(24) })![0], /Unanswered/);
  assert.equal(
    risks(30, { inboundAt: ago(24) }, { suppressed: true }),
    undefined,
  );
  assert.equal(
    risks(30, { inboundText: "Ok\nOn Monday wrote:\nno-show" }),
    undefined,
  );
  const closed = deal({
    stage: "not_interested",
    automatic: "new",
    manual: true,
  });
  assert.equal(
    reviewPipeline([closed], [facts({ manualInterest: true })], [], now)
      .history,
    1,
  );
  assert.equal(closed.risks, undefined);
});

test("test chats and departure notices do not bury a genuine FDD inquiry", () => {
  function flagged(inboundText: string, pastInterest?: string) {
    const d = deal({
      stage: "responded",
      automatic: "responded",
      lastContact: {
        id: "1",
        preview: inboundText,
        at: ago(30),
        channel: "Email",
        outgoing: false,
      },
    });
    reviewPipeline(
      [d],
      [facts({ inboundText, inboundAt: ago(30), pastInterest })],
      [],
      now,
    );
    return d.risks;
  }
  assert.equal(flagged("[Chat Widget] Testing."), undefined);
  assert.equal(
    flagged(
      "Thank you for your message. Please note that I am no longer working with this organization.",
    ),
    undefined,
  );
  assert.match(
    flagged("Testing. Can I have more information?")![0],
    /Unanswered/,
  );
  assert.match(
    flagged(
      "I am no longer with this firm but am interested in your franchise.",
    )![0],
    /Unanswered/,
  );
  assert.deepEqual(
    flagged(
      "I gave up on the idea, but if you could send me the FDD, I will take a look.",
      "Requested details",
    ),
    ["Unanswered for 24h+", "Earlier interest outside Interested"],
  );
});

test("the Instantly card uses the latest matched reply and preserves the original interest", () => {
  const d = deal();
  const previous = {id:"mail:first",source:"Email",receivedAt:ago(72),preview:"Original interest"};
  const reply = {id:"inst:latest",email,receivedAt:ago(12),preview:"Matched Instantly reply"};
  reviewPipeline([d], [facts({previousMessage:previous, instantIds:[reply.id,"inst:older"]})], [
    {kind:"instant",failed:false,payload:{replies:[
      reply, {...reply,id:"inst:older",receivedAt:ago(24)}, {...reply,id:"inst:unknown",receivedAt:ago(1)},
    ]}},
  ], now);
  assert.equal(d.auditedReplies,2);
  assert.equal(d.auditedMessage?.id,reply.id);
  assert.equal(d.previousMessage?.id,previous.id);
});
