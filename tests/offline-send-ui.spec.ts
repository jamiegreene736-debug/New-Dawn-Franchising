import { expect, test, type Page } from "@playwright/test";

test.use({ timezoneId: "America/New_York" });

const owner = "dylan@example.test";
const accountId = "52e841b7-dce3-4309-8fcf-2ecb5ad4f65b";
const subject = "Follow-up on the tour";
const correspondent = "contact@example.test";

async function fixture(page: Page, extended=false, disconnect=true,formatted=false, background=false) {
  const state = {
    identity: owner,
    loseFirstReceipt: false,
    authCount: 0,
    nextPageRequested: false,
    calls: [] as {
      requestId: string;
      forAccount: string;
      accountEmail: string;
      to: string;
      subject: string;
      body: string;
      threadId?: string;
      replyId?: string;
    }[],
    accepted: new Set<string>(),
  };
  const message = {
    id: "message-1",
    threadId: "thread-1",
    subject,
    from: correspondent,
    to: disconnect ? owner : owner+", partner@example.test",
    cc: "",
    bcc: "",
    replyTo: "",
    date: new Date().toISOString(),
    body: "Can you send the availability?"+(disconnect?"":" See https://example.test/booking"),
    ...(formatted && {formattedBody:[{tag:"p",children:["Can you send the availability? See https://example.test/booking",{tag:"strong",children:["Meeting"]},{tag:"a",href:"https://example.test/invite",children:["Calendar invitation"]}]}]}),
    attachments: extended ? [{id:"file1",name:"contract.txt",size:8}] : [],
    unread: false,
  };
  const base = "/api/crm/mailboxes/" + accountId;
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/auth/me") {
      state.authCount++;
      return route.fulfill({ json: { role: "admin", email: state.identity } });
    }
    if (path === "/api/crm/chat/events") return route.fulfill({ status: 204 });
    if (path === "/api/crm/chat")
      return route.fulfill({ json: { me: state.identity, members: [], rooms: [] } });
    if (path === "/api/crm/sales-crm") return route.fulfill({json:{connections:[]}});
    if (path === "/api/crm/mail-preferences/instant-intro") return route.fulfill({json:{template:"Thank you, {first_name}."}});
    if (path === "/api/crm/mail-preferences") return route.fulfill({ json: [] });
    if (path === "/api/crm/mailboxes")
      return route.fulfill({
        json: {
          accounts:
            state.identity === owner
              ? [{ id: accountId, email: owner, provider: "google", transport: "imap" }]
              : [],
          configured: {},
        },
      });
    if (background && path === base + "/messages") {
      if (new URL(request.url()).searchParams.has("cursor")) {
        expect(request.headers()["x-offline-owner"]).toBe(owner);
        state.nextPageRequested = true;
        return route.fulfill({ json: { messages: [], next: null } });
      }
      return route.fulfill({ json: { messages: [{...message, body: "Short preview."}], next: "second-page" } });
    }
    if (background && path === base + "/read") throw Error("Background sync marked a message read");
    if (background && (path.includes("/threads/") || path.includes("/attachments/")))
      expect(request.headers()["x-offline-owner"]).toBe(owner);
    if(extended && path===base+"/messages")return route.fulfill({json:{messages:[message,{...message,id:"preview",threadId:"preview",subject:"Unopened preview",body:"Preview only."}],next:null}});
    if(path===base+"/attachments/message-1/file1") return route.fulfill({contentType:"application/octet-stream",body:"contract"});
    if (path === base + "/messages" || path === base + "/threads/thread-1")
      return route.fulfill({ json: { messages: [message], next: null } });
    if (path === base + "/folders") return route.fulfill({ json: { folders: [] } });
    if (path === base + "/offline-send") {
      expect(request.method()).toBe("POST");
      const data = request.postDataJSON();
      state.calls.push(data);
      state.accepted.add(data.requestId);
      if (state.loseFirstReceipt && state.calls.length === 1) return route.abort("connectionreset");
      return route.fulfill({
        status: 202,
        json: { id: data.requestId, state: "pending", sendAt: new Date().toISOString() },
      });
    }
    return route.fulfill({ json: { items: [], groups: [], rules: [], drafts: [] } });
  });
  await page.goto("/crm/mailboxes");
  if(extended){
    await page.getByLabel("Mailbox options", {exact:true}).click();
    const offlineAccess=page.getByRole("checkbox",{name:/Keep recent mail offline/});
    await offlineAccess.check();
    await expect(offlineAccess).toBeEnabled();
    await expect(offlineAccess).toBeChecked();
  }
  if (background) return state;
  await page.locator(".sm-row").filter({ hasText: subject }).click();
  await expect(page.locator(".sm-reader article")).toContainText(message.body);
  if(extended){
    await page.getByRole("button",{name:"Save offline",exact:true}).click();
    await expect(page.getByText("contract.txt is available offline in this tab.")).toBeVisible();
  }
  if(disconnect){
    await expect.poll(()=>page.evaluate(()=>{
      const saved=JSON.parse(sessionStorage.getItem("new-dawn:offline-mail:v1") || "null");
      return saved && saved.epoch===localStorage.getItem("new-dawn:staff-session-generation") && saved.threads.some((t:{mailbox?:{threadId:string}})=>t.mailbox?.threadId==="thread-1") ? saved.email : null;
    })).toBe(owner);
    await page.context().setOffline(true);
    await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
    await expect(page.locator(".of-account")).toContainText(owner);
  }
  return state;
}

