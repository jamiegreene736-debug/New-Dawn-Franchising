import test from "node:test";
import assert from "node:assert/strict";
import {
  startPhoneChecks,
  phoneResult,
  pollPhoneChecks,
} from "../server/lead-phone-lookup";
import type { InboxEvent } from "../shared/lead-inbox";

async function findLeadPhones(...args: Parameters<typeof startPhoneChecks>) {
  const checks = await startPhoneChecks(...args);
  for (const check of checks) if (check.job) check.job.next = 0;
  return phoneResult(await pollPhoneChecks(args[0], checks, args[2]));
}

const lead = { name: "Avery Ellis", email: "avery@example.test", phone: "" };
const keys = {
  LEAD_WHITEPAGES_API_KEY: "fixture",
  APOLLO_API_KEY: "fixture",
  LEAD_PDL_API_KEY: "fixture",
  SEAMLESS_API_KEY: "fixture",
};
const mobile = "+14155550109";
const person = { name: lead.name, email: lead.email, id: "p1" };
const email = (body: string, outgoing = false) =>
  ({ body, source: "Email", outgoing, email: lead.email }) as InboxEvent;
test("mobile labels and direct numbers come only from the lead's own message", async () => {
  const result = await findLeadPhones(
    lead,
    [
      email(
        "My cell is 415-555-0109\nOn Monday, somebody wrote:\nCell: 415-555-0199",
      ),
      email("Cell: 415 555 0188", true),
      email(
        "Cell: 415 555 0177\nFrom: other@example.test\nMobile: 415-555-0166",
      ),
      email("Please call me at (212) 555-0103"),
    ],
    {},
  );
  assert.deepEqual(
    result.candidates.map((c) => [c.number, c.kind]),
    [
      [mobile, "Mobile"],
      ["+14155550177", "Mobile"],
      ["+12125550103", "Unknown type"],
    ],
  );
});
test("deduplicates all four services, binds asynchronous responses, omits company and DNC lines", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    const u = new URL(url);
    if (u.hostname === "api.whitepages.com")
      return Response.json({
        results: [
          {
            name: lead.name,
            emails: [{ email: lead.email }],
            phones: [{ number: "415 555 0109", type: "wireless" }],
          },
        ],
      });
    if (u.hostname === "api.peopledatalabs.com")
      return Response.json({
        likelihood: 9,
        data: {
          full_name: lead.name,
          work_email: lead.email,
          mobile_phone: mobile,
        },
      });
    if (u.pathname.endsWith("people/match")) {
      assert.equal(JSON.parse(String(init.body)).poll_only, true);
      return Response.json({
        person,
        request_id_str: "111",
        phone_enrichment: { status: "pending" },
      });
    }
    if (u.pathname.endsWith("webhook_result/111"))
      return Response.json({
        request_id: "111",
        payload: {
          people: [
            {
              id: "wrong",
              phone_numbers: [{ raw_number: "+14155550199", type: "mobile" }],
            },
            {
              id: "p1",
              phone_numbers: [
                { sanitized_number: mobile, type: "mobile" },
                { raw_number: "+14155550108", type: "work_hq" },
              ],
            },
          ],
        },
      });
    if (u.pathname.endsWith("research"))
      return Response.json({ requestIds: ["job"] });
    return Response.json({
      data: [
        {
          requestId: "job",
          status: "complete",
          contact: {
            ...person,
            contactPhone1: "4155550101",
            contactPhone1IsDnc: true,
            contactPhone2: mobile,
            contactPhone2DataType: "cell",
            companyPhone1: "4155550102",
          },
        },
      ],
    });
  });
  const result = await findLeadPhones(lead, [], keys);
  assert.deepEqual(result.candidates, [
    {
      number: mobile,
      kind: "Mobile",
      sources: ["Whitepages", "Apollo", "People Data Labs", "Seamless.AI"],
    },
  ]);
  assert.ok(!JSON.stringify(result).includes("fixture"));
});
test("rejects ambiguity, provider failure, wrong identity, and landlines", async (t) => {
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.includes("whitepages"))
      return Response.json({
        results: Array(2).fill({
          name: lead.name,
          emails: [{ email: lead.email }],
          phones: [{ number: mobile, type: "mobile" }],
        }),
      });
    if (url.includes("apollo"))
      return Response.json({
        person: {
          ...person,
          name: "Avery Wrong",
          phone_numbers: [{ raw_number: mobile, type: "mobile" }],
        },
      });
    if (url.includes("seamless"))
      return new Response("secret provider response", { status: 403 });
    return Response.json({
      likelihood: 4,
      data: {
        full_name: lead.name,
        work_email: lead.email,
        mobile_phone: mobile,
      },
    });
  });
  const result = await findLeadPhones(lead, [], keys);
  assert.deepEqual(result.candidates, []);
  assert.equal(
    result.checks.filter((x) => x.status === "Identity unclear").length,
    3,
  );
  assert.ok(!JSON.stringify(result).includes("secret"));
});
test("a conflicting landline classification vetoes a mobile result", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({
      person: {
        ...person,
        phone_numbers: [{ type: "landline", raw_number: mobile }],
      },
    }),
  );
  const result = await findLeadPhones(
    lead,
    [email("My mobile is 415-555-0109")],
    { APOLLO_API_KEY: "mock" },
  );
  assert.deepEqual(result.candidates, []);
});

