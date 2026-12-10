import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";
import pg from "pg";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { teamChatSchema } from "../server/team-chat-schema";

const database = process.env.DESK_TEST_DATABASE_URL;
test(
  "shared lead ownership, comments, mentions, concurrency and permanent links",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["127.0.0.1", "localhost"].includes(url.hostname));
    const ns = "lead_collab_" + randomUUID().replaceAll("-", ""),
      setup = new pg.Client({ connectionString: url.href });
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
    const { prepareInbox } = await import("../server/lead-inbox-store");
    const { createTeamChatRouter } = await import("../server/team-chat");
    for (const table of [
      schema.leads,
      schema.phoneCalls,
      schema.crmDirectEmails,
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
    for (const ddl of teamChatSchema) await pool.query(ddl);
    await prepareInbox();
    await pool.query(`INSERT INTO lead_inbox_events(id,source,name,phone,at,subject,body)
    VALUES('sms:case','Text','Avery','+14075550123',now(),'Text message','When can we meet?')`);
    const owner = "chris@example.test",
      author = "jamie@example.test",
      other = "dylan@example.test",
      key = "tel:4075550123";
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      req.session = {
        adminId: req.header("x-test-staff"),
      } as typeof req.session;
      next();
    });
    app.use("/chat", createTeamChatRouter(author, [owner, other]));
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(() => new Promise<void>((r) => server.close(() => r())));
    const base =
      "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/chat";
    const api = (path: string, body?: unknown, staff = author) =>
      fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", "x-test-staff": staff },
        body: body ? JSON.stringify(body) : undefined,
      });
    const discussion = "/lead-discussion",
      read = async (lead = key) => {
        const res = await api(discussion + "?key=" + encodeURIComponent(lead));
        assert.equal(res.status, 200);
        return res.json();
      };
    assert.equal(
      (await api(discussion + "?key=" + key, undefined, "outside@example.test"))
        .status,
      401,
    );
    assert.equal((await read()).owner, null);
    const claim = {
      key,
      kind: "assignment",
      owner,
      expectedOwner: null,
      id: randomUUID(),
    };
    let res = await api(discussion, claim);
    assert.equal(res.status, 201);
    assert.equal((await api(discussion, claim)).status, 200);
    assert.equal(
      (await api(discussion, { ...claim, id: randomUUID(), owner: other }))
        .status,
      409,
    );
    assert.equal((await read()).owner, owner);
    assert.equal(
      (
        await api(discussion, {
          ...claim,
          id: randomUUID(),
          owner: "external@example.test",
        })
      ).status,
      400,
    );
    const comment = {
      key,
      kind: "comment",
      id: randomUUID(),
      mentions: [owner],
      body: "@dylan please check the intake.",
    };
    assert.equal((await api(discussion, comment)).status, 201);
    assert.equal((await api(discussion, comment)).status, 200);
    assert.equal(
      (await api(discussion, { ...comment, body: "Changed" })).status,
      409,
    );
    assert.equal(
      (
        await api(discussion, {
          ...comment,
          id: randomUUID(),
          key: "email:private-only@example.test",
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await api(discussion, {
          ...comment,
          id: randomUUID(),
          mentions: ["outside@example.test"],
        })
      ).status,
      400,
    );
    assert.equal(
      (await pool.query("SELECT * FROM team_chat_messages")).rowCount,
      3,
    );
    const rooms = await (await api("", undefined, other)).json();
    const dm = rooms.rooms.find((r: { kind: string }) => r.kind === "dm");
    assert.equal(dm.unread, 1);
    const mentionBody = (
      await (
        await api("/rooms/" + dm.id + "/messages", undefined, other)
      ).json()
    ).messages[0].body;
    assert.ok(mentionBody.endsWith("/crm/team?update=" + comment.id));
    const assigned = await (
      await api(discussion + "/work?kind=assigned", undefined, owner)
    ).json();
    assert.equal(assigned.items[0].key, key);
    await pool.query(
      "INSERT INTO lead_inbox_addresses(identity,email) VALUES($1,'avery@example.test')",
      [key],
    );
    const linked = "email:avery@example.test";
    const resolved = await (
      await api(discussion + "/resolve?id=" + comment.id)
    ).json();
    assert.equal(resolved.key, linked);
    const current = await read(linked);
    assert.equal(current.owner, owner);
    assert.equal(current.updates.length, 2);
    assert.deepEqual(current.updates[1].mentions, [owner, other].sort());
    assert.equal((await read(key)).key, linked);
    const mentions = await (
      await api(discussion + "/work?kind=mentions", undefined, other)
    ).json();
    assert.equal(mentions.items[0].key, linked);
    const release = {
      ...claim,
      key: linked,
      id: randomUUID(),
      expectedOwner: owner,
      owner: null,
    };
    assert.equal((await api(discussion, release)).status, 201);
    assert.equal(
      (
        await (
          await api(discussion + "/work?kind=assigned", undefined, owner)
        ).json()
      ).items.length,
      0,
    );
  },
);
