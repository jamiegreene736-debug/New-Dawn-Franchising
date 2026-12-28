import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("header-site")).toBeVisible();
  });

  test("brand logo links to homepage", async ({ page }) => {
    await page.getByTestId("link-brand").click();
    await expect(page.getByTestId("page-home")).toBeVisible();
  });

  test("desktop navigation is the shared site header, with attorneys linking to the homepage section", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const nav = page.getByTestId("nav-site");
    await expect(nav).toBeVisible();
    await expect(page.getByTestId("link-nav-franchise-group")).toBeVisible();
    await expect(page.getByTestId("link-nav-about-group")).toBeVisible();
    await expect(page.getByTestId("link-nav-partners")).toHaveAttribute("href", "/partners");
    await expect(page.getByTestId("button-top-cta")).toHaveAttribute("href", "/login");
    await expect(page.getByTestId("header-site").getByRole("link", { name: "Request FDD" })).toHaveCount(0);

    await page.getByTestId("link-nav-franchise-group").click();
    await expect(page.getByTestId("link-nav-property-management")).toBeVisible();
    await expect(page.getByTestId("link-nav-marketing")).toBeVisible();
    await page.getByTestId("link-nav-franchise-group").click();

    await page.getByTestId("link-nav-about-group").click();
    await expect(page.getByTestId("link-nav-contact")).toHaveAttribute("href", "/contact");
    await page.getByTestId("link-nav-about-group").click();

    const attorneys = nav.getByRole("link", { name: "For attorneys", exact: true });
    await expect(attorneys).toHaveAttribute("href", "/#attorneys");
    await attorneys.click();
    await expect(page).toHaveURL(/#attorneys$/);
    await expect(page.locator("#attorney-title")).toBeInViewport();
  });

  test("homepage and broker page share the same navbar", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const navText = () => page.getByTestId("header-site").innerText();
    const home = await navText();
    await page.goto("/partners", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("page-partners")).toBeVisible();
    expect(await navText()).toBe(home);
  });

  test("top CTA button is visible on desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.getByTestId("button-top-cta")).toBeVisible();
  });

  test("mobile navigation opens from the menu button and reaches a section", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByTestId("nav-site")).toBeHidden();
    const menuButton = page.getByTestId("button-mobile-menu");
    await menuButton.click();
    const attorneys = page.getByTestId("link-mobile-nav-attorneys");
    await expect(attorneys).toBeVisible();
    await attorneys.click();
    await expect(page).toHaveURL(/#attorneys$/);
    await expect(page.locator("#attorney-title")).toBeInViewport();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  test("footer provides company information, team, partners, and portal links", async ({ page }) => {
    const footer = page.getByTestId("footer-site");
    await expect(footer).toBeVisible();
    await expect(page.getByTestId("text-footer-brand")).toBeVisible();
    await expect(page.getByTestId("link-footer-address")).toBeVisible();
    await expect(footer.getByRole("link", { name: /Meet the team/ })).toHaveAttribute("href", /\/team$/);
    await expect(footer.getByRole("link", { name: /For brokers/ })).toHaveAttribute("href", /\/partners$/);
    await expect(footer.getByRole("link", { name: /Contact/ })).toHaveAttribute("href", /\/contact$/);
    await expect(page.getByTestId("link-footer-nav-login")).toHaveAttribute("href", "/login");
  });

  test("homepage and broker page share the same footer", async ({ page }) => {
    const hrefs = () =>
      page.getByTestId("footer-site").locator('a:not([hreflang])').evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    const home = await hrefs();
    await expect(page.getByTestId("text-footer-page-note")).toContainText("New York imagery");
    await page.goto("/partners", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("page-partners")).toBeVisible();
    expect(await hrefs()).toEqual(home);
    await expect(page.getByTestId("link-footer-lang-es")).toHaveAttribute("href", "/es/partners");
    await expect(page.getByTestId("text-footer-page-note")).toHaveCount(0);
  });

  test("other businesses opens a separate page and the brand returns home", async ({ page }) => {
    const otherBusinesses = page.getByTestId("footer-site").getByRole("link", { name: /Compare franchise models/ });
    await expect(otherBusinesses).toHaveAttribute("href", "/other-businesses");
    await otherBusinesses.click();
    await expect(page).toHaveURL(/\/other-businesses$/);
    await expect(page.getByTestId("page-other-businesses")).toBeVisible();

    await page.getByTestId("link-brand").click();
    await expect(page.getByTestId("page-home")).toBeVisible();
  });

  for (const path of ["about", "contact", "blog", "quiz"]) {
    test(`direct navigation to /${path}`, async ({ page }) => {
      await page.goto(`/${path}`, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId(`page-${path}`)).toBeVisible();
    });
  }
});
