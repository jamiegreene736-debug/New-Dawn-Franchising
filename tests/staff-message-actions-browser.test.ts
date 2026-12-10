import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import express from "express";
import { chromium } from "playwright";
import { createServer } from "vite";
import type { MailMessage } from "../shared/staff-mailboxes";

test(
  "the mailbox stars the selected email and confirms reversible shared Trash moves",
  { timeout: 120000 },
  async (t) => {
    const account = { id: "fixture-account", email: "shared@example.test", provider: "google", shared: true };
    const email = "operator@example.test";
    const threadId = "same-thread";
    const messages: MailMessage[] = ["first", "second"].map((id, i) => ({
      id,
      messageId: "<" + id + "@example.test>",
      threadId,
      subject: id + " message",
      from: "from@example.test",
      to: email,
      cc: "",
      bcc: "",
      replyTo: "",
      date: "2026-01-0" + (i + 1) + "T10:00:00Z",
      body: id,
      attachments: [],
      unread: i === 1,
      starred: false,
      trashed: false,
    }));
    const app = express();
    app.use(express.json());
    app.get("/api/auth/me", (_req, res) => res.json({ email, role: "admin" }));
    app.get("/api/crm/chat", (_req, res) => res.json({ me: email, members: [], rooms: [] }));
    app.get("/api/crm/chat/events", (_req, res) => res.status(204).end());
    app.get("/api/crm/mail-preferences", (_req, res) => res.json([]));
    app.get("/api/crm/mailboxes", (_req, res) => res.json({ accounts: [account], configured: {} }));
    const base = "/api/crm/mailboxes/" + account.id;
    app.get(base + "/messages", (req, res) => {
      const rows = messages.filter((m) =>
        req.query.folder === "trash"
          ? m.trashed
          : !m.trashed && (req.query.folder !== "starred" || m.starred),
      );
      // IMAP list and detail IDs can differ when they come from different mailbox paths.
      res.json({ messages: rows.map((m) => ({ ...m, id: "list-" + m.id })), next: null });
    });
    app.get(base + "/threads/" + threadId, (_req, res) => res.json({ messages }));
    app.get(base + "/folders", (_req, res) => res.json({ folders: [] }));
    app.get(base + "/follow-ups", (_req, res) => res.json({ items: [] }));
    const actions: string[] = [];
    const readChanges: string[] = [];
    app.post(base + "/read", (req,res) => {
      readChanges.push(req.body.messageId); res.json({ok:true});
    });
    for (const [action, flag] of [
      ["star", "starred"],
      ["trash", "trashed"],
    ] as const) {
      app.post(base + "/" + action, (req, res) => {
        const message = messages.find(
          (m) => m.id === req.body.messageId || "list-" + m.id === req.body.messageId,
        );
        if (!message || typeof req.body[flag] !== "boolean") return res.sendStatus(400);
        message[flag] = req.body[flag];
        actions.push([message.id, flag, message[flag]].join(" "));
        res.json({ ok: true });
      });
    }
    const ai = "/api/crm/inbox-assistant";
    let draftPrefs = { enabled: false, writingStyle: "" };
    const draftRequests: string[] = [];
    app.get(ai + "/reply-settings", (_req, res) => res.json(draftPrefs));
    app.post(ai + "/reply-settings", (req, res) => {
      draftPrefs = {enabled:req.body.enabled,writingStyle:req.body.writingStyle};
      res.json(draftPrefs);
    });
    app.post(ai + "/auto-draft", (req, res) => {
      draftRequests.push(req.body.expectedVersion ? "apply" : "generate");
      res.json({state:"ready",sourceId:"second",version:"fixture-version",text:"How about Tuesday?"});
    });
    app.use("/api", (_req, res) => res.json({ items: [], groups: [], rules: [] }));
    const vite = await createServer({ server: { middlewareMode: true, hmr: false }, logLevel: "error" });
    app.use(vite.middlewares);
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    t.after(async () => {
      await vite.close();
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    });
    const endpoint = process.env.STAFF_BROWSER_CDP;
    const browser = endpoint ? await chromium.connectOverCDP(endpoint) : await chromium.launch();
    const context = await browser.newContext();
    t.after(async () => {
      await context.close();
      await browser.close();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    const addr = server.address();
    assert.ok(addr && typeof addr !== "string");
    await page.goto("http://127.0.0.1:" + addr.port + "/crm/mailboxes");
    const rows = page.locator(".sm-row");
    const first = rows.filter({ hasText: "first message" });
    const reader = page.locator(".sm-reader");
    const options = page.getByLabel("Mailbox options",{exact:true});
    const folder = async (name: string) => {
      await options.click();
      await page.locator(".sm-folders").getByRole("button", { name, exact: true }).click();
    };
    const openFirst = async () => {
      await first.click();
      await reader.getByText("from@example.test").first().waitFor();
    };
    await first.waitFor();
    await page.keyboard.press("j");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-row-id") === "list-second");
    assert.equal(await reader.isVisible(), false);
    assert.deepEqual(readChanges, []);
    await page.keyboard.press("Enter");
    await reader.getByRole("button",{name:"Message list"}).waitFor();
    assert.deepEqual(readChanges, ["list-second"]);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-row-id") === "list-second");
    await page.keyboard.press("ArrowUp");
    await page.waitForFunction(() => document.activeElement?.getAttribute("data-row-id") === "list-first");
    await openFirst();
    await page.keyboard.press("s");
    const starredFirst = page.getByRole("button", { name: "Star first message", pressed: true, exact: true });
    await reader.getByRole("button", {name:"Unstar message", exact:true}).waitFor();
    await reader.getByRole("button", {name:"Message list"}).click();
    await starredFirst.waitFor();
    await folder("Starred");
    await openFirst();
    assert.equal(await rows.count(), 1);

    page.once("dialog", (d) => d.dismiss());
    await reader.getByLabel("Message actions", { exact: true }).first().click();
    await reader.getByRole("button", { name: "Move message to Trash" }).first().click();
    assert.deepEqual(actions, ["first starred true"]);
    page.once("dialog", (d) => d.accept());
    await page.keyboard.press("#");
    await first.waitFor({ state: "hidden" });
    await page.waitForURL(url => !url.searchParams.has("thread"));
    await folder("Trash");
    await openFirst();
    await page.keyboard.press("Control+k");
    const palette = page.getByRole("dialog", { name: "Command menu" });
    await palette.getByRole("combobox").fill("Restore message to Inbox");
    page.once("dialog", (d) => d.accept());
    await page.keyboard.press("Enter");
    await page.waitForURL(url => !url.searchParams.has("thread"));
    await first.waitFor({ state: "hidden" });

    await folder("Starred");
    await openFirst();
    await reader.getByRole("button", { name: "Unstar message" }).click();
    await page.waitForURL(url => !url.searchParams.has("thread"));
    await first.waitFor({ state: "hidden" });
    await folder("Inbox");
    await first.waitFor();
    assert.equal(await rows.count(), 2);
    const secondStar = page.getByRole("button", { name: "Star second message", pressed: false, exact: true });
    await secondStar.click();
    await page.getByRole("button", { name: "Star second message", pressed: true, exact: true }).waitFor();
    assert.equal(await reader.isVisible(), false);
    assert.deepEqual(actions, [
      "first starred true",
      "first trashed true",
      "first trashed false",
      "first starred false",
      "second starred true",
    ]);
    assert.deepEqual(draftRequests, []);
    await options.click();
    await page.getByRole("button",{name:"AI search and organization"}).click();
    const aiSettings = page.getByRole("dialog",{name:"Ask your inbox"});
    await aiSettings.getByRole("checkbox",{name:"Prepare a draft when I open mail that needs a reply"}).check();
    await aiSettings.getByLabel("My writing style (optional)").fill("Keep it short.");
    await aiSettings.getByRole("button",{name:"Save draft preferences"}).click();
    await page.waitForFunction(()=>document.querySelector(".ia-draft-prefs button")?.matches(":disabled"));
    await page.keyboard.press("Escape");
    await openFirst();
    const suggestion=reader.getByRole("region",{name:"Personalized reply draft"});
    await suggestion.getByRole("button",{name:"Edit reply"}).click();
    const body=page.getByRole("textbox",{name:"Message body"});
    await body.waitFor();
    assert.equal(await body.inputValue(),"How about Tuesday?");
    await body.fill("My edited reply");
    assert.deepEqual(draftRequests,["generate","apply"]);
    assert.equal(draftPrefs.writingStyle,"Keep it short.");
  },
);
