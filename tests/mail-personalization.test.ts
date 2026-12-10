import assert from "node:assert/strict";
import {applyInstantIntro, defaultIntroTemplate, introPeople} from "../shared/instant-intro";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import pg from "pg";
import {
  defaultSplit,
  renderSnippet,
  settingInput,
  snippetVariables,
} from "../shared/mail-personalization";

test("snippets validate variables and substitute recipient values literally", () => {
  const body = "Hi {{ first_name }}, copy {{email}} or {{email}}.";
  assert.deepEqual(snippetVariables(body), ["first_name", "email"]);
  assert.equal(
    renderSnippet(body, { first_name: "$&", email: "a@example.test" }),
    "Hi $&, copy a@example.test or a@example.test.",
  );
  for (const invalid of [
    "Hi {{unknown}}",
    "Hi {{first_name",
    "{{constructor}}",
    "{{}}",
  ]) {
    assert.equal(
      settingInput.safeParse({ kind: "snippet", name: "Test", body: invalid })
        .success,
      false,
    );
  }
  assert.equal(
    settingInput.safeParse({
      kind: "split",
      name: "Test",
      rule: { ...defaultSplit, folder: "invalid" },
    }).success,
    false,
  );
});

test("Instant Intro cycles visible people, personalizes the greeting and keeps private copy private", () => {
  const self = "me@example.test";
  const source = { from: '"Ada Lovelace" <ada@example.test>', to: self + ", Grace Hopper <grace@example.test>",
    cc: "GRACE@example.test, Bea <bea@example.test>", bcc: "hidden@example.test" };
  const template = "Thank you, {first_name}.";
  assert.equal(introPeople(source,self).length,3);
  const draft = applyInstantIntro(source,self,template)!;
  assert.deepEqual([draft.to,draft.bcc,draft.body], ["grace@example.test, bea@example.test","ada@example.test","Thank you, Ada.\n\n"]);
  const next = applyInstantIntro(source,self,template,{ ...draft, body: draft.body + "I can meet Tuesday.",
    bcc: draft.bcc + ", private@example.test" }, draft.instantIntro)!;
  assert.deepEqual([next.to,next.bcc,next.body], ["bea@example.test, ada@example.test","private@example.test, grace@example.test","Thank you, Grace.\n\nI can meet Tuesday."]);
  const edited = applyInstantIntro(source,self,template,{ ...next, body: "My custom wording." },next.instantIntro)!;
  assert.equal(edited.body,"My custom wording.");
  const plainReply = applyInstantIntro(source,self,template,{to:"ada@example.test",cc:"",bcc:"",body:"Draft in progress."})!;
  assert.equal(plainReply.body,"Thank you, Ada.\n\nDraft in progress.");
  assert.equal(plainReply.to,draft.to);
  assert.equal(applyInstantIntro({...source,from:self},self,template),null);
  assert.equal(applyInstantIntro({...source,to:self,cc:""},self,template),null);
});

