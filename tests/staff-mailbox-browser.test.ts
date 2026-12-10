import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { chromium } from "playwright";
import express from "express";
import pg from "pg";
import { createServer } from "vite";

const dbUrl = process.env.STAFF_MAILBOX_BROWSER_DATABASE_URL;
test(
  "shared inbox in Chromium: personal Done and Snoozed, provider archive, paging and saved draft",
  { skip: !dbUrl, timeout: 150000 },
  async (t) => {
    const url = new URL(dbUrl!);
    assert.ok(["localhost", "127.0.0.1"].includes(url.hostname));
    const schema = "staff_mail_browser_" + randomUUID().replaceAll("-", "");
    const dba = new pg.Client({ connectionString: dbUrl });
    await dba.connect();
    await dba.query("CREATE SCHEMA " + schema);
    t.after(async () => {
      try {
        await dba.query("DROP SCHEMA " + schema + " CASCADE");
      } finally {
        await dba.end();
      }
    });
    url.searchParams.set("options", "-c search_path=" + schema);
    process.env.DATABASE_URL = url.href;
    process.env.SESSION_SECRET = "browser fixture signing secret";
    process.env.GMAIL_APP_PASSWORD_FRANCHISING = "isolated-fake";
    delete process.env.STAFF_MAILBOX_ENCRYPTION_KEY;
    const { pool } = await import("../server/db");
    const { staffMailboxSchema } = await import("../server/staff-mailboxes/schema");
    const { createStaffMailboxRouter } = await import("../server/staff-mailboxes/routes");
    t.after(() => pool.end());
    const { replyPresenceRouter, replyPresenceSchema } = await import("../server/reply-presence");
    for (const ddl of [...staffMailboxSchema, ...replyPresenceSchema]) await pool.query(ddl);

    const email = "franchising@newdawnfranchising.com",
      user = "operator@example.test";
    const boxes = ["INBOX", "All Mail", "Drafts", "Sent"].map((path, i) => ({
      path,
      name: path,
      specialUse: ["\\Inbox", "\\All", "\\Drafts", "\\Sent"][i],
      flags: new Set(),
    }));
    const lists = new Map<string, Map<number, any>>(boxes.map((b) => [b.path, new Map()]));
    const selection = new WeakMap<ImapFlow, string>();
    const db = (c: ImapFlow) => lists.get(selection.get(c)!)!;
    async function row(uid: number, raw: Buffer) {
      const parsed = await simpleParser(raw);
      return {
        uid,
        seq: uid,
        threadId: String(uid),
        source: raw,
        flags: new Set(["\\Seen"]),
        internalDate: new Date(1700000000000 + uid),
        envelope: {
          date: new Date(1700000000000 + uid),
          messageId: parsed.messageId,
          subject: parsed.subject,
          from: parsed.from?.value,
          to: [],
          cc: [],
          bcc: [],
        },
      };
    }
    for (let i = 1; i <= 27; i++) {
      const msg = await row(
        i,
        Buffer.from(
          "Message-ID: <mail" +
            i +
            "@fixture.test>\r\nFrom: Jane <peer@example.test>\r\nTo: " +
            email +
            "\r\nSubject: Franchise discussion " +
            i +
            "\r\n\r\nHello team " +
            i,
        ),
      );
      lists.get("INBOX")!.set(i, msg);
      lists.get("All Mail")!.set(i, msg);
    }
    const proto = ImapFlow.prototype as any;
    let uid = 30;
    const pageFetches: number[] = [];
    t.mock.method(proto, "connect", async () => {});
    t.mock.method(proto, "close", () => {});
    t.mock.method(proto, "list", async () => boxes);
    t.mock.method(proto, "mailboxOpen", async function (this: ImapFlow, path: string) {
      selection.set(this, path);
      return { exists: lists.get(path)!.size, uidValidity: 9n };
    });
    t.mock.method(proto, "fetchOne", async function (this: ImapFlow, i: number) {
      return db(this).get(i) || false;
    });
    t.mock.method(
      proto,
      "fetchAll",
      async function (this: ImapFlow, range: number[] | string, fields: Record<string, unknown>) {
        const all = [...db(this).values()];
        if (Array.isArray(range)) return all.filter((r) => range.includes(r.uid));
        const [lo, hi] = range.split(":").map(Number);
        pageFetches.push(hi - lo + 1);
        assert.ok(!fields.source);
        return all.slice(lo - 1, hi);
      },
    );
    t.mock.method(proto, "search", async function (this: ImapFlow, q: any) {
      return [...db(this).values()]
        .filter((m) => {
          if (q.threadId) return m.threadId === q.threadId;
          if (q.header) return m.envelope.messageId === q.header["message-id"];
          return true;
        })
        .map((m) => m.uid);
    });
    t.mock.method(
      proto,
      "messageFlagsRemove",
      async function (this: ImapFlow, ids: number[], flags: string[]) {
        if (flags.includes("\\Inbox")) for (const id of ids) db(this).delete(id);
        return true;
      },
    );
    t.mock.method(proto, "append", async (path: string, raw: Buffer) => {
      const i = ++uid;
      lists.get(path)!.set(i, await row(i, raw));
      return { uid: i };
    });

    const app = express();
    app.use(express.json());
    app.use((req, _res, next) => {
      const staff = req.header("x-fixture-staff") || user;
      Object.assign(req, { session: { adminId: staff }, sessionID: "fixture-" + staff });
      next();
    });
    app.get("/api/auth/me", (_req, res) => res.json({ role: "admin", email: user }));
    app.get("/api/crm/mail-preferences", (_req, res) => res.json([]));
    app.get("/api/crm/chat", (_req, res) => res.json({ me: user, members: [], rooms: [] }));
    app.get("/api/crm/chat/events", (_req, res) => res.status(204).end());
    app.get("/api/crm/mailboxes/:id/follow-ups", (_req, res) => res.json({ items: [] }));
    app.use("/api/crm/mailboxes", createStaffMailboxRouter());
    app.use("/api/crm/reply-presence", replyPresenceRouter());
    app.use("/api", (_req, res) =>
      res.json({ items: [], snippets: [], groups: [], messages: [], rules: [] }),
    );
    const vite = await createServer({ server: { middlewareMode: true, hmr: false }, logLevel: "error" });
    app.use(vite.middlewares);
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((r) => server.once("listening", r));
    t.after(async () => {
      await vite.close();
      server.closeAllConnections();
      await new Promise<void>((r) => server.close(() => r()));
    });
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    const endpoint = process.env.STAFF_BROWSER_CDP;
    const browser = endpoint ? await chromium.connectOverCDP(endpoint) : await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1350, height: 850 } });
    t.after(async () => {
      await context.close();
      await browser.close();
    });
    await context.addInitScript(() => {
      window.confirm = () => true;
    });
    const page = await context.newPage();
    page.setDefaultTimeout(18000);
    const exceptions: string[] = [];
    page.on("pageerror", (e) => exceptions.push(e.message));
    await page.goto("http://127.0.0.1:" + addr.port + "/crm/mailboxes");
    const main = page.locator(".sm-box");
    const rows = main.locator(".sm-row");
    const button = (label: string) => main.getByRole("button", { name: label, exact: true });
    const open = async (subject: string) => {
      await rows.filter({ hasText: subject }).first().click();
      await main.locator("article").first().waitFor();
    };
    const folder = async (label: string) => {
      await page.getByLabel("Mailbox options", {exact:true}).click();
      await page.locator(".sm-folders").getByRole("button", { name: label, exact: true }).click();
    };
    await rows.first().waitFor();
    assert.equal(await rows.count(), 25);
    await button("Next").click();
    await rows.filter({ hasText: "Franchise discussion 1" }).waitFor();
    assert.equal(await rows.count(), 2);
    await button("Previous").click();
    await open("Franchise discussion 27");
    const sharedUrl = new URL(page.url());
    const peerHeaders = { "x-fixture-staff": "teammate@example.test", "content-type": "application/json" };
    const api = sharedUrl.origin + "/api/crm";
    const peerMail = await fetch(api + "/mailboxes/" + sharedUrl.searchParams.get("account") + "/threads/" +
      encodeURIComponent(sharedUrl.searchParams.get("thread")!), { headers: peerHeaders });
    const { replyTicket } = await peerMail.json();
    assert.ok(replyTicket);
    const editor = randomUUID();
    const peerSignal = (state: string) => fetch(api + "/reply-presence", {
      method: "POST", headers: peerHeaders, body: JSON.stringify({ ticket: replyTicket, editor, state }),
    });
    await peerSignal("reply");
    await main.getByText("teammate@example.test is replying…", { exact: true }).waitFor();
    await button("Reply").last().click();
    await main.getByRole("textbox", { name: "Message body" }).fill("An unsent reply");
    async function waitForPresence(expected: string[]) {
      const timeout = Date.now() + 12_000;
      do {
        const {replying} = await (await peerSignal("view")).json();
        if (JSON.stringify(replying) === JSON.stringify(expected)) return;
        await new Promise((resolve) => setTimeout(resolve, 200));
      } while (Date.now() < timeout);
      assert.fail("Teammate reply indicator did not update");
    }
    await waitForPresence([user]);
    await button("Close").last().click();
    await waitForPresence([]);
    await peerSignal("leave");
    await button("Done").last().click();
    await main.getByText("Marked done.", { exact: true }).waitFor();
    await folder("Done");
    await open("Franchise discussion 27");
    await button("Move to inbox").click();
    await main.getByText("Moved to inbox.", { exact: true }).waitFor();
    await folder("Inbox");
    await open("Franchise discussion 27");
    await button("Snooze").click();
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
    await main.getByLabel("Return at").fill(tomorrow);
    await button("Snooze until then").click();
    await main.getByText("Conversation snoozed.", { exact: true }).waitFor();
    await folder("Snoozed");
    await open("Franchise discussion 27");
    await button("Unsnooze").click();
    await main.getByText("Moved to inbox.", { exact: true }).waitFor();
    await folder("Inbox");
    await open("Franchise discussion 27");
    await button("Archive in mailbox").click();
    await main.getByText("Archived in mailbox.", { exact: true }).waitFor();
    assert.ok(!lists.get("INBOX")!.has(27));
    assert.ok(lists.get("All Mail")!.has(27));

    await page.getByRole("button", {name:"Compose",exact:true}).click();
    await main.getByLabel("To", { exact: true }).fill("peer@example.test");
    await main.getByLabel("Subject", { exact: true }).fill("Browser draft");
    await main.getByLabel("Message body").fill("Saved through the portal");
    await button("Save draft").click();
    await main.getByText("Draft saved to Gmail.", { exact: true }).waitFor();
    await folder("Drafts");
    await open("Browser draft");
    await button("Edit draft").click();
    assert.equal((await main.getByLabel("Message body").inputValue()).trimEnd(), "Saved through the portal");
    assert.ok(pageFetches.every((n) => n <= 25));
    assert.deepEqual(exceptions, []);
  },
);
