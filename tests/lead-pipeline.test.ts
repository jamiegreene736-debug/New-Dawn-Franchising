import { test } from "node:test";
import assert from "node:assert/strict";
import { usableName } from "../server/pipeline-contacts";
import { inferStage, type Evidence } from "../server/lead-pipeline";

const empty: Evidence = {
  statuses: [],
  signal: null,
  blocked: false,
  sent: false,
  booking: false,
  fdd: false,
  receipt: false,
  agreement: false,
  signed: false,
};
const stage = (facts: Partial<Evidence>) =>
  inferStage({ ...empty, ...facts })[0];

test("contact, inbound reply and interest are distinct from a booking", () => {
  assert.equal(stage({}), "new");
  assert.equal(stage({ sent: true }), "contacted");
  assert.equal(stage({ sent: true, signal: "reply_received" }), "responded");
  assert.equal(stage({ signal: "call_requested" }), "interested");
  assert.equal(
    stage({ signal: "information_requested", booking: true }),
    "call_scheduled",
  );
});
test("routine conversation cannot undo a documented milestone", () => {
  assert.equal(
    stage({ signal: "reply_received", booking: true, fdd: true }),
    "fdd_sent",
  );
  assert.equal(stage({ fdd: true, receipt: true }), "fdd_signed");
  assert.equal(stage({ receipt: true, agreement: true }), "agreement_sent");
  assert.equal(stage({ agreement: true, signed: true }), "agreement_signed");
  assert.equal(
    stage({ signed: true, statuses: ["wire_received"] }),
    "wire_received",
  );
  assert.equal(stage({ signed: true, statuses: ["active"] }), "active_partner");
});
test("declines and suppression take precedence over outreach", () => {
  assert.equal(stage({ signal: "declined", sent: true }), "closed");
  assert.equal(stage({ statuses: ["unsubscribed"], booking: true }), "closed");
  assert.equal(stage({ signal: "call_requested", blocked: true }), "closed");
});

