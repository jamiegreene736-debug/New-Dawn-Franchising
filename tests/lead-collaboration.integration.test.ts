import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";
import pg from "pg";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { authoredPhone, intakeInterest } from "../server/lead-intake-interest";
import { LEAD_INTAKE_ROOM_ID } from "../shared/lead-intake";
import { workspaceTextSchema } from "../server/workspace-text-schema";
import { teamChatSchema } from "../server/team-chat-schema";

test("intake interest distinguishes provider signals, authored interest, quoted requests and suppression", () => {
  assert.equal(authoredPhone("Please call me at (407) 555-0123."), "+14075550123");
  assert.equal(authoredPhone("My number is +44 20 7946 0123"), "+442079460123");
  assert.equal(authoredPhone("My cell: 407-555-0123"), "+14075550123");
  assert.equal(authoredPhone("Her number is +14075550123"), "");
  assert.equal(authoredPhone("Sure.\n\nOn Monday A wrote:\nMy number is +14075550123"), "");
  assert.equal(intakeInterest("Sounds good", "", 1), true);
  assert.equal(intakeInterest("I'm interested.", ""), true);
  assert.equal(intakeInterest("I'd love to learn more.", ""), true);
  assert.equal(intakeInterest("Please send details.", ""), true);
  assert.equal(intakeInterest("No thanks", "", 1), false);
  assert.equal(intakeInterest("I'm interested.", "", -1), false);
  assert.equal(intakeInterest("Interested!", "", 1, true), false);
  assert.equal(intakeInterest("Maybe.\n\nOn Monday, A wrote:\nI'm interested.", ""), false);
  assert.equal(intakeInterest("My client is interested.", ""), false);
});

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
    for (const ddl of [...teamChatSchema, ...workspaceTextSchema]) await pool.query(ddl);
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
    const { instantlyInterestAssignment } = await import("../server/instantly-interest-assignment");
    process.env.INSTANTLY_INTEREST_OWNER = owner;
    process.env.INSTANTLY_INTEREST_WORKSPACE = "fixture-workspace";
    process.env.INSTANTLY_INTEREST_WEBHOOK_TOKEN = randomUUID();
    app.post("/interest", instantlyInterestAssignment(new Set([owner, other])));
    app.post("/interest/sms", instantlyInterestAssignment(new Set([owner, other]), "sms"));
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
    // Historical Instantly replies and line-verified texts fold onto the same
    // CRM conversation after linking. Personal mail and unrelated lines stay private.
    const line = "PN-intake-test";
    process.env.QUO_PHONE_NUMBER_ID = line;
    const intakePath = "/rooms/" + LEAD_INTAKE_ROOM_ID + "/intake";
    await pool.query(`INSERT INTO staff_text_messages(line,id,phone,body,outgoing,at,status,opt_out)
      VALUES($1,'case','+14075550123','When can we meet?',false,now(),'received',false),
      ('PN-other','foreign','+14075550999','Restricted text',false,now(),'received',false)`, [line]);
    await pool.query(`INSERT INTO lead_inbox_events(id,source,email,at,subject,body)
      VALUES ('inst:lead-a','Cold email','avery@example.test',now(),'Franchise inquiry','Yes, I am interested.'),
      ('inst:lead-b','Cold email','avery@example.test',now(),'Re: Franchise inquiry','Please send details.'),
      ('inst:declined','Cold email','other@example.test',now(),'Re: hello','No thanks'),
      ('sms:foreign','Text','foreign@example.test',now(),'Text','Restricted text')`);
    await pool.query(`INSERT INTO lead_mail_outbox(id,admin_id,fingerprint,recipient_key,recipients,subject,state,send_at,created_at,mailbox_id)
      VALUES($1,$3,'a',$4,ARRAY['avery@example.test'],'Shared outreach','unconfirmed',now(),now()-interval '1 hour',NULL),
      ($2,$3,'b',$4,ARRAY['avery@example.test'],'Private subject','sent',now(),now(),'private-only')`, [randomUUID(), randomUUID(), author, linked]);
    await pool.query(`INSERT INTO staff_text_sends(request_id,staff,line,phone,body,state)
      VALUES($1,$2,$3,'+14075550123','Test','failed')`, [randomUUID(), author, line]);
    assert.equal((await api(intakePath, undefined, "outsider")).status, 401);
    assert.equal((await api("/rooms/" + dm.id + "/intake", undefined, other)).status, 404);
    const intake = async () => {
      const r = await api(intakePath);
      assert.equal(r.status, 200);
      return r.json();
    };
    const feed = await intake();
    assert.equal(feed.cards.length, 1);
    const card = feed.cards[0];
    assert.deepEqual(card.sources, ["Instantly", "Quo"]);
    assert.equal(card.key, linked);
    assert.equal(card.owner, owner);
    assert.equal(card.note, comment.body);
    assert.equal(card.phoneEvidence, "Inbound Quo text");
    assert.equal(card.emailStatus, "unconfirmed");
    assert.equal(card.smsStatus, "failed");
    assert.deepEqual((await intake()).cards, feed.cards);
    // Handoff status belongs to a qualifying event. Both the owner and the
    // last observed state are checked in the same transaction as the audit row.
    const statusPath=intakePath+"/status";
    const change={anchor:card.anchor,latestSignal:card.latestSignal,expectedId:null,resolved:true,id:randomUUID()};
    assert.equal((await api(statusPath,change,other)).status,403);
    assert.equal((await api(statusPath,{...change,anchor:"inst:declined"},owner)).status,404);
    assert.equal((await api(statusPath,{...change,anchor:"sms:foreign"},owner)).status,404);
    assert.equal((await api("/rooms/"+dm.id+"/intake/status",change,owner)).status,404);
    assert.equal((await api(statusPath,change,owner)).status,201);
    assert.equal((await api(statusPath,change,owner)).status,200);
    assert.equal((await api(statusPath,{...change,resolved:false},owner)).status,409);
    assert.equal((await api(statusPath,{...change,id:randomUUID()},owner)).status,409);
    const resolvedCard=(await intake()).cards[0];
    assert.equal(resolvedCard.status.actor,owner);
    assert.equal(resolvedCard.status.resolved,true);
    assert.ok(Number.isFinite(Date.parse(resolvedCard.status.at)));
    assert.equal(resolvedCard.newInbound,false);
    await pool.query(`INSERT INTO lead_inbox_events(id,source,email,at,subject,body) VALUES
      ('inst:followup','Cold email','avery@example.test',now()+interval '1 minute','New reply','Please send details.')`);
    const fresh=(await intake()).cards[0];
    assert.equal(fresh.status.id,change.id);
    assert.equal(fresh.newInbound,true);
    const reopen={...change,id:randomUUID(),resolved:false,expectedId:change.id};
    assert.equal((await api(statusPath,reopen,owner)).status,409);
    assert.equal((await api(statusPath,{...reopen,latestSignal:fresh.latestSignal},owner)).status,201);
    const history=await api(statusPath+"?anchor="+encodeURIComponent(fresh.anchor)).then(r=>r.json());
    assert.deepEqual(history.items.map((s:{id:string})=>s.id),[reopen.id,change.id]);
    assert.equal((await intake()).cards[0].status.resolved,false);

    // A different phone-only handoff keeps its earlier audit when CRM links it to email.
    const secondPhone="+14075550444", oldKey="tel:4075550444";
    await pool.query(`INSERT INTO lead_inbox_events(id,source,name,phone,at,subject,body)
      VALUES('sms:linked-case','Text','Case', $1,now()-interval '1 day','Text message','Hello')`,[secondPhone]);
    await pool.query(`INSERT INTO staff_text_messages(line,id,phone,body,outgoing,at,status,opt_out)
      VALUES($1,'linked-case',$2,'Hello',false,now()-interval '1 day','received',false)`,[line,secondPhone]);
    assert.equal((await api(discussion,{...claim,key:oldKey,id:randomUUID()})).status,201);
    const second=(await intake()).cards.find((c:{key:string})=>c.key===oldKey);
    const secondChange={...change,anchor:second.anchor,latestSignal:second.latestSignal,id:randomUUID()};
    assert.equal((await api(statusPath,secondChange,owner)).status,201);
    await pool.query("INSERT INTO lead_inbox_addresses(identity,email) VALUES($1,'linked-case@example.test')",[oldKey]);
    const afterLink=(await intake()).cards.find((c:{key:string})=>c.key==="email:linked-case@example.test");
    assert.equal(afterLink.status.id,secondChange.id);
    assert.equal((await api(statusPath,secondChange,owner)).status,200);
    // Release this fixture so the existing assignment work-queue checks still apply.
    assert.equal((await api(discussion,{...claim,key:afterLink.key,id:randomUUID(),owner:null,expectedOwner:owner})).status,201);
    process.env.LEAD_INTAKE_ENABLED = "false";
    try {
      assert.equal((await api(intakePath)).status, 404);
      assert.equal((await read(linked)).owner, owner);
    } finally { delete process.env.LEAD_INTAKE_ENABLED; }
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
    const racers = await Promise.all([owner, other].map(member =>
      api(discussion, { ...claim, key: linked, owner: member, id: randomUUID() }, member)));
    assert.deepEqual(racers.map(r => r.status).sort(), [201, 409]);
    assert.equal((await intake()).cards[0].owner, (await read(linked)).owner);
    // Instantly's received lane includes replies from our own staff on CC.
    // Production webhooks carry the lead and the body but no actual author.
    const event = {
      workspace: "fixture-workspace", event_type: "lead_interested",
      lead_email: " NEW+Lead@example.test ", firstName: "New", lastName: "Lead",
      campaign_id: "campaign", reply_text: "Please call me.\n\nOn Monday, Chris wrote:\n> Call my cell instead.",
    };
    const lead = event.lead_email.trim().toLowerCase();
    const inbound = {
      id: "inbound", lead, from_address_email: lead, eaccount: "dylan@usenewdawn.com",
      campaign_id: event.campaign_id, organization_id: event.workspace, ue_type: 2, i_status: 1,
      timestamp_email: "2026-12-16T19:24:06Z", body: {text: event.reply_text},
    };
    const copy = {
      ...inbound, id: "staff-cc", from_address_email: "Chris@NewDawnFranchising.com",
      to_address_email_list: lead, cc_address_email_list: inbound.eaccount, ai_interest_value: 1,
      timestamp_email: "2026-12-16T19:27:01Z",
      body: {text: "I'm in the waiting room. Can you call me at 212-555-0139?\n\nOn Wed, Lead wrote:\n> I am out."},
    };
    const { fromInstantly } = await import("../server/lead-inbox-instantly");
    const outgoing = fromInstantly(copy, event.workspace)!;
    assert.equal(outgoing.outgoing, true);
    assert.equal(outgoing.sender, "chris@newdawnfranchising.com");
    assert.equal(outgoing.email, lead);
    assert.equal(outgoing.intakeInterest, false);
    assert.equal(fromInstantly({...copy, to_address_email_list: inbound.eaccount}, event.workspace), null);
    assert.equal(fromInstantly({...inbound, ai_interest_value:-1}, event.workspace)?.intakeInterest, false);
    const { saveEvent } = await import("../server/lead-inbox-store");
    await saveEvent({...outgoing, outgoing:false, sender:inbound.eaccount, intakeInterest:true});
    await saveEvent(outgoing);
    assert.deepEqual((await pool.query("SELECT outgoing,sender,intake_interest,intake_phone FROM lead_inbox_events WHERE id=$1",[outgoing.id])).rows,
      [{outgoing:true,sender:outgoing.sender,intake_interest:false,intake_phone:null}]);
    process.env.INSTANTLY_API_KEY = "fixture";
    process.env.INSTANTLY_INTEREST_ZAP_URL = "https://hooks.zapier.com/hooks/fixture";
    const realFetch = global.fetch;
    t.after(() => {global.fetch = realFetch;});
    let messages: (typeof inbound | typeof copy)[] = [inbound, copy];
    const alerts: Record<string,string>[] = [];
    global.fetch = async (input, init) => {
      const url = new URL(String(input));
      if (url.origin === new URL(base).origin) return realFetch(input,init);
      if (url.href === process.env.INSTANTLY_INTEREST_ZAP_URL) {
        alerts.push(JSON.parse(String(init?.body)));
        return new Response("OK");
      }
      if (url.hostname !== "api.instantly.ai") throw Error("Unexpected network request");
      if (url.pathname.endsWith("/workspaces/current"))
        return Response.json({id:event.workspace,name:"New Dawn Franchising"});
      if (!url.pathname.endsWith("/emails") || url.searchParams.get("email_type") !== "received") throw Error("Unexpected query");
      return Response.json({items:messages});
    };
    const notify = (data = event, token = process.env.INSTANTLY_INTEREST_WEBHOOK_TOKEN, path="/interest") =>
      realFetch(new URL(path, base), {
        method: "POST", headers: {"Content-Type":"application/json", Authorization:"Bearer " + token},
        body: JSON.stringify(data),
      });
    const sms = (data = event) => notify(data, undefined, "/interest/sms");
    assert.equal((await notify(event, "invalid")).status, 403);
    assert.equal((await notify({...event, workspace:"another"})).status, 403);
    assert.equal((await notify({...event, event_type:"email_opened"})).status, 204);
    assert.equal((await notify({...event, lead_email:""})).status, 400);
    const falseAlert = {...event,reply_text:copy.body.text};
    assert.equal((await notify(falseAlert)).status, 204);
    assert.equal((await sms(falseAlert)).status, 204);
    await sms(); // older, genuine interest superseded by a staff copy
    for (const from of ["","someone@example.test",inbound.eaccount,other]) {
      messages = [{...inbound,from_address_email:from}];
      await sms();
    }
    messages = [{...inbound,body:{text:"Dylan and Chris,\n\nRespectfully, I am out."}}];
    await sms({...event,reply_text:messages[0].body.text});
    messages = [inbound];
    await sms({...event,reply_text:""});
    await sms({...event,campaign_id:"other"});
    await sms(falseAlert);
    assert.equal(alerts.length,0);
    assert.equal((await pool.query("SELECT * FROM instantly_interest_alerts")).rowCount, 0);
    assert.deepEqual((await Promise.all([sms(),sms(),sms()])).map(r=>r.status),[204,204,204]);
    assert.equal(alerts.length,1);
    assert.equal(alerts[0].reply_text,"Please call me.");
    assert.equal(alerts[0].reply_html,"Please call me.");
    assert.equal(alerts[0].reply_text_snippet,"Please call me.");
    assert.deepEqual((await Promise.all([notify(), notify(), notify()])).map(r=>r.status), [204,204,204]);
    const alertedKey = "email:new+lead@example.test";
    const alertAssignment = await read(alertedKey);
    assert.equal(alertAssignment.owner, owner);
    assert.equal(alertAssignment.updates.length, 1);
    assert.equal(alertAssignment.updates[0].author, "Instantly lead alert");
    const handoff = {...claim, key:alertedKey, expectedOwner:owner, owner:other, id:randomUUID()};
    assert.equal((await api(discussion, handoff)).status, 201);
    assert.equal((await notify()).status, 204);
    assert.equal((await read(alertedKey)).owner, other);
    assert.equal((await api(discussion, {...handoff, id:randomUUID(), expectedOwner:other, owner:null})).status, 201);
    assert.equal((await notify()).status, 204);
    assert.equal((await read(alertedKey)).owner, null);
    const previousOwner = (await read(linked)).owner;
    messages = [{...inbound,lead:linked.slice(6),from_address_email:linked.slice(6)}];
    assert.equal((await notify({...event,lead_email:linked.slice("email:".length)})).status, 204);
    assert.equal((await read(linked)).owner, previousOwner);

  },
);