test("opted-in sync saves unopened message bodies and attachments without marking messages read", async ({page}) => {
  const state = await fixture(page, true, true, false, true);
  await expect.poll(() => state.nextPageRequested).toBe(true);
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", {name:"Offline inbox"})).toBeVisible();
  const search = page.getByRole("searchbox", {name:"Search offline mail"});
  await search.fill("availability");
  await expect(page.getByRole("button", {name:new RegExp(subject)})).toBeVisible();
  await expect(page.getByText("Can you send the availability?", {exact:true})).toBeVisible();
  await expect(page.getByRole("link", {name:"contract.txt"})).toHaveAttribute("download","contract.txt");
  await search.fill("nonexistent");
  await expect(page.getByText("No matching offline conversations.")).toBeVisible();
});

test("a saved offline reply needs an explicit queue action and can be cancelled before reconnect", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("This reply can wait.");
  await page.getByRole("button", { name: "Queue reply" }).click();
  const queue = page.getByRole("region", { name: "Offline send queue" });
  await expect(queue).toContainText("This reply can wait.");
  await queue.getByRole("button", { name: "Cancel queued email" }).click();
  await expect(queue.getByText("This reply can wait.")).toHaveCount(0);
  const checks = state.authCount;
  await page.context().setOffline(false);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await expect.poll(() => state.authCount).toBeGreaterThan(checks);
  expect(state.calls).toHaveLength(0);
});

test("reconnect confirms the owner and retries a lost outbox receipt with the same request identity", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  const state = await fixture(page);
  const checks = state.authCount;
  await page.getByRole("button", { name: "Compose offline" }).click();
  await page.getByLabel("To", { exact: true }).fill(correspondent);
  await page.getByLabel("Subject", { exact: true }).fill("Availability");
  await page.getByLabel("Message", { exact: true }).fill("Here are the requested dates.");
  await page
    .getByRole("form", { name: "Compose offline email" })
    .getByLabel("Send later")
    .fill("2031-11-19T09:15");
  await page.getByRole("button", { name: "Queue email", exact: true }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText(
    "Here are the requested dates.",
  );
  expect(state.calls).toHaveLength(0);
  state.loseFirstReceipt = true;
  await page.context().setOffline(false);
  await expect.poll(() => state.calls.length).toBeGreaterThanOrEqual(1);
  // A focus event rechecks requests when the previous HTTP response never reached the tab.
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect.poll(() => state.calls.length, { timeout: 1200 }).toBeGreaterThanOrEqual(2);
  }).toPass({ timeout: 9000 });
  expect(state.authCount).toBeGreaterThan(checks);
  expect(state.accepted.size).toBe(1);
  expect(state.calls[0]).toMatchObject({
    forAccount: owner,
    accountEmail: owner,
    to: correspondent,
    subject: "Availability",
    sendAt: "2031-11-19T14:15:00.000Z",
    body: "Here are the requested dates.",
  });
  expect(state.calls[1]).toEqual(state.calls[0]);
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Offline send queue" }).getByText("Here are the requested dates."),
  ).toHaveCount(0);
});

