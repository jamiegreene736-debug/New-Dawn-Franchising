import { checkRestartReplay } from "./fixtures/team-replica-check";
import { chatMentions, type ChatActivityItem } from "../shared/team-chat-activity";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer, type AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import pg from "pg";
import type { TeamChatMessage, TeamChatRoom, TeamChatWorkspace } from "../shared/team-chat";
import { teamChatSchema } from "../server/team-chat-schema";

test("chat mentions resolve a unique handle or address in the room roster", () => {
  const roster=["dylan@example.test","alex@one.test","alex@two.test","lee+ops@example.test"];
  assert.deepEqual(chatMentions("Hi @Dylan, @dylan@example.test. @alex and @alex@two.test!",roster),[roster[0],roster[2]]);
  assert.deepEqual(chatMentions("Reach dylan@example.test, @dylan@example.test.invalid or @lee+ops.",roster),[roster[3]]);
});

import { prepareTeamFile } from "../server/team-file-scan";
import { maxTeamFileBytes } from "../shared/team-chat-tools";

test("room files validate contents, rebuild supported PNGs and fail closed", async t => {
  const original=process.env.TEAM_CHAT_CLAMD_HOST;
  delete process.env.TEAM_CHAT_CLAMD_HOST;
  t.after(()=>{if(original===undefined)delete process.env.TEAM_CHAT_CLAMD_HOST;else process.env.TEAM_CHAT_CLAMD_HOST=original;});
  const text=await prepareTeamFile("notes.txt",Buffer.from("Team notes"));
  assert.equal(text.type,"text/plain");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAFnRFWHRDb21tZW50AHJlbW92ZWQtbWFya2VyZrNVAAAAAA1JREFUeJxjYBBU+g8AAXsBM9kjAksAAAAASUVORK5CYII=","base64");
  const clean=await prepareTeamFile("sample.png",png);
  assert.equal(clean.type,"image/png");
  assert.equal(clean.data.includes(Buffer.from("removed-marker")),false);
  for(const [name,content] of [["notes.txt",Buffer.from([0xff])],["test.txt",Buffer.from("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")],
      ["data.pdf",Buffer.from("%PDF-1.7")],["bad.png",Buffer.concat([png,Buffer.from("extra")])],
      ["bad.exe",Buffer.from("MZ")],["file.txt",Buffer.alloc(maxTeamFileBytes+1)],["../x.txt",Buffer.from("notes")]] as const) {
    await assert.rejects(()=>prepareTeamFile(name,content));
  }
});

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;

