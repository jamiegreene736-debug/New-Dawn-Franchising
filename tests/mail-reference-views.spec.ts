import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import type { MailMessage } from "../shared/staff-mailboxes";

const owner = "alex@example.test";
const subject = "Thursday design review";
const instant = "2026-08-19T16:00:00Z";
const local = new URL(process.env.STAFF_VISUAL_TEST_BASE_URL ?? "http://localhost:5000");
if (!["localhost", "127.0.0.1"].includes(local.hostname)) throw Error("Screenshot fixtures require a local server");

const conversations = [
  ["Riley Chen", subject, "The updated plans are ready for Thursday. I added two options for the entrance."],
  ["Sam Clark", "Launch schedule", "Could you take a look at the proposed launch dates?"],
  ["Noor Kim", "Operations update", "Here are the decisions from this morning."],
  ["Morgan Lane", "Materials for review", "I have attached the notes from our design discussion."],
  ["Jordan Li", "Contractor introductions", "I'd like to introduce the build team."],
  ["Avery Patel", "Follow-up from Monday", "Thanks for taking the time to walk through the proposal."],
  ["Casey Smith", "Upcoming appointments", "We have two meetings to prepare for."],
  ["Robin Ross", "Site visit", "Here are the directions and check-in details."],
  ["Lee Jones", "August budget", "I have updated the budget for this month."],
  ["Eli West", "Revised schedule", "The new dates are ready for review."],
  ["Riley Chen", "Planning notes", "Sharing the notes from last week's call."],
  ["Noor Kim", "Team check-in", "Let's catch up on the rest of the week."],
];

const messages: MailMessage[] = conversations.map(([name, subject, body], i) => ({
  id: "message-" + i, threadId: "thread-" + i, subject, body,
  from: name + " <" + name.split(" ")[0].toLowerCase() + "@example.test>", to: owner,
  cc: "", bcc: "", replyTo: "", unread: i % 3 === 0, attachments: [],
  date: new Date(Date.parse(instant) - (i + 1) * 7200000).toISOString(),
}));

async function mockMail(page: Page) {
  await page.clock.setFixedTime(new Date(instant));
  await page.context().route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== local.origin) return route.abort();
    if (!url.pathname.startsWith("/api/")) return route.continue();
    const path = url.pathname;
    if (path === "/api/auth/me") return route.fulfill({ json: { role: "admin", email: owner } });
    if (path === "/api/crm/chat") return route.fulfill({ json: { me: owner, rooms: [], members: [] } });
    if (path === "/api/crm/chat/events") return route.fulfill({ status: 204 });
    if (path === "/api/crm/mailboxes") return route.fulfill({ json: {
      accounts: [{ id: "visual", email: owner, provider: "google", transport: "oauth" }], configured: {},
    } });
    if (path === "/api/crm/mailboxes/visual/messages") return route.fulfill({ json: { messages, next: null } });
    if (path === "/api/crm/mailboxes/visual/threads/thread-0") return route.fulfill({ json: { messages: [
      {...messages[0], id:"previous", date:"2026-08-18T14:00:00Z", from:owner, to:messages[0].from, body:"Could you share the latest plans for our review?"},
      messages[0],
    ] } });
    if (path.endsWith("/folders")) return route.fulfill({ json: { folders: [] } });
    if (path === "/api/crm/mail-preferences") return route.fulfill({ json: [] });
    if (path === "/api/crm/calendar/visual") return route.fulfill({ json: { events: [
      { id: "review", title: "Site review", start: "2026-08-19T16:00:00Z", end: "2026-08-19T17:00:00Z", allDay:false },
      { id: "meet", title: "Design meeting", start: "2026-08-19T18:00:00Z", end: "2026-08-19T18:30:00Z", allDay:false },
    ] } });
    return route.fulfill({ json: { items: [], groups: [], drafts: [], rules: [], connections: [], settings: {} } });
  });
}

async function capture(page: Page, info: TestInfo, device: string, state: string) {
  await page.evaluate(() => document.fonts.ready);
  const viewport = page.viewportSize()!;
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect.soft(width, state + " must fit horizontally").toBeLessThanOrEqual(viewport.width + 1);
  await page.screenshot({
    path: info.outputPath(`mail-parity-${device}-${state}.png`),
    animations: "disabled", caret: "hide", scale:"css",
  });
}

async function bounds(locator: Locator) {
  await expect(locator).toBeVisible();
  const rect = await locator.boundingBox();
  if (!rect) throw Error("Element has no visible bounding box");
  return rect;
}

