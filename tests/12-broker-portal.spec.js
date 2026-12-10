import { test, expect } from "@playwright/test";

test.describe("Broker Portal", () => {
  test("unauthenticated /brokers redirects to unified /login?portal=broker", async ({ page }) => {
    await page.goto("/brokers", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/login\?portal=broker/, { timeout: 10000 });
    await expect(page.locator('[data-testid="input-login-email"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-login-password"]')).toBeVisible();
    await expect(page.locator('[data-testid="button-login"]')).toBeVisible();
  });

  test("Create a broker account toggles inline registration form on /login", async ({ page }) => {
    await page.goto("/login?portal=broker", { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="link-login-broker-register"]').click();
    await expect(page).toHaveURL(/\/login\?portal=broker&mode=register/);
    await expect(page.locator('[data-testid="input-reg-name"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-email"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-phone"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-company"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-password"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-confirm"]')).toBeVisible();
    await expect(page.locator('[data-testid="button-register"]')).toBeVisible();

    await page.locator('[data-testid="link-switch-login"]').click();
    await expect(page.locator('[data-testid="input-login-email"]')).toBeVisible();
    await expect(page.locator('[data-testid="input-reg-name"]')).not.toBeVisible();
  });

  test("register form shows password mismatch error", async ({ page }) => {
    await page.goto("/login?portal=broker&mode=register", { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="input-reg-name"]').fill("Test Broker");
    await page.locator('[data-testid="input-reg-email"]').fill(`broker-${Date.now()}@test.com`);
    await page.locator('[data-testid="input-reg-password"]').fill("SecurePass123");
    await page.locator('[data-testid="input-reg-confirm"]').fill("DifferentPass456");
    await page.locator('[data-testid="button-register"]').click();
    await expect(
      page.locator("text=/match|password|confirm/i").first()
    ).toBeVisible({ timeout: 8000 });
  });
});
