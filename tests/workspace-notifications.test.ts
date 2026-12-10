import vm from "node:vm";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import express from "express";
import { Pool } from "pg";
import { pool } from "../server/db";
import {
  registerBrowserAlerts,
  validPushEndpoint,
} from "../server/workspace-notifications";
import { browserNotificationSchema } from "../server/workspace-notification-schema";
import {
  newAlertKinds,
  type Snapshot,
} from "../server/workspace-notification-feed";

assert.equal(validPushEndpoint("http://fcm.googleapis.com/x"), false);
assert.equal(
  validPushEndpoint("https://web.push.apple.com.attacker.test/x"),
  false,
);
assert.equal(validPushEndpoint("https://user@fcm.googleapis.com/x"), false);
assert.equal(validPushEndpoint("https://127.0.0.1/u"), false);
assert.equal(
  validPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/id"),
  true,
);
const stamp = Date.now();
assert.deepEqual(
  newAlertKinds(
    {},
    { old: { id: "old", stamp: stamp - 1, kind: "dm" } },
    new Date(stamp),
  ),
  [],
);
assert.deepEqual(
  newAlertKinds(
    { text: { id: "kept", stamp, kind: "text" } },
    { text: { id: "kept", stamp, kind: "text" } },
    new Date(stamp),
  ),
  [],
);

// Exercise the actual worker with simulated browser events and no notification permission prompt.
const handlers = new Map<string, (e: any) => void>(),
  displayed: any[] = [];
let granted = false;
const worker = await readFile(
  new URL("../client/public/admin-notifications-worker.js", import.meta.url),
  "utf8",
);
vm.runInNewContext(worker, {
  self: {
    addEventListener: (name: string, callback: any) =>
      handlers.set(name, callback),
    registration: {
      showNotification: async (title: string, opts: any) =>
        displayed.push({ title, ...opts }),
    },
  },
  fetch: async () => Response.json({ enabled: granted, kinds: ["dm"] }),
});
const payload = {
  device: randomUUID(),
  kinds: ["dm"],
  sender: "private name",
  subject: "confidential subject",
};
const pushWorker = async () => {
  let pending: Promise<void> | undefined;
  handlers.get("push")!({
    data: { json: () => payload },
    waitUntil: (p: Promise<void>) => (pending = p),
  });
  await pending;
};
await pushWorker();
assert.equal(displayed.length, 0);
granted = true;
await pushWorker();
assert.equal(displayed.length, 1);
assert.equal(displayed[0].body, "New direct message");
assert.ok(!JSON.stringify(displayed[0]).includes("private name"));
assert.equal(displayed[0].data.path, "/crm/team");
const manifest = JSON.parse(
  await readFile(
    new URL("../client/public/admin.webmanifest", import.meta.url),
    "utf8",
  ),
);
assert.equal(manifest.id, "/crm");
assert.equal(manifest.start_url, "/crm/mailboxes");
assert.equal(manifest.display, "standalone");
for (const icon of manifest.icons) {
  const bytes = await readFile(
    new URL("../client/public" + icon.src, import.meta.url),
  );
  assert.equal(
    bytes.readUInt32BE(16) + "x" + bytes.readUInt32BE(20),
    icon.sizes,
  );
}
const dsn = process.env.DESK_TEST_DATABASE_URL;
assert.ok(
  dsn && ["localhost", "127.0.0.1"].includes(new URL(dsn).hostname),
  "Use an isolated local database",
);
const db = new Pool({ connectionString: dsn }),
  conn = await db.connect();
await conn.query("BEGIN");
await conn.query("CREATE SCHEMA notification_test_" + process.pid);
await conn.query("SET LOCAL search_path TO notification_test_" + process.pid);
(pool as any).query = (q: string, p?: unknown[]) => conn.query(q, p);
const app = express();
app.use(express.json());
app.use((req, res, next) => {
  if (req.headers["x-session"] !== "fixture-session") {
    res.sendStatus(401);
    return;
  }
  (req as any).session = { adminId: "admin" };
  (req as any).sessionID = "fixture-session";
  next();
});
let snapshot: Snapshot = {};
let gone = false;
let offline = false;
const sent: unknown[] = [];
const clock = registerBrowserAlerts(
  app,
  (_req, _res, next) => next(),
  "test@example.test",
  new Set(),
  {
    snapshot: async () => snapshot,
    send: async (_sub, payload) => {
      if (offline) throw Object.assign(Error("temporarily offline"), { statusCode: 503 });
      if (gone) throw Object.assign(Error("expired"), { statusCode: 410 });
      sent.push(JSON.parse(String(payload)));
      return { statusCode: 201, body: "", headers: {} };
    },
  },
);
clock.stop();
const host = app.listen(0, "127.0.0.1");
await new Promise<void>((resolve) => host.once("listening", resolve));
const address = host.address();
assert.ok(address && typeof address !== "string");
const base =
  "http://127.0.0.1:" + address.port + "/api/crm/browser-notifications";
