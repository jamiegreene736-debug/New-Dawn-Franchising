import test from "node:test";
import assert from "node:assert/strict";
import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import { simpleParser } from "mailparser";
import {
  attachImap,
  imapFolders,
  getImapOutboxDraft,
  imapAttachment,
  imapThread,
  listImap,
  saveImapDraft,
  sendImapDraft,
} from "../server/staff-mailboxes/imap";
import { sendTrackedPrivateDraft } from "../server/staff-mailboxes/tracked-send";
import { configuredImapAccounts } from "../server/staff-mailboxes/imap-access";

test("configured Gmail inbox: owned/shared scope, list, full thread, draft edits, attachment, SMTP envelope and cleanup", async (t) => {
  process.env.GMAIL_APP_PASSWORD_FRANCHISING = "fixture credential";
  process.env.GMAIL_APP_PASSWORD_DYLAN = "fixture personal credential";
  const email = "franchising@newdawnfranchising.com",
    a = { provider: "google", transport: "imap", email, accessToken: "" } as const;
  assert.deepEqual(
    configuredImapAccounts("user@example.test").map((a) => a.email),
    [email],
  );
  const mailboxes = new Map<string, Map<number, any>>(
    ["INBOX", "All Mail", "Drafts", "Sent"].map((path) => [path, new Map()]),
  );
  const boxes = [
    { name: "INBOX", path: "INBOX", specialUse: "\\Inbox" },
    { name: "All Mail", path: "All Mail", specialUse: "\\All" },
    { name: "Drafts", path: "Drafts", specialUse: "\\Drafts" },
    { name: "Sent", path: "Sent", specialUse: "\\Sent" },
  ].map((b) => ({ ...b, flags: new Set() }));
  async function row(uid: number, raw: Buffer) {
    const m = await simpleParser(raw);
    return {
      seq: uid,
      uid,
      source: raw,
      threadId: "123",
      flags: new Set(),
      internalDate: new Date(),
      envelope: {
        messageId: m.messageId,
        subject: m.subject,
        from: m.from?.value,
        to: Array.isArray(m.to) ? m.to.flatMap((v) => v.value) : m.to?.value,
        cc: [],
        bcc: [],
        replyTo: [],
        date: new Date(),
      },
    };
  }
  const initial = await row(
    1,
    Buffer.from(
      "From: peer@example.test\r\nTo: " +
        email +
        "\r\nMessage-ID: <root@example.test>\r\nSubject: Intro\r\n\r\nFirst email",
    ),
  );
  mailboxes.get("INBOX")!.set(1, initial);
  mailboxes.get("All Mail")!.set(1, initial);
  const selected = new WeakMap<ImapFlow, string>();
  const db = (c: ImapFlow) => mailboxes.get(selected.get(c)!)!;
  const proto = ImapFlow.prototype as any;
  let uid = 10,
    smtpRaw: Buffer | null = null,
    envelope: any;
  let rejectAddress: string | undefined;
  const prioritySearches: string[] = [];
  t.mock.method(proto, "connect", async () => {});
  t.mock.method(proto, "close", () => {});
  t.mock.method(proto, "list", async () => boxes);
  t.mock.method(proto, "mailboxOpen", async function (this: ImapFlow, path: string) {
    selected.set(this, path);
    return { exists: mailboxes.get(path)!.size, uidValidity: 8n };
  });
  t.mock.method(proto, "fetchOne", async function (this: ImapFlow, id: number) {
    return db(this).get(id) || false;
  });
  t.mock.method(proto, "fetchAll", async function (this: ImapFlow, range: string | number[]) {
    return [...db(this).values()].filter((v) => typeof range === "string" || range.includes(v.uid));
  });
  t.mock.method(proto, "search", async function (this: ImapFlow, s: any) {
    if (s.gmraw) prioritySearches.push(s.gmraw);
    return [...db(this).values()]
      .filter((v) =>
        s.header
          ? v.envelope.messageId === s.header["message-id"]
          : s.threadId
            ? v.threadId === s.threadId
            : true,
      )
      .map((v) => v.uid);
  });
  t.mock.method(proto, "append", async (_path: string, _raw: Buffer) => {
    const id = ++uid;
    mailboxes.get(_path)!.set(id, await row(id, _raw));
    return { uid: id };
  });
  t.mock.method(proto, "messageDelete", async function (this: ImapFlow, id: number) {
    return db(this).delete(id);
  });
  t.mock.method(
    nodemailer,
    "createTransport",
    () =>
      ({
        close() {},
        sendMail: async (m: any) => {
          smtpRaw = m.raw;
          envelope = m.envelope;
          const accepted = (envelope.to as string[]).filter(address => address !== rejectAddress);
          const sent = await row(++uid, m.raw);
          // A distinct SMTP message can coexist with its Gmail draft until cleanup.
          const knownDraft = [...mailboxes.get("Drafts")!.values()].some(
            draft => draft.envelope.messageId === sent.envelope.messageId,
          );
          if (accepted.length && !knownDraft) {
            mailboxes.get("Sent")!.set(uid, sent);
            mailboxes.get("All Mail")!.set(uid, sent);
            if (accepted.includes(email)) mailboxes.get("INBOX")!.set(uid, sent);
          }
          return { accepted };
        },
      }) as any,
  );
  const inbox = await listImap(a, { folder: "inbox" });
  assert.equal(inbox.messages[0].subject, "Intro");
  await listImap(a, {folder:"inbox",priority:"important"});
  await listImap(a, {folder:"inbox",priority:"other"});
  assert.deepEqual(prioritySearches, ["is:important","-is:important"]);
  assert.equal((await imapThread(a, "tid:123"))[0].body.trim(), "First email");
  const data = {
    to: ["peer@example.test"],
    cc: [],
    bcc: ["blind@example.test"],
    subject: "Re: Intro",
    body: "Reply body",
    replyId: inbox.messages[0].id,
  };
  const id = await saveImapDraft(a, data);
  const version = (await getImapOutboxDraft(a, id)).version;
  await attachImap(a, id, "report.txt", Buffer.from("report"));
  assert.notEqual((await getImapOutboxDraft(a, id)).version, version);
  assert.equal(mailboxes.get("Drafts")?.size, 1);
  const draftList = await listImap(a, { folder: "drafts" });
  assert.equal(draftList.messages[0].draftId, id);
  assert.equal((await imapAttachment(a, draftList.messages[0].id, "0")).toString(), "report");
  const result = await sendImapDraft(a, id);
  assert.notEqual(result.messageKey, id);
  assert.equal(result.threadId, "mid:" + result.messageKey);
  assert.ok((await imapThread(a, result.threadId)).some(message => message.messageId === result.messageKey));
  assert.equal(mailboxes.get("Drafts")!.size, 0);
  assert.deepEqual(envelope, { from: email, to: ["peer@example.test", "blind@example.test"] });
  const actual = await simpleParser(smtpRaw!);
  assert.equal(actual.messageId, result.messageKey);
  assert.equal(actual.inReplyTo, "<root@example.test>");
  assert.equal(actual.bcc, undefined);
  assert.equal(actual.text?.trim(), "Reply body");
  assert.equal(actual.attachments[0].content.toString(), "report");
  const rich=await saveImapDraft(a,{...data,bcc:[],format:[{start:0,end:5,bold:true}]});
  const stale=(await getImapOutboxDraft(a,rich)).version;
  await saveImapDraft(a,{...data,bcc:[],draftId:rich,body:"Rich revision",format:[{start:5,end:13,italic:true,href:"https://example.test/details"}]});
  await assert.rejects(saveImapDraft(a,{...data,draftId:rich,expectedVersion:stale}),/draft changed/);
  await saveImapDraft(a,{...data,bcc:[],draftId:rich,expectedVersion:(await getImapOutboxDraft(a,rich)).version,preserveBody:true});
  await attachImap(a,rich,"rich.txt",Buffer.from("first file"));
  await attachImap(a,rich,"more.txt",Buffer.from("second file"));
  const revision=await getImapOutboxDraft(a,rich,true);
  assert.equal(revision.extraContent,true);
  await assert.rejects(sendImapDraft(a,rich,{pixel:"https://example.test/pixel",expectedVersion:stale}),/draft changed/);
  const tracked = await sendTrackedPrivateDraft(a, rich, "https://example.test/pixel", "mid:" + rich, revision.version);
  const delivered=await simpleParser(smtpRaw!);
  assert.notEqual(tracked.messageKey, rich);
  assert.equal(tracked.messageKey, delivered.messageId);
  assert.equal(tracked.threadId, "mid:" + tracked.messageKey);
  assert.equal(delivered.text?.trim(),"Rich revision");assert.match(String(delivered.html),/<em>revision<\/em>/);
  assert.match(String(delivered.html),/href="https:\/\/example.test\/details"/);
  assert.match(String(delivered.html),/<img/);
  assert.deepEqual(delivered.attachments.map(f=>f.content.toString()),["first file","second file"]);

  const selfDraft = await saveImapDraft(a, { to: [email], cc: [], bcc: [], subject: "Self-test", body: "Hello" });
  const self = await sendImapDraft(a, selfDraft);
  const received = (await listImap(a, { folder: "inbox" })).messages.find(message => message.subject === "Self-test");
  assert.equal(received?.messageId, self.messageKey);
  assert.notEqual(self.messageKey, selfDraft);
  assert.equal(mailboxes.get("Drafts")!.size, 0);

  const partial = await saveImapDraft(a, data);
  rejectAddress = "blind@example.test";
  await assert.rejects(sendImapDraft(a, partial), /did not confirm acceptance for every recipient/);
  assert.equal(mailboxes.get("Drafts")!.size, 1, "retain the draft when delivery is uncertain");
});

