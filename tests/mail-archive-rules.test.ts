import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import express from "express";
import pg from "pg";
import type { MailMessage } from "../shared/staff-mailboxes";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test("personal sender and domain rules process new incoming mail once and preserve manual triage", {skip: !database}, async t => {
  const url = new URL(database!);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
  const schema = "mail_rule_test_" + randomUUID().replaceAll("-", "");
  const admin = new pg.Client({connectionString: database});
  await admin.connect();
  await admin.query("CREATE SCHEMA " + schema);
  t.after(async () => {
    try { await admin.query("DROP SCHEMA " + schema + " CASCADE"); } finally { await admin.end(); }
  });
  url.searchParams.set("options", "-c search_path=" + schema);
  process.env.DATABASE_URL = url.href;
  const {pool} = await import("../server/db");
  t.after(() => pool.end());
  const {staffMailboxSchema} = await import("../server/staff-mailboxes/schema");
  for (const ddl of staffMailboxSchema) await pool.query(ddl);
  const {archiveRuleRouter} = await import("../server/staff-mailboxes/archive-rules");
  const {personalInboxPage, changeFolder, folderMessages} = await import("../server/staff-mailboxes/triage");
  const app = express();
  app.use(express.json(), (req, res, next) => { res.locals.owner = req.header("X-Fixture-Owner"); next(); });
  app.use("/:account/rules", archiveRuleRouter());
  app.use(((error, _req, res, _next) => res.status(error.status || 400).end()) as express.ErrorRequestHandler);
  const server = app.listen(0, "127.0.0.1");
  await new Promise(r => server.once("listening", r));
  t.after(() => new Promise<void>(r => server.close(() => r())));
  const address = server.address();
  assert.ok(address && typeof address !== "string");

  const owner = "dylan@test.example", other = "chris@test.example";
  const account = randomUUID(), separate = randomUUID(), shared = "team@company.example";
  const host = "http://127.0.0.1:" + address.port;
  const ruleRequest = (target = account, operator = owner, suffix = "", body?: object) =>
    fetch(host + "/" + target + "/rules" + suffix, {headers: {"X-Fixture-Owner": operator, "Content-Type": "application/json"},
      method: body ? "POST" : "GET", body: body && JSON.stringify(body)});
  const add = (kind: string, value: string) => ruleRequest(account, owner, "", {kind, value});
  assert.equal((await add("domain", "*.example.test")).status, 400);
  assert.equal((await add("sender", "bad")).status, 400);
  assert.equal((await add("domain", "News.Example")).status, 200);
  assert.equal((await add("domain", "news.example")).status, 200);
  assert.equal((await add("sender", "ANN@EXAMPLE.ORG")).status, 200);
  const getRules = (a = account, o = owner) => ruleRequest(a, o).then(r => r.json()).then(x => x.rules);
  const rules = await getRules();
  assert.equal(rules.length, 2);
  assert.deepEqual(rules.map((r: any) => r.value), ["news.example", "ann@example.org"]);
  assert.deepEqual(await getRules(account, other), []);
  assert.deepEqual(await getRules(separate), []);
  await ruleRequest(account, other, "/" + rules[0].id + "/remove", {});
  assert.equal((await getRules()).length, 2);
  // Use deterministic provider timestamps without sleeping or relying on clock skews.
  const start = Date.now() - 60000;
  await pool.query("UPDATE staff_mail_archive_rules SET created_at=$1", [new Date(start)]);
  const message = (id: string, from: string, delta: number, thread = id): MailMessage => ({
    id, threadId: thread, subject: id, from, to: shared, cc: "", bcc: "hidden", body: "message body",
    date: new Date(start + delta).toISOString(), replyTo: "", unread: true, attachments: [],
  });
  const matching = message("one", '"Work, Ann" <Ann@Example.org>', 1000);
  const inbox = (page: MailMessage[], o = owner, a = account) =>
    personalInboxPage(o, a, shared, page, false).then(list => list.map(m => m.id));
  const initial = [
    matching, message("two", "updates@News.Example", 3000), message("old", "updates@news.example", -2000),
    message("subdomain", "updates@sub.news.example", 2000), message("spoof", "ann@example.org.fake", 2000),
    {...message("draft", "ann@example.org", 5000), isDraft: true},
    message("own", shared, 3000), message("display", '"ann@example.org" <outside@other.example>', 2000),
  ];
  assert.deepEqual(await inbox(initial), ["old", "subdomain", "spoof", "draft", "own", "display"]);
  assert.deepEqual(await inbox([matching], other), ["one"]);
  assert.deepEqual(await inbox([matching], owner, separate), ["one"]);
  const saved = await folderMessages(owner, account, "done", "", 0);
  assert.deepEqual(saved.messages.map(m => m.id).sort(), ["one", "two"]);
  assert.ok(saved.messages.every(m => m.body === "" && m.bcc === ""));
  // Newer external participant reopens Done. Paging an older matching reply cannot hide it again.
  const reply = message("reply", "outside@other.example", 4000, "one");
  assert.deepEqual(await inbox([reply]), ["reply"]);
  assert.deepEqual(await inbox([matching]), ["one"]);
  const followup = message("again", "ann@example.org", 5000, "one");
  assert.deepEqual(await inbox([followup, reply]), []);
  const access = {provider: "google" as const, email: shared, accessToken: ""};
  await changeFolder(owner, account, access, {threadId: "one", folder: "inbox"});
  assert.deepEqual(await inbox([followup]), ["again"]);
  const newer = message("newer", "ann@example.org", Date.now() - start + 10000, "one");
  assert.deepEqual(await inbox([newer]), []);
  // A rule cannot override a manual snooze. An unrelated new reply still wakes it.
  await pool.query("UPDATE staff_mailbox_triage SET folder='snoozed',wake_at=now()+interval '1 day' WHERE thread_id='two'");
  assert.deepEqual(await inbox([message("newsletter", "press@news.example", 12000, "two")]), []);
  assert.equal((await folderMessages(owner, account, "snoozed", "", 0)).messages.length, 1);
  const wake = message("other", "reader@elsewhere.example", 14000, "two");
  assert.deepEqual(await inbox([wake]), ["other"]);
  // Ties between two participants favor keeping a conversation visible regardless of page order.
  const tied = message("a", "ann@example.org", 1900, "tie"), nonmatching = message("b", "peer@test.example", 1900, "tie");
  assert.deepEqual(await inbox([tied]), []);
  assert.deepEqual(await inbox([nonmatching]), ["b"]);
  assert.deepEqual(await inbox([tied]), ["a"]);
  await Promise.all(rules.map((r: any) => ruleRequest(account, owner, "/" + r.id + "/remove", {})));
  assert.deepEqual(await getRules(), []);
  assert.deepEqual(await inbox([message("after", "report@news.example", 10000)]), ["after"]);
  assert.equal((await pool.query("SELECT count(*) FROM staff_mail_rule_activity")).rows[0].count, "0");
});

test("bulk cleanup previews incoming conversations once and rejects a changed thread",async()=>{
  const {cleanupCandidates,cleanupStillMatches}=await import("../shared/mail-cleanup");
  const incoming={id:"first",threadId:"thread",date:"2028-04-05T12:00:00Z",from:"Sales <sales@example.test>",subject:"Offer"} as import("../shared/staff-mailboxes").MailMessage;
  const latest={...incoming,id:"latest",date:"2028-04-05T14:00:00Z"};
  const candidates=cleanupCandidates([incoming,latest,{...incoming,threadId:"draft",isDraft:true},
    {...incoming,threadId:"mine",from:"owner@example.test"},{...incoming,threadId:"bad",from:"invalid"}],"owner@example.test");
  assert.deepEqual(candidates,[{threadId:"thread",latestId:"latest",subject:"Offer",sender:"sales@example.test"}]);
  assert.equal(cleanupStillMatches(latest,candidates[0]),true);
  assert.equal(cleanupStillMatches(incoming,candidates[0]),false);
  assert.equal(cleanupStillMatches({...latest,from:"another@example.test"},candidates[0]),false);
});
