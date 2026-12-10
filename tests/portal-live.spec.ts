import { randomUUID } from "node:crypto";
import { test, expect } from "@playwright/test";
import { crmLinks, mailFolders, toolLinks, workLinks } from "../client/src/pages/admin-workspace-nav";

test.beforeEach(async ({ request, baseURL }) => {
  if (!baseURL || new URL(baseURL).hostname !== "localhost") {
    throw new Error("These workflows require the isolated local portal.");
  }
  const response = await request.post("/api/auth/login", {
    data: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
  });
  expect(response.ok()).toBe(true);
});

for (const { href, label } of [...mailFolders, ...workLinks, ...crmLinks, ...toolLinks]) {
  test(`staff can open ${label}`, async ({ page, request }) => {
    await page.context().addCookies((await request.storageState()).cookies);
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(href);
    if (href.startsWith("/crm")) {
      await expect(page).toHaveTitle(label + " · New Dawn Franchising");
      await expect(page.locator(".ndw-content")).toContainText(/\w{3}/);
      await expect(page.locator(".ndw-content")).not.toHaveText(/^\s*Loading[. …]*$/i);
    } else {
      await expect(page.getByRole("heading").first()).toBeVisible();
    }
    await expect(page).toHaveURL(new RegExp("^http://localhost:5000" + href.replace("?", "\\?") + "$"));
    await expect(page.getByText(/404 Page Not Found|Something went wrong/i).first()).toBeHidden();
    expect(errors).toEqual([]);
  });
}

test("a new directory contact and team note survive reopening the workspace", async ({ page, request }) => {
  await page.context().addCookies((await request.storageState()).cookies);
  const email = `contact-${randomUUID()}@example.test`;
  const name = "Portal workflow contact";
  const directory = "/crm?view=contacts";
  await page.goto(directory);
  await page.getByRole("button", { name: "Add contact" }).click();
  const form = page.getByRole("dialog", { name: "New contact" });
  await form.getByLabel("Name", { exact: true }).fill(name);
  await form.getByLabel("Email").fill(email);
  await form.getByRole("button", { name: "Save contact" }).click();
  await expect(page.getByText("Contact saved.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name, exact: true }).click();
  const card = page.getByRole("dialog");
  await card.getByLabel("Add a team note").fill("Follow up after the discovery call.");
  await card.getByRole("button", { name: "Save note" }).click();
  await expect(card.getByText("Note saved.")).toBeVisible();
  await page.reload();
  await page.getByPlaceholder("Name, email or company").fill(email);
  await page.getByRole("button", { name, exact: true }).click();
  await expect(card.getByText("Follow up after the discovery call.", { exact: true })).toBeVisible();
});

test("running diagnostics twice preserves contacts and exercises each write", async ({ request }) => {
  async function matchingCounts() {
    const counts: number[] = [];
    for (const search of ["@crm-test.example.com", "dup-"]) {
      const response = await request.get("/api/contacts", { params: { search } });
      expect(response.ok()).toBe(true);
      counts.push((await response.json()).total);
    }
    return counts;
  }
  const before = await matchingCounts();
  for (let i = 0; i < 2; i++) {
    const response = await request.get("/api/admin/tests");
    expect(response.ok()).toBe(true);
    const { results } = await response.json();
    // The isolated database deliberately has no third-party provider credentials.
    expect(results.filter((result: { name: string; passed: boolean }) =>
      !result.passed && result.name !== "Seamless API key configured")).toEqual([]);
    expect(results).toContainEqual({ name: "Exact email duplicate is detected", passed: true });
    expect(await matchingCounts()).toEqual(before);
  }
});