test("a rejected Gmail app password gives staff an actionable account-specific error", async t=>{
  const email="franchising@newdawnfranchising.com";
  process.env.GMAIL_APP_PASSWORD_FRANCHISING="fixture";
  t.mock.method(ImapFlow.prototype,"connect",async()=>{throw Object.assign(new Error("provider details"),{authenticationFailed:true});});
  t.mock.method(ImapFlow.prototype,"close",()=>{});
  t.mock.method(ImapFlow.prototype,"logout",async()=>{});
  await assert.rejects(imapFolders({provider:"google",email,transport:"imap",accessToken:""}),{
    status:409,code:"gmail_credentials_rejected",message:/Google rejected the app password for franchising@newdawnfranchising\.com/,
  });
});

test("IMAP inbox rows batch partial body previews, preserve canonical addresses, and skip attached content", async (t) => {
  const { Buffer } = await import("node:buffer");
  const from = [{ name: "María Reyes", address: "maria@example.test" }];
  const to = [{ name: "Dylan", address: "dylan@example.test" }];
  const plain = { type: "text/plain", part: "1", encoding: "quoted-printable", parameters: { charset: "iso-8859-1" } };
  const html = { type: "text/html", part: "2", encoding: "base64" };
  const file = { type: "text/plain", part: "3", disposition: "attachment", dispositionParameters: { filename: "internal.txt" } };
  const structure = [
    { type: "multipart/alternative", childNodes: [html, plain] },
    plain,
    { type: "multipart/mixed", childNodes: [file, html] },
    { type: "message/rfc822", childNodes: [plain], disposition: "attachment" },
  ];
  const rows = structure.map((bodyStructure, n) => ({ uid: n + 1, seq: n + 1, bodyStructure,
    flags: new Set(), envelope: { from, to, messageId: String(n), subject: "Preview" } }));
  const partials: { key: string; ids: number[]; limit: number }[] = [];
  const proto = ImapFlow.prototype as any;
  t.mock.method(proto, "connect", async () => {});
  t.mock.method(proto, "list", async () => []);
  t.mock.method(proto, "close", () => {});
  t.mock.method(proto, "mailboxOpen", async (path: string, options: { readOnly: boolean }) => {
    assert.equal(path, "INBOX"); assert.equal(options.readOnly, true);
    return { exists: rows.length, uidValidity: 5n };
  });
  t.mock.method(proto, "fetchAll", async (range: string | number[], query: any, options: any) => {
    assert.equal(query.source, undefined, "inbox preview must never download full raw mail");
    if (!query.bodyParts) {
      assert.equal(query.bodyStructure, true);
      return rows;
    }
    assert.ok(Array.isArray(range)); assert.equal(options.uid, true);
    const [{key, start, maxLength}] = query.bodyParts;
    assert.equal(start, 0);
    partials.push({key, ids:range, limit:maxLength});
    const markup = "<html><head><style>.hidden{display:none}</style></head><body>Hello &amp; <strong>welcome</strong><script>secret()</script></body></html>";
    return range.map(uid => ({ uid, bodyParts: new Map([[key, key === "1" ? Buffer.from("Caf=E9 de=\r\nmain") :
      Buffer.from(Buffer.from(markup).toString("base64"))]]) }));
  });
  const { messages } = await listImap({ transport: "imap", provider: "google", email: "dylan@example.test",
    imapPassword: "fixture", accessToken: "" }, { folder: "inbox" });
  assert.deepEqual(partials, [{key:"1",ids:[1,2],limit:1536},{key:"2",ids:[3],limit:16384}]);
  assert.deepEqual(messages.map(m => m.body), ["", "Hello & welcome", "Café demain", "Café demain"]);
  assert.equal(messages[0].from, "maria@example.test"); assert.equal(messages[0].fromName, "María Reyes");
  assert.equal(messages[0].to, "dylan@example.test"); assert.equal(messages[0].toName, "Dylan");
  assert.ok(messages.every(m=>m.unread));
});
