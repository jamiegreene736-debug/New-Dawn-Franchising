import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import pg from "pg";
import type { TeamChatMessage, TeamChatRoom, TeamChatWorkspace } from "../shared/team-chat";
import { teamChatSchema } from "../server/team-chat-schema";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;

test("chat API scopes rooms, threads, retries and read cursors to real CRM members", { skip: !database }, async t => {
  const url = new URL(database!);
  assert.ok(["127.0.0.1", "localhost"].includes(url.hostname));
  const schema = "team_chat_test_" + randomUUID().replaceAll("-", "");
  const setup = new pg.Client({ connectionString: database });
  await setup.connect();
  await setup.query(`CREATE SCHEMA ${schema}`);
  t.after(async () => {
    try { await setup.query(`DROP SCHEMA ${schema} CASCADE`); } finally { await setup.end(); }
  });
  url.searchParams.set("options", "-c search_path=" + schema);
  process.env.DATABASE_URL = url.href;
  const { pool } = await import("../server/db");
  const { createTeamChatRouter } = await import("../server/team-chat");
  t.after(() => pool.end());
  for (const sql of teamChatSchema) await pool.query(sql);
  // The real login assigns the literal 'admin' for the primary login and
  // normalized addresses for named logins. Simulate only this session boundary.
  const app = express();
  const primary = "owner@example.test", chris = "chris@example.test", dylan = "dylan@example.test";
  app.use(express.json());
  app.use(session({ secret:"disposable chat test session", saveUninitialized:false, resave:false }));
  app.post("/test-login", (req, res) => {
    req.session.adminId = req.body.adminId;
    req.session.brokerId = req.body.brokerId;
    res.json({ok:true});
  });
  app.post("/test-logout", (req, res) => req.session.destroy(() => res.json({ok:true})));
  app.use("/chat", createTeamChatRouter(primary, [chris, dylan]));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(r => server.once("listening", r));
  t.after(() => new Promise<void>(r => server.close(() => r())));
  const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port + "/chat";
  const login = async (session: {adminId?: string; brokerId?: string}) => {
    const response = await fetch(new URL("/test-login", base), {
      method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify(session),
    });
    return response.headers.get("set-cookie")!.split(";")[0];
  };
  const cookies = new Map<string, string>();
  for (const adminId of ["admin", chris, dylan, "removed@example.test"]) cookies.set(adminId, await login({adminId}));
  const api = (user: string, path = "", body?: unknown) => fetch(base + path, {
    method: body === undefined ? "GET" : "POST",
    headers: { cookie:cookies.get(user)!, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const workspace = async (user: string): Promise<TeamChatWorkspace> => (await api(user)).json();

  assert.equal((await fetch(base)).status, 401);
  assert.equal((await fetch(base, {headers: {cookie:await login({brokerId:"broker"})}})).status, 401);
  assert.equal((await api("removed@example.test")).status, 401);
  const initial = await workspace("admin");
  assert.equal(initial.me, primary);
  assert.equal(initial.members.length, 3);
  const general = initial.rooms.find(r => r.name === "general")!;
  assert.ok(general);
  const created = await api("admin", "/channels", { name:"lead-support", description:"Handoffs" });
  assert.equal(created.status, 201);
  assert.equal((await api(chris, "/channels", { name:"lead-support" })).status, 409);
  assert.ok((await workspace(dylan)).rooms.some(r => r.name === "lead-support"));
  assert.equal((await api(chris, "/dms", { memberId:"outside@example.test" })).status, 400);
  const pairs = await Promise.all([api("admin", "/dms", { memberId:chris }), api(chris, "/dms", {memberId:primary})]);
  const [dm, same]: TeamChatRoom[] = await Promise.all(pairs.map(r => r.json()));
  assert.equal(dm.id, same.id);
  assert.equal(dm.name, "Chris");
  assert.equal(same.name, "Owner");
  assert.ok(!(await workspace(dylan)).rooms.some(r => r.id === dm.id));

  const timeline = "/rooms/" + dm.id + "/messages";
  const generalTimeline = "/rooms/" + general.id + "/messages";
  const payload = {clientId:randomUUID(), body:"Can you follow up?"};
  const sent = await Promise.all([api("admin", timeline, payload), api("admin", timeline, payload)]);
  assert.deepEqual(sent.map(r => r.status).sort(), [200, 201]);
  const [original, duplicate]: TeamChatMessage[] = await Promise.all(sent.map(r => r.json()));
  assert.equal(original.id, duplicate.id);
  assert.equal(original.authorId, primary);
  assert.equal((await api("admin", timeline, { ...payload, body:"different" })).status, 409);
  assert.equal((await api(chris, timeline, {body:"  ", clientId:randomUUID()})).status, 400);

  const reply: TeamChatMessage = await (await api(chris, timeline, {body:"On it", clientId:randomUUID(), parentId:original.id})).json();
  assert.equal(reply.parentId, original.id);
  assert.equal((await api(chris, timeline + "?parentId=" + original.id).then(r => r.json())).messages[0].id, reply.id);
  assert.equal((await api("admin", timeline).then(r => r.json())).messages[0].replyCount, 1);
  assert.equal((await api(chris, timeline, {body:"Nested", clientId:randomUUID(), parentId:reply.id})).status, 404);
  assert.equal((await api(dylan, timeline)).status, 404);
  assert.equal((await api(dylan, timeline, payload)).status, 404);
  assert.equal((await api(dylan, generalTimeline + "?parentId=" + original.id)).status, 404);
  assert.equal((await api(dylan, generalTimeline, { ...payload, parentId:original.id })).status, 404);
  assert.equal((await api(dylan, "/rooms/" + dm.id + "/read", {messageId:reply.id})).status, 404);
  assert.equal((await api(dylan, "/rooms/" + general.id + "/read", {messageId:reply.id})).status, 404);

  const search = (user: string, q: string) => api(user, "/search?q=" + encodeURIComponent(q)).then(r => r.json());
  assert.equal((await search("admin", "ON IT")).results[0].id, reply.id);
  assert.equal((await search(chris, "follow up")).results[0].roomName, "Owner");
  assert.deepEqual((await search(dylan, "follow up")).results, []);
  assert.deepEqual((await search(chris, "%_")).results, []);
  assert.equal((await api(chris, "/search?q=x")).status, 400);
  assert.equal((await api("admin", timeline + "/" + reply.id).then(r => r.json())).parentId, original.id);
  assert.equal((await api(dylan, timeline + "/" + reply.id)).status, 404);
  assert.equal((await api(dylan, generalTimeline + "/" + reply.id)).status, 404);

  const dmState = async (user: string) => (await workspace(user)).rooms.find(r => r.id === dm.id)!;
  assert.equal((await dmState("admin")).unread, 1);
  assert.equal((await dmState(chris)).unread, 1);
  assert.equal((await dmState("admin")).lastMessageId, reply.id);
  const readUrl = "/rooms/" + dm.id + "/read";
  assert.equal((await api("admin", readUrl, {messageId:reply.id})).status, 200);
  assert.equal((await api("admin", readUrl, {messageId:original.id})).status, 200);
  assert.equal((await dmState("admin")).unread, 0);
  assert.equal((await dmState(chris)).unread, 1);

  // Restricted conversations are absent from discovery and lose every entry point on revocation.
  const restrictedResponse = await api("admin", "/channels", {name:"deal-review", private:true, memberIds:[chris]});
  assert.equal(restrictedResponse.status, 201);
  const restricted:TeamChatRoom = await restrictedResponse.json();
  assert.equal(restricted.kind, "channel");
  assert.equal(restricted.accessMode, "private");
  const restrictedPath = "/rooms/" + restricted.id;
  const manage = (user:string, action:string, memberId:string) => api(user, restrictedPath + "/members", {action, memberId});
  assert.equal((await api(chris,restrictedPath + "/members").then(r => r.json())).members.length, 2);
  assert.equal((await manage(chris,"invite",dylan)).status, 403);
  const secret:TeamChatMessage = await (await api(chris,restrictedPath + "/messages",{body:"Private membership fixture",clientId:randomUUID()})).json();
  const cannotAccess = async (user:string) => {
    assert.ok(!(await workspace(user)).rooms.some(r => r.id === restricted.id));
    assert.deepEqual((await search(user,"private membership fixture")).results, []);
    for (const path of ["/members","/messages","/messages/" + secret.id,"/messages?parentId=" + secret.id]) {
      assert.equal((await api(user,restrictedPath + path)).status, 404);
    }
    assert.equal((await api(user,restrictedPath + "/messages",{body:"Unauthorized",clientId:randomUUID()})).status, 404);
    assert.equal((await api(user,restrictedPath + "/read",{messageId:secret.id})).status, 404);
    assert.equal((await manage(user,"invite",user)).status, 404);
  };
  await cannotAccess(dylan);
  assert.equal((await manage("admin","promote",chris)).status, 200);
  assert.equal((await manage(chris,"invite",dylan)).status, 200);
  assert.equal((await search(dylan,"private membership fixture")).results[0].roomName, "deal-review");
  assert.equal((await manage(chris,"remove",primary)).status, 409);
  assert.equal((await manage(chris,"promote",dylan)).status, 403);
  assert.equal((await manage(chris,"remove",dylan)).status, 200);
  await cannotAccess(dylan);
  assert.equal((await manage("admin","transfer",chris)).status, 200);
  assert.equal((await manage("admin","remove",primary)).status, 200);
  await cannotAccess("admin");
  assert.equal((await manage(chris,"remove",chris)).status, 409);
  assert.equal((await api("admin","/dms",{memberIds:[chris,"unknown@example.test"]})).status,400);
  const groupResponse = await api("admin","/dms",{memberIds:[chris,dylan],name:"Operations"});
  assert.equal(groupResponse.status,201);
  const group:TeamChatRoom = await groupResponse.json();
  assert.equal(group.kind,"dm");
  assert.equal(group.accessMode,"group");
  assert.equal(group.name,"Operations");
  assert.ok((await workspace(chris)).rooms.some(r => r.id === group.id));
  assert.equal((await api(dylan,"/rooms/" + group.id + "/members",{action:"remove",memberId:dylan})).status,200);
  assert.equal((await api(dylan,"/rooms/" + group.id + "/messages")).status,404);
  assert.equal((await api("admin","/rooms/" + dm.id + "/members",{action:"invite",memberId:dylan})).status,404);

  // Verify the cursor can recover the oldest page without overlap.
  for (let i=0; i<51; i++) {
    assert.equal((await api(chris, generalTimeline, {body:"Message " + i, clientId:randomUUID()})).status, 201);
  }
  assert.equal((await search(dylan, "message")).results.length, 30);
  const latest = await api(chris, generalTimeline).then(r => r.json());
  assert.equal(latest.messages.length, 50);
  assert.equal(latest.messages[0].body, "Message 1");
  assert.equal(latest.hasMore, true);
  const oldest = await api(chris, generalTimeline + "?before=" + latest.messages[0].id).then(r => r.json());
  assert.equal(oldest.messages[0].body, "Message 0");
  assert.equal(oldest.hasMore, false);

  // An authorized stream sees committed changes. A third teammate connected to
  // the same server only sees the subsequent public channel activity.
  assert.equal((await fetch(base + "/events")).status, 401);
  const abort = new AbortController();
  try {
    const openStream = async (who: string) => {
      const response = await fetch(base + "/events", {
        headers:{cookie:cookies.get(who)!}, signal:AbortSignal.any([abort.signal, AbortSignal.timeout(8000)]),
      });
      assert.match(response.headers.get("content-type")!, /text\/event-stream/);
      const reader = response.body!.pipeThrough(new TextDecoderStream()).getReader();
      assert.match((await reader.read()).value!, /retry:/);
      return reader;
    };
    const insider = await openStream(chris), outsider = await openStream(dylan);
    const observer = outsider.read();
    assert.equal((await api("admin", timeline, {body:"Private", clientId:randomUUID()})).status, 201);
    assert.match((await insider.read()).value!, /event: changed/);
    assert.equal(await Promise.race([observer.then(() => "leaked"), new Promise(r => setTimeout(() => r("quiet"), 80))]), "quiet");
    assert.equal((await api("admin", generalTimeline, {body:"Public", clientId:randomUUID()})).status, 201);
    assert.match((await observer).value!, /event: changed/);
    await insider.read();
    await fetch(new URL("/test-logout", base), {method:"POST", headers:{cookie:cookies.get(chris)!}});
    await api("admin", timeline, {body:"Post logout", clientId:randomUUID()});
    assert.equal((await insider.read()).done, true);
  } finally {
    abort.abort();
  }
});
