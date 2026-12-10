import assert from "node:assert/strict";
import test from "node:test";
import { ImapFlow } from "imapflow";
import { listMail, readMailThread, starMail, trashMail } from "../server/staff-mailboxes/provider";

const email = "staff@example.test";
const google = { provider: "google", email, accessToken: "fixture" } as const;
const graph = { ...google, provider: "microsoft" } as const;

test("Gmail stars, soft trash and restore use the message resource and recover after a partial restore", async (t) => {
  const labels = new Set(["INBOX"]);
  let draft = false, failAdd = true;
  t.mock.method(globalThis, "fetch", async (input: string, options: RequestInit) => {
    const url = new URL(input);
    const path = url.pathname.slice("/gmail/v1/users/me".length);
    assert.notEqual(options.method, "DELETE");
    if (path === "/messages") {
      assert.equal(url.searchParams.get("labelIds"), "TRASH");
      assert.equal(url.searchParams.get("includeSpamTrash"), "true");
      return Response.json({ messages: [{ id: "m" }] });
    }
    if (path === "/messages/m") {
      return Response.json({ id: "m", threadId: "t", labelIds: [...labels, ...(draft ? ["DRAFT"] : [])] });
    }
    assert.equal(options.method, "POST");
    if (path === "/messages/m/trash") {
      labels.delete("INBOX");
      labels.add("TRASH");
    } else if (path === "/messages/m/untrash") {
      labels.delete("TRASH");
    } else if (path === "/messages/m/modify") {
      const payload = JSON.parse(String(options.body));
      if (payload.addLabelIds?.includes("INBOX") && failAdd) {
        failAdd = false;
        return new Response(null, { status: 503 });
      }
      for (const label of payload.addLabelIds ?? []) labels.add(label);
      for (const label of payload.removeLabelIds ?? []) labels.delete(label);
    } else throw new Error("Unexpected path " + path);
    return Response.json({ labelIds: Array.from(labels) });
  });
  await starMail(google, "m", true);
  await trashMail(google, "m", true);
  const item = (await listMail(google, { folder: "trash" })).messages[0];
  assert.equal(item.starred, true);
  assert.equal(item.trashed, true);
  await assert.rejects(trashMail(google, item.id, false), /could not complete/);
  await trashMail(google, item.id, false);
  assert.deepEqual([...labels].sort(), ["INBOX", "STARRED"]);
  await starMail(google, "m", false);
  draft = true;
  await assert.rejects(trashMail(google, "m", true), /Drafts cannot/);
  assert.deepEqual([...labels], ["INBOX"]);
});

test("Outlook flags, Deleted Items, restore, draft protection and thread state use immutable message IDs", async (t) => {
  let parent = "inbox-id", flagStatus = "notFlagged", draft = false;
  const moves: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string, options: RequestInit) => {
    const url = new URL(input), path = url.pathname.slice("/v1.0/me".length);
    const message = { id: "m", conversationId: "t", flag: { flagStatus }, parentFolderId: parent, isDraft: draft };
    assert.match(new Headers(options.headers).get("Prefer")!, /ImmutableId/);
    assert.notEqual(options.method, "DELETE");
    if (path === "/mailFolders/deleteditems") return Response.json({ id: "trash-id" });
    if (path === "/messages/m/move") {
      const { destinationId } = JSON.parse(String(options.body));
      moves.push(destinationId);
      parent = destinationId === "deleteditems" ? "trash-id" : "inbox-id";
      return Response.json({ id: "m" });
    }
    if (path === "/messages/m") {
      if (options.method === "PATCH") flagStatus = JSON.parse(String(options.body)).flag.flagStatus;
      return Response.json(message);
    }
    if (path === "/messages" || path === "/mailFolders/deleteditems/messages") {
      const filter = url.searchParams.get("$filter");
      if (path === "/messages") assert.ok(["flag/flagStatus eq 'flagged'", "conversationId eq 't'"].includes(filter!));
      return Response.json({ value: [message] });
    }
    throw new Error("Unexpected path " + path);
  });
  await starMail(graph, "m", true);
  assert.equal((await listMail(graph, { folder: "starred" })).messages[0].starred, true);
  await trashMail(graph, "m", true);
  await trashMail(graph, "m", true);
  assert.equal((await listMail(graph, { folder: "trash" })).messages[0].trashed, true);
  assert.equal((await readMailThread(graph, "t"))[0].trashed, true);
  assert.equal((await listMail(graph, { folder: "starred" })).messages.length, 0);
  await trashMail(graph, "m", false);
  await starMail(graph, "m", false);
  draft = true;
  await assert.rejects(trashMail(graph, "m", true), /Drafts cannot/);
  assert.deepEqual(moves, ["deleteditems", "inbox"]);
  assert.equal(flagStatus, "notFlagged");
});

