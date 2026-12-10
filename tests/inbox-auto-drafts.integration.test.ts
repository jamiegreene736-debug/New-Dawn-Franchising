import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import { Pool } from "pg";
import { inboxAiSchema } from "../server/inbox-ai-schema";

const dsn = process.env.DESK_TEST_DATABASE_URL;
test(
  "private opt-in automatic drafts revalidate the source, preserve human drafts, and deduplicate model calls",
  { skip: !dsn, timeout: 30000 },
  async (t) => {
    const name = "auto_reply_" + randomUUID().replaceAll("-", "");
    const setup = new Pool({ connectionString: dsn });
    await setup.query("CREATE SCHEMA " + name);
    const dbUrl = new URL(dsn!);
    dbUrl.searchParams.set("options", "-c search_path=" + name);
    process.env.DATABASE_URL = dbUrl.href;
    process.env.STAFF_MAILBOX_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "test";
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL = "https://mock-model.example.test/v1";
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENAI_API_KEY;
    const { pool } = await import("../server/db");
    const { staffMailboxSchema } = await import("../server/staff-mailboxes/schema");
    const { seal, tokenBinding } = await import("../server/staff-mailboxes/access");
    const { inboxAssistantRouter } = await import("../server/inbox-assistant-routes");
    t.after(async () => {
      await pool.end();
      await setup.query("DROP SCHEMA " + name + " CASCADE");
      await setup.end();
    });
    await pool.query(inboxAiSchema);
    for (const ddl of staffMailboxSchema) await pool.query(ddl);
    const owner = "alice@example.test",
      other = "bob@example.test",
      email = "team@example.test",
      account = randomUUID();
    await pool.query(
      "INSERT INTO staff_mailboxes(id,owner_id,provider,email,tokens) VALUES($1,$2,'google',$3,$4)",
      [
        account,
        owner,
        email,
        seal(
          JSON.stringify({ access: "stub", refresh: "stub", expires: Date.now() + 3600000 }),
          tokenBinding(owner, "google", email),
        ),
      ],
    );
    const native = globalThis.fetch;
    let from = "partner@example.test",
      sourceId = "msgA",
      lastText = "Can we coordinate a call?",
      draft = false;
    let bulk = false, sentDaysAgo = 0, scanning=false, showOnFirstPage=true;
    let modelCalls = 0,
      delay = false,
      started: (() => void) | undefined,
      release: (() => void) | undefined;
    t.mock.method(globalThis, "fetch", async (url: string | URL | Request, init?: RequestInit) => {
      const u = new URL(typeof url === "string" ? url : url instanceof Request ? url.url : url);
      if (u.hostname === "127.0.0.1") return native(url, init);
      if (u.hostname === "mock-model.example.test") {
        modelCalls++;
        const payload = JSON.parse(String(init?.body));
        const prompt = JSON.parse(payload.messages[1].content);
        assert.equal(prompt.writingStyle, "Use short sentences.");
        assert.match(prompt.todayUtc, /^\d{4}-\d{2}-\d{2}$/);
        assert.equal(prompt.evidence.at(-1).body, lastText);
        if (delay) {
          started!();
          await new Promise<void>((r) => (release = r));
        }
        const result = lastText.includes("FYI") ? null : "What time works for a call?";
        return Response.json({ choices: [{ message: { content: JSON.stringify({ text: result }) } }] });
      }
      assert.equal(u.hostname, "gmail.googleapis.com");
      assert.equal(init?.method, "GET", "assistant must never write to a provider");
      if(scanning && u.pathname==="/gmail/v1/users/me/messages") {
        return Response.json({messages:showOnFirstPage ? [{id:sourceId}] : []});
      }
      if(scanning && u.pathname==="/gmail/v1/users/me/messages/"+sourceId){
        return Response.json({id:sourceId,threadId:"t1",internalDate:String(Date.now()-sentDaysAgo*86400000),
          labelIds:["SENT"],payload:{headers:[{name:"from",value:from},{name:"subject",value:"Introduction"}]}});
      }
      assert.equal(u.pathname, "/gmail/v1/users/me/threads/t1");
      return Response.json({
        messages: [
          {
            id: sourceId,
            threadId: "t1",
            internalDate: String(Date.now()-sentDaysAgo*86400000),
            labelIds: draft ? ["DRAFT"] : ["INBOX"],
            payload: {
              mimeType: "text/plain",
              body: { data: Buffer.from(lastText).toString("base64url") },
              headers: [
                { name: "from", value: from },
                { name: "to", value: "recipient@example.test" },
                ...(bulk ? [{ name: "List-Id", value: "partners.example.test" }] : []),
                { name: "subject", value: "Introduction" },
              ],
            },
          },
        ],
      });
    });
    const app = express();
    app.use(express.json());
    app.use(
      "/api",
      (req, _res, next) => {
        Object.assign(req, { session: { adminId: req.header("x-who") || owner } });
        next();
      },
      inboxAssistantRouter(),
    );
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(() => new Promise<void>((r) => server.close(() => r())));
    const post = (path: string, body: unknown, who = owner) =>
      native("http://127.0.0.1:" + (server.address() as AddressInfo).port + "/api/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-who": who },
        body: JSON.stringify(body),
      });
    const cfg = { accountId: account, enabled: true, writingStyle: "Use short sentences." };
    const get = (expectedVersion?: string) =>
      post("auto-draft", { accountId: account, threadId: "t1", sourceId, expectedVersion });
    assert.equal((await get()).status, 409);
    assert.equal(modelCalls, 0);
    assert.equal((await post("reply-settings", cfg, other)).status, 404);
    assert.equal((await post("reply-settings", cfg)).status, 200);
    // Freeze real provider dates: a changed message must invalidate a previously prepared draft.
    const clock = Date.now();
    t.mock.method(Date, "now", () => clock);
    delay = true;
    const active = new Promise<void>((r) => (started = r));
    const first = get();
    await active;
    assert.deepEqual(await (await get()).json(), { state: "pending" });
    delay = false;
    release!();
    const entry = await (await first).json();
    assert.equal(entry.state, "ready");
    assert.equal(entry.sourceId, sourceId);
    assert.deepEqual(await (await get(entry.version)).json(), entry);
    assert.equal(modelCalls, 1);
    const { rows } = await pool.query("SELECT body FROM staff_mail_auto_drafts");
    assert.ok(rows[0].body);
    assert.ok(!rows[0].body.includes("What time"));
    assert.equal(
      (
        await post(
          "auto-draft/dismiss",
          { accountId: account, threadId: "t1", expectedVersion: entry.version },
          other,
        )
      ).status,
      404,
    );
    draft = true;
    assert.deepEqual(await (await get(entry.version)).json(), { state: "none" });
    draft = false;
    lastText = "A different question";
    assert.deepEqual(await (await get(entry.version)).json(), { state: "none" });
    assert.equal(modelCalls, 1);
    lastText = "Can we coordinate a call?";
    await post("auto-draft/dismiss", { accountId: account, threadId: "t1", expectedVersion: entry.version });
    assert.deepEqual(await (await get()).json(), { state: "none" });
    sourceId = "msgB";
    from = "no-reply@example.test";
    assert.deepEqual(await (await get()).json(), { state: "none" });
    assert.equal(modelCalls, 1);
    from = "partner@example.test";
    bulk = true;
    assert.deepEqual(await (await get()).json(), { state: "none" });
    assert.equal(modelCalls, 1);
    bulk = false;
    from = email;
    assert.deepEqual(await (await get()).json(), { state: "none" });
    from = "partner@example.test";
    lastText = "FYI: I have the information.";
    assert.deepEqual(await (await get()).json(), { state: "none" });
    assert.deepEqual(await (await get()).json(), { state: "none" });
    assert.equal(modelCalls, 2);
    sourceId = "msgC";
    delete process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
    assert.equal((await get()).status, 503);
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "test";
    await pool.query("UPDATE staff_mail_auto_draft_budget SET attempts=30");
    assert.equal((await get()).status, 429);
    assert.equal(modelCalls, 2);
    await pool.query("DELETE FROM staff_mail_auto_draft_budget");
    await post("reply-settings",{...cfg,proactive:true});
    from=email;
    sentDaysAgo=5;
    sourceId="awaiting-reply";
    lastText="Would the team like to meet?";
    scanning=true;
    const {scanAssistantMailbox}=await import("../server/inbox-assistant-worker");
    await scanAssistantMailbox(new Set([other]));
    const beforeScan=modelCalls;
    await scanAssistantMailbox(new Set([owner]));
    assert.equal(modelCalls,beforeScan+1);
    await scanAssistantMailbox(new Set([owner]));
    assert.equal(modelCalls,beforeScan+1);
    scanning=false;
    const followup=await (await get()).json();
    assert.equal(followup.state,"ready");
    const queue=await native("http://127.0.0.1:"+(server.address() as AddressInfo).port+"/api/suggestions?accountId="+account,{headers:{"x-who":owner}});
    assert.deepEqual((await queue.json()).items,[{threadId:"t1",purpose:"Follow up",subject:"Introduction"}]);
    // A previously generated suggestion still needs day-aware review after it drops off both discovery pages.
    const makeStale = async () => {
      await pool.query("UPDATE staff_mail_auto_drafts SET attempted_at=now()-interval '25 hours',reviewed_at=NULL");
      await pool.query("UPDATE staff_mail_ai_settings SET scan_at=NULL");
    };
    scanning = true;
    showOnFirstPage = false;
    const callsBeforeRefresh = modelCalls;
    await makeStale();
    await scanAssistantMailbox(new Set([owner]));
    const refreshed = await (await get()).json();
    assert.equal(refreshed.state, "ready");
    assert.notEqual(refreshed.version, followup.version);
    assert.deepEqual(await (await get(followup.version)).json(), {state:"none"});
    assert.equal(modelCalls, callsBeforeRefresh + 1);
    await post("auto-draft/dismiss", {accountId:account,threadId:"t1",expectedVersion:refreshed.version});
    await makeStale();
    await scanAssistantMailbox(new Set([owner]));
    assert.deepEqual(await (await get()).json(), {state:"none"});
    assert.equal(modelCalls, callsBeforeRefresh + 1);
    // A provider draft created by the human invalidates the suggestion. Provider calls remain read-only.
    lastText = "Did you decide on a time?";
    assert.equal((await (await get()).json()).state, "ready");
    draft = true;
    await makeStale();
    await scanAssistantMailbox(new Set([owner]));
    assert.equal((await pool.query("SELECT count(*) FROM staff_mail_auto_drafts WHERE state='ready'")).rows[0].count, "0");
    scanning = false;
    const hidden=await native("http://127.0.0.1:"+(server.address() as AddressInfo).port+"/api/suggestions?accountId="+account,{headers:{"x-who":other}});
    assert.equal(hidden.status,404);
    await post("reply-settings", { ...cfg, enabled: false });
    assert.equal((await get()).status, 409);
    assert.equal((await pool.query("SELECT count(*) FROM staff_mail_auto_drafts")).rows[0].count, "0");
  },
);
