import { expect, test } from "@playwright/test";
import { parseMailto } from "../client/src/lib/mailto-launch";

test("mailto accepts encoded plain text and literal plus addressing, rejects malformed recipients and header injection", () => {
  expect(parseMailto("mailto:ops+intro@example.test?cc=taylor%40example.test&bcc=one%40example.test&subject=A%20%26%20B&body=A%0D%0AB&from=forged@example.test&send=1"))
    .toEqual({ to:"ops+intro@example.test", cc:"taylor@example.test", bcc:"one@example.test", subject:"A & B", body:"A\nB" });
  for (const value of ["https://example.test", "mailto://host@example.test", "mailto:x%0d%0aBCC:a@example.test",
    "mailto:me@example.test?subject=x%0ABcc%3Aevil", "mailto:invalid", "mailto:foo%ZZ", "mailto:a@example.test?subject=1&subject=2"])
    expect(parseMailto(value)).toBeNull();
});

test("installed mail launches survive staff sign-in and open a private unsent draft", async ({ page, request }) => {
  const manifest = await (await request.get("/admin.webmanifest")).json();
  expect(manifest.id).toBe("/crm");
  expect(manifest.start_url).toBe("/crm/mailboxes");
  expect(manifest.shortcuts.map((s: {url:string})=>s.url)).toContain("/crm/mailboxes?compose=1");
  const protocol = manifest.protocol_handlers.find((handler: {protocol:string}) => handler.protocol === "mailto");
  const subject = "Private launch reference 728";
  const owner = "dylan@example.test";
  let signed = false;
  const posted: string[] = [];
  const leaked: string[] = [];
  page.on("request", req => {
    if (decodeURIComponent(req.url().split("#")[0]).includes(subject)) leaked.push(req.url());
  });
  await page.route("**/api/**", async route => {
    const req = route.request(), path = new URL(req.url()).pathname;
    if (path === "/api/auth/me")
      return route.fulfill({ status: signed ? 200 : 401, json: signed ? {role:"admin",email:owner} : {} });
    if (path === "/api/auth/login") {
      signed = true;
      return route.fulfill({json:{role:"admin",email:owner}});
    }
    if (req.method() !== "GET") posted.push(path);
    if (path === "/api/crm/mailboxes") return route.fulfill({json:{accounts:[
      {id:"00000000-0000-4000-8000-000000000001",email:"shared@example.test",provider:"google",shared:true},
      {id:"00000000-0000-4000-8000-000000000002",email:owner,provider:"google"}
    ],configured:{}}});
    if (path === "/api/crm/chat/events") return route.fulfill({status:204});
    if (path === "/api/crm/chat") return route.fulfill({json:{me:owner,rooms:[],members:[]}});
    if (path === "/api/crm/mail-preferences") return route.fulfill({json:[]});
    if (path === "/api/crm/mail-preferences/instant-intro") return route.fulfill({json:{template:"Thanks!"}});
    return route.fulfill({json:{messages:[],folders:[],items:[],drafts:[],rules:[],groups:[],connections:[]}});
  });
  const url = protocol.url.replace("%s",encodeURIComponent("mailto:alex+intro@example.test?subject="+encodeURIComponent(subject)+"&body=Please%20review"));
  await page.goto(url);
  await expect(page).toHaveURL(/\/login\?.*next=/);
  expect(decodeURIComponent(page.url())).not.toContain(subject);
  await page.getByTestId("input-login-email").fill(owner);
  await page.getByTestId("input-login-password").fill("fixture-test-password");
  await page.getByTestId("button-login").click();
  await expect(page.getByLabel("To",{exact:true})).toHaveValue("alex+intro@example.test");
  await expect(page.getByLabel("Subject",{exact:true})).toHaveValue(subject);
  await expect(page.getByLabel("Message body")).toHaveValue("Please review");
  await expect(page.getByRole("combobox",{name:"Select mailbox"})).toHaveValue("00000000-0000-4000-8000-000000000002");
  expect(new URL(page.url()).searchParams.has("launch")).toBe(false);
  expect(posted.filter(path=>path.includes("drafts") || path.endsWith("/send") || path.includes("/outbox"))).toEqual([]);
  expect(leaked).toEqual([]);
});
