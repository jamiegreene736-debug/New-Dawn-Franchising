import { expect, test, type Page } from "@playwright/test";
import type { SharedDraft } from "../shared/shared-drafts";

const members = [
  { id: "owner", name: "Avery Owner" },
  { id: "editor", name: "Riley Editor" },
];
const id = "00000000-0000-4000-8000-000000000017";

test("two staff edit an invited draft, resolve a conflict and review a private copy on mobile", async ({
  page,
  browser,
  baseURL,
}) => {
  let draft: SharedDraft | undefined;
  const createBodies: Record<string, unknown>[] = [];
  const mailWrites: string[] = [];
  const mock = async (page: Page, me: string) => {
    await page.route("**/api/**", async (route) => {
      const request = route.request();
      const endpoint = new URL(request.url()).pathname;
      const email = me + "@example.test";
      const json = (value: unknown, status = 200) => route.fulfill({ status, json: value });
      if (endpoint === "/api/auth/me") return json({ id: me, name: me, email, role: "admin" });
      if (endpoint === "/api/crm/chat") return json({ me, members, rooms: [] });
      if (endpoint === "/api/crm/mailboxes")
        return json({
          accounts: [{ id: "work", provider: "google", email, transport: "imap" }],
          configured: { google: false, microsoft: false },
        });
      if (endpoint.includes("/mailboxes/")) {
        if (request.method() !== "GET") mailWrites.push(endpoint);
        return json(
          endpoint.endsWith("/folders")
            ? { folders: [] }
            : endpoint.endsWith("/messages")
              ? { messages: [], next: null }
              : { items: [] },
        );
      }
      const root = "/api/crm/chat/shared-drafts";
      const visible = draft && (me === draft.ownerId || draft.editorIds.includes(me));
      if (endpoint === root) {
        if (request.method() === "GET") return json({ drafts: visible ? [draft] : [] });
        const payload = request.postDataJSON();
        createBodies.push(payload);
        draft = {
          id,
          ownerId: me,
          editorIds: payload.editorIds,
          subject: payload.subject,
          body: payload.body,
          version: 1,
          updatedAt: new Date().toISOString(),
          comments: [],
        };
        return json({ draft });
      }
      if (endpoint.startsWith(root + "/")) {
        if (!visible || !draft) return json({ message: "Shared draft unavailable." }, 404);
        if (request.method() === "GET") return json({ draft });
        const payload = request.postDataJSON();
        if (payload.version && payload.version !== draft.version)
          return json({ message: "Draft version changed." }, 409);
        if (endpoint.endsWith("/save")) {
          draft.subject = payload.subject;
          draft.body = payload.body;
          draft.version++;
        }
        if (endpoint.endsWith("/editors")) {
          draft.editorIds = payload.editorIds;
          draft.version++;
        }
        if (endpoint.endsWith("/comment"))
          draft.comments.push({
            id: payload.clientId,
            authorId: me,
            body: payload.body,
            createdAt: new Date().toISOString(),
          });
        return json({ draft });
      }
      return json([]);
    });
  };
  const editorContext = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 } });
  try {
    const teammate = await editorContext.newPage();
    await mock(page, "owner");
    await mock(teammate, "editor");
    await page.goto("/crm/mailboxes");
    await page.getByRole("button", { name: "Compose", exact: true }).click();
    const privateRecipient = page.locator(".sm-editor label").filter({ hasText: /^to$/i }).locator("input");
    await privateRecipient.fill("private-recipient@example.test");
    const privateSubject = page
      .locator(".sm-editor label")
      .filter({ hasText: /^subject$/i })
      .locator("input");
    await privateSubject.fill("Next steps");
    await page.getByRole("textbox", { name: "Message body" }).fill("Private starting copy");
    await page.getByRole("button", { name: "Share draft text" }).click();
    const dialog = page.getByRole("dialog", { name: "Shared drafts" });
    await expect(dialog.getByLabel("Shared message")).toHaveValue("Private starting copy");
    await dialog.getByLabel("Riley Editor").check();
    await dialog.getByRole("button", { name: "Create shared draft" }).click();
    await expect(dialog.getByRole("heading", { name: "Next steps" })).toBeVisible();
    expect(Object.keys(createBodies[0]).sort()).toEqual(["body", "clientId", "editorIds", "subject"]);
    await dialog.getByLabel("Shared message").fill("My unsaved revision");
    await teammate.goto("/crm/shared-drafts");
    await teammate.getByRole("button", { name: /Next steps/ }).click();
    await expect(teammate.getByRole("button", { name: "Manage editors" })).toHaveCount(0);
    await expect(teammate.getByRole("link", { name: "Review in Mailboxes" })).toHaveCount(0);
    await teammate.getByLabel("Shared message").fill("Teammate revision");
    await teammate.getByRole("button", { name: "Save changes" }).click();
    await expect(teammate.getByText("Changes saved.")).toBeVisible();
    await teammate.getByLabel("Comment", { exact: true }).fill("Updated the timing.");
    await teammate.getByRole("button", { name: "Add comment" }).click();
    await expect(teammate.getByText("Updated the timing.", { exact: true })).toBeVisible();
    expect(await teammate.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true,
    );
    await page.bringToFront();
    await expect(dialog.getByText("A teammate saved a new version.", { exact: false })).toBeVisible({
      timeout: 12000,
    });
    await expect(dialog.getByLabel("Shared message")).toHaveValue("My unsaved revision");
    await expect(dialog.getByText("Teammate revision", { exact: true })).toBeVisible();
    await expect(dialog.getByText("Updated the timing.", { exact: true })).toBeVisible();
    await dialog.getByRole("button", { name: "Keep my text for editing" }).click();
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog.getByText("Changes saved.")).toBeVisible();
    await dialog.getByRole("button", { name: "Copy to private composer" }).click();
    await dialog.getByRole("button", { name: "Keep private text" }).click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Copy to private composer" }).click();
    await dialog.getByRole("button", { name: "Replace private text" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "Message body" })).toHaveValue("My unsaved revision");
    await expect(privateRecipient).toHaveValue("private-recipient@example.test");
    expect(mailWrites).toEqual([]);
  } finally {
    await editorContext.close();
  }
});
