import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import pg from "pg";
import { teamChatSchema } from "../server/team-chat-schema";
import type { SharedDraft } from "../shared/shared-drafts";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;

test(
  "only invited staff can read/edit draft copies, comments and content survive concurrent edits, removal revokes access",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "shared_drafts_" + randomUUID().replaceAll("-", "");
    const setup = new pg.Client({ connectionString: database });
    await setup.connect();
    await setup.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      try {
        await setup.query("DROP SCHEMA " + schema + " CASCADE");
      } finally {
        await setup.end();
      }
    });
    url.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = url.href;
    const { pool } = await import("../server/db");
    const { createTeamChatRouter } = await import("../server/team-chat");
    t.after(() => pool.end());
    for (const sql of teamChatSchema) await pool.query(sql);
    const owner = "owner@example.test",
      editor = "staff@example.test",
      other = "colleague@example.test";
    const app = express();
    app.use(express.json());
    // The normal CRM auth middleware installs the adminId before the team routes.
    app.use((req, _res, next) => {
      Object.assign(req, { session: { adminId: req.get("test-member") } });
      next();
    });
    app.use("/chat", createTeamChatRouter(owner, [editor, other]));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise<void>((resolve) => server.close(() => resolve())));
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    const base = "http://127.0.0.1:" + addr.port + "/chat/shared-drafts";
    const api = (member: string, path = "", data?: unknown) =>
      fetch(base + path, {
        method: data === undefined ? "GET" : "POST",
        headers: { "test-member": member, "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    const payload = { clientId: randomUUID(), subject: "Offer draft", body: "Private version" };
    assert.equal((await api("")).status, 401);
    assert.equal((await api("outsider@example.test")).status, 401);
    assert.equal((await api("admin", "", { ...payload, editorIds: ["outsider@example.test"] })).status, 400);
    assert.equal((await api("admin", "", { ...payload, ownerId: other })).status, 400);
    const responses = await Promise.all([api("admin", "", payload), api("admin", "", payload)]);
    const [a, b] = await Promise.all(
      responses.map(async (response) => {
        assert.equal(response.status, 200);
        return (await response.json()).draft as SharedDraft;
      }),
    );
    const id = "/" + a.id;
    assert.equal(a.id, b.id);
    assert.equal(a.ownerId, owner);
    assert.deepEqual(a.editorIds, []);
    assert.equal((await api("admin", "", { ...payload, body: "changed" })).status, 409);
    assert.equal((await api(editor, id)).status, 404);
    assert.deepEqual((await (await api(editor)).json()).drafts, []);
    const invited = await api("admin", id + "/editors", { version: a.version, editorIds: [editor] });
    assert.equal(invited.status, 200);
    const visible = (await (await api(editor)).json()).drafts;
    assert.equal(visible.length, 1);
    assert.ok(!("body" in visible[0]));
    assert.equal((await api(editor, id + "/editors", { version: 2, editorIds: [other] })).status, 403);
    assert.equal((await api(editor, id + "/remove", { version: 2 })).status, 403);
    assert.equal((await api(other, id + "/save", { version: 2, subject: "spy", body: "spy" })).status, 404);
    const saves = await Promise.all(
      ["owner revision", "editor revision"].map((body, i) =>
        api(i ? editor : "admin", id + "/save", { version: 2, subject: "Edited", body }),
      ),
    );
    assert.deepEqual(saves.map((r) => r.status).sort(), [200, 409]);
    const read = async (): Promise<SharedDraft> => (await (await api("admin", id)).json()).draft;
    const current = await read();
    assert.equal(current.version, 3);
    const feedback = { clientId: randomUUID(), body: "Adjust the opening." };
    const comments = await Promise.all([
      api(editor, id + "/comment", feedback),
      api(editor, id + "/comment", feedback),
    ]);
    assert.deepEqual(
      comments.map((r) => r.status),
      [200, 200],
    );
    assert.equal(
      (await api(editor, id + "/comment", { ...feedback, body: "duplicate different content" })).status,
      409,
    );
    assert.equal((await read()).comments.length, 1);
    assert.equal((await read()).version, current.version);
    assert.equal((await api("admin", id + "/editors", { version: 3, editorIds: [] })).status, 200);
    assert.equal((await api(editor, id)).status, 404);
    assert.deepEqual((await (await api(editor)).json()).drafts, []);
    assert.equal(
      (await api(editor, id + "/save", { version: 4, subject: "after revoke", body: "" })).status,
      404,
    );
    assert.equal((await api(editor, id + "/comment", { ...feedback, clientId: randomUUID() })).status, 404);
    assert.equal((await api("admin", id + "/remove", { version: 3 })).status, 409);
    assert.equal((await api("admin", id + "/remove", { version: 4 })).status, 200);
    assert.equal((await api("admin", id)).status, 404);
    assert.equal((await api("admin", "", payload)).status, 404);
    assert.deepEqual((await (await api("admin")).json()).drafts, []);
    const stored = await pool.query(
      "SELECT subject,body,editor_ids,creation_hash FROM staff_shared_drafts WHERE id=$1",
      [a.id],
    );
    assert.deepEqual(stored.rows, [{ subject: "", body: "", editor_ids: [], creation_hash: "" }]);
    assert.equal(
      (await pool.query("SELECT count(*)::int AS n FROM staff_shared_draft_comments")).rows[0].n,
      0,
    );
  },
);
