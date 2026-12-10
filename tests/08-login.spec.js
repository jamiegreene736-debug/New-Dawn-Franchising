import { test, expect } from "@playwright/test";

// The radios are visually hidden behind the switcher pills, so tests click the pill.
const choosePortal = (page, id) => page.locator(`label:has([data-testid="radio-portal-${id}"])`).click();

test.describe("Login Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[data-testid="page-login"]')).toBeVisible();
  });

  test("login form renders with the portal switcher, email, password and button", async ({ page }) => {
    await expect(page.getByTestId("portal-switcher").getByRole("radio")).toHaveCount(3);
    await expect(page.locator('[data-testid="input-login-email"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-login-password"]')).toBeVisible();
    await expect(page.locator('[data-testid="button-login"]')).toBeVisible();
  });

  test("switching portals changes the form and the address", async ({ page }) => {
    await choosePortal(page, "franchisee");
    await expect(page.getByRole("radio", { name: "Franchisee" })).toBeChecked();
    await expect(page.getByTestId("text-login-portal")).toHaveText("Franchisee academy");
    await expect(page).toHaveURL(/\/login\?portal=franchisee$/);
    await expect(page.getByTestId("link-login-discovery-call")).toBeVisible();

    await choosePortal(page, "broker");
    await expect(page.getByTestId("text-login-portal")).toHaveText("Broker portal");
    await expect(page.getByTestId("link-login-broker-register")).toBeVisible();

    await choosePortal(page, "staff");
    await expect(page.getByTestId("text-login-portal")).toHaveText("New Dawn CRM");
    await expect(page).toHaveURL(/\/login\?portal=staff$/);
  });

  test("?portal= opens the page on that portal", async ({ page }) => {
    await page.goto("/login?portal=franchisee", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("radio", { name: "Franchisee" })).toBeChecked();
    await expect(page.getByTestId("text-login-portal")).toHaveText("Franchisee academy");
  });

  test("invalid credentials are checked against the chosen portal, then show an error", async ({ page }) => {
    await choosePortal(page, "franchisee");
    await page.locator('[data-testid="input-login-email"]').fill("bad@fake.com");
    await page.locator('[data-testid="input-login-password"]').fill("wrongpass");
    const franchiseeCheck = page.waitForResponse((res) => res.url().endsWith("/api/franchisee/login"));
    await page.locator('[data-testid="button-login"]').click();
    expect((await franchiseeCheck).status()).toBe(401);
    await expect(page.getByTestId("text-login-error")).toContainText("Incorrect email or password");

    // Switching portal clears the error; brokers and staff sign in through the shared endpoint.
    await choosePortal(page, "broker");
    await expect(page.getByTestId("text-login-error")).toHaveCount(0);
    await expect(page.getByTestId("input-login-password")).toHaveValue("");
    await page.getByTestId("input-login-password").fill("wrongpass");
    const accountCheck = page.waitForResponse((res) => res.url().endsWith("/api/auth/login"));
    await page.locator('[data-testid="button-login"]').click();
    expect((await accountCheck).status()).toBe(401);
    await expect(page.getByTestId("text-login-error")).toBeVisible();
  });

  test("valid credentials redirect away from /login", async ({ page }) => {
    const email = process.env.ADMIN_EMAIL || "dylan@newdawnfranchising.com";
    const password = process.env.ADMIN_PASSWORD || "NewHorizons@12";
    await choosePortal(page, "staff");
    await page.locator('[data-testid="input-login-email"]').fill(email);
    await page.locator('[data-testid="input-login-password"]').fill(password);
    await page.locator('[data-testid="button-login"]').click();
    await expect(page).not.toHaveURL(/\/login/, { timeout: 10000 });
  });
});
