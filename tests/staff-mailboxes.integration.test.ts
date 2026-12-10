import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import pg from "pg";
import { simpleParser } from "mailparser";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test(
  "staff mailboxes isolate OAuth, credentials, real provider request shapes and private sender access",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "staff_mail_test_" + randomUUID().replaceAll("-", "");
    const admin = new pg.Client({ connectionString: database });
    await admin.connect();
    await admin.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      try {
        await admin.query("DROP SCHEMA " + schema + " CASCADE");
      } finally {
        await admin.end();
      }
    });
    url.searchParams.set("options", "-c search_path=" + schema);
    Object.assign(process.env, {
      DATABASE_URL: url.href,
      ADMIN_EMAIL: "owner@example.test",
      STAFF_OAUTH_BASE_URL: "https://portal.example.test",
      STAFF_MAILBOX_ENCRYPTION_KEY: randomBytes(32).toString("base64"),
      STAFF_GOOGLE_CLIENT_ID: "test-g",
      STAFF_GOOGLE_CLIENT_SECRET: "secret-g",
      STAFF_MICROSOFT_CLIENT_ID: "test-m",
      STAFF_MICROSOFT_CLIENT_SECRET: "secret-m",
      GMAIL_APP_PASSWORD: "fake-dylan",
      GMAIL_APP_PASSWORD_FRANCHISING: "fake-shared",
    });
    const { pool } = await import("../server/db");
    const { staffMailboxSchema } = await import("../server/staff-mailboxes/schema");
    const { createStaffMailboxRouter } = await import("../server/staff-mailboxes/routes");
    const { getStaffMailboxAccess, seal, unseal, tokenBinding } = await import(
      "../server/staff-mailboxes/access"
    );
    const { configuredImapAccounts } = await import("../server/staff-mailboxes/imap-access");
    const { saveMailDraft, sendMailDraft, attachToMailDraft } = await import(
      "../server/staff-mailboxes/provider"
    );
    t.after(() => pool.end());
    for (const ddl of staffMailboxSchema) await pool.query(ddl);
    const app = express();
    app.use(express.json());
    app.use(session({ secret: "fixture secret", resave: false, saveUninitialized: false }));
    app.post("/login", (req, res) => {
      req.session.adminId = req.body.id;
      res.end();
    });
    app.use("/mail", createStaffMailboxRouter());
    const srv = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => srv.once("listening", r));
    t.after(() => new Promise<void>((r) => srv.close(() => r())));
    const addr = srv.address();
    assert.ok(addr && typeof addr !== "string");
    const base = "http://127.0.0.1:" + addr.port;
    const login = async (id: string) =>
      (
        await fetch(base + "/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id }),
        })
      ).headers
        .get("set-cookie")!
        .split(";")[0];
    const owner = await login("admin"),
      other = await login("other@example.test");
    const native = globalThis.fetch;
    const calls: { url: URL; method: string; body: any; auth?: string }[] = [];
    let refreshCount = 0;
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
    const hdr = (name: string, value: string) => ({ name, value });
    const googleMsg = {
      id: "m1",
      threadId: "t1",
      internalDate: "12345",
      labelIds: ["UNREAD"],
      snippet: "Hello",
      payload: {
        mimeType: "text/plain",
        headers: [
          hdr("Subject", "Re: Test"),
          hdr("From", "Sender <peer@example.test>"),
          hdr("Message-ID", "<m1@example.test>"),
        ],
        body: { data: Buffer.from("Private fixture!").toString("base64url") },
        parts: [
          {
            filename: "inline.txt",
            partId: "2",
            body: { size: 6, data: Buffer.from("inline").toString("base64url") },
          },
        ],
      },
    };
    const gm = "https://gmail.googleapis.com/gmail/v1/users/me";
    let rawDraft = "";
    globalThis.fetch = async (input, init) => {
      const u = new URL(String(input));
      if (u.hostname === "127.0.0.1") return native(input, init);
      const form = init?.body instanceof URLSearchParams;
      const body = form
        ? Object.fromEntries(init!.body as URLSearchParams)
        : typeof init?.body === "string"
          ? JSON.parse(init.body)
          : undefined;
      const method = init?.method || "GET";
      calls.push({
        url: u,
        method,
        body,
        auth: new Headers(init?.headers).get("Authorization") || undefined,
      });
      if (form) {
        if (body.grant_type === "refresh_token") refreshCount++;
        return json({ access_token: "provider-token", refresh_token: "provider-refresh", expires_in: 3600 });
      }
      if (u.href.startsWith(gm)) {
        const path = u.pathname.replace("/gmail/v1/users/me", "");
        if (path === "/profile") return json({ emailAddress: "private@example.test" });
        if (path === "/messages") return json({ messages: [{ id: "m1" }], nextPageToken: "next-opaque" });
        if (path === "/messages/m1") return json(googleMsg);
        if (path === "/threads/t1") return json({ messages: [googleMsg] });
        if (path === "/drafts" || (path === "/drafts/d1" && method === "PUT")) {
          rawDraft = body.message.raw;
          return json({ id: "d1" });
        }
        if (path === "/drafts/d1" && method === "GET")
          return json({ id: "d1", message: { raw: rawDraft, threadId: "t1" } });
        if (path === "/drafts/send") return json({ id: "s1", threadId: "t1" });
      }
      if (u.hostname === "graph.microsoft.com") {
        if (u.pathname === "/v1.0/me") return json({ mail: "office@example.test" });
        if (u.pathname.endsWith("/createReply")) return json({ id: "msdraft" });
        if (u.pathname.endsWith("/send")) return new Response(null, { status: 202 });
        if (method === "PATCH") return json({ id: "msdraft" });
        if (u.pathname.endsWith("/messages"))
          return json({
            value: [
              {
                id: "ms1",
                conversationId: "ms-thread",
                subject: "Graph mail",
                isRead: false,
                body: { content: "Graph text" },
                attachments: [],
              },
            ],
          });
      }
      throw Error("Unexpected external test request: " + u.origin + u.pathname);
    };
    t.after(() => {
      globalThis.fetch = native;
    });
    const api = (cookie: string, path: string, body?: unknown) =>
      fetch(base + "/mail" + path, {
        method: body === undefined ? "GET" : "POST",
        credentials: "omit",
        redirect: "manual",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    assert.equal((await api("", "")).status, 401);
    const inventory = await api(owner, "").then((r) => r.json());
    assert.deepEqual(
      inventory.accounts.map((a: any) => a.email),
      ["franchising@newdawnfranchising.com"],
    );
    const dylan = configuredImapAccounts("dylan@newdawnfranchising.com").find((a) => !a.shared)!;
    assert.equal((await getStaffMailboxAccess(dylan.email, dylan.id)).transport, "imap");
    await assert.rejects(() => getStaffMailboxAccess("other@example.test", dylan.id), /Mailbox not found/);
    const connect = async (p: string) => {
      const start = await api(owner, "/connect", { provider: p }).then((r) => r.json());
      const oauth = new URL(start.url);
      const state = oauth.searchParams.get("state");
      assert.ok(state);
      assert.equal(oauth.searchParams.get("code_challenge_method"), "S256");
      const path = "/oauth/" + p + "?state=" + state + "&code=test";
      assert.equal((await api(other, path)).headers.get("location"), "/crm/mailboxes?connection=expired");
      assert.equal((await api(owner, path)).headers.get("location"), "/crm/mailboxes?connection=connected");
      assert.equal((await api(owner, path)).headers.get("location"), "/crm/mailboxes?connection=expired");
    };
    await connect("google");
    await connect("microsoft");
    const accountRows = await api(owner, "").then((r) => r.json());
    const account = accountRows.accounts.find((a: any) => a.email === "private@example.test"),
      ms = accountRows.accounts.find((a: any) => a.provider === "microsoft");
    assert.ok(account.id && ms.id);
    assert.equal((await api(other, "/" + account.id + "/messages")).status, 404);
    assert.equal((await api(other, "/" + account.id + "/disconnect", {})).status, 404);
    const { rows } = await pool.query("SELECT * FROM staff_mailboxes WHERE id=$1", [account.id]);
    assert.ok(!rows[0].tokens.includes("provider-token"));
    const bind = tokenBinding("owner@example.test", "google", account.email);
    assert.throws(() => unseal(rows[0].tokens, tokenBinding("other@example.test", "google", account.email)));
    await pool.query("UPDATE staff_mailboxes SET tokens=$2 WHERE id=$1", [
      account.id,
      seal(JSON.stringify({ access: "old", refresh: "old-refresh", expires: 0 }), bind),
    ]);
    const [access] = await Promise.all([
      getStaffMailboxAccess("owner@example.test", account.id),
      getStaffMailboxAccess("owner@example.test", account.id),
    ]);
    assert.equal(refreshCount, 1);
    const page = await api(owner, "/" + account.id + "/messages?folder=inbox&q=subject").then((r) =>
      r.json(),
    );
    assert.equal(page.messages[0].subject, "Re: Test");
    assert.ok(page.next);
    assert.equal(
      (await api(owner, "/" + account.id + "/messages?folder=sent&cursor=" + encodeURIComponent(page.next)))
        .status,
      400,
    );
    assert.equal(
      (await api(owner, "/" + account.id + "/threads/t1").then((r) => r.json())).messages[0].body,
      "Private fixture!",
    );
    const smallFile = await api(owner, "/" + account.id + "/attachments/m1/part%3A2?name=inline.txt");
    assert.equal(await smallFile.text(), "inline");
    const data = {
      to: ["peer@example.test"],
      cc: [],
      bcc: ["blind@example.test"],
      subject: "Re: Test",
      body: "Reply text",
      replyId: "m1",
    };
    const draftId = await saveMailDraft(access, data);
    assert.equal(draftId, "d1");
    assert.equal((await simpleParser(Buffer.from(rawDraft, "base64url"))).inReplyTo, "<m1@example.test>");
    await attachToMailDraft(access, draftId, "note.txt", Buffer.from("file"));
    const parsed = await simpleParser(Buffer.from(rawDraft, "base64url"));
    assert.ok(parsed.bcc);
    assert.equal(parsed.attachments[0].content.toString(), "file");
    await sendMailDraft(access, draftId);
    assert.ok(calls.some((c) => c.url.href === gm + "/drafts/send" && c.body.id === draftId));
    const msAccess = await getStaffMailboxAccess("owner@example.test", ms.id);
    assert.equal(
      (await api(owner, "/" + ms.id + "/threads/ms-thread").then((r) => r.json())).messages[0].body,
      "Graph text",
    );
    const msDraft = await saveMailDraft(msAccess, data);
    await sendMailDraft(msAccess, msDraft);
    assert.ok(
      calls.some(
        (c) => c.method === "PATCH" && c.body.bccRecipients[0].emailAddress.address === "blind@example.test",
      ),
    );
    assert.ok(calls.some((c) => c.url.pathname === "/v1.0/me/messages/msdraft/send"));
    assert.equal((await api(owner, "/" + account.id + "/disconnect", {})).status, 200);
    assert.equal((await api(owner, "/" + account.id + "/messages")).status, 404);
  },
);
