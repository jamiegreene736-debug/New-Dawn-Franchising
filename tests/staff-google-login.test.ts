import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { test } from "node:test";
import express from "express";
import session from "express-session";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { pool } from "../server/db";
import { registerStaffGoogleLogin, verifiedStaffEmail } from "../server/staff-google-login";

const email = "staff@newdawnfranchising.com";
const eligible = (address: string) => address === email;
const identity = { email, sub: "google-user", email_verified: true, hd: "newdawnfranchising.com", nonce: "expected" };

test("Google sign-in requires the invited, verified Workspace identity", () => {
  assert.equal(verifiedStaffEmail(identity, "expected", eligible, email), email);
  for (const other of [{ email_verified: false }, { hd: "other.example" }, { email: "other@newdawnfranchising.com" }, { nonce: "other" }]) {
    assert.equal(verifiedStaffEmail({ ...identity, ...other }, "expected", eligible), null);
  }
  assert.equal(verifiedStaffEmail(identity, "expected", eligible, "other@newdawnfranchising.com"), null);
});

test("the invitation opens a session through Google without a portal password or mailbox grants", async t => {
  process.env.STAFF_OAUTH_BASE_URL = "https://portal.example";
  process.env.STAFF_GOOGLE_CLIENT_ID = "staff-client";
  process.env.STAFF_GOOGLE_CLIENT_SECRET = "fixture";
  process.env.STAFF_MAILBOX_ENCRYPTION_KEY = Buffer.alloc(32, 1).toString("base64");
  const app = express();
  app.use(session({ secret: "unit-test-session-key", resave: false, saveUninitialized: false }));
  registerStaffGoogleLogin(app, eligible);
  app.get("/identity", (req, res) => res.json({ email: req.session.adminId, version: req.session.staffPasswordVersion }));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = "http://127.0.0.1:" + address.port;
  const request = global.fetch;
  const start = await request(origin + "/api/auth/staff-google?email=" + email, { redirect: "manual" });
  const cookie = start.headers.get("set-cookie")!.split(";")[0];
  const authorization = new URL(start.headers.get("location")!);
  const params = authorization.searchParams;
  assert.equal(authorization.origin, "https://accounts.google.com");
  assert.equal(params.get("login_hint"), email);
  assert.equal(params.get("scope"), "openid email");
  assert.equal(params.get("redirect_uri"), "https://portal.example/api/crm/mailboxes/oauth/google");
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const jwk = { ...await exportJWK(publicKey), kid: "fixture", alg: "RS256" };
  const token = await new SignJWT({ ...identity, nonce: params.get("nonce") })
    .setProtectedHeader({ alg: "RS256", kid: jwk.kid }).setIssuer("https://accounts.google.com")
    .setAudience("staff-client").setIssuedAt().setExpirationTime("5m").sign(privateKey);
  t.mock.method(global, "fetch", async (url: URL | string, opts: RequestInit) => {
    if (String(url) === "https://www.googleapis.com/oauth2/v3/certs") return Response.json({ keys: [jwk] });
    assert.equal(String(url), "https://oauth2.googleapis.com/token");
    const body = new URLSearchParams(String(opts.body));
    assert.equal(createHash("sha256").update(body.get("code_verifier")!).digest("base64url"), params.get("code_challenge"));
    return Response.json({ id_token: token });
  });
  t.mock.method(pool, "query", async () => ({ rows: [{ version: 3 }] }));
  const callback = origin + "/api/crm/mailboxes/oauth/google?code=fixture&state=" + params.get("state");
  const login = await request(callback, { redirect: "manual", headers: { cookie } });
  assert.equal(login.headers.get("location"), "/login?portal=staff&google=complete");
  const newCookie = login.headers.get("set-cookie")!.split(";")[0];
  assert.notEqual(cookie, newCookie);
  const me = await request(origin + "/identity", { headers: { cookie: newCookie } });
  assert.deepEqual(await me.json(), { email, version: 3 });
  const old = await request(callback, { redirect: "manual", headers: { cookie } });
  assert.equal(old.headers.get("location"), "/login?portal=staff&google=failed");
});