test("Apollo preserves 64-bit IDs, honors retry intervals, and reads delayed mobile type codes", async (t) => {
  let polls = 0;
  const env = { APOLLO_API_KEY: "fixture" };
  const id = "-9007199254740999";
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("people/match"))
      return new Response(
        `{"request_id":${id},"person":${JSON.stringify(person)},"phone_enrichment":{"status":"pending"}}`,
      );
    assert.ok(url.endsWith("/webhook_result/" + id));
    polls++;
    if (polls <= 6)
      return Response.json(
        {
          error_details: {
            code: "WEBHOOK_RESULT.NOT_FOUND.RESULT_PENDING",
            suggestions: [{ retry_after_seconds: 7 }],
          },
        },
        { status: 404 },
      );
    return Response.json({
      request_id: id,
      people: [
        {
          id: person.id,
          phone_numbers: [
            {
              type_cd: "mobile",
              sanitized_number: mobile,
              dnc_status_cd: "not_found",
            },
            {
              type_cd: "mobile",
              sanitized_number: "+14155550101",
              dnc_status_cd: "found",
            },
            {
              type_cd: "mobile",
              sanitized_number: "+14155550102",
              status_cd: "invalid_number",
            },
          ],
        },
      ],
    });
  });
  let checks = await startPhoneChecks(lead, [], env);
  for (let i = 0; i < 7; i++) {
    assert.equal(phoneResult(checks).pending, true);
    assert.deepEqual(phoneResult(checks).candidates, []);
    checks[1].job!.next = 0;
    const now = Date.now();
    checks = await pollPhoneChecks(lead, checks, env);
    if (i < 6) assert.ok(checks[1].job!.next >= now + 7000);
  }
  assert.equal(polls, 7);
  assert.equal(phoneResult(checks).pending, false);
  assert.deepEqual(phoneResult(checks).candidates, [
    { number: mobile, kind: "Mobile", sources: ["Apollo"] },
  ]);
});

test("a final veto removes a local mobile and an unknown request stops polling", async (t) => {
  const env = { APOLLO_API_KEY: "fixture" };
  t.mock.method(globalThis, "fetch", async (url: string) =>
    url.endsWith("people/match")
      ? Response.json({
          person,
          request_id: "55",
          phone_enrichment: { status: "pending" },
        })
      : Response.json(
          {
            error_details: {
              code: "WEBHOOK_RESULT.NOT_FOUND.REQUEST_ID_UNKNOWN",
            },
          },
          { status: 404 },
        ),
  );
  const checks = await startPhoneChecks(
    lead,
    [email("Mobile: 415-555-0109")],
    env,
  );
  checks[1].job!.next = 0;
  const result = phoneResult(await pollPhoneChecks(lead, checks, env));
  assert.equal(result.pending, false);
  assert.equal(result.checks[1].status, "Result unavailable");
  assert.equal(result.candidates[0].number, mobile);
  assert.deepEqual(
    phoneResult([
      ...checks,
      { source: "Another service", phones: [{ value: mobile, blocked: true }] },
    ]).candidates,
    [],
  );
});

test("expired and malformed Apollo request IDs end as unavailable, never pending or no match", async (t) => {
  const env = { APOLLO_API_KEY: "fixture" };
  for (const status of [400, 410]) {
    const fetch = t.mock.method(
      globalThis,
      "fetch",
      async () => new Response("", { status }),
    );
    const checks = await pollPhoneChecks(
      lead,
      [
        {
          source: "Apollo",
          job: { source: "Apollo", id: "123", personId: "p1", next: 0 },
        },
      ],
      env,
    );
    assert.equal(phoneResult(checks).pending, false);
    assert.equal(checks[0].status, "Result unavailable");
    fetch.mock.restore();
  }
});
