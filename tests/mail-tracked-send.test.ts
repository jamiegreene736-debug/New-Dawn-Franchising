import assert from "node:assert/strict";
import test from "node:test";
import MailComposer from "nodemailer/lib/mail-composer";
import { simpleParser } from "mailparser";
import { sendTrackedPrivateDraft } from "../server/staff-mailboxes/tracked-send";
import { trackedMime } from "../server/staff-mailboxes/tracked-mime";
import { smtpWireMessage } from "../server/staff-mailboxes/imap";

const pixel =
  "https://example.test/l/mail/815d604d-62cd-49b7-8ce6-004cd25d9d71.gif";
test("tracked Gmail preserves attachment bytes, Bcc, threading and plain text when updating at send", async () => {
  const mime = new MailComposer({
    from: "sender@example.test",
    bcc: "recipient@example.test",
    subject: "Terms",
    text: "Private draft",
    inReplyTo: "<parent@example.test>",
    messageId: "<draft@example.test>",
    attachments: [
      { filename: "terms.pdf", content: Buffer.from([0, 1, 2, 255]) },
    ],
  }).compile();
  mime.keepBcc = true;
  const raw = (await mime.build()).toString("base64url");
  const originalFetch = global.fetch;
  const paths: string[] = [];
  try {
    global.fetch = async (url, init) => {
      const path = new URL(String(url)).pathname;
      paths.push(path);
      if (path.endsWith("/drafts/item"))
        return Response.json({ message: { id: "v1", raw } });
      assert.ok(path.endsWith("/drafts/send"));
      const body = JSON.parse(init?.body as string);
      assert.equal(body.id, "item");
      assert.equal(body.message.threadId, "thread1");
      const mail = await simpleParser(
        Buffer.from(body.message.raw, "base64url"),
      );
      assert.match(String(mail.html), /815d604d/);
      assert.equal(mail.inReplyTo, "<parent@example.test>");
      assert.match(mail.text!, /Private draft/);
      assert.equal(mail.attachments[0].content.toString("hex"), "000102ff");
      assert.equal(
        Array.isArray(mail.bcc)
          ? mail.bcc[0].value[0].address
          : mail.bcc?.value[0]?.address,
        "recipient@example.test",
      );
      return Response.json({ id: "sent1", threadId: "thread1" });
    };
    const account = {
      provider: "google" as const,
      email: "sender@example.test",
      accessToken: "fixture",
    };
    assert.deepEqual(
      await sendTrackedPrivateDraft(account, "item", pixel, "thread1", "v1"),
      { threadId: "thread1", messageKey: "sent1" },
    );
    await assert.rejects(
      sendTrackedPrivateDraft(account, "item", pixel, "thread1", "outdated"),
      /draft changed/i,
    );
    assert.equal(paths.filter((path) => path.endsWith("/send")).length, 1);
    const smtp = await simpleParser(
      await trackedMime(Buffer.from(raw, "base64url"), pixel, false),
    );
    assert.equal(smtp.bcc, undefined);
    assert.equal(smtp.attachments[0].content.toString("hex"), "000102ff");
  } finally {
    global.fetch = originalFetch;
  }
});
test("Graph tracking preserves native HTML and attachments by updating only the body on the expected version", async () => {
  const originalFetch = global.fetch;
  const calls: string[] = [];
  try {
    global.fetch = async (_url, init) => {
      calls.push(init?.method ?? "GET");
      if (init?.method === "GET") {
        assert.match(
          new Headers(init.headers).get("Prefer")!,
          /body-content-type="html"/,
        );
        return Response.json({
          isDraft: true,
          changeKey: "v3",
          "@odata.etag": 'W/"v3"',
          body: { contentType: "html", content: "<body><b>Message</b></body>" },
        });
      }
      if (init?.method === "PATCH") {
        assert.equal(new Headers(init.headers).get("If-Match"), 'W/"v3"');
        const payload = JSON.parse(init.body as string);
        assert.deepEqual(Object.keys(payload), ["body"]);
        assert.match(payload.body.content, /<b>Message<\/b><img/);
      }
      return new Response(null, { status: 202 });
    };
    assert.deepEqual(
      await sendTrackedPrivateDraft(
        {
          provider: "microsoft",
          email: "sender@example.test",
          accessToken: "fixture",
        },
        "draft1",
        pixel,
        "thread1",
        "v3",
      ),
      { threadId: "thread1", messageKey: "draft1" },
    );
    assert.deepEqual(calls, ["GET", "PATCH", "POST"]);
  } finally {
    global.fetch = originalFetch;
  }
});
test("SMTP replaces the draft ID and removes Bcc including folded headers, preserving body bytes", () => {
  const raw = Buffer.from(
    "To: team@example.test\r\nMessage-ID:\r\n <draft@example.test>\r\nBcc: hidden@example.test,\r\n more@example.test\r\nSubject: Header example\r\n\r\nBcc: leave this body text intact.\r\n",
  );
  assert.equal(
    smtpWireMessage(raw, "<wire@example.test>").toString(),
    "To: team@example.test\r\nSubject: Header example\r\nMessage-ID: <wire@example.test>\r\n\r\nBcc: leave this body text intact.\r\n",
  );
});

