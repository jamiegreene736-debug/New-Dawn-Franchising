import assert from "node:assert/strict";
import { test } from "node:test";
import type { PartnerPlan } from "../shared/partner-outreach";
import { pool } from "../server/db";
import { registerLeadInbox } from "../server/lead-inbox-routes";
import { invalidatePipeline, pipelineSQL } from "../server/lead-pipeline";

test("manual outreach is staff-only, scoped to a lead and inert without a confirmed send", async (t) => {
  // Do not run any of the inbox's background workers in this test.
  t.mock.method(globalThis, "setInterval", () => ({ unref() {} }));
  const email = "pat@example.test";
  const key = "email:" + email;
  const lead = {
    email,
    key,
    anchor: "web:1",
    name: "Pat",
    phone: "",
    company: "",
    country: "",
    contacts: [],
    statuses: [],
    blocked: false,
    inboundAt: null as null | string,
  };
  const other = {
    ...lead,
    key: "email:other@example.test",
    email: "other@example.test",
    anchor: "web:2",
    name: "Other",
  };
  const plans = new Map<string, PartnerPlan>();
  const attempts: string[] = [];
  const result = (rows: unknown[]) => ({ rows, rowCount: rows.length });
  t.mock.method(pool, "query", async (sql: string, args: any[] = []) => {
    if (sql === pipelineSQL) return result([lead, other]);
    const statement = sql.trim().replace(/\s+/g, " ");
    if (/^INSERT INTO (lead_mail_outbox|lead_inbox_dispatch)/i.test(statement)) {
      attempts.push(statement);
      throw new Error("Unexpected send attempt");
    }
    if (/^SELECT .*FROM lead_partner_outreach/i.test(statement)) {
      return result(
        Array.from(plans, ([lead_key, plan]) => ({ lead_key, plan: structuredClone(plan) })).filter(
          (row) => !args[0] || row.lead_key === args[0],
        ),
      );
    }
    if (/^(INSERT INTO|UPDATE) lead_partner_outreach/i.test(statement)) {
      const [id, plan, revision] = args;
      if (plans.get(id)?.revision !== revision) return result([]);
      plans.set(id, structuredClone(plan));
      return { rows: [], rowCount: 1 };
    }
    return result([]);
  });
  const routes = new Map<string, Function>();
  const auth = () => {};
  registerLeadInbox(
    {
      get() {},
      post(path: string, ...handlers: Function[]) {
        if (path === "/api/crm/inbox/pipeline" || path === "/api/crm/inbox/partner-outreach") {
          assert.equal(handlers[0], auth);
          routes.set(path, handlers.at(-1)!);
        }
      },
    } as any,
    auth,
  );
  async function post(path: string, body: object, adminId = "staff") {
    let code = 200,
      data: any;
    const res = {
      set() {},
      status(n: number) {
        code = n;
        return res;
      },
      json(value: unknown) {
        data = value;
      },
    };
    await routes.get("/api/crm/inbox/" + path)!({ body, session: { adminId } }, res, () => {});
    return { code, data };
  }
  const board = async (filters = {}) => {
    const response = await post("pipeline", filters);
    assert.equal(response.code, 200, response.data?.message);
    return response.data;
  };
  const act = (body: object) =>
    post("partner-outreach", { key, email, revision: plans.get(key)?.revision ?? null, ...body });
  const change = async (body: object) => {
    const response = await act(body);
    assert.equal(response.code, 200, response.data?.message);
    return response.data.outreach;
  };

  assert.equal((await board()).total, 2);
  assert.equal((await board({ outreach: "all" })).total, 0);
  assert.equal(plans.size, 0);
  assert.equal((await post("pipeline", { outreach: "invalid" })).code, 400);
  assert.equal((await act({ action: "start", track: "invalid" })).code, 400);
  const start = { key, email, action: "start", track: "attorney", revision: null };
  assert.equal((await post("partner-outreach", start, "")).code, 401);
  assert.equal(plans.size, 0);
  const initial = await change(start);
  assert.equal((await act(start)).code, 409);
  assert.equal(initial.track, "attorney");
  assert.deepEqual(initial.history, []);
  const due = await board({ outreach: "due" });
  assert.equal(due.outreachCounts.due, 1);
  assert.equal(due.outreachCounts.all, 1);
  assert.deepEqual(
    due.rows.map((row: any) => row.key),
    [key],
  );
  assert.equal(due.rows[0].outreach.revision, initial.revision);
  assert.equal((await board({ outreach: "all", q: "other" })).total, 0);

  const draft = { subject: "A short overview", text: "My own message." };
  const saved = await change({ action: "save", ...draft });
  assert.notEqual(saved.revision, initial.revision);
  assert.deepEqual((await board({ keys: [key] })).rows[0].outreach.draft, draft);
  assert.equal((await act({ action: "skip", revision: initial.revision })).code, 409);
  assert.equal((await act({ action: "send", ...draft })).code, 400);
  assert.equal((await act({ action: "send", ...draft, confirmed: false })).code, 400);
  assert.equal(
    (await act({ action: "send", ...draft, confirmed: true, sendAt: saved.dueAt })).code,
    400,
  );
  assert.equal(
    (await act({ action: "send", ...draft, confirmed: true, email: other.email })).code,
    409,
  );
  assert.equal(plans.get(key)!.revision, saved.revision);

  lead.inboundAt = new Date(Date.parse(saved.reviewedAt) + 1000).toISOString();
  invalidatePipeline();
  assert.equal((await board({ outreach: "due" })).total, 0);
  assert.equal((await act({ action: "send", ...draft, confirmed: true })).code, 409);
  lead.inboundAt = null;
  invalidatePipeline();
  const paused = await change({ action: "pause" });
  assert.equal(paused.paused, true);
  assert.equal((await board({ outreach: "due" })).total, 0);
  assert.equal((await board({ outreach: "all" })).total, 1);
  assert.equal((await act({ action: "send", ...draft, confirmed: true })).code, 409);
  assert.equal((await change({ action: "resume" })).paused, false);
  assert.equal((await change({ action: "switch", track: "consultant" })).track, "consultant");
  assert.equal(plans.get(key)!.draft, undefined);
  const skipped = await change({ action: "skip" });
  assert.equal(skipped.history.length, 1);
  assert.equal(skipped.history[0].kind, "skipped");
  assert.equal(skipped.history[0].track, "consultant");
  assert.equal(skipped.history[0].by, "staff");
  const dueAt = new Date(Date.now() + 8 * 86400000).toISOString();
  assert.equal((await change({ action: "reschedule", dueAt })).dueAt, dueAt);
  assert.equal((await board({ outreach: "due" })).total, 0);
  lead.blocked = true;
  invalidatePipeline();
  assert.equal((await act({ action: "send", ...draft, confirmed: true })).code, 409);
  assert.equal(plans.get(key)!.history.length, 1);
  assert.deepEqual(attempts, []);
});

