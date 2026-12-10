import { expect, test, type Page } from "@playwright/test";

test.use({ timezoneId: "America/New_York" });

const owner = "dylan@example.test";
const accountId = "52e841b7-dce3-4309-8fcf-2ecb5ad4f65b";
const subject = "Follow-up on the tour";
const correspondent = "contact@example.test";

async function fixture(page: Page) {
  const state = {
    identity: owner,
    loseFirstReceipt: false,
    authCount: 0,
    calls: [] as {
      requestId: string;
      forAccount: string;
      accountEmail: string;
      to: string;
      subject: string;
      body: string;
      threadId?: string;
      replyId?: string;
    }[],
    accepted: new Set<string>(),
  };
  const message = {
    id: "message-1",
    threadId: "thread-1",
    subject,
    from: correspondent,
    to: owner,
    cc: "",
    bcc: "",
    replyTo: "",
    date: "2026-01-01T10:00:00Z",
    body: "Can you send the availability?",
    attachments: [],
    unread: false,
  };
  const base = "/api/crm/mailboxes/" + accountId;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/auth/me") {
      state.authCount++;
      return route.fulfill({ json: { role: "admin", email: state.identity } });
    }
    if (path === "/api/crm/chat/events") return route.fulfill({ status: 204 });
    if (path === "/api/crm/chat")
      return route.fulfill({ json: { me: state.identity, members: [], rooms: [] } });
    if (path === "/api/crm/mail-preferences") return route.fulfill({ json: [] });
    if (path === "/api/crm/mailboxes")
      return route.fulfill({
        json: {
          accounts:
            state.identity === owner
              ? [{ id: accountId, email: owner, provider: "google", transport: "imap" }]
              : [],
          configured: {},
        },
      });
    if (path === base + "/messages" || path === base + "/threads/thread-1")
      return route.fulfill({ json: { messages: [message], next: null } });
    if (path === base + "/folders") return route.fulfill({ json: { folders: [] } });
    if (path === base + "/offline-send") {
      expect(request.method()).toBe("POST");
      const data = request.postDataJSON();
      state.calls.push(data);
      state.accepted.add(data.requestId);
      if (state.loseFirstReceipt && state.calls.length === 1) return route.abort("connectionreset");
      return route.fulfill({
        status: 202,
        json: { id: data.requestId, state: "pending", sendAt: new Date().toISOString() },
      });
    }
    return route.fulfill({ json: { items: [], groups: [], rules: [], drafts: [] } });
  });
  await page.goto("/crm/mailboxes");
  await page.locator(".sm-row").filter({ hasText: subject }).click();
  await expect(page.locator(".sm-reader article")).toContainText(message.body);
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
  return state;
}

test("a saved offline reply needs an explicit queue action and can be cancelled before reconnect", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("This reply can wait.");
  await page.getByRole("button", { name: "Queue reply" }).click();
  const queue = page.getByRole("region", { name: "Offline send queue" });
  await expect(queue).toContainText("This reply can wait.");
  await queue.getByRole("button", { name: "Cancel queued email" }).click();
  await expect(queue.getByText("This reply can wait.")).toHaveCount(0);
  const checks = state.authCount;
  await page.context().setOffline(false);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await expect.poll(() => state.authCount).toBeGreaterThan(checks);
  expect(state.calls).toHaveLength(0);
});

test("reconnect confirms the owner and retries a lost outbox receipt with the same request identity", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  const state = await fixture(page);
  const checks = state.authCount;
  await page.getByRole("button", { name: "Compose offline" }).click();
  await page.getByLabel("To", { exact: true }).fill(correspondent);
  await page.getByLabel("Subject", { exact: true }).fill("Availability");
  await page.getByLabel("Message", { exact: true }).fill("Here are the requested dates.");
  await page
    .getByRole("form", { name: "Compose offline email" })
    .getByLabel("Send later")
    .fill("2031-11-19T09:15");
  await page.getByRole("button", { name: "Queue email", exact: true }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText(
    "Here are the requested dates.",
  );
  expect(state.calls).toHaveLength(0);
  state.loseFirstReceipt = true;
  await page.context().setOffline(false);
  await expect.poll(() => state.calls.length).toBeGreaterThanOrEqual(1);
  // A focus event rechecks requests when the previous HTTP response never reached the tab.
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect.poll(() => state.calls.length, { timeout: 1200 }).toBeGreaterThanOrEqual(2);
  }).toPass({ timeout: 9000 });
  expect(state.authCount).toBeGreaterThan(checks);
  expect(state.accepted.size).toBe(1);
  expect(state.calls[0]).toMatchObject({
    forAccount: owner,
    accountEmail: owner,
    to: correspondent,
    subject: "Availability",
    sendAt: "2031-11-19T14:15:00.000Z",
    body: "Here are the requested dates.",
  });
  expect(state.calls[1]).toEqual(state.calls[0]);
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Offline send queue" }).getByText("Here are the requested dates."),
  ).toHaveCount(0);
});

test("an offline reply from the previous staff session cannot replay after a different staff member signs in", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("This text belongs to the original sender.");
  await page.getByRole("button", { name: "Queue reply" }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText(
    "This text belongs to the original sender.",
  );
  state.identity = "chris@example.test";
  const checks = state.authCount;
  await page.context().setOffline(false);
  await expect.poll(() => state.authCount).toBeGreaterThan(checks);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
  await expect(page.getByText(state.identity, { exact: false }).first()).toBeVisible();
  await expect(page.getByText("This text belongs to the original sender.")).toHaveCount(0);
  expect(state.calls).toHaveLength(0);
});

test("a scheduled reply whose delivery time passes offline requires review in Outbox", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("Please confirm the meeting.");
  await page.locator(".of-panes").getByLabel("Send later").fill("2031-11-19T07:03");
  await page.getByRole("button", { name: "Queue reply" }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText("Queued for");
  await page.clock.setFixedTime(new Date("2031-11-19T12:10:00Z"));
  await page.context().setOffline(false);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await page.goto("/crm/outbox");
  const queue = page.getByRole("region", { name: "Offline send queue" });
  await expect(queue).toContainText("The scheduled time passed.");
  await queue.getByRole("button", { name: "Dismiss reviewed email" }).click();
  await expect(queue).toHaveCount(0);
  expect(state.calls).toHaveLength(0);
});