test("IMAP moves by current mailbox UID, honors UIDVALIDITY, and opens trashed messages in localized folders", async (t) => {
  const account = { ...google, transport: "imap", imapPassword: "fixture" } as const;
  const all = "Tous les messages", trash = "Corbeille";
  const boxes = ["INBOX", all, trash, "Brouillons"].map((path, i) => ({
    path, flags: new Set(), specialUse: ["\\Inbox", "\\All", "\\Trash", "\\Drafts"][i],
  }));
  let selected = "", trashed = false, validity = 123, supportsMove = true;
  const flags = new Set<string>(), moves: string[] = [];
  const row = () => ({
    uid: selected === trash ? 8 : 1, seq: 1, flags, threadId: "222",
    envelope: { messageId: "<m@example.test>", date: new Date("2099-01-01") },
    internalDate: new Date("2026-01-01"),
    source: Buffer.from("Message-ID: <m@example.test>\r\n\r\nRead me"),
  });
  const inFolder = () => trashed ? selected === trash : ["INBOX", all].includes(selected);
  const proto = ImapFlow.prototype;
  t.mock.method(proto, "connect", async function(this: ImapFlow) {
    if (supportsMove) this.capabilities.set("MOVE", true);
  });
  t.mock.method(proto, "list", async () => boxes);
  t.mock.method(proto, "close", () => {});
  t.mock.method(proto, "mailboxOpen", async (path: string) => {
    selected = path;
    return { exists: Number(inFolder()), uidValidity: validity };
  });
  t.mock.method(proto, "fetchOne", async (uid: number) => inFolder() && row().uid === uid ? row() : false);
  t.mock.method(proto, "fetchAll", async () => inFolder() ? [row()] : []);
  t.mock.method(proto, "search", async (search: { flagged?: boolean }) =>
    inFolder() && (!search.flagged || flags.has("\\Flagged")) ? [row().uid] : []);
  t.mock.method(proto, "messageFlagsAdd", async (_uid: number, value: string[]) => {
    flags.add(value[0]);
    return true;
  });
  t.mock.method(proto, "messageFlagsRemove", async (_uid: number, value: string[]) => flags.delete(value[0]));
  t.mock.method(proto, "messageMove", async (uid: number, path: string, opts: {uid: boolean}) => {
    assert.deepEqual(opts, {uid: true});
    assert.equal(row().uid, uid);
    moves.push(path);
    trashed = path === trash;
    return {};
  });
  t.mock.method(proto, "messageDelete", async () => assert.fail("No expunge"));
  const inbox = (await listMail(account, { folder: "inbox" })).messages[0];
  assert.equal(inbox.date.slice(0,4), "2026");
  await starMail(account, inbox.id, true);
  assert.equal((await listMail(account, { folder: "starred" })).messages[0].starred, true);
  validity++;
  await assert.rejects(trashMail(account, inbox.id, true), /refresh the list/);
  validity--;
  await trashMail(account, inbox.id, true);
  assert.equal((await listMail(account, { folder: "starred" })).messages.length, 0);
  const item = (await listMail(account, { folder: "trash" })).messages[0];
  assert.notEqual(item.id, inbox.id);
  assert.equal(item.trashed, true);
  const detail = (await readMailThread(account, item.threadId))[0];
  assert.equal(detail.trashed, true);
  assert.equal(detail.body.trim(), "Read me");
  supportsMove = false;
  await assert.rejects(trashMail(account, detail.id, false), /safely moving/);
  supportsMove = true;
  await trashMail(account, detail.id, false);
  await starMail(account, inbox.id, false);
  assert.equal((await listMail(account, { folder: "starred" })).messages.length, 0);
  assert.deepEqual(moves, [trash, "INBOX"]);
});