test("a reviewed send claims one step, never queues the next and handles mailbox uncertainty", async (t) => {
  const { changePartnerPlan } = await import("../server/partner-outreach");
  const email = "casey@example.test";
  const key = "email:" + email;
  const lead = {
    key,
    email,
    name: "Casey",
    phone: "",
    company: "",
    country: "",
    contacts: [],
    statuses: [],
    anchor: "web:123",
    blocked: false,
    signal: null,
  };
  let plan: PartnerPlan | undefined;
  let attempted = false;
  invalidatePipeline();
  t.after(invalidatePipeline);
  t.mock.method(pool, "query", async (sql: string, args: unknown[] = []) => {
    if (sql === pipelineSQL) return { rows: [lead] };
    if (sql.startsWith("SELECT lead_key, plan")) return { rows: [{ plan }] };
    if (sql.startsWith("SELECT state FROM lead_inbox_dispatch"))
      return { rows: attempted ? [{ state: "pending" }] : [] };
    if (/^(INSERT INTO|UPDATE) lead_partner_outreach/.test(sql)) {
      if (plan?.revision !== args[2]) return { rowCount: 0 };
      plan = args[1] as PartnerPlan;
      return { rowCount: 1 };
    }
    return { rows: [] };
  });
  let deliveries = 0;
  const send: NonNullable<Parameters<typeof changePartnerPlan>[2]> = async (mail, owner) => {
    deliveries++;
    assert.ok(plan?.sendingAt);
    assert.equal(owner, "staff");
    assert.equal(mail.subject, "Edited subject");
    assert.equal(mail.text, "My reviewed message.");
    assert.equal(mail.hasTemplateSignature, true);
    assert.equal(mail.key, key);
    assert.deepEqual(mail.to, [email]);
    assert.equal(mail.cc, undefined);
    assert.equal(mail.bcc, undefined);
    assert.equal(mail.trackReads, undefined);
    return { sent: true, key };
  };
  const act = (input: object, deliver = send) =>
    changePartnerPlan({ email, key, revision: plan?.revision ?? null, ...input }, "staff", deliver);
  const message = {
    action: "send",
    subject: "Edited subject",
    text: "My reviewed message.",
    confirmed: true,
  };
  const initial = await act({ action: "start", track: "consultant" });
  const concurrent = await Promise.allSettled([act(message), act(message)]);
  assert.equal(concurrent.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(deliveries, 1);
  assert.equal(plan!.history.length, 1);
  assert.equal(plan!.history[0].kind, "sent");
  assert.equal(Date.parse(plan!.dueAt) - Date.parse(plan!.history[0].at), 3 * 86400000);
  await assert.rejects(act({ ...message, revision: initial.revision }), /changed/);
  await assert.rejects(
    act(message, async () => {
      throw new Error("Mailbox unavailable");
    }),
    /unavailable/,
  );
  assert.equal(plan!.history.length, 1);
  assert.equal(plan!.draft?.text, message.text);
  assert.equal(plan!.sendingAt, undefined);
  attempted = true;
  await assert.rejects(
    act(message, async () => {
      throw new Error("Delivery uncertain");
    }),
    /uncertain/,
  );
  assert.ok(plan!.sendingAt);
  await assert.rejects(act(message), /changed/);
  await assert.rejects(act({ action: "verified" }), /changed/);
  await assert.rejects(act({ action: "skip" }), /changed/);
  plan!.sendingAt = new Date(Date.now() - 360000).toISOString();
  const recovered = await act({ action: "verified" });
  assert.equal(recovered.history[1].kind, "verified");
  assert.equal(Date.parse(recovered.dueAt) - Date.parse(recovered.history[1].at), 4 * 86400000);
  const third = await act({ action: "skip" });
  assert.equal(Date.parse(third.dueAt) - Date.parse(third.history[2].at), 7 * 86400000);
  const end = await act(message);
  assert.equal(end.history.length, 4);
  await assert.rejects(act(message), /changed/);
  assert.equal(deliveries, 2);
});