test("board and contact share a persistent override until auto resumes", async (t) => {
  const { registerLeadInbox } = await import("../server/lead-inbox-routes");
  const { pool } = await import("../server/db");
  const { pipelineSQL } = await import("../server/lead-pipeline");
  const key = "email:test@example.com";
  let choice = "";
  let signal = "call_requested";
  let contactPhone: string | null = null;
  let contactEmail: string | null = null;
  t.mock.method(pool, "query", async (sql: string, args: string[]) => {
    if (sql.startsWith("INSERT INTO lead_pipeline_labels")) {
      assert.equal(args[0], "web:1");
      assert.equal(args[3], "staff");
      if (args[4] !== null) contactEmail = args[4] || null;
      if (args[5] !== null) contactPhone = args[5] || null;
    }
    if (sql.startsWith("INSERT INTO lead_stage_choices")) {
      assert.equal(args[0], "web:1");
      assert.equal(args[2], "staff");
      choice = args[1];
    }
    return {
      rows:
        sql === pipelineSQL
          ? [
              {
                ...empty,
                key,
                choice,
                contactPhone,
                contactEmail,
                anchor: "web:1",
                contacts: ["abc"],
                signal,
                manualBy: "staff",
                manualAt: "2026-12-10T12:00:00Z",
                responseMessage: {
                  id: "mail:reply",source:"Email",receivedAt:"2026-12-02T12:00:00Z",preview:"Reply",
                },
                interestMessage: {
                  id: "mail:original",
                  source: "Email",
                  preview: "Please call me",
                  receivedAt: "2026-12-01T12:00:00Z",
                },
                email: "test@example.com",
                company: "",
                country: "",
                phone: "",
                name: "Test",
              },
            ]
          : [],
    };
  });
  const routes = new Map<string, Function>();
  const auth = () => {};
  registerLeadInbox(
    {
      get() {},
      post(path: string, ...handlers: Function[]) {
        if (path.endsWith("/stage") || path.endsWith("/pipeline") || path.endsWith("/pipeline-label"))
          assert.equal(handlers[0], auth);
        routes.set(path, handlers.at(-1)!);
      },
    } as any,
    auth,
  );
  async function post(path: string, body: object) {
    let code = 200,
      data: any;
    const res = {
      set() {},
      status(n: number) {
        code = n;
        return res;
      },
      json(value: any) {
        data = value;
      },
    };
    await routes.get("/api/crm/inbox/" + path)!(
      { body, session: { adminId: "staff" } },
      res,
      () => {},
    );
    return { code, data };
  }
  for (const invalid of [{phone:"123"},{phone:"not a phone"},{phone:"1+3055550100"},{email:"broken"}, {name:"X".repeat(91)}, {role:"line\nbreak"}, {extra:true}, {}]) {
    assert.equal((await post("pipeline-label",{key,...invalid})).code,400);
  }
  const phone = "(305) 555-0100";
  const email = "updated@example.test";
  assert.equal((await post("pipeline-label", { key, phone })).code, 200);
  assert.equal((await post("pipeline-label", { key, email })).code, 200);
  const updated = (await post("pipeline", { q: phone })).data.rows[0];
  assert.equal(updated.phone, phone);
  assert.equal(updated.email, email);
  assert.equal(updated.key, key);
  assert.equal((await post("pipeline-label", { key, phone: "" })).code, 200);
  const reset = (await post("pipeline", { keys: [key] })).data.rows[0];
  assert.equal(reset.phone, "");
  assert.equal(reset.email, email);
  assert.equal((await post("pipeline-label", { key, email: "" })).code, 200);
  const interested = (await post("pipeline", { stage: "interested" })).data;
  assert.equal(interested.counts.interested, 1);
  const history = (historyScope:string, filters={}) => post("pipeline",{view:"history",historyScope,...filters});
  assert.equal((await history("current")).data.total,1);
  const outside = (await history("other")).data;
  assert.equal(outside.total,0);
  assert.equal(outside.review.history,1);
  assert.equal(outside.review.historyCurrent,1);
  assert.equal((await history("bad")).code,400);
  assert.equal(interested.rows[0].interestMessage.id, "mail:original");
  assert.equal((await post("stage", { key, stage: "not_interested" })).code, 200);
  const declined = (await post("pipeline", { stage: "not_interested" })).data;
  assert.equal(declined.counts.not_interested, 1);
  assert.equal(declined.counts.interested, 0);
  assert.equal(declined.counts.closed, 0);
  assert.equal((await history("current")).data.total,0);
  const past = (await history("other")).data;
  assert.equal(past.total,1);
  assert.equal(past.rows[0].stage,"not_interested");
  assert.equal(past.review.history,1);
  assert.equal(past.review.historyCurrent,0);
  assert.equal((await history("other",{mode:"auto"})).data.review.history,0);
  assert.equal((await history("other",{q:"unrelated"})).data.review.history,0);
  const next = (await history("other",{offset:1})).data;
  assert.equal(next.total,1);
  assert.equal(next.rows.length,0);
  assert.equal((await post("pipeline",{view:"history"})).data.rows[0].stage,"not_interested");
  assert.equal((await post("pipeline",{view:"risk"})).data.total,0);
  assert.equal((await post("pipeline",{view:"bad"})).code,400);
  assert.equal(declined.rows[0].manual, true);
  assert.equal(declined.rows[0].manualBy, "staff");
  assert.equal(declined.rows[0].responseMessage, undefined);
  assert.equal(declined.rows[0].automatic, "interested");
  assert.equal(declined.rows[0].interestMessage, undefined);
  assert.equal((await post("pipeline", { contactId: "abc" })).data.rows[0].stage, "not_interested");
  assert.equal((await post("stage", { key, stage: "auto" })).code, 200);
  const resumed = (await post("pipeline", { stage: "interested" })).data;
  assert.equal(resumed.counts.not_interested, 0);
  assert.equal(resumed.rows[0].manualBy, undefined);
  assert.equal(resumed.rows[0].interestMessage.id, "mail:original");
  await post("stage", { key, stage: "interested" });
  assert.equal(
    (await post("pipeline", {})).data.rows[0].interestMessage,
    undefined,
  );
  assert.equal(
    (await post("pipeline", { sort: "oldest" })).data.rows[0].key,
    key,
  );
  assert.equal((await post("pipeline", { sort: "bad" })).code, 400);
  assert.equal((await post("stage", { key, stage: "fake" })).code, 400);
  assert.equal(
    (await post("stage", { key: "tel:000", stage: "closed" })).code,
    404,
  );
  assert.equal((await post("stage", { key, stage: "closed" })).code, 200);
  assert.equal(
    (await post("pipeline", { contactId: "abc", mode: "manual" })).data.rows[0]
      .stage,
    "closed",
  );
  assert.equal((await post("pipeline", { stage: "interested" })).data.total, 0);
  assert.equal((await post("stage", { key, stage: "auto" })).code, 200);
  assert.equal(
    (await post("pipeline", { keys: [key] })).data.rows[0].stage,
    "interested",
  );
  for (const [next, stage] of [["reply_received", "responded"], ["declined", "closed"]]) {
    signal = next;
    const {invalidatePipeline} = await import("../server/lead-pipeline");
    invalidatePipeline();
    const row = (await post("pipeline", { stage })).data.rows[0];
    assert.equal(row.responseMessage.id, "mail:reply");
    assert.equal(row.interestMessage, undefined);
  }
});

test("historical replies and interest respect later declines, suppression and milestones", () => {
  assert.equal(stage({ legacy_interest: true }), "interested");
  assert.equal(stage({ replied: true }), "responded");
  assert.equal(stage({ legacy_interest: true, signal: "declined" }), "closed");
  assert.equal(
    stage({ legacy_interest: true, signed: true }),
    "agreement_signed",
  );
  assert.equal(stage({ replied: true, blocked: true }), "closed");
});

test("the pipeline follows inbox interest without treating a request as a signed document", () => {
  assert.equal(
    stage({ interest: "Requested details", sent: true }),
    "interested",
  );
  assert.equal(
    stage({ interest: "Instantly interest", signal: "reply_received" }),
    "interested",
  );
  assert.equal(
    stage({ interest: "Expressed interest", signal: "declined" }),
    "closed",
  );
  assert.equal(
    stage({ interest: "Requested details", receipt: true }),
    "fdd_signed",
  );
});

test("interest without a message identifies the recorded source", () => {
  for (const [evidence, reason] of [
    [{ callback: true }, "Callback recorded in the call queue"],
    [{ statuses: ["interested"] }, "Marked interested in CRM"],
    [{ legacy_interest: true }, "Imported interest status"],
  ] as const) {
    assert.deepEqual(inferStage({ ...empty, ...evidence } as Evidence), [
      "interested",
      reason,
    ]);
  }
});

test("long pitches and links are not usable lead names", () => {
  assert.equal(usableName("not sure who reads these, but you have great reviews on google so I built a website for you"), "");
  assert.equal(usableName("https://example.test"), "");
  assert.equal(usableName("  Anne-Marie Del Río  "), "Anne-Marie Del Río");
});
