import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";
import pg from "pg";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { TextProvider } from "../server/workspace-text-provider";
import { workspaceTextSchema } from "../server/workspace-text-schema";

const line = "+14075550100",
  phone = "+14075550102",
  stranger = "+14075550109",
  lineId = "PNtest";
const incoming = {
  id: "ACin",
  phoneNumberId: lineId,
  direction: "incoming",
  from: phone,
  to: [line],
  text: "Please text me the meeting time.",
  createdAt: "2026-06-10T16:00:00Z",
  status: "received",
};
function simulate(records = [incoming]) {
  const urls: URL[] = [];
  const fetcher: typeof fetch = async (input, init) => {
    const url = new URL(input.toString());
    urls.push(url);
    assert.equal(url.origin, "https://api.quo.com");
    assert.equal(init?.method, undefined);
    if (url.pathname === "/v1/phone-numbers/" + lineId)
      return Response.json({ data: { id: lineId, number: line } });
    if (url.pathname === "/messages") {
      assert.equal(
        new Headers(init?.headers).get("Quo-Api-Version"),
        "2026-03-30",
      );
      return Response.json({ data: records, nextCursor: "older" });
    }
    assert.equal(url.pathname, "/v1/messages");
    assert.equal(url.searchParams.get("phoneNumberId"), lineId);
    return Response.json({ data: records, nextPageToken: null });
  };
  return { provider: new TextProvider(lineId, "test-only-key", fetcher), urls };
}

test("Quo feed and history are restricted to the configured line and exact one-to-one recipient", async () => {
  const { provider, urls } = simulate([
    incoming,
    { ...incoming, id: "ACforeign", phoneNumberId: "PNother" },
    { ...incoming, id: "ACgroup", to: [line, stranger] },
    { ...incoming, id: "ACwrong", to: [stranger] },
  ]);
  const feed = await provider.messages(undefined, "page2");
  assert.deepEqual(
    feed.messages.map((m) => m.id),
    ["ACin"],
  );
  assert.equal(feed.cursor, "older");
  assert.equal(urls.at(-1)?.searchParams.get("after"), "page2");
  assert.equal((await provider.messages(stranger)).messages.length, 0);
  await provider.messages(phone, "previous");
  assert.equal(urls.at(-1)?.searchParams.get("pageToken"), "previous");
});

