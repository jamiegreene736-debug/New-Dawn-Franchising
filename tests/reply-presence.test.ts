import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import { Client } from "pg";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test("reply indicators isolate rooms and sessions and expire without a provider request", {skip: !database}, async (t) => {
  const dsn = new URL(database!);
  assert.ok(["localhost","127.0.0.1"].includes(dsn.hostname));
  const schema = "presence_test_" + randomUUID().replaceAll("-", "");
  const admin = new Client({connectionString: database});
  await admin.connect();
  await admin.query("CREATE SCHEMA " + schema);
  dsn.searchParams.set("options", "-c search_path=" + schema);
  Object.assign(process.env, {DATABASE_URL: dsn.href, SESSION_SECRET: "ephemeral test signing key"});
  const {pool} = await import("../server/db");
  const {replyPresenceSchema, replyPresenceRouter, sharedLeadReplyTicket, sharedMailReplyTicket} = await import("../server/reply-presence");
  t.after(async () => {
    await pool.end();
    try { await admin.query("DROP SCHEMA " + schema + " CASCADE"); } finally { await admin.end(); }
  });
  for (const sql of replyPresenceSchema) await pool.query(sql);
  const app = express();
  app.use(express.json(), session({secret: "ephemeral cookie key", resave:false, saveUninitialized:false}));
  const shared = "franchising@newdawnfranchising.com";
  app.post("/fixture-login", (req,res) => {
    req.session.adminId = req.body.staff;
    const lead = {key:"email:fixture@example.test"};
    res.json({
      crm: sharedLeadReplyTicket(req, {lead,anchors:["inst:fixture"]}),
      reminder: sharedLeadReplyTicket(req, {lead,anchors:["reminder:private","directory:" + lead.key]}),
      shared: sharedMailReplyTicket(req, {transport:"imap", email:shared}, "tid:123"),
      unrelated: sharedMailReplyTicket(req, {transport:"imap", email:shared}, "tid:456"),
      personal: sharedMailReplyTicket(req, {transport:"imap",email:req.body.staff}, "tid:123"),
      oauth: sharedMailReplyTicket(req, {transport:"oauth",email:shared}, "tid:123"),
      missing: sharedMailReplyTicket(req, {transport:"imap",email:shared}, undefined),
    });
  });
  app.use("/presence",replyPresenceRouter());
  const server = app.listen(0,"127.0.0.1");
  await new Promise<void>(resolve => server.once("listening",resolve));
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const addr = server.address();
  assert.ok(addr && typeof addr !== "string");
  const base = "http://127.0.0.1:" + addr.port;
  const post = (url:string, data:unknown, cookie = "") => fetch(base + url,{
    method:"POST", headers:{"content-type":"application/json",cookie}, body:JSON.stringify(data),
  });
  async function login(staff:string) {
    const res = await post("/fixture-login",{staff});
    const ticket = await res.json();
    assert.deepEqual(Object.keys(ticket).sort(),["crm","shared","unrelated"]);
    return {ticket,cookie:res.headers.get("set-cookie")!.split(";")[0],editor:randomUUID()};
  }
  const alice = await login("alice@example.test"), bob = await login("bob@example.test");
  const send = (user:typeof alice, state:string, ticket = user.ticket.shared, editor = user.editor) =>
    post("/presence",{state,ticket,editor},user.cookie);
  const names = async(user:typeof alice, ticket = user.ticket.shared) =>
    (await (await send(user,"view",ticket)).json()).replying;
  assert.equal((await post("/presence",{ticket:alice.ticket.shared,editor:alice.editor,state:"reply"})).status,401);
  assert.equal((await send(bob,"reply",alice.ticket.shared)).status,403);
  assert.equal((await post("/presence",{ticket:alice.ticket.shared,editor:alice.editor,state:"reply",body:"private draft"},alice.cookie)).status,400);
  assert.deepEqual(await names(bob),[]);
  assert.equal((await send(alice,"reply")).status,200);
  assert.deepEqual(await names(alice),[]);
  assert.deepEqual(await names(bob),["alice@example.test"]);
  assert.deepEqual(await names(bob,bob.ticket.crm),[]);
  assert.deepEqual(await names(bob,bob.ticket.unrelated),[]);
  const second = randomUUID();
  await send(alice,"reply",alice.ticket.shared,second);
  await send(alice,"leave");
  assert.deepEqual(await names(bob),["alice@example.test"]);
  await send(alice,"leave",alice.ticket.shared,second);
  assert.deepEqual(await names(bob),[]);
  await send(alice,"reply",alice.ticket.crm);
  assert.deepEqual(await names(bob,bob.ticket.crm),["alice@example.test"]);
  await pool.query("UPDATE staff_reply_presence SET expires_at=now()-interval '1 second'");
  assert.deepEqual(await names(bob,bob.ticket.crm),[]);
});
