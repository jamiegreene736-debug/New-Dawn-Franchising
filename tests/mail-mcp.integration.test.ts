import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import express from "express";
import { Pool } from "pg";

test(
  "HTTP grants enforce mailbox ownership, rotation, revocation, expiry, provider disconnect and staff membership",
  { skip: !process.env.DESK_TEST_DATABASE_URL },
  async (t) => {
    const dsn = process.env.DESK_TEST_DATABASE_URL!;
    const admin = new Pool({ connectionString: dsn }),
      schema = "mcp_" + randomUUID().replaceAll("-", "");
    await admin.query("CREATE SCHEMA " + schema);
    const uri = new URL(dsn);
    uri.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = uri.href;
    const { pool } = await import("../server/db");
    t.after(async () => {
      await pool.end();
      await admin.query("DROP SCHEMA " + schema + " CASCADE");
      await admin.end();
    });
    const { staffMailboxSchema } = await import(
      "../server/staff-mailboxes/schema"
    );
    for (const sql of staffMailboxSchema) await pool.query(sql);
    const { digestMailToken, mailMcpGrantRouter } = await import(
      "../server/staff-mailboxes/mcp-grants"
    );
    const { mailMcpRouter } = await import(
      "../server/staff-mailboxes/mcp-http"
    );
    const owner = "staff@example.test",
      other = "other@example.test",
      account = randomUUID();
    const {seal, tokenBinding} = await import("../server/staff-mailboxes/access");
    process.env.STAFF_MAILBOX_ENCRYPTION_KEY = randomBytes(32).toString("base64");
    const tokens = seal(JSON.stringify({access:"test-provider-token",refresh:"test-refresh",expires:Date.now()+3600000}), tokenBinding(owner,"google",owner));
    await pool.query(
      "INSERT INTO staff_mailboxes(id,owner_id,provider,email,tokens) VALUES($1,$2,'google',$2,$3)",
      [account, owner, tokens],
    );
    const allowed = new Set([owner, other]),
      app = express();
    app.use(
      "/grants",
      express.json(),
      (req, _res, next) => {
        Object.assign(req, { session: { adminId: req.get("X-Staff") } });
        next();
      },
      mailMcpGrantRouter(allowed),
    );
    app.use("/mcp", mailMcpRouter(allowed));
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(() => new Promise<void>((r) => server.close(() => r())));
    const base = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const grant = (action: "issue" | "revoke", staff = owner, allowDrafts?: boolean) =>
      fetch(base + "/grants/" + account, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Staff": staff },
        body: JSON.stringify(
          action === "issue" ? { action, days: 7, allowDrafts } : { action },
        ),
      });
    const rpc = (token: string, origin?: string, params?: object) =>
      fetch(base + "/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
          "MCP-Protocol-Version": "2025-11-25",
          Authorization: "Bearer " + token,
          ...(origin ? { Origin: origin } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", method: params ? "tools/call" : "tools/list", id: 4, params }),
      });
    assert.equal((await grant("issue", other)).status, 404);
    assert.equal((await rpc("invalid")).status, 401);
    const first = await (await grant("issue")).json();
    assert.ok(first.token);
    const row = (
      await pool.query("SELECT token_hash FROM staff_mail_mcp_grants")
    ).rows[0];
    assert.equal(row.token_hash, digestMailToken(first.token));
    const status = await (
      await fetch(base + "/grants/" + account, {
        headers: { "X-Staff": owner },
      })
    ).json();
    assert.deepEqual(Object.keys(status).sort(), ["allowDrafts", "expiresAt"]);
    assert.equal(status.allowDrafts, false);
    assert.equal((await rpc(first.token)).status, 200);
    assert.equal(
      (await rpc(first.token, "https://untrusted.test")).status,
      403,
    );
    const draft = {requestKey:randomUUID(), to:[other], subject:"Draft fixture", body:"Draft only."};
    const call = (token: string, args: object) => rpc(token, undefined, {name:"create_draft", arguments:args});
    assert.equal((await call(first.token, draft)).status, 400);
    const second = await (await grant("issue",owner,true)).json();
    const advertised = (await (await rpc(second.token)).json()).result.tools;
    assert.equal(advertised.find((tool: {name:string}) => tool.name === "create_draft").annotations.readOnlyHint,false);
    assert.equal((await call(second.token, {...draft,accountId:randomUUID()})).status, 400);
    assert.equal((await call(second.token, {...draft,send:true})).status, 400);
    const realFetch = globalThis.fetch;
    let draftCreates = 0;
    t.mock.method(globalThis, "fetch", async (url: string | URL, init?: RequestInit) => {
      if (String(url).startsWith(base + "/")) return realFetch(url,init);
      assert.equal(String(url),"https://gmail.googleapis.com/gmail/v1/users/me/drafts");
      assert.equal(init?.method,"POST");
      const raw = JSON.parse(String(init?.body)).message.raw;
      const { simpleParser } = await import("mailparser");
      const parsed = await simpleParser(Buffer.from(raw,"base64url"));
      assert.equal(parsed.from?.value[0].address,owner);
      assert.equal(parsed.subject,draft.subject);
      draftCreates++;
      return Response.json({id:"draft-fixture"});
    });
    const receipt = async () => JSON.parse((await (await call(second.token,draft)).json()).result.content[0].text);
    assert.deepEqual(await receipt(),{draftId:"draft-fixture"});
    assert.deepEqual(await receipt(),{draftId:"draft-fixture"});
    const conflict = await (await call(second.token,{...draft,body:"Changed"})).json();
    assert.equal(conflict.result.isError,true);
    assert.equal(draftCreates,1);
    assert.equal((await rpc(first.token)).status, 401);
    allowed.delete(owner);
    assert.equal((await rpc(second.token)).status, 401);
    allowed.add(owner);
    await pool.query(
      "UPDATE staff_mail_mcp_grants SET expires_at=now()-interval '1 second'",
    );
    assert.equal((await rpc(second.token)).status, 401);
    const third = await (await grant("issue")).json();
    assert.equal((await grant("revoke", other)).status, 404);
    assert.equal((await rpc(third.token)).status, 200);
    assert.equal((await grant("revoke")).status, 200);
    assert.equal((await rpc(third.token)).status, 401);
    const last = await (await grant("issue")).json();
    await pool.query("DELETE FROM staff_mailboxes WHERE id=$1", [account]);
    assert.equal((await rpc(last.token)).status, 401);
  },
);
