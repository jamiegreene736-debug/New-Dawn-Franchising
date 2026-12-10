import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import pg from "pg";
import type { MailMessage } from "../shared/staff-mailboxes";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test("offline sends bind identity, create one provider draft, and recover the durable outbox receipt", {skip: !database}, async t => {
  const url = new URL(database!);
  assert.ok(["localhost","127.0.0.1"].includes(url.hostname));
  const connection = new pg.Client({connectionString: database});
  await connection.connect();
  const schema = "offline_send_" + randomUUID().replaceAll("-","");
  await connection.query("CREATE SCHEMA " + schema);
  t.after(async () => { try {await connection.query("DROP SCHEMA " + schema + " CASCADE");} finally {await connection.end();} });
  url.searchParams.set("options","-c search_path=" + schema);
  process.env.DATABASE_URL = url.href;
  const {pool} = await import("../server/db");
  t.after(() => pool.end());
  const {offlineSendSchema, replayOfflineSend} = await import("../server/staff-mailboxes/offline-send");
  const {prepareInbox} = await import("../server/lead-inbox-store");
  const {queuePrivateDraft} = await import("../server/mail-outbox");
  await prepareInbox();
  await pool.query(offlineSendSchema);

  const owner = "dylan@test.example", account = randomUUID(), from = "staff@test.example", to = "person@test.example";
  const access = {provider:"google" as const, email:from, accessToken:"fake"};
  const input = {requestId:randomUUID(),forAccount:owner,accountEmail:from,to,subject:"Subject",body:"Explicit offline email."};
  const message = {id:"m1",threadId:"th",subject:"Earlier",body:"",cc:"",bcc:"",from:to,to:from,replyTo:"",
    date:new Date().toISOString(),unread:false,attachments:[]};
  let snapshotText = input.body;
  let messages: MailMessage[] = [message], drafts = 0, queued = 0, blocked = false, uncertain = false, failQueue = false;
  const ops: NonNullable<Parameters<typeof replayOfflineSend>[5]> = {
    attachToMailDraft: async () => {},
    readMailThread: async () => messages,
    saveMailDraft: async() => { drafts++; if (uncertain) throw Error("response timeout"); return "draft-" + drafts; },
    inspectPrivateDraft: async () => ({version:"v1",recipients:[to],subject:input.subject,threadId:"th",plainBody:snapshotText}),
    checkPrivateRecipients: async () => {if (blocked) throw Error("do-not-contact");},
    queuePrivateDraft: async (admin, data) => {
      assert.equal(data.expectedVersion, "v1");
      if (failQueue) throw Error("temporary outbox failure");
      queued++;
      await pool.query(`INSERT INTO lead_mail_outbox(id,admin_id,recipient_key,recipients,subject,state,send_at,fingerprint,mailbox_id,mailbox_owner)
        VALUES($1,$2,$3,$4,$5,'pending',now(),$6,$7,$8)`, [data.requestId,admin,"email:"+to,[to],input.subject,"fingerprint",account,owner]);
      return {id:data.requestId,state:"pending"};
    },
  };
  await t.test("all recipient headers and uploaded bytes must match the saved provider draft", async ()=>{
    const cc="team@test.example",bcc="blind@test.example",second="second@test.example";
    const parts=[{name:"contract.txt",data:Buffer.from("contract").toString("base64")}];
    const fields={to:[to,second],cc:[cc],bcc:[bcc]};
    const hash=createHash("sha256").update("contract").digest("hex");
    let swapped=false,changed=false;
    const attempts = new Map<string,number>();
    const richOps:typeof ops={...ops,
      checkPrivateRecipients:async r=>{assert.deepEqual(r,[to,second,cc,bcc]);},
      saveMailDraft:async (_access,draft)=>{assert.deepEqual(draft.cc,[cc]);assert.deepEqual(draft.bcc,[bcc]);return "rich";},
      attachToMailDraft:async (_access,draft,name,bytes)=>{assert.equal(draft,"rich");assert.equal(name,"contract.txt");assert.equal(bytes.toString(),"contract");},
      inspectPrivateDraft:async ()=>({version:"rich-v",threadId:"thread",recipients:[to,second,cc,bcc],subject:input.subject,
        recipientFields:swapped?{...fields,cc:[bcc],bcc:[cc]}:fields,plainBody:input.body,files:[{name:"contract.txt",sha256:changed?"bad":hash}]}),
      queuePrivateDraft:async (_admin,data)=>{attempts.set(data.requestId,(attempts.get(data.requestId) || 0)+1);return {id:data.requestId,state:"pending"};},
    };
    const invoke=()=>replayOfflineSend(owner,owner,account,access,{...input,requestId:randomUUID(),to:[to,second].join(", "),cc,bcc,attachments:parts},richOps);
    await invoke();assert.equal(attempts.size,1);
    swapped=true;await assert.rejects(invoke(),/draft could not be confirmed/);
    swapped=false;changed=true;await assert.rejects(invoke(),/draft could not be confirmed/);
    assert.equal(attempts.size,1);
  });
  const submit = (data: unknown) => replayOfflineSend(owner,owner,account,access,data,ops);
  await assert.rejects(submit({...input,forAccount:"chris@test.example"}), /signed-in user/);
  await assert.rejects(submit({...input,accountEmail:owner}), /sending mailbox changed/);
  await assert.rejects(submit({...input,sendAt:new Date(Date.now()-60000).toISOString()}), /scheduled time passed/);
  await assert.rejects(submit({...input,threadId:"th",replyId:"changed"}), /conversation or its drafts changed/);
  messages.push({...message,id:"draftmsg",isDraft:true});
  await assert.rejects(submit({...input,threadId:"th",replyId:message.id}), /conversation or its drafts changed/);
  messages = [message];
  blocked = true;
  await assert.rejects(submit(input), /do-not-contact/);
  assert.equal(drafts,0);
  blocked = false;
  const reply = {...input,threadId:"th",replyId:message.id,sendAt:new Date(Date.now()+60000).toISOString()};
  await submit(reply);
  assert.equal(drafts,1);assert.equal(queued,1);
  // Simulate losing the HTTP response and reconnecting after a provider/schedule change.
  messages = [];
  const clock = t.mock.method(Date,"now",() => Date.parse(reply.sendAt)+1);
  assert.equal((await submit(reply)).id,reply.requestId);
  assert.equal(drafts,1);assert.equal(queued,1);
  clock.mock.restore();
  await assert.rejects(submit({...reply,body:"changed content"}), /different email/);
  const retry = {...input,requestId:randomUUID()};
  failQueue = true;
  await assert.rejects(submit(retry),/temporary outbox failure/);
  failQueue = false;
  await submit(retry);
  assert.equal(drafts,2);assert.equal(queued,2);
  uncertain = true;
  const interrupted = {...input,requestId:randomUUID()};
  await assert.rejects(submit(interrupted),/draft could not be confirmed/);
  await assert.rejects(submit(interrupted),/preparation was interrupted/);
  assert.equal(drafts,3);assert.equal(queued,2);
  uncertain = false;
  snapshotText = "A collaborator changed the text.";
  await assert.rejects(submit({...input,requestId:randomUUID()}),/draft could not be confirmed/);
  assert.equal(queued,2);
  // The ordinary outbox must reject a changed provider version even if someone edited only the body.
  t.mock.method(globalThis,"fetch",async () => Response.json({message:{id:"v2",threadId:"th",
    payload:{headers:[{name:"To",value:to},{name:"Subject",value:input.subject}]}}}));
  await assert.rejects(queuePrivateDraft(owner,{requestId:randomUUID(),draftId:"existing",mailboxId:account,
    mailboxOwner:owner,expectedVersion:"v1"},{},access),/draft changed/);
});
