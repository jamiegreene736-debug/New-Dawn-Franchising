import test from "node:test";
import assert from "node:assert/strict";
import { mailRpc } from "../server/staff-mailboxes/mcp-protocol";
import {
  digestMailToken,
  mintMailToken,
} from "../server/staff-mailboxes/mcp-grants";
import { allowedMailMcpOrigin } from "../server/staff-mailboxes/mcp-http";

const modern = "2026-07-28",
  legacy = "2025-11-25";
const meta = {
  "io.modelcontextprotocol/protocolVersion": modern,
  "io.modelcontextprotocol/clientInfo": { name: "Fixture", version: "1" },
  "io.modelcontextprotocol/clientCapabilities": {},
};
const body = (method: string, params: object = {}) => ({
  jsonrpc: "2.0",
  method,
  id: 7,
  params: { _meta: meta, ...params },
});
const noAccess = async () => {
  throw Error("Unexpected provider access");
};
test("MCP discovery, both protocol revisions, unsupported methods and transport headers", async () => {
  for (const name of ["server/discover", "tools/list", "ping"]) {
    const result = await mailRpc(
      body(name),
      { method: name, version: modern },
      noAccess,
    );
    assert.equal(result.status, 200);
    assert.equal((result.body as any).result.resultType, "complete");
  }
  const discovery = await mailRpc(
    body("tools/list"),
    { method: "tools/list", version: modern },
    noAccess,
  );
  assert.deepEqual(
    (discovery.body as any).result.tools.map((t: any) => t.name),
    ["search_mail", "read_thread"],
  );
  const initialized = await mailRpc(
    {
      id: 1,
      jsonrpc: "2.0",
      method: "initialize",
      params: {
        protocolVersion: legacy,
        clientInfo: { name: "fixture", version: "1" },
        capabilities: {},
      },
    },
    {},
    noAccess,
  );
  assert.equal((initialized.body as any).result.protocolVersion, legacy);
  assert.equal(
    (
      await mailRpc(
        body("tools/list"),
        { method: "ping", version: modern },
        noAccess,
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await mailRpc(
        body("unknown"),
        { method: "unknown", version: modern },
        noAccess,
      )
    ).status,
    404,
  );
  assert.equal(
    (
      await mailRpc(
        body("tools/call", { name: "send_mail", arguments: {} }),
        { method: "tools/call", name: "send_mail", version: modern },
        noAccess,
      )
    ).status,
    400,
  );
  assert.equal((await mailRpc([body("ping")], {}, noAccess)).status, 400);
});
test("read tool returns bounded mail fields and rejects mailbox overrides", async (t) => {
  let reads = 0;
  t.mock.method(globalThis, "fetch", async (url: string, opts: RequestInit) => {
    assert.equal(
      url,
      "https://gmail.googleapis.com/gmail/v1/users/me/threads/t?format=full",
    );
    assert.equal(opts.method, "GET");
    reads++;
    return Response.json({
      messages: Array.from({ length: 12 }, (_, i) => ({
        id: String(i),
        threadId: "t",
        internalDate: "1770000000000",
        payload: {
          headers: [
            { name: "subject", value: "Notice" },
            { name: "bcc", value: "hidden@example.test" },
          ],
          mimeType: "text/plain",
          body: { data: Buffer.from("x".repeat(5000)).toString("base64url") },
        },
      })),
    });
  });
  const get = async () => ({
    provider: "google" as const,
    email: "staff@example.test",
    accessToken: "fake-auth-test",
  });
  async function read(args: object) {
    return mailRpc(
      body("tools/call", { name: "read_thread", arguments: args }),
      { method: "tools/call", name: "read_thread", version: modern },
      get,
    );
  }
  const rejected = await read({ threadId: "t", accountId: "other" });
  assert.equal(rejected.status, 400);
  assert.equal(reads, 0);
  const ok = await read({ threadId: "t" });
  const content = (ok.body as any).result.content[0].text;
  const { messages } = JSON.parse(content);
  assert.equal(messages.length, 8);
  assert.equal(messages[0].body.length, 2400);
  assert.doesNotMatch(content, /fake-auth-test|hidden@example.test/);
});
test("grant secrets use fresh random credentials and only a digest for lookup; browser origins are allowlisted", () => {
  const a = mintMailToken(),
    b = mintMailToken();
  assert.notEqual(a, b);
  assert.equal(a.length, 47);
  assert.match(digestMailToken(a), /^[a-f0-9]{64}$/);
  assert.equal(allowedMailMcpOrigin(), true);
  assert.equal(allowedMailMcpOrigin("null"), false);
  assert.equal(allowedMailMcpOrigin("https://untrusted.example.test"), false);
});

test("create_draft validates input and is available only on draft-enabled grants", async () => {
  const args = { requestKey:"90b1176b-adef-4b27-a68b-dc3257cfa501", to:["to@example.test"], subject:"Hello", body:"Draft only" };
  let created = 0;
  const create = async (draft: import("../server/staff-mailboxes/mcp-drafts").McpDraftInput) => {
    assert.deepEqual(draft, {...args,cc:[],bcc:[]});
    created++;
    return "draft-id";
  };
  const call = (args: object, enabled = false, name = "create_draft") =>
    mailRpc(body("tools/call",{name, arguments:args}),{method:"tools/call",name,version:modern},noAccess,enabled ? create : undefined);
  assert.equal((await call(args)).status,400);
  for (const invalid of [{accountId:"another"}, {draftId:"existing"}, {to:["invalid"]}, {subject:"Break\r\nBcc: other"}, {send:true}])
    assert.equal((await call({...args,...invalid},true)).status,400);
  assert.equal((await call(args,true,"send_mail")).status,400);
  assert.equal(created,0);
  const ok = await call(args,true);
  assert.deepEqual(JSON.parse((ok.body as any).result.content[0].text),{draftId:"draft-id"});
  assert.equal(created,1);
});
