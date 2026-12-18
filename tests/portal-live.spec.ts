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
  await form.getByLabel("Email", { exact: true }).fill(email);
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

test("completed tasks and their history survive merging duplicate contacts", async ({ page, request }) => {
  await page.context().addCookies((await request.storageState()).cookies);
  async function createContact() {
    const data = { firstName: "Contact", lastName: "Merge", email: randomUUID() + "@example.test" };
    const response = await request.post("/api/contacts", { data });
    expect(response.status()).toBe(201);
    return (await response.json()).id as string;
  }
  const keepId = await createContact();
  const deleteId = await createContact();
  const taskResponse = await request.post(`/api/contacts/${deleteId}/tasks`, { data: { title: "Follow up on referral" } });
  expect(taskResponse.status()).toBe(201);
  const task = await taskResponse.json();
  await page.goto("/crm/tasks");
  await page.getByTestId("button-complete-task-" + task.id).click();
  await expect(page.getByTestId("task-row-" + task.id)).toBeHidden();
  const oldHistory = await (await request.get(`/api/contacts/${deleteId}/activities`)).json();
  expect(oldHistory).toContainEqual(expect.objectContaining({ metadata: { note: "Task completed: Follow up on referral" } }));
  expect((await request.patch(`/api/tasks/${task.id}`, { data: { completed: true } })).ok()).toBe(true);
  expect(await (await request.get(`/api/contacts/${deleteId}/activities`)).json()).toEqual(oldHistory);
  const merge = () => request.post("/api/contacts/merge", { data: { keepId, deleteId } });
  expect((await merge()).status()).toBe(200);
  expect((await merge()).status()).toBe(409);
  const tasks = await (await request.get(`/api/contacts/${keepId}/tasks`)).json();
  expect(tasks).toEqual([expect.objectContaining({ id: task.id, completed: true, contactId: keepId })]);
  const history = await (await request.get(`/api/contacts/${keepId}/activities`)).json();
  for (const activity of oldHistory) {
    expect(history).toContainEqual({ ...activity, contactId: keepId });
  }
});

test("a saved segment opens the matching contacts and a pipeline card can move stages", async ({ page, request }) => {
  await page.context().addCookies((await request.storageState()).cookies);
  const source = "workflow-" + randomUUID();
  const data = { firstName: "Segment", lastName: "Member", source, country: "Canada", email: randomUUID() + "@example.test" };
  const contact = await (await request.post("/api/contacts", { data })).json();
  const filters = { source: [source], country: ["Canada"], status: ["new"], minScore: 0 };
  const segment = await (await request.post("/api/segments", { data: { name: "Workflow segment", filters } })).json();
  await page.goto("/crm/segments");
  const card = page.getByTestId("segment-" + segment.id);
  await expect(card).toContainText(/1 contacts?/);
  await card.getByText("View Contacts").click();
  const list = page.locator(".ndw-content tbody tr");
  await expect(list).toHaveCount(1);
  await expect(list.first()).toContainText("Segment Member");

  // Parallel portal tests may already have warmed the 15-second board cache.
  const readDeal = async () => {
    const response = await request.post("/api/crm/inbox/pipeline", { data: { contactId: contact.id } });
    return (await response.json()).rows[0];
  };
  await expect.poll(readDeal, { timeout: 20000 }).toMatchObject({ email: data.email, stage: "new" });
  await page.goto("/crm/pipeline");
  await page.getByRole("button", { name: /^All stages/ }).click();
  await page.getByLabel("Search pipeline").fill(data.email);
  const pipelineCard = page.getByRole("article").filter({ hasText: data.email });
  // Start on the avatar. The center of a short card is the native stage selector.
  const moved = page.waitForResponse(response =>
    response.url().endsWith("/api/crm/inbox/stage") && response.request().method() === "POST",
    { timeout: 10000 },
  );
  await pipelineCard.locator(".nd-identity > span").dragTo(page.getByRole("button", { name: /^Contacted / }));
  expect((await moved).ok()).toBe(true);
  await expect.poll(readDeal).toMatchObject({ stage: "contacted", manual: true });
});

