import { expect, test } from "@playwright/test";

const endpoint = "/api/auth/staff-password";
const token = "t".repeat(43);

test("personal staff can request recovery, revisit the login form, and keep the mailbox return destination", async ({ page }) => {
  const requests: unknown[] = [];
  await page.route("**" + endpoint + "/request", async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({status:202, json:{message:"Accepted"}});
  });
  await page.goto("/login?portal=broker");
  await expect(page.getByRole("button", {name:"Forgot password?"})).toHaveCount(0);
  await page.goto("/login?portal=staff&next=%2Fcrm%2Fmailboxes");
  await page.getByLabel("Email", {exact:true}).fill("dylan@example.test");
  await page.getByRole("button", {name:"Forgot password?"}).click();
  await expect(page.getByLabel("Email", {exact:true})).toHaveValue("dylan@example.test");
  await page.getByRole("button", {name:"Send reset link"}).click();
  await expect(page.getByRole("status").filter({hasText:"If a personal staff account exists"})).toContainText("Gmail");
  expect(requests).toEqual([{email:"dylan@example.test"}]);
  await page.getByRole("button", {name:"Back to staff sign-in"}).click();
  await expect(page.getByLabel("Password", {exact:true})).toBeVisible();
  await expect(page).toHaveURL(/next=%2Fcrm%2Fmailboxes$/);
});

test("a reset link strips its secret, checks confirmation, saves the password, and returns to sign-in", async ({ page }) => {
  const requests: unknown[] = [];
  const ga: string[] = [];
  await page.route("**/api/config/ga", async route => {ga.push(route.request().url()); await route.fulfill({json:{id:""}});});
  await page.route("**" + endpoint + "/reset", async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({status:200,json:{message:"Updated"}});
  });
  await page.goto("/login?portal=staff#staff-reset="+token);
  await expect(page.getByRole("heading",{name:"Choose a new password"})).toBeVisible();
  await expect(page).toHaveURL(/\/login\?portal=staff$/);
  const password="A new sample passphrase";
  await page.getByLabel("New password",{exact:true}).fill(password);
  await page.getByLabel("Confirm new password",{exact:true}).fill("mismatch");
  await page.getByRole("button",{name:"Save new password"}).click();
  await expect(page.getByRole("alert").filter({hasText:"must match"})).toBeVisible();
  expect(requests).toHaveLength(0);
  await page.getByLabel("Confirm new password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Save new password"}).click();
  await expect(page.getByText("Your staff password has been updated.",{exact:false})).toBeVisible();
  expect(requests).toEqual([{token,password}]);
  expect(ga).toHaveLength(0);
  await page.getByRole("button",{name:"Back to staff sign-in"}).click();
  await expect(page.getByLabel("Password",{exact:true})).toHaveValue("");
});

test("expired links lead to a fresh request, with translated labels", async ({page}) => {
  await page.route("**"+endpoint+"/reset", route=>route.fulfill({status:400,json:{message:"Invalid or expired"}}));
  await page.goto("/es/login?portal=staff#staff-reset="+token);
  await page.getByLabel("Nueva contraseña",{exact:true}).fill("Una contraseña de prueba");
  await page.getByLabel("Confirme la nueva contraseña",{exact:true}).fill("Una contraseña de prueba");
  await page.getByRole("button",{name:"Guardar nueva contraseña"}).click();
  await expect(page.getByRole("alert").filter({hasText:"ha caducado"})).toBeVisible();
  await page.getByRole("button",{name:"Solicitar un nuevo enlace"}).click();
  await expect(page.getByRole("button",{name:"Enviar enlace"})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:"Enviar enlace"})).toBeVisible();
});

test("staff can get their setup link through their own work Gmail before signing in", async ({page}) => {
  const requests: unknown[] = [];
  await page.route("**" + endpoint + "/request", async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({status:202, json:{message:"Accepted"}});
  });
  await page.goto("/login?portal=staff&recovery=1&next=%2Fcrm%2Fmailboxes");
  await page.getByLabel("Email", {exact:true}).fill("staff@example.test");
  await page.getByRole("button", {name:"Use my work Gmail to get a setup link"}).click();
  await expect(page).toHaveURL(/setup=gmail/);
  await expect(page.getByLabel("Email", {exact:true})).toHaveValue("staff@example.test");
  await page.reload();
  await expect(page.getByRole("heading", {name:"Set your portal password using Gmail"})).toBeVisible();
  await expect(page.getByRole("link", {name:"Create a Google app password"})).toHaveAttribute("href","https://myaccount.google.com/apppasswords");
  const field = page.getByLabel("Google app password", {exact:true});
  await expect(field).toHaveAttribute("type","password");
  await page.getByLabel("Email", {exact:true}).fill("staff@example.test");
  await field.fill("too short");
  await page.getByRole("button", {name:"Send reset link"}).click();
  await expect(page.getByRole("alert").filter({hasText:"16 characters"})).toBeVisible();
  expect(requests).toHaveLength(0);
  const sample = "abcd efgh ijkl mnop";
  await field.fill(sample);
  await page.getByRole("button", {name:"Send reset link"}).click();
  await expect(page.getByRole("status").filter({hasText:"If a personal staff account exists"})).toBeVisible();
  expect(requests).toEqual([{email:"staff@example.test",googleAppPassword:sample.replaceAll(" ","")}]);
  const stored = await page.evaluate(() => JSON.stringify([location.href, localStorage, sessionStorage]));
  expect(stored).not.toContain(sample.replaceAll(" ",""));
  await page.getByRole("button", {name:"Back to staff sign-in"}).click();
  await expect(page).toHaveURL(/next=%2Fcrm%2Fmailboxes$/);
});
