import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { test } from "node:test";
import express from "express";
import pg from "pg";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import { staffPasswordSchema } from "../server/staff-password-recovery-schema";

const database = process.env.TEAM_CHAT_TEST_DATABASE_URL;
test(
  "only named staff can recover a password and every successful reset revokes old links and sessions",
  { skip: !database },
  async (t) => {
    const url = new URL(database!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "staff_reset_" + randomUUID().replaceAll("-", "");
    const setup = new pg.Client({ connectionString: database });
    await setup.connect();
    await setup.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      await setup.query("DROP SCHEMA " + schema + " CASCADE");
      await setup.end();
    });
    url.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = url.href;
    const { pool } = await import("../server/db");
    const {
      staffPasswordRecoveryRouter,
      staffPasswordRecord,
      namedStaffLoginVersion,
      staffSessionIsCurrent,
    } = await import("../server/staff-password-recovery");
    t.after(() => pool.end());
    for (const sql of staffPasswordSchema) await pool.query(sql);
    await pool.query(
      'CREATE TABLE "session" (sid text PRIMARY KEY, sess json NOT NULL)',
    );
    await t.test(
      "Google and Microsoft recovery mail goes only to the matched personal mailbox",
      async () => {
        const { staffMailboxSchema } = await import(
          "../server/staff-mailboxes/schema"
        );
        const { seal, tokenBinding } = await import(
          "../server/staff-mailboxes/access"
        );
        const { deliverStaffPasswordReset } = await import(
          "../server/staff-password-mail"
        );
        const { simpleParser } = await import("mailparser");
        const { isStaffRecoveryMail } = await import(
          "../shared/staff-recovery-mail"
        );
        for (const sql of staffMailboxSchema) await pool.query(sql);
        const oldKey = process.env.STAFF_MAILBOX_ENCRYPTION_KEY;
        const oldHost = process.env.STAFF_RECOVERY_SMTP_HOST;
        const realFetch = globalThis.fetch;
        const link =
          "https://www.newdawnfranchising.com/login?portal=staff#staff-reset=example-only";
        process.env.STAFF_MAILBOX_ENCRYPTION_KEY =
          randomBytes(32).toString("base64");
        delete process.env.STAFF_RECOVERY_SMTP_HOST;
        try {
          for (const provider of ["google", "microsoft"] as const) {
            const email = provider + "@example.test";
            const token = {
              access: "sample",
              refresh: "sample",
              expires: Date.now() + 3600000,
            };
            await pool.query(
              "INSERT INTO staff_mailboxes(owner_id,provider,email,tokens) VALUES($1,$2,$1,$3)",
              [
                email,
                provider,
                seal(
                  JSON.stringify(token),
                  tokenBinding(email, provider, email),
                ),
              ],
            );
            let transmissions = 0;
            globalThis.fetch = async (url, req) => {
              const input = JSON.parse(String(req?.body));
              if (provider === "google") {
                assert.match(
                  String(url),
                  /gmail\.googleapis\.com\/gmail\/v1\/users\/me\/messages\/send$/,
                );
                const parsed = await simpleParser(
                  Buffer.from(input.raw, "base64url"),
                );
                assert.deepEqual(
                  [parsed.to]
                    .flat()
                    .flatMap((a) => a?.value.map((v) => v.address)),
                  [email],
                );
                assert.ok(parsed.text?.includes(link));
                assert.ok(isStaffRecoveryMail(parsed.subject || ""));
              } else {
                assert.match(
                  String(url),
                  /graph\.microsoft\.com\/v1\.0\/me\/sendMail$/,
                );
                assert.deepEqual(input.message.toRecipients, [
                  { emailAddress: { address: email } },
                ]);
                assert.equal(input.saveToSentItems, false);
                assert.ok(input.message.body.content.includes(link));
              }
              transmissions++;
              return new Response("{}", { status: 200 });
            };
            await deliverStaffPasswordReset(email, link);
            assert.equal(transmissions, 1);
          }
          await assert.rejects(
            deliverStaffPasswordReset("unconnected@example.test", link),
            /No personal/,
          );
        } finally {
          globalThis.fetch = realFetch;
          if (oldKey === undefined)
            delete process.env.STAFF_MAILBOX_ENCRYPTION_KEY;
          else process.env.STAFF_MAILBOX_ENCRYPTION_KEY = oldKey;
          if (oldHost === undefined)
            delete process.env.STAFF_RECOVERY_SMTP_HOST;
          else process.env.STAFF_RECOVERY_SMTP_HOST = oldHost;
        }
      },
    );
    const owner = "casey@example.test",
      other = "colleague@example.test";
    const eligible = new Set([owner, other]);
    const sent: { to: string; url: string }[] = [];
    const app = express();
    app.use(express.json());
    const failAddress = "failed@example.test";
    eligible.add(failAddress);
    app.use(
      "/auth",
      staffPasswordRecoveryRouter(
        (e) => eligible.has(e),
        async (to, url, googleAppPassword) => {
          if (googleAppPassword) {
            const { deliverStaffPasswordReset } = await import("../server/staff-password-mail");
            return deliverStaffPasswordReset(to, url, googleAppPassword);
          }
          sent.push({ to, url });
          if (to === failAddress) throw Error("Test provider unavailable");
        },
      ),
    );
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(() => new Promise<void>((done) => server.close(() => done())));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const post = (
      path: string,
      body: object,
      headers?: Record<string, string>,
    ) =>
      fetch("http://127.0.0.1:" + address.port + "/auth/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(body),
      });
    async function waitFor(check: () => boolean | Promise<boolean>) {
      for (let i = 0; i < 200; i++) {
        if (await check()) return;
        await delay(10);
      }
      assert.fail("Timed out waiting for simulated recovery delivery");
    }
    const tokenAt = (index: number) =>
      new URL(sent[index].url).hash.slice("#staff-reset=".length);
    const request = (email: string) => post("request", { email });
    const password = "a long first secret";
    const reset = (token: string, pw: string = password) =>
      post("reset", { token, password: pw });
    assert.equal(
      (
        await post(
          "request",
          { email: owner },
          { "sec-fetch-site": "cross-site" },
        )
      ).status,
      403,
    );
    const unknown = await request("unregistered@example.test");
    const authorized = await request(owner.toUpperCase());
    assert.equal(unknown.status, 202);
    assert.equal(authorized.status, 202);
    assert.equal(await unknown.text(), await authorized.text());
    await waitFor(() => sent.length === 1);
    assert.equal(sent[0].to, owner);
    assert.match(
      sent[0].url,
      /^https:\/\/www\.newdawnfranchising\.com\/login\?portal=staff#staff-reset=[A-Za-z0-9_-]{43}$/,
    );
    assert.equal(await staffPasswordRecord(owner), null);
    assert.equal(await namedStaffLoginVersion(owner, password), null);
    const configuredHash = await bcrypt.hash("old-password-test-only", 4);
    assert.equal(
      await namedStaffLoginVersion(owner, "old-password-test-only", configuredHash),
      0,
    );
    assert.equal(await staffSessionIsCurrent(owner), true);
    const first = tokenAt(0);
    const initial = (
      await pool.query(
        "SELECT token_hash, expires_at FROM staff_password_reset_links",
      )
    ).rows;
    assert.equal(initial.length, 1);
    assert.equal(
      initial[0].token_hash,
      createHash("sha256").update(first).digest("hex"),
    );
    assert.ok(
      Math.abs(+new Date(initial[0].expires_at) - Date.now() - 20 * 60_000) <
        15000,
    );
    await Promise.all([request(owner), request(owner)]);
    await delay(20);
    assert.equal(sent.length, 1, "concurrent requests honor cooldown");
    assert.equal((await reset(first, "x")).status, 400);
    assert.equal((await reset(first, "🌻".repeat(19))).status, 400);
    assert.equal(
      (await reset(randomBytes(32).toString("base64url"))).status,
      400,
    );
    // Allow sending a second link while retaining the original for a recipient who opens it late.
    await pool.query(
      "UPDATE staff_password_recovery_limits SET expires_at=now() WHERE bucket LIKE 'email-cooldown:%'",
    );
    await request(owner);
    await waitFor(() => sent.length === 2);
    await pool.query(
      `INSERT INTO "session"(sid,sess) VALUES ('target',json_build_object('adminId',$1::text)),('other',json_build_object('adminId',$2::text))`,
      [owner, other],
    );
    const race = await Promise.all([reset(first), reset(tokenAt(1))]);
    assert.deepEqual(race.map((x) => x.status).sort(), [200, 400]);
    const changed = await staffPasswordRecord(owner);
    assert.equal(changed?.version, 1);
    assert.equal(await namedStaffLoginVersion(owner, password), 1);
    assert.ok(await bcrypt.compare(password, changed!.passwordHash));
    assert.equal(
      await namedStaffLoginVersion(owner, "old-password-test-only", configuredHash),
      null,
    );
    assert.equal(
      await namedStaffLoginVersion(owner, password, configuredHash),
      changed!.version,
    );
    assert.equal(await staffSessionIsCurrent(owner), false);
    assert.equal(await staffSessionIsCurrent(owner, changed!.version), true);
    assert.deepEqual((await pool.query('SELECT sid FROM "session"')).rows, [
      { sid: "other" },
    ]);
    assert.equal((await reset(first)).status, 400);
    assert.equal((await reset(tokenAt(1))).status, 400);

    await request(other);
    await waitFor(() => sent.length === 3);
    eligible.delete(other);
    assert.equal(
      (await reset(tokenAt(2))).status,
      400,
      "existing links cannot restore a removed account",
    );
    eligible.add(other);
    await pool.query(
      "UPDATE staff_password_reset_links SET expires_at=now()-interval '1 second' WHERE email=$1",
      [other],
    );
    assert.equal((await reset(tokenAt(2))).status, 400, "expired token");
    assert.equal(await staffPasswordRecord(other), null);

    await request(failAddress);
    await waitFor(() => sent.length === 4);
    await waitFor(
      async () =>
        !(
          await pool.query(
            "SELECT 1 FROM staff_password_reset_links WHERE email=$1",
            [failAddress],
          )
        ).rowCount,
    );
    assert.equal(
      (await reset(tokenAt(3))).status,
      400,
      "failed delivery token is removed",
    );
    await t.test("first-time Gmail setup sends only to the verified personal address and never saves the credential", async (t) => {
      const email = "newstaff@example.test";
      eligible.add(email);
      const delivered: string[] = [];
      const appPassword = "abcd efgh ijkl mnop";
      const normalized = appPassword.replaceAll(" ", "");
      t.mock.method(nodemailer, "createTransport", (options: any) => ({
        sendMail: async (message: any) => {
          assert.equal(options.host, "smtp.gmail.com");
          assert.deepEqual(options.auth, { user: email, pass: normalized });
          assert.equal(message.from, email);
          assert.equal(message.to, email);
          assert.equal(message.cc, undefined);
          assert.equal(message.bcc, undefined);
          assert.ok(!message.text.includes(normalized));
          delivered.push(message.text);
          return { accepted: [email] };
        },
        close: () => {},
      }));
      const setup = { email, googleAppPassword: appPassword };
      assert.equal((await post("request", setup, { origin: "https://elsewhere.test" })).status, 403);
      assert.equal((await post("request", { ...setup, googleAppPassword: "short" })).status, 400);
      await request(email);
      await waitFor(() => sent.some((mail) => mail.to === email));
      const unknown = await post("request", { ...setup, email: "franchising@newdawnfranchising.com" });
      const connected = await post("request", setup);
      assert.equal(unknown.status, 202);
      assert.equal(connected.status, 202);
      assert.equal(await unknown.text(), await connected.text());
      await waitFor(() => delivered.length === 1);
      await post("request", setup);
      await delay(50);
      assert.equal(delivered.length, 1);
      assert.equal((await pool.query("SELECT 1 FROM staff_gmail_passwords WHERE email=$1", [email])).rowCount, 0);
      assert.equal(await staffPasswordRecord(email), null);
      const token = delivered[0].match(/#staff-reset=([A-Za-z0-9_-]{43})/)?.[1];
      assert.ok(token);
      assert.equal((await reset(token)).status, 200);
      assert.equal(await namedStaffLoginVersion(email, password), 1);
    });
    await pool.query(
      "UPDATE staff_password_recovery_limits SET hits=30 WHERE bucket LIKE 'reset-ip:%'",
    );
    assert.equal(
      (await reset(first)).status,
      429,
      "reset attempts are persistently limited",
    );
  },
);
