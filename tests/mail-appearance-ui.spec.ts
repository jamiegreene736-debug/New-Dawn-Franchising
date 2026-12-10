import { expect, test } from "@playwright/test";

test("mail appearance is scoped to the signed-in member and follows system changes", async ({page}) => {
  let owner = "one@example.test";
  await page.route("**/api/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me") return route.fulfill({json:{role:"admin",email:owner}});
    if (path === "/api/crm/chat") return route.fulfill({json:{me:owner,rooms:[],members:[]}});
    if (path === "/api/crm/chat/events") return route.fulfill({status:204});
    if (path === "/api/crm/mail-preferences") return route.fulfill({json:[]});
    return route.fulfill({json:{}});
  });
  await page.emulateMedia({colorScheme:"light"});
  await page.goto("/crm/mail-preferences");
  const shell = page.getByTestId("page-crm");
  await page.getByLabel("Inbox density",{exact:true}).selectOption("compact");
  await page.getByLabel("Mail theme",{exact:true}).selectOption("system");
  await page.emulateMedia({colorScheme:"dark"});
  await expect(shell).toHaveAttribute("data-mail-theme","dark");
  await page.reload();
  await expect(shell).toHaveAttribute("data-mail-density","compact");
  await expect(shell).toHaveAttribute("data-mail-theme","dark");
  await page.keyboard.press("Control+k");
  const menu=page.getByRole("dialog",{name:"Command menu"});
  await menu.getByRole("combobox").fill("Light mode");
  await page.keyboard.press("Enter");
  await expect(shell).toHaveAttribute("data-mail-theme","light");
  owner="two@example.test";
  await page.reload();
  await expect(shell).toHaveAttribute("data-mail-density","comfortable");
  await expect(page.getByLabel("Mail theme",{exact:true})).toHaveValue("light");
});
