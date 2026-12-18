import { expect, test, type Page } from "@playwright/test";
import type { StaffAccount } from "../shared/staff-mailboxes";

const personalEmail = "member@example.test";
const shared: StaffAccount = {
  id: "shared-fixture",
  provider: "google",
  transport: "imap",
  email: "franchising@example.test",
  shared: true,
};
const personal: StaffAccount = {
  id: "personal-fixture",
  provider: "google",
  transport: "imap",
  email: personalEmail,
  shared: false,
  credentialSource: "managed",
  environmentFallback: true,
};
const syntheticPassword = "abcd efgh ijkl mnop";

async function portal(page: Page, withOauth = false, googleConfigured = false) {
  const oauth: StaffAccount[] = withOauth
    ? [
        {
          id: "google-oauth-fixture",
          provider: "google",
          transport: "oauth",
          email: personalEmail,
        },
      ]
    : [];
  const targets: string[] = [];
  let connected = false;
  let rejectPassword = false;
  let sharedAuthError = true;
  await page.route("**/api/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/me")
      return route.fulfill({
        json: { id: "member", name: "Staff Member", email: personalEmail, role: "admin" },
      });
    const path = url.pathname.replace("/api/crm/mailboxes", "");
    if (path === "")
      return route.fulfill({
        json: {
          accounts: connected ? [shared, ...oauth, personal] : [shared, ...oauth],
          configured: { google: googleConfigured, microsoft: false },
          appPassword: { available: true, personalEmail, sharedEmail: shared.email },
        },
      });
    if (path === "/google-app-password") {
      const body = request.postDataJSON();
      expect(request.method()).toBe("POST");
      expect(url.search).toBe("");
      expect(Object.keys(body).sort()).toEqual(["appPassword", "target"]);
      expect(body.appPassword).toBe(syntheticPassword.replaceAll(" ", ""));
      targets.push(body.target);
      if (rejectPassword)
        return route.fulfill({ status: 409, json: { message: "Google rejected this app password." } });
      if (body.target === "shared") sharedAuthError = false;
      else connected = true;
      return route.fulfill({ json: { account: body.target === "shared" ? shared : personal } });
    }
    if (path === "/personal-fixture/disconnect") {
      expect(request.method()).toBe("POST");
      connected = false;
      return route.fulfill({ json: { ok: true, environmentFallback: true } });
    }
    if (sharedAuthError && ["/shared-fixture/messages", "/shared-fixture/folders"].includes(path))
      return route.fulfill({
        status: 409,
        json: { message: "Google rejected the saved credentials.", code: "gmail_credentials_rejected" },
      });
    if (path.endsWith("/messages")) return route.fulfill({ json: { messages: [], next: null } });
    if (path.endsWith("/folders")) return route.fulfill({ json: { folders: [] } });
    if (path.endsWith("/follow-ups")) return route.fulfill({ json: { items: [] } });
    return route.fulfill({ json: [] });
  });
  return {
    targets,
    reject: (value: boolean) => {
      rejectPassword = value;
    },
  };
}

test("shared inbox authentication failure opens repair and verifies the correct mailbox", async ({
  page,
}) => {
  const api = await portal(page);
  await page.goto("/crm/mailboxes");
  await page.getByRole("button", { name: "Reconnect Gmail" }).click();
  const scope = page.getByRole("region", { name: "Shared franchising mailbox", exact: true });
  const field = scope.getByLabel("Google app password", { exact: true });
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute("type", "password");
  await expect(scope.getByRole("link", { name: "create an app password" })).toHaveAttribute(
    "href",
    "https://myaccount.google.com/apppasswords",
  );
  api.reject(true);
  await field.fill(syntheticPassword);
  await field.press("Enter");
  await expect(scope.getByRole("alert")).toContainText("Google rejected");
  await expect(field).toHaveValue("");
  await expect(field).toBeFocused();
  api.reject(false);
  await field.fill(syntheticPassword);
  await field.press("Enter");
  await expect(
    page.getByText("Google verified inbox and sending access for " + shared.email + "."),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "No messages" })).toBeVisible();
  expect(api.targets).toEqual(["shared", "shared"]);
  const savedBrowserData = await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]));
  expect(savedBrowserData).not.toContain(syntheticPassword.replaceAll(" ", ""));
});