test("an offline reply from the previous staff session cannot replay after a different staff member signs in", async ({
  page,
}) => {
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("This text belongs to the original sender.");
  await page.getByRole("button", { name: "Queue reply" }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText(
    "This text belongs to the original sender.",
  );
  state.identity = "chris@example.test";
  const checks = state.authCount;
  await page.context().setOffline(false);
  await expect.poll(() => state.authCount).toBeGreaterThan(checks);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByRole("heading", { name: "Offline inbox" })).toBeVisible();
  await expect(page.getByText(state.identity, { exact: false }).first()).toBeVisible();
  await expect(page.getByText("This text belongs to the original sender.")).toHaveCount(0);
  expect(state.calls).toHaveLength(0);
});

test("a scheduled reply whose delivery time passes offline requires review in Outbox", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  const state = await fixture(page);
  await page.getByLabel("Email draft").fill("Please confirm the meeting.");
  await page.locator(".of-panes").getByLabel("Send later").fill("2031-11-19T07:03");
  await page.getByRole("button", { name: "Queue reply" }).click();
  await expect(page.getByRole("region", { name: "Offline send queue" })).toContainText("Queued for");
  await page.clock.setFixedTime(new Date("2031-11-19T12:10:00Z"));
  await page.context().setOffline(false);
  await expect(page.getByRole("heading", { name: "Mailboxes", exact: true })).toBeVisible();
  await page.goto("/crm/outbox");
  const queue = page.getByRole("region", { name: "Offline send queue" });
  await expect(queue).toContainText("The scheduled time passed.");
  await queue.getByRole("button", { name: "Dismiss reviewed email" }).click();
  await expect(queue).toHaveCount(0);
  expect(state.calls).toHaveLength(0);
});

test("opted-in mailbox previews and downloaded files survive disconnect and clear together",async({page})=>{
  await fixture(page,true);
  await expect(page.getByRole("link",{name:"contract.txt"})).toHaveAttribute("download","contract.txt");
  const download=await page.getByRole("link",{name:"contract.txt"}).getAttribute("href");
  expect(await page.evaluate(async url=>(await fetch(url!)).text(),download)).toBe("contract");
  await page.getByRole("button",{name:/Unopened preview/}).click();
  await expect(page.getByText("Preview only.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Queue reply"})).toHaveCount(0);
  await page.getByRole("button",{name:"Clear offline data"}).click();
  await expect(page.getByText("Preview only.")).toHaveCount(0);
});
test("offline compose keeps recipient roles and attachment contents through replay",async({page})=>{
  const state=await fixture(page);
  await page.getByRole("button",{name:"Compose offline"}).click();
  const form=page.getByRole("form",{name:"Compose offline email"});
  await form.getByLabel("To",{exact:true}).fill("one@example.test, two@example.test");
  await form.getByLabel("Cc",{exact:true}).fill("copy@example.test");
  await form.getByLabel("Bcc",{exact:true}).fill("blind@example.test");
  await form.getByLabel("Subject").fill("Contract");
  await form.getByLabel("Message").fill("Attached.");
  await form.getByLabel(/Attachments/).setInputFiles({name:"contract.txt",mimeType:"text/plain",buffer:Buffer.from("contract")});
  await form.getByRole("button",{name:"Queue email"}).click();
  await expect(page.getByRole("region",{name:"Offline send queue"})).toContainText("contract.txt");
  await page.context().setOffline(false);
  await expect.poll(()=>state.calls.length).toBe(1);
  expect(state.calls[0]).toMatchObject({cc:"copy@example.test",bcc:"blind@example.test",attachments:[{name:"contract.txt",data:"Y29udHJhY3Q="}]});
});

