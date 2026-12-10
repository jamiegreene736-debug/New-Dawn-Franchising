import assert from "node:assert/strict";
import { test } from "node:test";
import type { Conversation } from "../shared/lead-inbox";
import {
  clearPrivateMail,
  offlineDraft,
  offlineMail,
  queueOfflineMove,
  rememberOpenedThread,
  rememberMailboxThread,
  rememberVerifiedStaff,
  replayOfflineMoves,
  rotateStaffSession,
  saveOfflineDraft,
} from "../client/src/lib/offline-mail";

class TestStorage {
  getItem(key: string) {
    return Object.hasOwn(this, key) ? String(Reflect.get(this, key)) : null;
  }
  setItem(key: string, value: string) {
    Object.defineProperty(this, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  removeItem(key: string) {
    Reflect.deleteProperty(this, key);
  }
}
function thread(index: number): Conversation {
  return {
    lead: {
      key: "key:" + index,
      name: "Operator",
      email: "lead@example.test",
      phone: "",
      subject: "Intro",
      at: "2026-10-11T12:00:00Z",
      source: "Email",
      folder: "inbox",
      latestInboundId: "mail:" + index,
      status: "needs_reply",
      leadType: "unassigned",
      preview: "",
      outgoing: false,
    },
    sender: "staff@example.test",
    senderConfigured: true,
    warning: null,
    campaigns: {},
    blocked: false,
    events: Array.from({ length: 9 }, (_, n) => ({
      id: "mail:" + n,
      name: "Lead",
      email: "lead@example.test",
      phone: "",
      source: "Email",
      subject: "Intro",
      body: "a".repeat(10000),
      at: "2026-10-11T12:00:00Z",
      outgoing: false,
      sender: "staff@example.test",
      thread: "t",
      campaign: "",
      messageId: "m",
    })),
  };
}
test("offline cache and drafts are bounded and session-scoped; replay validates owner and observed inbound ID", async (t) => {
  const local = new TestStorage(),
    session = new TestStorage();
  Object.defineProperty(globalThis, "window", {
    value: new EventTarget(),
    configurable: true,
  });
  Object.defineProperty(globalThis, "localStorage", {
    value: local,
    configurable: true,
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    value: session,
    configurable: true,
  });
  t.after(() => {
    for (const key of ["window", "localStorage", "sessionStorage"])
      Reflect.deleteProperty(globalThis, key);
  });
  const user = "alex@example.test";
  rememberVerifiedStaff(user);
  for (let i = 0; i < 15; i++) rememberOpenedThread(user, thread(i));
  assert.equal(offlineMail()?.threads.length, 10);
  const latest = offlineMail()!.threads[0];
  assert.equal(latest.events.length, 6);
  assert.equal(latest.events[0].body.length, 6000);
  assert.equal(saveOfflineDraft(user, latest, "Offline draft"), true);
  assert.equal(offlineDraft(user, latest), "Offline draft");
  assert.equal(queueOfflineMove(user, latest, "done"), true);
  assert.equal(queueOfflineMove(user, latest, "inbox"), true);
  assert.equal(offlineMail()?.moves.length, 1);
  let identity = user;
  const moves: any[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      if (url === "/api/auth/me")
        return Response.json({ role: "admin", email: identity });
      assert.equal(url, "/api/crm/inbox/triage");
      moves.push(JSON.parse(String(options.body)));
      return Response.json({ ok: true });
    },
  );
  assert.deepEqual(await replayOfflineMoves(user), { applied: 1, skipped: 0 });
  assert.deepEqual(moves, [
    {
      key: latest.key,
      folder: "inbox",
      latestInboundId: latest.latestInboundId,
      forAccount: user,
    },
  ]);
  assert.equal(offlineMail()?.moves.length, 0);
  const mailbox = { id: "mine", provider: "google" as const, email: user };
  const privateMessage = {
    id: "m1",
    from: "Casey <casey@example.test>",
    to: user,
    cc: "",
    bcc: "",
    date: "2026-10-11T12:00:00Z",
    replyTo: "",
    threadId: "th",
    subject: "Private",
    unread: false,
    body: "Message body",
    attachments: [],
  };
  const trashed = { ...privateMessage, id: "m2", body: "Trashed text", trashed: true };
  rememberMailboxThread(user, mailbox, "th", [privateMessage, trashed]);
  const linked = offlineMail()!.threads[0];
  assert.equal(linked.email, "casey@example.test");
  assert.equal(linked.mailbox?.accountId, "mine");
  assert.equal(saveOfflineDraft(user, linked, "Draft to Casey"), true);
  assert.equal(offlineDraft(user, linked), "Draft to Casey");
  assert.deepEqual(linked.events.map((event) => event.id), ["m1"]);
  rememberMailboxThread(user, mailbox, "th", [{ ...privateMessage, trashed: true }, trashed]);
  assert.equal(offlineMail()!.threads.some((item) => item.key === linked.key), false);
  assert.equal(offlineDraft(user, linked), "Draft to Casey");
  queueOfflineMove(user, latest, "done");
  identity = "someone-else@example.test";
  assert.deepEqual(await replayOfflineMoves(user), { applied: 0, skipped: 0 });
  assert.equal(moves.length, 1);
  assert.equal(offlineMail(), null);
  assert.equal(offlineDraft(user, latest), "");
  rememberVerifiedStaff(identity);
  rememberOpenedThread(identity, thread(1));
  rotateStaffSession();
  assert.equal(offlineMail(), null);
  rememberVerifiedStaff(identity);
  // The other tab signed in or out while this tab was suspended.
  local.setItem("new-dawn:staff-session-generation", "different-generation");
  assert.equal(offlineMail(), null);
  rememberVerifiedStaff(user);
  const now = Date.now();
  t.mock.method(Date, "now", () => now + 9 * 60 * 60 * 1000);
  assert.equal(offlineMail(), null);
  clearPrivateMail();
});