const database = process.env.DESK_TEST_DATABASE_URL;
test(
  "staff texts enforce read ownership, permission, opt-out and durable dispatch across retries",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const ns = "sms_test_" + randomUUID().replaceAll("-", "");
    const setup = new pg.Client({ connectionString: url.href });
    await setup.connect();
    await setup.query("CREATE SCHEMA " + ns);
    t.after(async () => {
      try {
        await setup.query("DROP SCHEMA " + ns + " CASCADE");
      } finally {
        await setup.end();
      }
    });
    url.searchParams.set("options", "-c search_path=" + ns);
    process.env.DATABASE_URL = url.href;
    const { pool } = await import("../server/db");
    t.after(() => pool.end());
    const { createWorkspaceTextRouter } = await import(
      "../server/workspace-texts"
    );
    for (const table of [
      schema.crmClients,
      schema.contacts,
      schema.prospects,
      schema.brokers,
      schema.agentLeads,
      schema.partnerLeads,
      schema.outreachLeads,
      schema.agentDnc,
      schema.dripEnrollments,
      schema.dripSends,
      schema.contactActivities,
      schema.crmClientActivities,
    ]) {
      const def = getTableConfig(table);
      await pool.query(
        "CREATE TABLE " +
          def.name +
          " (" +
          def.columns
            .map((c) => '"' + c.name + '" ' + c.getSQLType())
            .join(",") +
          ")",
      );
    }
    await pool.query(
      "CREATE TABLE campaign_sms_permissions(id uuid,email text,phone text,consented_at timestamptz,revoked_at timestamptz,source text,disclosure text,evidence text,timezone text,created_at timestamptz default now())",
    );
    for (const sql of workspaceTextSchema) await pool.query(sql);
    const records = [incoming];
    const { provider } = simulate(records);
    const calls: string[] = [];
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.session = {
        adminId: req.header("x-test-staff"),
      } as typeof req.session;
      next();
    });
    app.use(
      "/texts",
      createWorkspaceTextRouter(provider, async (to, body, from) => {
        assert.equal(from, lineId);
        calls.push(to + " " + body);
        if (body === "uncertain") return { success: false, uncertain: true };
        await new Promise((r) => setTimeout(r, 15));
        return { success: true, id: "AC" + calls.length };
      }),
    );
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(() => new Promise<void>((r) => server.close(() => r())));
    const endpoint =
      "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/texts";
    const api = (path: string, body?: unknown, staff = "staff@example.test") =>
      fetch(endpoint + path, {
        method: body ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          ...(staff ? { "x-test-staff": staff } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    assert.equal((await api("", undefined, "")).status, 401);
    let overview = await (await api("")).json();
    assert.equal(overview.line, line);
    assert.equal(overview.conversations[0].unread, 1);
    const thread = await (
      await api("/thread?phone=" + encodeURIComponent(phone))
    ).json();
    assert.equal(thread.blocked, null);
    assert.equal(thread.line, line);
    assert.equal(thread.messages[0].body, incoming.text);
    await api("/read", { phone, id: incoming.id });
    assert.equal((await (await api("")).json()).conversations[0].unread, 0);
    assert.equal(
      (await (await api("", undefined, "second@example.test")).json())
        .conversations[0].unread,
      1,
    );
    const data = { phone, id: randomUUID(), body: "Confirmed for Tuesday" };
    process.env.LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED="false";
    try {
      assert.equal((await api("/send",{...data,origin:"lead-intake"})).status,409);
      assert.equal(calls.length,0);
    } finally { delete process.env.LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED; }
    const sent = await Promise.all([api("/send", data), api("/send", data)]);
    assert.ok(sent.some((r) => r.status === 201));
    assert.equal(calls.length, 1);
    assert.equal((await api("/send", data)).status, 200);
    assert.equal(calls.length, 1);
    assert.equal(
      (await api("/send", { ...data, body: "Changed" })).status,
      409,
    );
    assert.equal(
      (await api("/send", { ...data, id: randomUUID(), phone: stranger }))
        .status,
      403,
    );
    await pool.query(
      `INSERT INTO campaign_sms_permissions(id,email,phone,consented_at,source,disclosure,evidence,timezone)
    VALUES($1,'lead@example.test',$2,now(),'Web form','New Dawn marketing texts','signed','America/New_York')`,
      [randomUUID(), stranger],
    );
    assert.equal(
      (await api("/send", { ...data, id: randomUUID(), phone: stranger }))
        .status,
      201,
    );
    await pool.query("UPDATE campaign_sms_permissions SET revoked_at=now()");
    assert.equal(
      (await api("/send", { ...data, id: randomUUID(), phone: stranger }))
        .status,
      403,
    );
    const unknown = { ...data, id: randomUUID(), body: "uncertain" };
    assert.equal((await api("/send", unknown)).status, 409);
    assert.equal((await api("/send", unknown)).status, 409);
    assert.equal(calls.filter((s) => s.endsWith("uncertain")).length, 1);
    await pool.query("INSERT INTO agent_dnc(phone) VALUES('407-555-0102')");
    assert.equal(
      (await api("/send", { ...data, id: randomUUID() })).status,
      403,
    );
    await pool.query("DELETE FROM agent_dnc");
    records.push({ ...incoming, id: "ACstop", text: "STOPALL" });
    assert.equal(
      (await api("/send", { ...data, id: randomUUID() })).status,
      403,
    );
    assert.equal(
      (await pool.query("SELECT id FROM lead_inbox_events WHERE outgoing"))
        .rowCount,
      2,
    );
  },
);