for (const [device, width, height] of [["desktop", 1273, 660], ["phone", 390, 844]] as const) {
  test.describe(device + " staff mail reference views", () => {
    const phone = device === "phone";
    test.use({viewport: { width, height }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone,
      colorScheme:"light", locale:"en-US", timezoneId:"America/Los_Angeles", serviceWorkers:"block"});
    test("captures five synthetic mail states", async ({page}, info) => {
      await mockMail(page);
      const inbox = async () => {
        await page.goto(new URL("/crm/mailboxes", local).href);
        await expect(page.locator(".sm-list .sm-row")).toHaveCount(messages.length);
      };
      await inbox();
      const logo = await bounds(page.getByTestId(phone ? "workspace-header-logo" : "workspace-rail-logo").getByRole("img"));
      expect.soft(logo.x).toBeLessThan(30);
      expect.soft(logo.y).toBeLessThan(30);
      const row = page.locator(".sm-list .sm-row").first();
      const initial = await bounds(row);
      const font = await row.evaluate(el => getComputedStyle(el).fontFamily);
      await expect(page.locator(".sm-date-group").first()).toHaveCSS("font-family", font);
      const tabs = page.getByRole("navigation", { name: "Mailbox views" });
      if (phone) {
        const footer = await bounds(page.locator(".sm-mobile-dock"));
        const nav = page.getByRole("navigation", {name:"Mail navigation"});
        const search = nav.getByRole("textbox", {name:"Search mail"});
        const slots = await bounds(tabs);
        const dock = await bounds(nav);
        expect.soft(slots.y + slots.height).toBeLessThanOrEqual(dock.y);
        await expect(page.getByRole("textbox", {name:"Search mail"})).toHaveCount(1);
        await search.click();
        await search.fill("Site plans");
        await expect(search).toBeFocused();
        await search.press("Enter");
        await expect(page.getByRole("button", {name:"Search results",exact:true})).toBeVisible();
        await nav.getByRole("button", {name:"Mail home"}).click();
        await expect(tabs).toBeVisible();
        const list = await bounds(page.locator(".sm-list"));
        expect.soft(footer.y + footer.height).toBeCloseTo(height, 0);
        expect.soft(list.y + list.height).toBeLessThanOrEqual(footer.y + 1);
        const lastRow = page.locator(".sm-list .sm-row").last();
        await lastRow.scrollIntoViewIfNeeded();
        const last = await bounds(lastRow);
        expect.soft(last.y + last.height).toBeLessThanOrEqual(footer.y + 1);
        await row.scrollIntoViewIfNeeded();
        for (const name of ["Inbox", "Important", "Other"]) {
          const tab = tabs.getByRole("button", {name, exact:true});
          const box = await bounds(tab);
          expect.soft(box.x).toBeGreaterThanOrEqual(0);
          expect.soft(box.x + box.width).toBeLessThanOrEqual(width);
          expect.soft(box.height).toBeGreaterThanOrEqual(44);
        }
        await tabs.getByRole("button", {name:"Other", exact:true}).click();
        await expect(tabs.getByRole("button", {name:"Other", exact:true})).toHaveAttribute("aria-pressed", "true");
        await tabs.getByRole("button", {name:"Inbox", exact:true}).click();
        await expect(row).toBeVisible();
      } else {
        // The official desktop day image is 2546x1320 at 2x. Its icon rail is ~38 CSS px
        // and ordinary list rows ~36 px. Allow normal platform/font differences.
        const rail = await bounds(page.locator(".ndw-mail-rail"));
        expect.soft(Math.abs(rail.width - 38)).toBeLessThanOrEqual(2);
        const railViews = await bounds(page.locator(".ndw-rail-views"));
        expect.soft(Math.abs(railViews.y - 76)).toBeLessThanOrEqual(4);
        expect.soft(Math.abs(initial.height - 36)).toBeLessThanOrEqual(6);
      }
      await capture(page,info,device,"inbox");
      await row.click();
      await expect(page.locator(".sm-reader").getByText(messages[0].body,{exact:true})).toBeVisible();
      if (phone) await expect(tabs).toBeHidden();
      await capture(page,info,device,"thread");
      await inbox();
      await page.keyboard.press("Control+k");
      await expect(page.getByRole("dialog",{name:"Command menu"}).getByRole("combobox")).toBeVisible();
      await capture(page,info,device,"command");
      await page.keyboard.press("Escape");
      await page.getByRole("button",{name:"Day calendar",exact:true}).click();
      const calendar = page.getByRole("complementary",{name:"Day calendar"});
      await expect(calendar.getByText(/^Site review ·/)).toBeVisible();
      const sidebar = await bounds(calendar);
      expect.soft(sidebar.x + sidebar.width).toBeLessThanOrEqual(width + 1);
      if (!phone) {
        // At x=180 in the 1273x660 reference the first selected row begins at y=74.
        const firstDayRow = await bounds(row);
        expect.soft(Math.abs(firstDayRow.y - 74)).toBeLessThanOrEqual(4);
        // In the official day view the sidebar begins near x=954 of 1273.
        expect.soft(Math.abs(sidebar.x - 954)).toBeLessThanOrEqual(20);
        expect.soft(Math.abs(sidebar.width - 319)).toBeLessThanOrEqual(20);
        const list = await bounds(page.locator(".sm-list"));
        expect.soft(list.x + list.width).toBeLessThanOrEqual(sidebar.x + 1);
      }
      await capture(page,info,device,"day");
      // Compose last so the saved-draft banner does not shift the reference inbox.
      await inbox();
      await page.getByRole("button",{name:"Compose",exact:true}).click();
      await page.getByRole("textbox",{name:"Subject",exact:true}).fill("Revised site plans");
      await page.getByRole("textbox",{name:"Message body",exact:true}).fill("Here are the points we should cover on Thursday.");
      if (phone) await expect(tabs).toBeHidden();
      await expect(page.getByRole("heading", {name:"New message"})).toHaveCSS("font-family", font);
      await expect(page.getByRole("textbox", {name:"Message body"})).toHaveCSS("border-top-width", "0px");
      await capture(page,info,device,"composer");
    });
  });
}
