import { test, expect } from "@playwright/test";
import type { PersonalSetting } from "../shared/mail-personalization";

test("a staff member can save an inbox split, jump to it, and insert a personal snippet", async ({
  page,
}) => {
  const settings: PersonalSetting[] = [];
  const email = "dylan@example.test";
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (
      path.startsWith("/api/crm/mail-preferences/") &&
      req.method() === "PUT"
    ) {
      const item = {
        ...req.postDataJSON(),
        id: path.split("/").pop(),
      } as PersonalSetting;
      settings.push(item);
      return route.fulfill({ json: item });
    }
    if (path === "/api/crm/mail-preferences")
      return route.fulfill({ json: settings });
    if (path === "/api/auth/me")
      return route.fulfill({ json: { email, role: "admin" } });
    if (path === "/api/crm/chat")
      return route.fulfill({ json: { me: email, members: [], rooms: [] } });
    if (path === "/api/crm/inbox")
      return route.fulfill({
        json: {
          leads: [],
          next: null,
          counts: { inbox: 0, done: 0, snoozed: 0 },
          status: {},
        },
      });
    if (path === "/api/crm/inbox/contacts")
      return route.fulfill({ json: { contacts: [], total: 0 } });
    return route.fulfill({ json: [] });
  });
  await page.goto("/crm/mail-preferences");
  await page.getByRole("button", { name: "New split" }).click();
  let dialog = page.getByRole("dialog", { name: "Inbox split" });
  await dialog.getByLabel("Name", { exact: true }).fill("Broker referrals");
  await dialog.getByLabel("Source", { exact: true }).selectOption("Referral");
  await dialog.getByLabel("Lead type").selectOption("broker");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "New snippet" }).click();
  dialog = page.getByRole("dialog", { name: "Email snippet" });
  await dialog.getByLabel("Name", { exact: true }).fill("Introduction");
  await dialog
    .getByLabel("Snippet text")
    .fill("Your New Dawn contact is {{sender_name}}.");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.keyboard.press("Control+k");
  const command = page.getByRole("dialog", { name: "Command menu" });
  await command.getByRole("combobox").fill("Broker referrals");
  const filtered = page.waitForRequest((r) => {
    const url = new URL(r.url());
    return (
      url.pathname === "/api/crm/inbox" &&
      url.searchParams.get("source") === "Referral" &&
      url.searchParams.get("leadType") === "broker"
    );
  });
  await page.keyboard.press("Enter");
  await filtered;
  await expect(
    page.getByRole("heading", { name: "Broker referrals" }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await command.getByRole("combobox").fill("Compose email");
  await page.keyboard.press("Enter");
  const compose = page.getByRole("dialog", { name: "Compose email" });
  await expect(compose).toBeVisible();
  await compose
    .getByLabel("Email snippet")
    .selectOption({ label: "Introduction" });
  await expect(
    compose.getByRole("textbox", { name: "Email message" }),
  ).toHaveValue("Your New Dawn contact is Dylan.");
  await expect(page).toHaveURL(/compose=1/);
});