test("provider mailbox splits combine the chosen field with unread across Gmail, Graph and IMAP", async t=>{
  const queries:URL[]=[];
  t.mock.method(globalThis,"fetch",async(url:string)=>{
    queries.push(new URL(url));
    return Response.json(url.includes("googleapis.com") ? {messages:[]} : {value:[]});
  });
  const options={folder:"inbox",q:"Partner",field:"subject",unread:true} as const;
  await listMail(google,options);await listMail(graph,options);
  assert.equal(queries[0].searchParams.get("q"),'subject:"Partner" is:unread');
  assert.equal(queries[1].searchParams.get("$search"),'"subject:Partner"');
  await listMail(graph,{...options,q:""});
  assert.equal(queries[2].searchParams.get("$filter"),"isRead eq false");
  const proto=ImapFlow.prototype;
  t.mock.method(proto,"connect",async()=>undefined);
  t.mock.method(proto,"list",async()=>[{path:"INBOX",flags:new Set(),specialUse:"\\Inbox"}]);
  t.mock.method(proto,"close",()=>{});
  t.mock.method(proto,"mailboxOpen",async()=>({exists:1,uidValidity:1}));
  let criteria:unknown;
  t.mock.method(proto,"search",async(input:unknown)=>{criteria=input;return [];});
  await listMail({...google,transport:"imap",imapPassword:"fake"},options);
  assert.deepEqual(criteria,{subject:"Partner",seen:false});
});

test("introduction drafts exclude the sender's own mailbox, hidden recipients and addresses embedded in display names", async()=>{
  const {introRecipients,messageLinks,quoteExcerpt}=await import("../client/src/pages/mailbox-shortcuts");
  const message={from:'"Email misleading@example.test" <host@example.test>',
    to:'Me <staff@example.test>, "Partner, Lee" <partner@example.test>',cc:"PARTNER@example.test",
    bcc:"private@example.test"};
  assert.deepEqual(introRecipients(message,email),["host@example.test","PARTNER@example.test"]);
  assert.deepEqual(messageLinks("Read https://example.test/a. Then (https://example.test/b(x)). Ignore javascript:foo and https://u:p@example.test/."),[
    "https://example.test/a","https://example.test/b(x)"]);
  assert.equal(quoteExcerpt("One\nTwo"),"\n\n> One\n> Two");
});

test("formatted mail preserves semantic text and explicit links without remote content or executable markup",async()=>{
  const {readFormattedMail}=await import("../server/staff-mailboxes/formatted-body");
  const {bodyLinks}=await import("../shared/mail-formatted-body");
  const html='<h2>Franchise details</h2><p style="background:url(https://pixel.example)" onclick="go()">Hello <strong>team</strong>.</p>'+
    '<ul><li>One</li></ul><a href="https://safe.example/path">Open booking</a><a href="javascript:alert(1)">unsafe</a>'+
    '<img src="https://pixel.example/open" srcset="https://pixel.example/open" alt="Logo"><iframe src="https://pixel.example"></iframe>'+
    '<form action="https://secret.example"><input name="private"></form><script>secret payload</script><svg><image href="https://pixel.example"/></svg>';
  const safe=readFormattedMail(html);
  assert.match(safe.text,/Franchise details/);assert.match(safe.text,/Hello team/);
  assert.deepEqual(bodyLinks(safe.nodes),["https://safe.example/path"]);
  assert.match(JSON.stringify(safe.nodes),/"tag":"strong"/);
  assert.doesNotMatch(JSON.stringify(safe.nodes),/pixel\.example|secret|javascript|onclick|srcset|iframe/);
  assert.match(safe.text,/\[Logo\]/);
});

test("both Gmail and Outlook return formatted and plain reading views from full provider threads",async t=>{
  const html='<p>See the <a href="https://example.test/menu">menu</a>.</p>';
  t.mock.method(globalThis,"fetch",async(url:string,init:RequestInit)=>{
    if(url.includes("googleapis.com"))return Response.json({messages:[{id:"m",threadId:"t",internalDate:"1",payload:{parts:[
      {mimeType:"text/plain",body:{data:Buffer.from("Our plain alternative").toString("base64url")}},
      {mimeType:"text/html",body:{data:Buffer.from(html).toString("base64url")}}]}}]});
    assert.equal(new Headers(init.headers).get("Prefer"),'IdType="ImmutableId"');
    return Response.json({value:[{id:"m",conversationId:"t",body:{contentType:"html",content:html}}]});
  });
  const [gmail]=await readMailThread(google,"t"),[outlook]=await readMailThread(graph,"t");
  assert.ok(gmail.formattedBody?.length);assert.deepEqual(outlook.formattedBody,gmail.formattedBody);
  assert.equal(gmail.body,"Our plain alternative");assert.match(outlook.body,/See the menu/);
});