const request = (route: string, body?: unknown) =>
  fetch(base + route, {
    headers: {
      "x-session": "fixture-session",
      "content-type": "application/json",
    },
    ...(body !== undefined
      ? { method: "POST", body: JSON.stringify(body) }
      : {}),
  });
try {
  process.env.SESSION_SECRET = "test-only-browser-alert-secret";
  for (const sql of browserNotificationSchema) await conn.query(sql);
  await conn.query(
    "CREATE TABLE session(sid text,sess json,expire timestamptz)",
  );
  await conn.query(
    "INSERT INTO session VALUES('fixture-session','{\"adminId\":\"admin\"}',now()+interval '1 hour')",
  );
  const id = randomUUID();
  assert.equal((await request("/key")).status, 200);
  assert.equal((await fetch(base + "/status?id=" + id)).status, 401);
  const subscription = {
    endpoint: "https://fcm.googleapis.com/fcm/send/fixture",
    keys: {
      p256dh: Buffer.alloc(65, 1).toString("base64url"),
      auth: Buffer.alloc(16, 2).toString("base64url"),
    },
  };
  const enable = async (sub: typeof subscription | null) => {
    const res = await request("/enable", {
      id,
      kinds: ["dm", "text"],
      subscription: sub,
    });
    assert.equal(res.status, 200, await res.text());
  };
  await enable(subscription);
  await clock.sweep();
  assert.equal(sent.length, 0);
  snapshot = {
    dm: { id: "fixture-message-id", stamp: Date.now() + 1500, kind: "dm" },
  };
  await conn.query("UPDATE staff_browser_alert_devices SET next_check=now()");
  await clock.sweep();
  assert.deepEqual(sent, [{ device: id, kinds: ["dm"] }]); // No sender, subject, content, or mailbox identifiers.
  await conn.query("UPDATE staff_browser_alert_devices SET next_check=now()");
  await clock.sweep();
  assert.equal(sent.length, 1);
  offline=true;
  snapshot.dm={kind:"dm",id:"activity-during-outage",stamp:Date.now()+1750};
  await conn.query("UPDATE staff_browser_alert_devices SET next_check=now()");
  await clock.sweep();
  assert.equal(sent.length,1);
  offline=false;
  for (let i=0;i<2;i++) {
    await conn.query("UPDATE staff_browser_alert_devices SET next_check=now()");
    await clock.sweep();
  }
  assert.equal(sent.length,2);
  process.env.TEAM_CHAT_EVENT_FANOUT_ENABLED="false";
  try { assert.deepEqual((await (await request("/status?id="+id)).json()).kinds,["text"]); }
  finally { delete process.env.TEAM_CHAT_EVENT_FANOUT_ENABLED; }
  gone = true;
  snapshot.text = { id: "new-text", stamp: Date.now() + 2000, kind: "text" };
  await conn.query("UPDATE staff_browser_alert_devices SET next_check=now()");
  await clock.sweep();
  assert.equal(
    (await (await request("/status?id=" + id)).json()).enabled,
    false,
  );
  await enable(null);
  snapshot = {
    ...snapshot,
    dm: { id: "fresh-tab", stamp: Date.now() + 3000, kind: "dm" },
  };
  assert.deepEqual(await (await request("/poll", { id })).json(), {
    kinds: ["dm"],
  });
  assert.deepEqual(await (await request("/poll", { id })).json(), {
    kinds: [],
  });
  await request("/disable", { id });
  assert.equal(
    (await (await request("/status?id=" + id)).json()).enabled,
    false,
  );
  await enable(subscription);
  await conn.query("DELETE FROM session");
  await clock.sweep();
  assert.equal(
    (await conn.query("SELECT * FROM staff_browser_alert_devices")).rowCount,
    0,
  );
  console.log(
    "PASS: browser alert endpoint validation, simulated push, privacy, deduplication, tab fallback, mute, expiry and session revocation.",
  );
} finally {
  host.closeAllConnections();
  await new Promise<void>((resolve) => host.close(() => resolve()));
  await conn.query("ROLLBACK");
  conn.release();
  await db.end();
}