test("staff can connect their own inbox on mobile and check saved inbox access", async ({ page }) => {
  const api = await portal(page, true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/crm/mailboxes?manage=1");
  const scope = page.getByRole("region", { name: "Your Gmail mailbox" });
  await scope.getByRole("button", { name: "Connect Gmail" }).click();
  const field = scope.getByLabel("Google app password", { exact: true });
  await field.fill(syntheticPassword);
  await field.press("Enter");
  const switcher = page.getByLabel("Select mailbox");
  await expect(switcher).toHaveValue(personal.id);
  await page.getByLabel("Mailbox options", {exact:true}).click();
  await expect(switcher.getByRole("option", { name: personalEmail + " (app password)" })).toHaveCount(1);
  await expect(switcher.getByRole("option", { name: personalEmail + " (provider sign-in)" })).toHaveCount(1);
  await page.getByRole("button", { name: "Manage accounts" }).click();
  await scope.getByRole("button", { name: "Check inbox access" }).click();
  await expect(scope.getByRole("status")).toContainText("Google confirmed inbox access for " + personalEmail);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await expect(
    page
      .getByRole("region", { name: "Shared franchising mailbox", exact: true })
      .getByRole("button", { name: "Remove saved app password" }),
  ).toHaveCount(0);
  await scope.getByRole("button", { name: "Remove saved app password" }).click();
  const confirmation = scope.getByRole("region", { name: "Confirm password removal" });
  await expect(confirmation).toContainText("workspace-configured connection");
  await confirmation.getByRole("button", { name: "Cancel removal" }).click();
  await scope.getByRole("button", { name: "Remove saved app password" }).click();
  await confirmation.getByRole("button", { name: "Confirm removal" }).click();
  await expect(
    page.getByText(/Removed the saved app password.*workspace-configured connection is still available/),
  ).toBeVisible();
  await expect(scope.getByRole("button", { name: "Remove saved app password" })).toHaveCount(0);
  await page.getByLabel("Mailbox options", {exact:true}).click();
  await expect(switcher.getByRole("option", { name: personalEmail, exact: true })).toHaveCount(1);
  expect(api.targets).toEqual(["personal"]);
});

test("a shared repair link opens directly with the password field focused", async ({ page }) => {
  const api = await portal(page);
  await page.goto("/crm/mailboxes?manage=1&repair=shared");
  const scope = page.getByRole("region", { name: "Shared franchising mailbox", exact: true });
  const field = scope.getByLabel("Google app password", { exact: true });
  await expect(field).toBeFocused();
  await field.fill("too short");
  await field.press("Enter");
  await expect(scope.getByRole("alert")).toContainText("16 characters");
  expect(api.targets).toEqual([]);
});

test("unconnected staff can start personal Google consent from their mailbox", async ({ page }) => {
  await portal(page, false, true);
  await page.route("**/api/crm/mailboxes/connect", async (route) => {
    expect(route.request().postDataJSON()).toEqual({ provider: "google", target: "personal" });
    await route.fulfill({ json: { url: "https://accounts.google.test/consent" } });
  });
  await page.route("https://accounts.google.test/consent", (route) => route.fulfill({ body: "Consent" }));
  await page.goto("/crm/mailboxes");
  const setup = page.getByRole("region", { name: "Connect your work email" });
  await expect(setup).toContainText(personalEmail);
  await setup.getByRole("button", { name: "Connect with Google" }).click();
  await expect(page).toHaveURL("https://accounts.google.test/consent");
});

test("when provider sign-in is unavailable the landing page opens personal app password setup", async ({ page }) => {
  await portal(page);
  await page.goto("/crm/mailboxes");
  const setup = page.getByRole("region", { name: "Connect your work email" });
  await setup.getByRole("button", { name: "Connect with a Google app password" }).click();
  const personalForm = page.getByRole("region", { name: "Your Gmail mailbox" });
  await expect(personalForm.getByLabel("Google app password")).toBeFocused();
  await personalForm.getByLabel("Google app password").fill(syntheticPassword);
  await personalForm.getByRole("button", { name: "Verify and connect" }).click();
  await expect(page.getByLabel("Select mailbox")).toHaveValue(personal.id);
  await expect(setup).toHaveCount(0);
});