const database = process.env.MAIL_PREFERENCES_TEST_DATABASE_URL;
test(
  "personal settings persist and remain isolated across authenticated staff",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "mail_pref_test_" + randomUUID().replaceAll("-", "");
    const setup = new pg.Client({ connectionString: url.href });
    await setup.connect();
    await setup.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      try {
        await setup.query("DROP SCHEMA " + schema + " CASCADE");
      } finally {
        await setup.end();
      }
    });
    url.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = url.href;
    const { pool } = await import("../server/db");
    t.after(() => pool.end());
    const { personalMailRouter, mailPersonalizationSchema } =
      await import("../server/mail-personalization");
    await pool.query(mailPersonalizationSchema);
    const app = express();
    app.use(
      express.json(),
      session({
        secret: "disposable test",
        resave: false,
        saveUninitialized: false,
      }),
    );
    app.post("/login", (req, res) => {
      req.session.adminId = req.body.id;
      res.json({ ok: true });
    });
    const {providerSplitsRouter}=await import("../server/staff-mailboxes/provider-splits");
    app.use("/settings/mailbox/:account/splits",(req,res,next)=>{
      if(!req.session.adminId)return res.sendStatus(401);
      res.locals.owner=req.session.adminId;next();
    },providerSplitsRouter());
    app.use("/settings", personalMailRouter("owner@example.test"));
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    t.after(
      () => new Promise<void>((resolve) => server.close(() => resolve())),
    );
    const origin = "http://127.0.0.1:" + (server.address() as AddressInfo).port;
    const login = async (id: string) => {
      const res = await fetch(origin + "/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      return res.headers.get("set-cookie")!.split(";")[0];
    };
    const owner = await login("admin"),
      another = await login("staff@example.test"),
      id = randomUUID();
    const call = (cookie: string, method = "GET", path = "", body?: unknown) =>
      fetch(origin + "/settings" + path, {
        method,
        headers: { cookie, "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    assert.equal((await call("")).status, 401);
    const account=randomUUID(),second=randomUUID(),path="/mailbox/"+account+"/splits";
    const rule={name:"Partnerships",field:"subject",query:"Partner",folder:"inbox",unread:true};
    assert.equal((await call(owner,"PUT",path+"/"+id,rule)).status,200);
    assert.deepEqual((await (await call(owner,"GET",path)).json()).items,[{id,...rule}]);
    assert.deepEqual((await (await call(another,"GET",path)).json()).items,[]);
    assert.deepEqual((await (await call(owner,"GET","/mailbox/"+second+"/splits")).json()).items,[]);
    await call(another,"DELETE",path+"/"+id);
    assert.deepEqual((await (await call(owner,"GET",path)).json()).items,[{id,...rule}]);
    await call(owner,"DELETE",path+"/"+id);
    assert.deepEqual((await (await call(owner,"GET",path)).json()).items,[]);
    assert.deepEqual(await (await call(owner, "GET", "/instant-intro")).json(), { template: defaultIntroTemplate });
    assert.equal((await call(owner, "PUT", "/instant-intro", { template: "Thanks {first_name}!" })).status, 200);
    assert.deepEqual(await (await call(owner, "GET", "/instant-intro")).json(), { template: "Thanks {first_name}!" });
    assert.deepEqual(await (await call(another, "GET", "/instant-intro")).json(), { template: defaultIntroTemplate });
    assert.equal((await call(owner, "PUT", "/instant-intro", { owner:"other", template:"Hi" })).status, 400);
    const entry = {
      kind: "split",
      name: "Website leads",
      rule: {
        ...defaultSplit,
        source: "Website",
        status: "interested",
        sort: "oldest",
        q: "visa",
      },
    };
    assert.equal((await call(owner, "PUT", "/" + id, entry)).status, 200);
    assert.deepEqual(await (await call(owner)).json(), [{ ...entry, id }]);
    assert.deepEqual(await (await call(another)).json(), []);
    const snippet = {
      kind: "snippet",
      name: "Hello",
      body: "Hi {{first_name}}",
    };
    assert.equal((await call(another, "PUT", "/" + id, snippet)).status, 200);
    assert.deepEqual(await (await call(owner)).json(), [{ ...entry, id }]);
    assert.equal((await call(another, "DELETE", "/" + id)).status, 204);
    assert.deepEqual(await (await call(owner)).json(), [{ ...entry, id }]);
    assert.equal(
      (await call(owner, "PUT", "/" + id, { ...snippet, owner: "bogus" }))
        .status,
      400,
    );
    assert.equal((await call(owner, "PUT", "/" + id, snippet)).status, 200);
    assert.deepEqual(await (await call(owner)).json(), [{ ...snippet, id }]);
    const shared = { ...snippet, visibility: "team" };
    await call(owner, "PUT", "/" + id, shared);
    assert.deepEqual(await (await call(another)).json(), [{ ...shared, id, sharedBy: "owner@example.test" }]);
    await call(another, "PUT", "/" + id, { ...snippet, name: "Personal" });
    await call(another, "DELETE", "/" + id);
    assert.deepEqual(await (await call(owner)).json(), [{ ...shared, id }]);
    await call(owner, "PUT", "/" + id, snippet);
    assert.deepEqual(await (await call(another)).json(), []);
    assert.equal((await call(owner, "DELETE", "/" + id)).status, 204);
    assert.deepEqual(await (await call(owner)).json(), []);
  },
);
