import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import express from "express";
import pg from "pg";
import { sharedConversationSchema } from "../server/shared-conversations-schema";
import type { MailMessage } from "../shared/staff-mailboxes";

const url = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test(
  "thread grants limit message fields, scope notes and scheduled activity, and revoke access",
  { skip: !url },
  async (t) => {
    const database = new URL(url!);
    assert.ok(["localhost", "127.0.0.1"].includes(database.hostname));
    const schema = "grants_" + randomUUID().replaceAll("-", "");
    const setup = new pg.Client({ connectionString: url });
    await setup.connect();
    await setup.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      await setup.query("DROP SCHEMA " + schema + " CASCADE");
      await setup.end();
    });
    database.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = database.href;
    const { pool } = await import("../server/db");
    t.after(() => pool.end());
    for (const sql of sharedConversationSchema) await pool.query(sql);
    const { sharedConversations } = await import(
      "../server/shared-conversations"
    );
    const owner = "owner@example.test",
      peer = "teammate@example.test",
      other = "other@example.test",
      account = randomUUID();
    const baseMessage = {
      body: "Shared email body",
      bcc: "blind@example.test",
      id: "m",
      threadId: "allowed",
      subject: "Visible thread",
      date: new Date().toISOString(),
      cc: "",
      to: peer,
      from: owner,
      unread: false,
      replyTo: owner,
      attachments: [{ id: "private-file", name: "secret", size: 10 }],
    } satisfies MailMessage;
    let reads = 0;
    const read = async (who: string, mailbox: string, thread: string) => {
      assert.equal(who, owner);
      assert.equal(mailbox, account);
      assert.equal(thread, "allowed");
      reads++;
      return [
        baseMessage,
        { ...baseMessage, isDraft: true, body: "secret draft" },
        { ...baseMessage, trashed: true, body: "deleted secret" },
      ];
    };
    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      Object.assign(req, { session: { adminId: req.get("member") } });
      next();
    });
    app.use("/shared", sharedConversations(owner, [peer, other], read));
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(
      () => new Promise<void>((resolve) => server.close(() => resolve())),
    );
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const api = (member: string, path = "", method = "GET", body?: object) =>
      fetch("http://127.0.0.1:" + address.port + "/shared" + path, {
        method,
        headers: { member, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    const payload = {
      accountId: account,
      threadId: "allowed",
      viewers: [peer],
    };
    assert.equal(
      (await api(owner, "", "POST", { ...payload, viewers: ["unknown"] }))
        .status,
      400,
    );
    const created = await api("admin", "", "POST", payload);
    assert.equal(created.status, 201);
    const path = "/" + (await created.json()).id;
    assert.equal((await api(other, path)).status, 404);
    assert.equal(reads, 1);
    const info = await api(peer, path);
    assert.equal(info.status, 200);
    const view = await info.json();
    assert.equal(view.messages.length, 1);
    assert.deepEqual(Object.keys(view.messages[0]).sort(), [
      "body",
      "cc",
      "date",
      "from",
      "subject",
      "to",
    ]);
    for (const [o, a, thread, subject] of [
      [owner, account, "allowed", "Visible scheduled reply"],
      [other, account, "allowed", "Other owner"],
      [owner, randomUUID(), "allowed", "Other mailbox"],
      [owner, account, "private", "Other thread"],
    ]) {
      await pool.query(
        `INSERT INTO lead_mail_outbox(id,admin_id,fingerprint,recipient_key,recipients,subject,send_at,mailbox_owner,mailbox_id,thread_id)
      VALUES($1,$2,'test','test',ARRAY['external@example.test'],$3,now(),$2,$4,$5)`,
        [randomUUID(), o, subject, a, thread],
      );
    }
    const activity = (await (await api(peer, path)).json()).activity;
    assert.deepEqual(
      activity.map((item: { subject: string }) => item.subject),
      ["Visible scheduled reply"],
    );
    const note = { clientId: randomUUID(), body: "Private discussion" };
    assert.equal((await api(peer, path + "/notes", "POST", note)).status, 200);
    assert.equal((await api(peer, path + "/notes", "POST", note)).status, 200);
    assert.equal((await (await api(owner, path)).json()).notes.length, 1);
    assert.equal((await api(other, path + "/notes", "POST", note)).status, 404);
    assert.equal(
      (await api(peer, path, "PATCH", { viewers: [other], version: 1 })).status,
      409,
    );
    assert.equal(
      (await api(owner, path, "PATCH", { viewers: [], version: 1 })).status,
      200,
    );
    assert.equal(
      (await api(owner, path, "PATCH", { viewers: [peer], version: 1 })).status,
      409,
    );
    assert.equal((await api(peer, path)).status, 404);
    assert.deepEqual((await (await api(peer)).json()).conversations, []);
    assert.equal(
      (
        await api(peer, path + "/notes", "POST", {
          ...note,
          clientId: randomUUID(),
        })
      ).status,
      404,
    );
  },
);