test("reply quotes only the highlighted passage from the selected message",async({page})=>{
  await fixture(page,false,false);
  await page.locator("[data-mail-body]").evaluate(body=>{
    const range=document.createRange();range.setStart(body.firstChild!,0);range.setEnd(body.firstChild!,7);
    const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);
  });
  await page.getByRole("button",{name:"Reply to selected text"}).click();
  await expect(page.getByLabel("Message body")).toHaveValue("\n\n> Can you");
});
test("introduction replies review To and Bcc before creating the editable draft",async({page})=>{
  const state=await fixture(page,false,false);
  await page.getByLabel("Message actions",{exact:true}).click();
  await expect(page.getByRole("button",{name:"Open link · https://example.test/booking"})).toBeVisible();
  await expect(page.getByRole("button",{name:"Copy email body"})).toBeVisible();
  await page.getByRole("button",{name:"Reply to introduction"}).click();
  await expect(page.getByLabel("Move introducer to Bcc")).toHaveValue(correspondent);
  await expect(page.getByLabel("Message body")).toHaveCount(0);
  await page.getByRole("button",{name:"Create reply draft"}).click();
  await expect(page.getByLabel("To",{exact:true})).toHaveValue("partner@example.test");
  await expect(page.getByLabel("Bcc",{exact:true})).toHaveValue(correspondent);
  expect(state.calls).toHaveLength(0);
});

test("Instant Intro keyboard command prepares the reply and cycles introducers without losing edits",async({page})=>{
  await fixture(page,false,false);
  await page.keyboard.press("Control+Shift+i");
  const body = page.getByRole("textbox",{name:"Message body"});
  await expect(body).toHaveValue("Thank you, contact.\n\n");
  await expect(page.getByLabel("Bcc",{exact:true})).toHaveValue(correspondent);
  await body.fill("Thank you, contact.\n\nGreat to meet you!");
  await body.press("Control+Shift+i");
  await expect(body).toHaveValue("Thank you, partner.\n\nGreat to meet you!");
  await expect(page.getByLabel("To",{exact:true})).toHaveValue(correspondent);
  await expect(page.getByLabel("Bcc",{exact:true})).toHaveValue("partner@example.test");
});