test("structured composition escapes text, rebases edits, validates links, and restores styled ranges from provider HTML",async()=>{
  const {composeHtml,editableDraft,rebaseFormat,setFormat}=await import("../shared/mail-compose-format");
  const {readFormattedMail}=await import("../server/staff-mailboxes/formatted-body");
  const original="Price < 4\nSee offer";
  let marks=setFormat([],0,5,"bold");
  marks=setFormat(marks,2,5,"italic");
  marks=setFormat(marks,14,19,"href","https://example.test/offer?a=1&b=2");
  const body="New "+original;
  const rebased=rebaseFormat(original,body,marks);
  const html=composeHtml(body,rebased)!;
  assert.match(html,/&lt; 4<br>/);
  assert.match(html,/a=1&amp;b=2/);
  assert.deepEqual(editableDraft("fallback",readFormattedMail(html).nodes),{body,format:rebased});
  assert.equal(composeHtml("just text"),undefined);
  assert.throws(()=>composeHtml("x",[{start:0,end:2,bold:true}]),/Invalid formatting/);
  assert.throws(()=>composeHtml("x",[{start:0,end:1,href:"javascript:alert(1)"}]),/Invalid formatting/);
  assert.deepEqual(editableDraft("hello",readFormattedMail('<span style="font-weight:700;background-image:url(fake)">hello</span>').nodes),
    {body:"hello",format:[{start:0,end:5,bold:true}]});
});

test("Gmail raw rich draft survives an edit, attachment, and tracked send with the latest immutable version",async t=>{
  const {saveMailDraft,attachToMailDraft}=await import("../server/staff-mailboxes/provider");
  const access={provider:"google",email:"staff@example.test",accessToken:"fixture"} as const;
  let raw="",id="",revision=0,sent:Buffer|undefined;
  t.mock.method(globalThis,"fetch",async(input:string,init:RequestInit)=>{
    const {pathname}=new URL(input);
    const method=init.method;
    if(method==="GET")return Response.json({message:{id:"v"+revision,threadId:"t",raw}});
    const data=JSON.parse(String(init.body));
    if(pathname.endsWith("/drafts/send")){
      sent=Buffer.from(data.message.raw,"base64url");return Response.json({id:"sent",threadId:"t"});
    }
    raw=data.message.raw;revision++;return Response.json({id:"d",message:{id:"v"+revision,threadId:"t"}});
  });
  const compose={to:["peer@example.test"],cc:[],bcc:[],subject:"Proposal",body:"Review proposal",
    format:[{start:7,end:15,bold:true as const,href:"https://example.test/proposal"}]};
  id=await saveMailDraft(access,compose);assert.equal(id,"d");
  await saveMailDraft(access,{...compose,draftId:id,subject:"Updated proposal"});
  await assert.rejects(saveMailDraft(access,{...compose,draftId:id,expectedVersion:"v1"}),/draft changed/);
  await saveMailDraft(access,{...compose,draftId:id,expectedVersion:"v2",preserveBody:true,subject:"Updated proposal",body:"unmodified local projection",format:undefined});
  await attachToMailDraft(access,id,"sheet.txt",Buffer.from("private file"));
  await assert.rejects(sendTrackedPrivateDraft(access,id,pixel,"t","v1"),/draft changed/);
  assert.equal(sent,undefined);
  await sendTrackedPrivateDraft(access,id,pixel,"t","v"+revision);
  const parsed=await simpleParser(sent!);
  assert.equal(parsed.subject,"Updated proposal");assert.equal(parsed.text?.trim(),compose.body);
  assert.match(String(parsed.html),/<strong>proposal<\/strong>/);assert.match(String(parsed.html),/https:\/\/example.test\/proposal/);
  assert.match(String(parsed.html),/<img/);assert.equal(parsed.attachments[0].content.toString(),"private file");
});

test("Outlook rich create, attachment, edit and tracked delivery preserve HTML and file metadata",async t=>{
  const {saveMailDraft,attachToMailDraft}=await import("../server/staff-mailboxes/provider");
  const access={provider:"microsoft",email:"staff@example.test",accessToken:"fixture"} as const;
  let body:{contentType:string;content:string}|undefined,version=0,sent=false,attachment="";
  t.mock.method(globalThis,"fetch",async(input:string,init:RequestInit)=>{
    const path=new URL(input).pathname;
    if(init.method==="GET")return Response.json({body,changeKey:String(version),isDraft:true,"@odata.etag":String(version)});
    if(path.endsWith("/send")){sent=true;return new Response(null,{status:202});}
    const payload=JSON.parse(String(init.body));
    if(path.endsWith("/attachments"))attachment=payload.contentBytes;
    else if(payload.body)body=payload.body;
    version++;return Response.json({id:"draft"});
  });
  const base={to:["peer@example.test"],cc:[],bcc:[],subject:"Hello",body:"First"};
  const id=await saveMailDraft(access,base);assert.equal(body?.contentType,"Text");
  await saveMailDraft(access,{...base,draftId:id,body:"Final",format:[{start:0,end:5,underline:true}]});
  assert.equal(body?.contentType,"HTML");assert.match(body!.content,/<u>Final<\/u>/);
  await assert.rejects(saveMailDraft(access,{...base,draftId:id,expectedVersion:"1"}),/draft changed/);
  await saveMailDraft(access,{...base,draftId:id,expectedVersion:"2",preserveBody:true});
  assert.match(body!.content,/<u>Final<\/u>/);
  await attachToMailDraft(access,id,"doc.txt",Buffer.from("doc"));
  await assert.rejects(sendTrackedPrivateDraft(access,id,pixel,"t","1"),/draft changed/);
  assert.equal(sent,false);
  await sendTrackedPrivateDraft(access,id,pixel,"t",String(version));
  assert.equal(sent,true);assert.match(body!.content,/<u>Final<\/u>/);assert.match(body!.content,/<img/);
  assert.equal(Buffer.from(attachment,"base64").toString(),"doc");
});
