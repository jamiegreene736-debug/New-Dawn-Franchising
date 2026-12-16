import assert from "node:assert/strict";
import { test } from "node:test";
import { createHmac, randomBytes } from "node:crypto";
import { once } from "node:events";
import express from "express";
import { lineAlert, quoLineAlerts } from "../server/quo-line-alerts";

const line = "PNtest";
const own = "+13465979994";
const caller = "+12025550100";
const recipients = ["+12025550101", "+12025550102"];
function event(type: string, extra = {}, context = {}) {
  return { type, data: {
    resource: { id: "AC1", ...(type === "call.missed" ? {} : { direction: "incoming" }), ...extra },
    context: { phoneNumberId: line, conversationId: "CN123", senderIdentifier: caller,
      recipientIdentifiers: [own], participants: { workspace: [own], external: [caller] }, ...context },
  } };
}

test("only incoming events for this line, with a callback number", () => {
  const missed = lineAlert(event("call.missed"), line)!;
  assert.equal(missed.content, "New Dawn - Missed call\nCall or text back: " + caller);
  assert.equal(lineAlert(event("call.missed", { direction: "outgoing" }), line), undefined);
  assert.equal(lineAlert(event("call.missed"), "PNother"), undefined);
  assert.equal(lineAlert(event("call.ringing"), line), undefined);
  assert.equal(lineAlert(event("call.answered"), line), undefined);
  for (const status of ["answered", "unanswered", "forwarded", "failed", "abandoned", "ai-handled"]) {
    assert.equal(lineAlert(event("call.completed", { status }), line), undefined);
  }
  assert.equal(lineAlert(event("message.received", {direction: undefined}), line), undefined);
  assert.equal(lineAlert(event("call.voicemail.completed", {direction: undefined}), line), undefined);
  assert.equal(lineAlert(event("message.received"), "PNother"), undefined);
  assert.equal(lineAlert(event("message.delivered"), line), undefined);
  assert.equal(lineAlert(event("call.voicemail.completed", { to: caller }), line), undefined);
  assert.equal(lineAlert(event("message.received", {}, {recipientIdentifiers:[caller]}), line), undefined);
  const sms = lineAlert(event("message.received", {text:"verification code 0000"}), line)!;
  assert.ok(sms.content.includes(caller) && sms.content.includes("/c/CN123"));
  assert.ok(!sms.content.includes("0000"));
  const unknown = { participants: { workspace: [], external: [] } };
  assert.equal(lineAlert(event("call.ringing", {}, unknown), line), undefined);
  assert.match(lineAlert(event("call.missed", {}, unknown), line)!.content, /unavailable/);
});

test("voicemail is a distinct notification even if transcript processing lags", () => {
  const voicemail = (transcript: string | null) => lineAlert(event("call.voicemail.completed",
    { id:"AC2", callId:"AC1", from:caller, to:own, transcript }), line)!;
  assert.equal(voicemail(null).key, "voicemail:AC1");
  assert.match(voicemail(null).content, /Listen in Quo/);
  assert.ok(voicemail("Please call").content.includes("Please call"));
  assert.ok(voicemail("a".repeat(2000)).content.length <= 1600);
  assert.ok(voicemail(null).content.includes(caller));
});

// Optional integration run with an isolated Postgres-compatible database.
test("signed deliveries, partial retries, duplicates, separate voicemail and text", async t => {
  const secret = randomBytes(32);
  Object.assign(process.env, { QUO_LINE_ALERT_KEY: "whsec_" + secret.toString("base64"),
    QUO_API_KEY:"synthetic", QUO_PHONE_NUMBER_ID:line, QUO_LINE_ALERT_TO:recipients.join(",") });
  const receipts = new Map<string, boolean>();
  const fake = { async query(sql: string, values: string[] = []) {
    const [k] = values;
    if (sql.startsWith("INSERT")) {
      if (receipts.has(k)) return { rowCount: 0 };
      receipts.set(k, false);
      return { rowCount: 1 };
    }
    if (sql.startsWith("UPDATE")) receipts.set(k, true);
    if (sql.startsWith("DELETE")) receipts.delete(k);
    return {rows:[{ sent: receipts.get(k) }]};
  }};
  let db: any = fake;
  if (process.env.TEST_PGLITE_MODULE) {
    const { PGlite } = await import(process.env.TEST_PGLITE_MODULE);
    const pg = new PGlite();
    t.after(() => pg.close());
    db = {async query(sql:string, args?:string[]) {
      const result = await pg.query(sql,args);
      return {...result, rowCount:result.affectedRows};
    }};
  }
  const sent: string[] = [];
  let fail = true;
  const app = express();
  app.use(express.json({verify(req:any,_,raw){ req.rawBody = raw; }}));
  app.post("/", quoLineAlerts(db, async (to, content, from) => {
    assert.equal(from,line);
    assert.ok(content.includes(caller));
    if (to === recipients[1] && fail) { fail=false; return {success:false}; }
    sent.push(to);
    return {success:true};
  }));
  const server = app.listen(0,"127.0.0.1");
  t.after(() => { server.close(); });
  await once(server,"listening");
  const addr = server.address();
  if (!addr || typeof addr === "string") throw Error();
  async function post(type:string, tamper=false, age=0) {
    const time = Math.floor(Date.now()/1000)-age;
    const body = JSON.stringify(event(type));
    const sig = createHmac("sha256",secret).update("delivery." + time + "." + body).digest("base64");
    return (await fetch("http://127.0.0.1:"+addr.port, {method:"POST", body:body+(tamper?" ":""),
      headers:{"Content-Type":"application/json","webhook-id":"delivery","webhook-timestamp":String(time),
      "webhook-signature":"v1,"+sig}})).status;
  }
  assert.equal(await post("call.missed", true),401);
  assert.equal(await post("call.missed", false, 360),401);
  for (const type of ["call.ringing", "call.answered", "call.completed"]) {
    assert.equal(await post(type),204);
  }
  assert.deepEqual(sent, []);
  assert.equal(await post("call.missed"),503);
  assert.deepEqual(sent,[recipients[0]]);
  assert.equal(await post("call.missed"),200);
  assert.equal(await post("call.missed"),200);
  assert.deepEqual(sent,recipients);
  assert.equal(await post("call.voicemail.completed"),200);
  await Promise.all([post("message.received"),post("message.received")]);
  for(const to of recipients) assert.equal(sent.filter(v=>v===to).length,3);
});
