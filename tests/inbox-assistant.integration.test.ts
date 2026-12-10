import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import { Pool } from "pg";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { inboxAiSchema } from "../server/inbox-ai-schema";

const dsn = process.env.DESK_TEST_DATABASE_URL;
test(
  "the authenticated assistant grounds results, caches personal labels and returns drafts without sending mail",
  { skip: !dsn },
  async (t) => {
    const name = "ai_fixture_" + randomUUID().replaceAll("-", "");
    const setup = new Pool({ connectionString: dsn });
    await setup.query("CREATE SCHEMA " + name);
    const url = new URL(dsn!);
    url.searchParams.set("options", "-c search_path=" + name);
    process.env.DATABASE_URL = url.href;
    t.after(async () => {
      try {
        await setup.query("DROP SCHEMA " + name + " CASCADE");
      } finally {
        await setup.end();
      }
    });
    let classifications = 0;
    let citedSources = "";
    const ai = express();
    ai.use(express.json());
    ai.post("/chat/completions", (req, res) => {
      const input = JSON.parse(req.body.messages[1].content);
      let answer: unknown;
      if (input.items) {
        classifications++;
        answer = {
          labels: input.items.map((_: unknown, index: number) => ({
            index,
            category: input.customLabels?.[0]?.name ?? "Scheduling",
          })),
        };
      } else if (input.question) {
        citedSources = JSON.stringify(input.evidence);
        answer = {claims:[{text:"Avery requested Thursday.",citations:[{index:0,quote:"unique Thursday"}]}]};
      } else if (input.query) answer = { terms: ["unique Thursday"] };
      else if (input.mode)
        answer = { text: "What time on Thursday works for you?" };
      else
        answer = {
          summary: "Avery asked to meet Thursday.",
          replies: ["What time works for you?"],
          evidence: [{ index: 0, quote: "unique Thursday" }],
          category: "Scheduling",
        };
      res.json({ choices: [{ message: { content: JSON.stringify(answer) } }] });
    });
    const model = ai.listen(0, "127.0.0.1");
    await new Promise<void>((r) => model.once("listening", r));
    t.after(() => new Promise<void>((r) => model.close(() => r())));
    delete process.env.ANTHROPIC_API_KEY;
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY = "fixture";
    process.env.AI_INTEGRATIONS_OPENAI_BASE_URL =
      "http://127.0.0.1:" + (model.address() as AddressInfo).port;
    const { pool } = await import("../server/db");
    const {staffMailboxSchema} = await import("../server/staff-mailboxes/schema");
    t.after(() => pool.end());
    for (const table of [
      schema.leads,
      schema.crmClients,
      schema.phoneCalls,
      schema.contacts,
      schema.crmDirectEmails,
      schema.crmClientActivities,
      schema.contactActivities,
      schema.agentDnc,
      schema.prospects,
      schema.brokers,
      schema.agentLeads,
      schema.partnerLeads,
      schema.outreachLeads,
      schema.dripSends,
      schema.agentMessages,
      schema.outreachSequenceEvents,
      schema.partnerSequenceEvents,
      schema.callQueue,
      schema.callQueueAttempts,
    ]) {
      const definition = getTableConfig(table);
      await pool.query(
        "CREATE TABLE " +
          definition.name +
          " (" +
          definition.columns
            .map((c) => '"' + c.name + '" ' + c.getSQLType())
            .join(",") +
          ")",
      );
    }
    await pool.query(inboxAiSchema);
    const { teamChatSchema } = await import("../server/team-chat-schema");
    const { workspaceCalendarSchema } = await import("../server/workspace-calendar");
    await pool.query(workspaceCalendarSchema);
    for (const statement of teamChatSchema) await pool.query(statement);
    const owner = "first@example.test", other = "other@example.test";
    for(const [accessMode,channel,content] of [["private","private-test","private team fact"],["public","public-test","public team fact"]]){
      const room = await pool.query("INSERT INTO team_chat_rooms(kind,name,access_mode) VALUES('channel',$1,$2) RETURNING id",[channel,accessMode]);
      await pool.query("INSERT INTO team_chat_messages(room_id,author_id,body,client_id) VALUES($1,$2,$3,$4)",[room.rows[0].id,owner,"unique Thursday "+content,randomUUID()]);
    }
    for (const staff of [owner,other]) await pool.query("INSERT INTO staff_calendar_events(owner_id,id,title,starts_at,ends_at) VALUES($1,$2,$3,now()+interval '1 day',now()+interval '2 days')",
      [staff,randomUUID(),"Calendar for "+staff]);

    for (const statement of staffMailboxSchema) await pool.query(statement);
    const { saveEvent } = await import("../server/lead-inbox-store");
    const { inboxAssistantRouter } =
      await import("../server/inbox-assistant-routes");
    const email = "avery@example.test";
    await saveEvent({
      id: "ai:mail",
      name: "Avery",
      email,
      subject: "Scheduling",
      source: "Email",
      at: "2026-06-03T19:00:00Z",
      body: "A unique Thursday opening",
      phone: "",
      outgoing: false,
      sender: email,
      thread: "a",
      campaign: "",
      messageId: "",
    });
    const api = express();
    api.use(express.json());
    api.use(
      "/assist",
      (req, res, next) => {
        const adminId = req.header("x-test-admin");
        if (!adminId) {
          res.sendStatus(401);
          return;
        }
        Object.assign(req, { session: { adminId } });
        next();
      },
      inboxAssistantRouter(new Set([owner, other])),
    );
    const server = api.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(() => new Promise<void>((r) => server.close(() => r())));
    const request = (
      path: string,
      body: unknown,
      owner = "first@example.test",
    ) =>
      fetch(
        "http://127.0.0.1:" +
          (server.address() as AddressInfo).port +
          "/assist/" +
          path,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-test-admin": owner,
          },
          body: JSON.stringify(body),
        },
      );
    const target = { leadKey: "email:" + email };
    assert.equal((await request("brief", { target }, "")).status, 401);
    assert.equal(
      (await request("brief", { target, automatic: true })).status,
      409,
    );
    assert.equal((await request("organize", { automatic: true })).status, 409);
    assert.deepEqual(
      await (
        await request("preferences", { setting: "autoReplies", enabled: true })
      ).json(),
      { autoLabels: false, autoReplies: true },
    );
    assert.deepEqual(
      await (
        await request("preferences", { setting: "autoLabels", enabled: true })
      ).json(),
      { autoLabels: true, autoReplies: true },
    );
    assert.equal(
      (
        await request(
          "brief",
          { target, automatic: true },
          "other@example.test",
        )
      ).status,
      409,
    );
    const summary = await (
      await request("brief", { target, automatic: true })
    ).json();
    assert.equal(summary.evidence[0].quote, "unique Thursday");
    const found = await (
      await request("search", { query: "What emails discuss Thursday?" })
    ).json();
    assert.equal(found.hits[0].id, target.leadKey);
    const cited=await (await request("search",{query:"Which day?",answer:{team:true,calendar:true}})).json();
    assert.equal(cited.answer.claims[0].sources[0].threadId,target.leadKey);
    assert.match(citedSources,/public team fact/);
    assert.doesNotMatch(citedSources,/private team fact/);
    assert.match(citedSources,/Calendar for first/);
    assert.doesNotMatch(citedSources,/Calendar for other/);

    const grouped = await (
      await request("organize", { automatic: true })
    ).json();
    assert.equal(grouped.hits[0].category, "Scheduling");
    await request("organize", {});
    assert.equal(classifications, 1);
    await request("organize", {}, "other@example.test");
    assert.equal(classifications, 2);
    const label = {name:"Appointments",description:"Conversations about meeting times"};
    assert.equal((await request("custom-labels",{labels:[label]})).status,200);
    assert.equal((await (await request("organize",{})).json()).hits[0].category,"Appointments");
    assert.equal((await (await request("organize",{},other)).json()).hits[0].category,"Scheduling");
    assert.equal((await request("custom-labels",{labels:[label,label]})).status,400);
    const privateMailbox = randomUUID();
    await pool.query(
      "INSERT INTO staff_mailboxes(id,owner_id,provider,email,tokens) VALUES($1,$2,'google',$2,'fixture')",
      [privateMailbox, "other@example.test"],
    );
    assert.equal(
      (
        await request("search", {
          query: "Thursday",
          accountId: privateMailbox,
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await request("brief", {
          target: { accountId: privateMailbox, threadId: "hidden" },
        })
      ).status,
      404,
    );
    assert.equal(
      (
        await request("draft", {
          target: { compose: true, accountId: privateMailbox },
          mode: "compose",
          instruction: "Write a note",
        })
      ).status,
      404,
    );
    assert.equal(
      (await request("draft", { target: { compose: true }, mode: "compose" }))
        .status,
      400,
    );
    assert.equal(
      (await request("draft", { target, mode: "follow-up" })).status,
      200,
    );
    assert.equal(
      (await pool.query("SELECT count(*) FROM lead_mail_outbox")).rows[0].count,
      "0",
    );
  },
);
