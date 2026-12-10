import { expect, test } from "@playwright/test";

test("invited teammate can open shared email and post an internal note without connecting a mailbox", async ({
  page,
}) => {
  const me = "casey@example.test",
    owner = "dylan@example.test";
  const entry = {
    id: "568a14e1-548e-413a-bdad-2f7d026a2f08",
    owner,
    viewers: [me],
    subject: "Store tour",
    version: 1,
  };
  const notes: { id: string; author: string; body: string; at: string }[] = [];
  const writes: string[] = [];
  await page.route("**/api/**", async (r) => {
    const path = new URL(r.request().url()).pathname;
    const json = (value: unknown) => r.fulfill({ json: value });
    if (path === "/api/auth/me")
      return json({ id: me, name: "Casey", email: me, role: "admin" });
    if (path === "/api/crm/mailboxes")
      return json({
        accounts: [],
        configured: { google: false, microsoft: false },
      });
    if (path === "/api/crm/shared-conversations")
      return json({ me, directory: [owner], conversations: [entry] });
    if (r.request().method() === "POST") {
      writes.push(path);
      if (path.endsWith("/notes")) {
        const body = r.request().postDataJSON();
        notes.push({
          id: body.clientId,
          author: me,
          body: body.body,
          at: "2026-12-09T12:30:00Z",
        });
        return json({ id: body.clientId });
      }
    }
    if (path.endsWith("/" + entry.id))
      return json({
        ...entry,
        notes,
        activity: [],
        messages: [
          {
            subject: entry.subject,
            from: owner,
            to: me,
            cc: "",
            body: "Tour at noon.",
            date: "2026-12-09T12:00:00Z",
          },
        ],
      });
    return json([]);
  });
  await page.goto("/crm/mailboxes");
  await page.getByLabel("Mailbox options", {exact:true}).click();
  await page
    .getByRole("button", { name: "Shared conversations", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Shared conversations" });
  await dialog.getByRole("button", { name: /Store tour/ }).click();
  await expect(dialog.getByText("Tour at noon.")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Save access" })).toHaveCount(
    0,
  );
  await dialog.getByLabel("Note for teammates").fill("I'll handle the visit.");
  await dialog.getByRole("button", { name: "Post internal note" }).click();
  await expect(
    dialog.getByText("I'll handle the visit.", { exact: true }),
  ).toBeVisible();
  expect(
    writes.filter((p) => p.includes("shared-conversations") || /send/.test(p)),
  ).toEqual(["/api/crm/shared-conversations/" + entry.id + "/notes"]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});