test("personal mailbox commands and snippets stay in the connected account", async ({
  page,
}) => {
  const email = "dylan@example.test",
    id = "c76f0d31-f4ca-4a6c-9a2d-11cecb09bdc7",
    snippetId = "045e958c-9ea8-4884-a99d-e55ed829bc09";
  const m = {
    id: "m1",
    threadId: "t1",
    subject: "Call tomorrow",
    from: "Alex <alex@example.test>",
    to: email,
    replyTo: "",
    cc: "",
    bcc: "",
    date: "2026-10-01T12:00:00Z",
    body: "What time works?",
    unread: false,
    attachments: [],
  };
  let move: Record<string, unknown> | undefined;
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname,
      base = "/api/crm/mailboxes";
    const json = (value: unknown) => route.fulfill({ json: value });
    if (path === "/api/auth/me") return json({ role: "admin", email });
    if (path === "/api/crm/chat")
      return json({ me: email, members: [], rooms: [] });
    if (path === "/api/crm/sales-crm") return json({connections:[]});
    if (path === "/api/crm/mail-preferences")
      return json([
        {
          kind: "snippet",
          id: snippetId,
          name: "Introduction",
          body: "From {{sender_name}}.",
        },
        {
          kind: "snippet", id: snippetId, name: "Team response", visibility: "team",
          sharedBy: "author@example.test", body: "Thanks from {{sender_name}}.",
        },
      ]);
    if (path === base)
      return json({
        accounts: [{ id, email, provider: "google" }],
        configured: { google: true, microsoft: false },
      });
    if (path.endsWith("/folders")) return json({ folders: [] });
    if (path.endsWith("/follow-ups")) return json({ items: [] });
    if (path.endsWith("/messages")) return json({ messages: [m], next: null });
    if (path.includes("/threads/")) return json({ messages: [m] });
    if (path.endsWith("/triage")) {
      move = req.postDataJSON();
      return json({ ok: true });
    }
    return json([]);
  });
  await page.goto("/crm/mailboxes?account=" + id + "&thread=t1");
  await expect(page.getByText(m.body, { exact: true }).last()).toBeVisible();
  await page.keyboard.press("Control+k");
  const menu = page.getByRole("dialog", { name: "Command menu" });
  await menu.getByRole("combobox").fill("Reply to email");
  await page.keyboard.press("Enter");
  const body = page.getByRole("textbox", { name: "Message body" });
  await expect(body).toBeVisible();
  await expect(page.getByRole("textbox", {name:"Cc", exact:true})).toHaveCount(0);
  await body.press("Control+Shift+c");
  await expect(page.getByRole("textbox", {name:"Cc", exact:true})).toBeFocused();
  await body.press("Control+Shift+b");
  await expect(page.getByRole("textbox", {name:"Bcc", exact:true})).toBeFocused();
  const picker = page.waitForEvent("filechooser");
  await body.press("Control+Shift+u");
  await (await picker).setFiles({name:"meeting.txt",mimeType:"text/plain",buffer:Buffer.from("test")});
  await expect(page.getByRole("list",{name:"Attached files"})).toContainText("meeting.txt");
  await page.getByRole("button",{name:"Remove meeting.txt"}).click();
  await expect(page.getByRole("list",{name:"Attached files"})).toHaveCount(0);
  await page.getByLabel("Email snippet").selectOption({ label: "Team response · Team" });
  await expect(body).toHaveValue("Thanks from Dylan.");
  await body.fill("");
  await page.getByLabel("Email snippet").selectOption(snippetId);
  await expect(body).toHaveValue("From Dylan.");
  await expect(page).toHaveURL(/\/crm\/mailboxes/);
  await page.context().setOffline(true);
  await expect(
    page.getByRole("heading", { name: "Offline inbox" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email draft")).toHaveValue("From Dylan.");
  await page.getByLabel("Email draft").fill("Written offline.");
  await page.getByRole("button", { name: "Mark done" }).click();
  await expect(page.getByText("Change queued for reconnect.")).toBeVisible();
  await page.context().setOffline(false);
  await expect.poll(() => move?.folder).toBe("done");
  expect(move).toMatchObject({
    forAccount: email,
    threadId: "t1",
    latestMessageId: "m1",
  });
  await page.getByRole("button", { name: "Resume local draft" }).click();
  await expect(body).toHaveValue("Written offline.");
});

test("installed offline reader reloads a recent CRM thread and drops pending work after account switch", async ({
  page,
  context,
}) => {
  const lead = {
    key: "email:casey@example.test",
    name: "Casey Lee",
    email: "casey@example.test",
    phone: "",
    at: "2026-10-01T12:00:00Z",
    source: "Email",
    subject: "Booked call",
    status: "needs_reply",
    leadType: "broker",
    preview: "Which timezone?",
    outgoing: false,
    folder: "inbox",
    latestInboundId: "mail:a",
  };
  let email = "alex@example.test",
    moves = 0;
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = (value: unknown) => route.fulfill({ json: value });
    if (path === "/api/auth/me") return json({ role: "admin", email });
    if (path === "/api/crm/chat")
      return json({ me: email, members: [], rooms: [] });
    if (path === "/api/crm/inbox/pipeline")
      return json({ rows: [], counts: {}, total: 0 });
    if (path === "/api/crm/inbox")
      return json({
        leads: [lead],
        counts: { inbox: 1, done: 0, snoozed: 0 },
        next: null,
        status: {},
      });
    if (path === "/api/crm/inbox/conversation")
      return json({
        lead,
        sender: email,
        senderConfigured: true,
        blocked: false,
        campaigns: {},
        warning: null,
        events: [
          {
            ...lead,
            id: "mail:a",
            body: "Four o’clock in Orlando.",
            sender: lead.email,
            messageId: "mid",
            thread: "abc",
            campaign: "",
          },
        ],
      });
    if (path.endsWith("/triage")) {
      moves++;
      return json({ ok: true });
    }
    return json([]);
  });
  await page.goto("/crm?lead=" + encodeURIComponent(lead.key));
  await expect(
    page.getByText("Four o’clock in Orlando.", { exact: true }),
  ).toBeVisible();
  // The service worker is installed only by production builds; in dev the main app supplies the offline view.
  test.skip(await page.locator('script[src^="/assets/"]').count() === 0,
    "Offline reload exercises the production service worker.");
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  const urls = await page.evaluate(async () => {
    const names = await caches.keys(),
      keys = await (
        await caches.open(
          names.find((name) => name.startsWith("new-dawn-offline-shell-"))!,
        )
      ).keys();
    return keys.map((req) => new URL(req.url).pathname).sort();
  });
  expect(urls).toEqual([
    "/crm-offline/reader.css",
    "/crm-offline/reader.html",
    "/crm-offline/reader.js",
  ]);
  await context.setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { name: "Offline inbox" }),
  ).toBeVisible();
  await expect(
    page.getByText("Four o’clock in Orlando.", { exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Email draft")
    .fill("Saved in the original staff session.");
  await page.getByRole("button", { name: "Mark done" }).click();
  await expect(page.getByText("Change queued for reconnect.")).toBeVisible();
  email = "another@example.test";
  await context.setOffline(false);
  await expect(
    page.getByRole("navigation", { name: "Workspace navigation" }),
  ).toBeVisible();
  expect(moves).toBe(0);
  expect(
    await page.evaluate(() =>
      Object.keys(sessionStorage).filter(
        (k) =>
          k.startsWith("new-dawn:mail-draft:") &&
          k.includes("alex@example.test"),
      ),
    ),
  ).toEqual([]);
});