test("availability inserts selected calendar openings into the draft in the recipient zone", async ({page})=>{
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  const state = await fixture(page,false,false);
  let checks = 0;
  const writes:string[] = [];
  page.on("request",req=>{if(req.method()==="POST" && !req.url().endsWith("/availability")) writes.push(req.url());});
  await page.route("**/api/crm/calendar/workspace/availability",async route=>{
    expect(route.request().postDataJSON().members).toEqual([]);
    checks++;
    await route.fulfill({json:{busy:[{start:"2031-11-19T14:00:00Z",end:"2031-11-19T15:00:00Z"}],unavailable:[]}});
  });
  await page.getByRole("button",{name:"Reply",exact:true}).click();
  const body=page.getByRole("textbox",{name:"Message body"});
  await body.fill("Here are the options.");
  await body.press("End");
  await page.getByRole("button",{name:"Share availability",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Share availability"});
  await dialog.getByLabel("Recipient time zone").fill("Europe/London");
  await expect(dialog.getByRole("button",{name:"Wed, Nov 19, 2031, 2:00 PM – 2:30 PM",exact:true})).toHaveCount(0);
  await dialog.getByRole("button",{name:"Wed, Nov 19, 2031, 3:00 PM – 3:30 PM",exact:true}).click();
  await dialog.getByRole("button",{name:"Insert availability"}).click();
  await expect(body).toHaveValue("Here are the options.\n\nAvailable times (Europe/London)\nWed, Nov 19, 2031, 3:00 PM – 3:30 PM");
  expect(checks).toBeGreaterThanOrEqual(2);
  expect(writes).toEqual([]);
  expect(state.calls).toHaveLength(0);
});

test("availability recheck leaves the draft intact if a selected opening becomes busy", async ({page})=>{
  await page.clock.setFixedTime(new Date("2031-11-19T12:00:00Z"));
  await fixture(page,false,false);
  let occupied = false;
  await page.route("**/api/crm/calendar/workspace/availability",route=>route.fulfill({json:{
    busy:occupied ? [{start:"2031-11-19T14:00:00Z",end:"2031-11-19T14:30:00Z"}] : [],unavailable:[],
  }}));
  await page.getByRole("button",{name:"Reply",exact:true}).click();
  const body=page.getByRole("textbox",{name:"Message body"});
  await body.fill("Original draft.");
  await page.getByRole("button",{name:"Share availability",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Share availability"});
  await dialog.getByLabel("Recipient time zone").fill("UTC");
  await dialog.getByRole("button",{name:"Wed, Nov 19, 2031, 2:00 PM – 2:30 PM",exact:true}).click();
  occupied = true;
  await dialog.getByRole("button",{name:"Insert availability"}).click();
  await expect(dialog.getByRole("status")).toContainText("Availability changed");
  await expect(dialog.getByRole("button",{name:"Insert availability"})).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(body).toHaveValue("Original draft.");
});

test("formatted email links and emphasis display without contacting linked websites",async({page})=>{
  const remote:string[]=[];
  page.on("request",req=>{if(new URL(req.url()).hostname==="example.test")remote.push(req.url());});
  await fixture(page,false,false,true);
  await expect(page.locator(".sm-formatted-body strong")).toHaveText("Meeting");
  await expect(page.getByRole("link",{name:"Calendar invitation"})).toHaveAttribute("href","https://example.test/invite");
  await page.getByRole("button",{name:"Show plain text"}).click();
  await expect(page.locator(".sm-reader .sm-body")).toContainText("Can you send the availability?");
  expect(remote).toEqual([]);
});

test("formatted replies resume online with their styles after disconnect and save to the ordinary provider draft path",async({page})=>{
  await fixture(page,false,false);
  await page.getByRole("button",{name:"Reply",exact:true}).click();
  const body=page.getByLabel("Message body");
  await body.fill("Review proposal");
  await body.evaluate((element:HTMLTextAreaElement)=>{element.focus();element.setSelectionRange(7,15);});
  await page.getByRole("button",{name:"Bold",exact:true}).click();
  await expect(page.getByText("Formatting preview",{exact:true})).toBeVisible();
  await page.context().setOffline(true);
  await expect(page.getByText("Formatting is saved in this tab. Reconnect to edit or send this formatted draft.")).toBeVisible();
  await expect(page.getByLabel("Email draft")).toHaveAttribute("readonly","");
  await page.context().setOffline(false);
  await page.getByRole("button",{name:"Resume local draft",exact:true}).click();
  await expect(page.getByLabel("Message body")).toHaveValue("Review proposal");
  const draftPath="/api/crm/mailboxes/"+accountId+"/drafts";
  await page.route("**"+draftPath,route=>route.fulfill({json:{id:"saved"}}));
  const captured=page.waitForRequest(r=>r.method()==="POST" && new URL(r.url()).pathname===draftPath);
  await page.getByRole("button",{name:"Save draft",exact:true}).click();
  expect((await captured).postDataJSON()).toMatchObject({body:"Review proposal",format:[{start:7,end:15,bold:true}]});
});