test("Not Interested persists after reload and permits resuming automatic staging", async ({ page, request }) => {
  await page.context().addCookies((await request.storageState()).cookies);
  const email = randomUUID() + "@example.test";
  const contact = await (await request.post("/api/contacts", {
    data: { firstName: "Stage", lastName: "Override", personaType: "immigration_consultant", email, source: "workflow-" + randomUUID() },
  })).json();
  const readDeal = async () => {
    const response = await request.post("/api/crm/inbox/pipeline", { data: { contactId: contact.id } });
    return (await response.json()).rows[0];
  };
  await expect.poll(readDeal, { timeout: 20000 }).toMatchObject({ email, stage: "new" });
  const { key } = await readDeal();
  expect((await request.post("/api/crm/inbox/stage", { data: { key, stage: "interested" } })).ok()).toBe(true);
  await page.goto("/crm/pipeline");
  const corrected = "corrected-" + email;
  const card = page.getByRole("article").filter({ hasText: email });
  const stage = card.getByRole("combobox", { name: /^Pipeline stage for/ });
  await expect(stage).toHaveValue("interested");
  await stage.selectOption({ label: "Not Interested" });
  await expect.poll(readDeal).toMatchObject({ stage: "not_interested", manual: true });
  await expect(card).toHaveCount(0);
  await page.reload();
  await page.getByRole("button", { name: /^Not Interested / }).click();
  await expect(stage).toHaveValue("not_interested");
  await expect(card).toContainText("No contact recorded");
  await expect(card).toContainText("Immigration consultant");
  await expect(card.getByRole("button",{name:/^Edit details for/})).toHaveCount(0);
  await expect(card.getByRole("button",{name:/^Enrich contact for/})).toHaveText("Enrich");
  for (const [original, field, next] of [
    ["Stage Override", "Name", "Edited contact"],
    ["Immigration consultant", "Title", "Immigration attorney"],
    [email, "Email", corrected],
  ]) {
    const edit=card.getByRole("button", {name: original, exact:true});
    if(field==="Name") await edit.click();
    else await edit.dblclick();
    const input = page.getByRole("textbox",{name:field,exact:true});
    await expect(input).toHaveValue(original);
    await input.fill(next);
    await page.getByRole("heading",{name:"Pipeline",exact:true}).click();
    await expect(page.getByText(field==="Name"?"Name saved":field+" updated",{exact:true}).first()).toBeVisible();
    await expect(card.getByRole("button",{name:next,exact:true})).toBeVisible();
  }
  await expect.poll(readDeal).toMatchObject({ key, email:corrected, inboxEmail:email, role:"Immigration attorney",name:"Edited contact" });
  await page.reload();
  await page.getByRole("button", { name: /^Not Interested / }).click();
  await expect(card).toContainText("Immigration attorney");
  await expect(card).toContainText("Edited contact");
  await expect(card).toContainText(corrected);
  await expect(stage).toHaveValue("not_interested");
  await stage.selectOption("auto");
  await expect.poll(readDeal).toMatchObject({ stage: "new", manual: false });
  await expect(card).toHaveCount(0);
});

test("a newly registered broker can return to their portal", async ({ page }) => {
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  await page.goto("/login?portal=broker&mode=register");
  await page.getByTestId("input-reg-name").fill("Workflow Broker");
  await page.getByTestId("input-reg-email").fill(email);
  await page.getByTestId("input-reg-password").fill(password);
  await page.getByTestId("input-reg-confirm").fill(password);
  await page.getByTestId("button-register").click();
  await expect(page).toHaveURL(/\/brokers$/);
  await expect(page.getByTestId("broker-title")).toBeVisible();
  expect((await page.request.post("/api/brokers/logout")).ok()).toBe(true);
  await page.goto("/login?portal=broker");
  await page.getByTestId("input-login-email").fill(email);
  await page.getByTestId("input-login-password").fill(password);
  await page.getByTestId("button-login").click();
  await expect(page.getByTestId("broker-title")).toBeVisible();
  expect(await (await page.request.get("/api/brokers/me")).json()).toMatchObject({ email });
});

test("a new franchisee can sign into the academy and access the onboarding checklist", async ({ page, request }) => {
  const email = randomUUID() + "@example.test";
  const password = randomUUID();
  const created = await request.post("/api/franchisee/admin/franchisees", {
    data: { firstName: "Workflow", lastName: "Franchisee", email, password },
  });
  expect(created.status()).toBe(201);
  await page.goto("/login?portal=franchisee");
  await page.getByTestId("input-login-email").fill(email);
  await page.getByTestId("input-login-password").fill(password);
  await page.getByTestId("button-login").click();
  await expect(page).toHaveURL(/\/training(?:[/?#]|$)/);
  await expect(page.getByRole("heading").first()).toBeVisible();
  const checklist = await page.request.get("/api/franchisee/checklist");
  expect(checklist.ok()).toBe(true);
  expect((await checklist.json()).length).toBeGreaterThan(0);
});