test("configured ClamAV accepts an explicit clean verdict and rejects errors and malware", {skip:!database}, async t => {
  const host=process.env.TEAM_CHAT_CLAMD_HOST, port=process.env.TEAM_CHAT_CLAMD_PORT;
  let verdict="stream: OK\0";
  const pdf=Buffer.from("%PDF-1.7\nTest fixture");
  const command=Buffer.from("zINSTREAM\0");
  const dataStart=command.length+4;
  const daemon=createServer(socket=>{
    let received=Buffer.alloc(0);
    socket.on("data",chunk=>{
      received=Buffer.concat([received,chunk]);
      if(received.length < dataStart+pdf.length+4)return;
      assert.deepEqual(received.subarray(0,command.length),command);
      assert.equal(received.readUInt32BE(command.length),pdf.length);
      assert.deepEqual(received.subarray(dataStart,-4),pdf);
      assert.equal(received.readUInt32BE(received.length-4),0);
      socket.end(verdict);
    });
  }).listen(0,"127.0.0.1");
  await new Promise<void>(resolve=>daemon.once("listening",resolve));
  process.env.TEAM_CHAT_CLAMD_HOST="127.0.0.1";
  process.env.TEAM_CHAT_CLAMD_PORT=String((daemon.address() as AddressInfo).port);
  t.after(()=>{if(host===undefined)delete process.env.TEAM_CHAT_CLAMD_HOST;else process.env.TEAM_CHAT_CLAMD_HOST=host;
    if(port===undefined)delete process.env.TEAM_CHAT_CLAMD_PORT;else process.env.TEAM_CHAT_CLAMD_PORT=port;});
  try {
    assert.equal((await prepareTeamFile("terms.pdf",pdf)).type,"application/pdf");
    verdict="stream: Test-Signature FOUND\0";
    await assert.rejects(()=>prepareTeamFile("terms.pdf",pdf),/malware scan/);
    verdict="stream: scan ERROR\0";
    await assert.rejects(()=>prepareTeamFile("terms.pdf",pdf),/unavailable/);
  } finally {await new Promise<void>(resolve=>daemon.close(()=>resolve()));}
  await assert.rejects(()=>prepareTeamFile("terms.pdf",pdf),/unavailable/);
});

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
  app.use("/replica", createTeamChatRouter(primary,[chris,dylan]));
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
  const uploadId = randomUUID();
  const upload = (member:string, body:string, id=uploadId) => fetch(base+restrictedPath+"/files?"+new URLSearchParams({name:"terms.txt",clientId:id}),{
    method:"POST",headers:{cookie:cookies.get(member)!,"content-type":"application/octet-stream"},body,
  });
  const uploaded=await upload(chris,"Test file");
  assert.equal(uploaded.status,201);
  const file=(await uploaded.json()).id as number;
  assert.equal((await upload(chris,"Test file")).status,200);
  assert.equal((await upload(chris,"Other file")).status,409);
  const fileResponse=await api(chris,restrictedPath+"/files/"+file);
  assert.match(fileResponse.headers.get("content-disposition")!,/attachment/);
  assert.equal(fileResponse.headers.get("x-content-type-options"),"nosniff");
  assert.equal(await fileResponse.text(),"Test file");
  const markers=restrictedPath+"/messages/"+secret.id+"/markers";
  assert.equal((await api(chris,markers,{kind:"reaction",emoji:"👍",active:true})).status,200);
  assert.equal((await api(chris,markers,{kind:"reaction",emoji:"👍",active:true})).status,200);
  assert.equal((await api("admin",markers,{kind:"pin",active:true})).status,200);
  const detail:TeamChatMessage=await api(chris,restrictedPath+"/messages/"+secret.id).then(r=>r.json());
  assert.equal(detail.pinned,true); assert.deepEqual(detail.reactions,[{emoji:"👍",mine:true,count:1}]);
  assert.equal((await api(chris,restrictedPath+"/pins").then(r=>r.json())).pins[0].id,secret.id);
  assert.equal((await api(chris,markers,{kind:"reaction",emoji:"👍",active:false})).status,200);
  assert.equal((await api(chris,markers,{kind:"pin",active:false})).status,200);
  const filtered=(overrides:Record<string,string>={})=>api(chris,"/search?"+new URLSearchParams({
    q:"private fixture",room:restricted.id,author:chris,from:"2000-01-01",to:"2999-01-01",...overrides,
  })).then(r=>r.json());
  assert.equal((await filtered()).results[0].id,secret.id);
  for (const override of [{room:general.id},{author:dylan},{to:"2001-01-01"}]) {
    assert.deepEqual((await filtered(override as Record<string,string>)).results,[]);
  }
  const cannotAccess = async (user:string) => {
    assert.ok(!(await workspace(user)).rooms.some(r => r.id === restricted.id));
    assert.deepEqual((await search(user,"private membership fixture")).results, []);
    for (const path of ["/members","/pins","/files/"+file,"/messages","/messages/" + secret.id,"/messages?parentId=" + secret.id]) {
      assert.equal((await api(user,restrictedPath + path)).status, 404);
    }
    assert.equal((await api(user,restrictedPath + "/messages",{body:"Unauthorized",clientId:randomUUID()})).status, 404);
    assert.equal((await api(user,restrictedPath + "/read",{messageId:secret.id})).status, 404);
    assert.equal((await manage(user,"invite",user)).status, 404);
    assert.equal((await api(user,markers,{kind:"pin",active:true})).status,404);
    assert.equal((await upload(user,"no access",randomUUID())).status,404);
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

  // The activity feed deduplicates retries, mutes per member, and reads each
  // thread independently of a newer top-level message.
  const feed=async (member:string):Promise<ChatActivityItem[]> => (await api(member,"/activity").then(r=>r.json())).items;
  const groupPath="/rooms/"+group.id, groupMessages=groupPath+"/messages";
  const mentionPayload={clientId:randomUUID(),body:"Review with @chris and @dylan@example.test"};
  const mentioned:TeamChatMessage=await (await api("admin",groupMessages,mentionPayload)).json();
  assert.equal((await api("admin",groupMessages,mentionPayload)).status,200);
  assert.equal((await feed(chris)).filter(item=>item.messageId===mentioned.id && item.reason==="mention").length,1);
  assert.ok(!(await feed(dylan)).some(item=>item.roomId===group.id));
  const followPath=groupPath+"/threads/"+mentioned.id+"/follow";
  assert.deepEqual(await api(chris,followPath,{following:true}).then(r=>r.json()),{following:true});
  const activityReply:TeamChatMessage=await (await api("admin",groupMessages,{clientId:randomUUID(),body:"In thread",parentId:mentioned.id})).json();
  const newer:TeamChatMessage=await (await api("admin",groupMessages,{clientId:randomUUID(),body:"Top level"})).json();
  await api(chris,groupPath+"/read",{messageId:newer.id});
  assert.equal((await feed(chris)).find(item=>item.messageId===activityReply.id)?.unread,true);
  assert.equal((await feed(chris)).find(item=>item.messageId===mentioned.id)?.unread,false);
  await api(chris,groupPath+"/read",{messageId:activityReply.id});
  assert.equal((await feed(chris)).find(item=>item.messageId===activityReply.id)?.unread,false);
  await api(chris,groupPath+"/preferences",{muted:true});
  assert.ok(!(await feed(chris)).some(item=>item.roomId===group.id));
  await api(chris,groupPath+"/preferences",{muted:false});
  assert.ok((await feed(chris)).some(item=>item.roomId===group.id));
  const channelPath="/rooms/"+restricted.id;
  const followChannel=channelPath+"/threads/"+secret.id+"/follow";
  await api(chris,channelPath+"/members",{action:"invite",memberId:dylan});
  await api(dylan,followChannel,{following:true});
  const followed:TeamChatMessage=await (await api(chris,channelPath+"/messages",{clientId:randomUUID(),body:"Following",parentId:secret.id})).json();
  assert.equal((await feed(dylan)).find(item=>item.messageId===followed.id)?.reason,"thread");
  await api(dylan,followChannel,{following:false});
  assert.ok(!(await feed(dylan)).some(item=>item.messageId===followed.id));
  await api(chris,channelPath+"/messages",{clientId:randomUUID(),body:"Hi @dylan"});
  assert.ok((await feed(dylan)).some(item=>item.roomId===restricted.id));
  await api(chris,channelPath+"/members",{action:"remove",memberId:dylan});
  assert.ok(!(await feed(dylan)).some(item=>item.roomId===restricted.id));
  assert.equal((await api(dylan,followChannel)).status,404);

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

  process.env.TEAM_CHAT_EVENT_FANOUT_ENABLED="false";
  try {
    const paused=await api(chris,"/events");
    assert.match(await paused.text(),/event: paused/);
    assert.equal((await workspace(chris)).liveUpdates,false);
    assert.equal((await api(chris,generalTimeline,{clientId:randomUUID(),body:"During fanout pause"})).status,201);
  } finally { delete process.env.TEAM_CHAT_EVENT_FANOUT_ENABLED; }
  await pool.query("CREATE TABLE replica_sessions(sid varchar PRIMARY KEY, sess json NOT NULL, expire timestamp(6) NOT NULL)");
  await checkRestartReplay(url.href,schema,general.id);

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
    // Replay an event committed while disconnected by reading a second router
    // with independent in-memory subscribers over the same database.
    const checkpoint=(await pool.query("SELECT version FROM team_chat_event_counter")).rows[0].version;
    await api("admin",timeline,{body:"Reconnect fixture",clientId:randomUUID()});
    const replay=await fetch(new URL("/replica/events",base),{headers:{cookie:cookies.get(chris)!,
      "Last-Event-ID":String(checkpoint)},signal:AbortSignal.any([abort.signal,AbortSignal.timeout(8000)])});
    const reader=replay.body!.pipeThrough(new TextDecoderStream()).getReader();
    let replayed="";
    while (!replayed.includes("event: changed")) {
      const chunk=await reader.read(); assert.ok(!chunk.done); replayed+=chunk.value;
    }
    assert.doesNotMatch(replayed,/Reconnect fixture/);
    assert.ok(replayed.includes("id: "));
    await reader.cancel();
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
