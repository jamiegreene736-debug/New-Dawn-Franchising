import { expect, test } from "@playwright/test";

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test("mobile inbox supports two-finger Command, directional pulls and reader back", async ({ page, context }) => {
  const member = "staff@example.test";
  const message = {
    id: "one", threadId: "conversation", from: "lead@example.test", to: member, cc: "", bcc: "",
    subject: "Touch navigation fixture", body: "This message tests touch navigation.",
    date: "2026-12-10T12:00:00Z", unread: false, attachments: [],
  };
  let reads = 0;
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me") return route.fulfill({ json: { role: "admin", email: member } });
    if (path === "/api/crm/chat/events") return route.fulfill({ status: 204 });
    if (path === "/api/crm/chat") return route.fulfill({ json: { me: member, members: [], rooms: [] } });
    if (path === "/api/crm/mailboxes") return route.fulfill({ json: {
      accounts: [{ id: "fixture", email: member, provider: "google", transport: "imap" }], configured: {},
    } });
    if (path === "/api/crm/mailboxes/fixture/messages") {
      reads++;
      return route.fulfill({ json: { messages: [message], next: null } });
    }
    if (path.endsWith("/threads/conversation")) return route.fulfill({ json: { messages: [message] } });
    if (path.endsWith("/folders")) return route.fulfill({ json: { folders: [] } });
    if (path === "/api/crm/mail-preferences") return route.fulfill({ json: [] });
    return route.fulfill({ json: { items: [], groups: [], rules: [], drafts: [], connections: [] } });
  });
  await page.goto("/crm/mailboxes");
  const row = page.locator("button[data-mail-gesture-row]").filter({ hasText: message.subject });
  await expect(row).toBeVisible();
  const session = await context.newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", pairs: [number, number][]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: pairs.map(([x, y], id) => ({ x, y, id })) });
  const startPoint = async (): Promise<[number, number]> => {
    const box = await row.boundingBox();
    if (!box) throw new Error("Mailbox row is unavailable");
    return [Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)];
  };
  let [x, y] = await startPoint();
  await touch("touchStart", [[x - 12, y], [x + 12, y]]);
  await touch("touchEnd", []);
  const commands = page.locator('[role="dialog"].ndw-palette');
  async function closeCommands() {
    await page.keyboard.press("Escape");
    // The closing dialog still intercepts touch until its exit animation finishes.
    await expect(commands).toHaveCount(0);
    await row.tap({ trial: true });
  }
  await expect(commands).toBeVisible();
  await closeCommands();

  async function pull(direction: number) {
    [x, y] = await startPoint();
    await touch("touchStart", [[x, y]]);
    for (const down of [8, 24, 44, 58]) await touch("touchMove", [[x, y + down]]);
    await touch("touchMove", [[x + direction * 65, y + 58]]);
    await touch("touchEnd", []);
  }
  await pull(1);
  await expect(commands).toBeVisible();
  await closeCommands();
  const before = reads;
  await pull(-1);
  await expect.poll(() => reads).toBeGreaterThan(before);
  await expect(commands).toBeHidden();

  await row.tap();
  const body = page.locator(".sm-reader article").getByText(message.body, { exact: true });
  await expect(body).toBeVisible();
  await body.scrollIntoViewIfNeeded();
  const area = await body.boundingBox();
  if (!area) throw new Error("Message is unavailable");
  x = Math.round(area.x + Math.min(60, area.width / 3)); y = Math.round(area.y + area.height / 2);
  await touch("touchStart", [[x, y]]);
  for (const across of [15, 45, 90, 105]) await touch("touchMove", [[x + across, y]]);
  await touch("touchEnd", []);
  await expect(row).toBeVisible();
  await expect(body).toBeHidden();

  // Native editing should retain its own selection and touch behavior.
  await page.getByRole("button", { name: "Compose", exact: true }).click();
  const editor = page.getByRole("textbox", { name: "Message body" });
  await editor.fill("Keep this draft open.");
  await editor.scrollIntoViewIfNeeded();
  const field = await editor.boundingBox();
  if (!field) throw new Error("Draft editor is unavailable");
  x = Math.round(field.x + field.width / 2); y = Math.round(field.y + Math.min(18, field.height / 2));
  await touch("touchStart", [[x - 12, y], [x + 12, y]]);
  await touch("touchEnd", []);
  await expect(commands).toBeHidden();
  await expect(editor).toBeVisible();
});
