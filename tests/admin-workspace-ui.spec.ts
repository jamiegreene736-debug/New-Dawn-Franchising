import { expect, test, type Page } from "@playwright/test";
import type { TeamChatMessage, TeamChatWorkspace } from "../shared/team-chat";
import { reviewPipeline } from "../server/pipeline-review";
import { stageKeys, stages, type Deal, type Stage } from "../shared/lead-pipeline";
import type { Conversation, InboxFolder } from "../shared/lead-inbox";

const operator = { id: "staff-fixture", name: "Case Manager", email: "staff@example.test", role: "admin" };
const contact = {
  key: "email:avery@example.test", name: "Avery Ellis", email: "avery@example.test", phone: "",
  at: "2026-07-03T12:00:00Z", source: "Email", subject: "A franchise introduction", status: "needs_reply",
  leadType: "unassigned", preview: "Can we meet?", outgoing: false,
} as const;
const conversation: Conversation = {
  lead: contact, sender: operator.email, senderConfigured: true, campaigns: {}, warning: null, blocked: false,
  events: [{ ...contact, id: "mail:first", body: "Are you available for a call on Thursday?", sender: contact.email,
    thread: "thread-avery", campaign: "", messageId: "rfc822-fixture" }],
};

async function mockPortal(page: Page, authenticated = true) {
  const roomId = "189b117e-34ed-442c-ad46-b91270ec7328";
  const team: TeamChatWorkspace = {
    me: operator.id, members: [operator, { id: "colleague", name: "Casey" }],
    rooms: [{ id: roomId, kind: "channel", accessMode: "public", name: "general", description: "Team updates", unread: 0, lastMessageId: null }],
  };
  const messages: TeamChatMessage[] = [];
  let folder: InboxFolder = "inbox";
  await page.route("**/api/**", async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const threadMessage = path.match(/^\/api\/crm\/chat\/rooms\/([^/]+)\/messages\/(\d+)$/);
    if (threadMessage && request.method() === "GET") {
      const msg = messages.find(item => item.roomId === threadMessage[1] && item.id === Number(threadMessage[2]));
      return msg ? route.fulfill({ json: msg }) : route.fulfill({ status: 404, json: { message: "Message not found" } });
    }
    switch (path) {
      case "/api/auth/login":
        authenticated = true;
        return route.fulfill({ json: operator });
      case "/api/auth/me":
        return route.fulfill({ status: authenticated ? 200 : 401, json: authenticated ? operator : {} });
      case "/api/crm/mailboxes":
        return route.fulfill({json:{accounts:[],configured:{google:false,microsoft:false}}});
      case "/api/crm/chat/lead-discussion":
        return route.fulfill({json:{key:contact.key,owner:null,members:team.members,updates:[],before:null}});
      case "/api/crm/inbox-assistant/preferences":
        return route.fulfill({json:{autoLabels:false,autoReplies:false}});
      case "/api/crm/chat":
        return route.fulfill({ json: team });
      case `/api/crm/chat/rooms/${roomId}/messages`: {
        if (request.method() === "POST") {
          const { body, parentId = null } = request.postDataJSON();
          const message = { id: messages.length + 1, roomId, authorId: operator.id, authorName: operator.name,
            body, parentId, replyCount: 0, createdAt: new Date().toISOString() };
          messages.push(message);
          const parent = messages.find(m => m.id === parentId);
          if (parent) parent.replyCount++;
          team.rooms[0].lastMessageId = message.id;
          return route.fulfill({ status: 201, json: message });
        }
        const parent = new URL(request.url()).searchParams.get("parentId");
        return route.fulfill({ json: { messages: messages.filter(m => m.parentId === (parent ? Number(parent) : null)), hasMore: false } });
      }
      case "/api/crm/inbox/pipeline": {
        const { stage } = request.postDataJSON();
        const rows = stage && stage !== "interested" ? [] : [{
          ...contact, stage: "interested", manual: false, reason: "Instantly interest",
          automatic: "interested", firstAt: contact.at, company: "Example Inc", country: "Canada",
          role: "Immigration consultant",
          lastContact: {id:"mail:sent",at:"2026-07-05T12:45:00Z",channel:"Email",outgoing:true,preview:"Later staff email"},
          interestMessage: { id: "mail:first", source: "Email", receivedAt: contact.at, preview: "Are you available" },
        }];
        return route.fulfill({ json: { rows, total: rows.length, counts: { interested: 1 } } });
      }
      case "/api/crm/inbox/card":
        return route.fulfill({ json: { lead: contact, role: "Attorney", directoryOrigins: ["CRM"],
          campaigns: ["Introduction"], details: [{ investment: "$125,000" }],
          notes: [{ id: "team", at: contact.at, origin: "Team note", body: "Follow up Thursday" }] } });
      case "/api/crm/inbox/triage": {
        const change = request.postDataJSON();
        expect(change.key).toBe(contact.key);
        folder = change.folder;
        return route.fulfill({ json: { folder } });
      }
      case "/api/crm/inbox":
        return route.fulfill({ json: { leads: new URL(request.url()).searchParams.get("folder") === folder
          ? [{ ...contact, folder, latestInboundId: "mail:first", snoozedUntil: null }] : [],
          counts: { inbox: Number(folder === "inbox"), done: Number(folder === "done"), snoozed: Number(folder === "snoozed") }, more: false, next: null,
          status: { lastSync: null, warning: null, backfilling: false } } });
      case "/api/crm/inbox/conversation":
        return route.fulfill({ json: { ...conversation, lead: { ...conversation.lead, folder, latestInboundId: "mail:first" } } });
      case "/api/crm/inbox/contacts":
        return route.fulfill({ json: { contacts: [], total: 0, syncMessage: null } });
      case "/api/crm/inbox/sent-summary":
        return route.fulfill({ json: { sent: 0 } });
      case "/api/crm/inbox/sent":
        return route.fulfill({ json: { messages: [], next: null } });
      default:
        return route.fulfill({ json: [] });
    }
  });
}

test("staff login opens the interested pipeline and the keyboard opens workspace destinations", async ({ page }) => {
  await mockPortal(page, false);
  await page.goto("/login?portal=staff");
  await page.getByTestId("input-login-email").fill(operator.email);
  await page.getByTestId("input-login-password").fill("local-test-password");
  await page.getByTestId("button-login").click();
  await expect(page).toHaveURL(/\/crm\/pipeline$/);
  await expect(page.getByRole("button", { name: /^Interested / })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Control+k");
  const palette = page.getByRole("dialog", { name: "Command menu" });
  await expect(palette).toBeVisible();
  await palette.getByRole("combobox").fill("Team chat");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/crm\/team/);
  await expect(page.getByRole("textbox", { name: "Message #general" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/crm\/pipeline$/);

  await page.getByRole("link", { name: "Lead inbox", exact: true }).click();
  await expect(page.getByText(contact.name, {exact:true}).first()).toBeVisible();
});

test("a bookmarked inbox conversation and contact directory remain accessible", async ({ page }) => {
  await mockPortal(page);
  await page.goto(`/crm?contact=${encodeURIComponent(contact.key)}`);
  await expect(page.getByText(conversation.events[0].body, { exact: true })).toBeVisible();
  await page.goto("/crm?view=contacts&role=Attorney");
  await expect(page.getByRole("heading", { name: "Contacts", exact: true }).last()).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Role" })).toHaveValue("Attorney");
});

test("the mobile navigation opens team chat without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mockPortal(page);
  await page.goto("/crm");
  await page.getByRole("button", { name: "Open workspace navigation" }).click();
  await page.getByRole("link", { name: "Team chat", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Message #general" })).toBeVisible();
  await page.getByRole("button", { name: "Show conversations" }).click();
  await page.getByRole("button", { name: "Open #general" }).click();
  await expect(page.getByRole("textbox", { name: "Message #general" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});


test("a team message and a threaded reply are scoped to the conversation", async ({ page }) => {
  await mockPortal(page);
  await page.goto("/crm/team");
  const composer = page.getByRole("textbox", { name: "Message #general" });
  await composer.fill("Thursday meeting confirmed.");
  await page.getByRole("link", { name: "Lead inbox", exact: true }).click();
  await page.getByRole("link", { name: "Team chat", exact: true }).click();
  await expect(composer).toHaveValue("Thursday meeting confirmed.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText("Thursday meeting confirmed.", { exact: true })).toBeVisible();
  await expect(composer).toHaveValue("");
  const rootRequest = page.waitForResponse(res => res.request().method() === "GET" && /\/chat\/rooms\/[^/]+\/messages\/1$/.test(res.url()));
  await page.getByRole("button", { name: "Reply in thread" }).click();
  expect((await rootRequest).status()).toBe(200);
  await expect(page.getByRole("complementary", { name: "Thread" }).getByText("Thursday meeting confirmed.", { exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Reply to thread" }).fill("I'll prepare the notes.");
  await page.getByRole("button", { name: "Send reply" }).click();
  await expect(page.getByText("I'll prepare the notes.", { exact: true })).toBeVisible();
});


test("triage shortcuts move a lead to Done and the team can open its shared conversation", async ({ page }) => {
  await mockPortal(page);
  await page.goto(`/crm?contact=${encodeURIComponent(contact.key)}`);
  await expect(page.getByText(conversation.events[0].body, { exact: true })).toBeVisible();
  await page.keyboard.press("e");
  await expect(page.getByText("Marked done.", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: /^Done\b/ }).first().click();
  await page.getByRole("button", { name: `Open conversation with ${contact.name}` }).click();
  await expect(page.getByText(conversation.events[0].body, { exact: true })).toBeVisible();
  await page.keyboard.press("r");
  const draft = "Thursday works. What time suits you?";
  await page.getByRole("textbox", { name: "Email message" }).fill(draft);
  await page.getByRole("link", { name: "Discuss with team" }).click();
  await page.getByRole("button", { name: "Send message" }).click();
  const leadLink = page.getByRole("link", { name: "Open lead" });
  await expect(leadLink).toHaveAttribute("href", `/crm?lead=${encodeURIComponent(contact.key)}`);
  await leadLink.click();
  await expect(page.getByText(conversation.events[0].body, { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email message" })).toHaveValue(draft);
});

test("signed-out staff return to their bookmarked conversation after login", async ({ page }) => {
  await mockPortal(page, false);
  const destination = `/crm?contact=${encodeURIComponent(contact.key)}`;
  await page.goto(destination);
  await expect(page.getByTestId("input-login-email")).toBeVisible();
  expect(new URL(page.url()).searchParams.get("next")).toBe(destination);
  await page.getByTestId("input-login-email").fill(operator.email);
  await page.getByTestId("input-login-password").fill("local-test-password");
  await page.getByTestId("button-login").click();
  await expect(page.getByText(conversation.events[0].body, { exact: true })).toBeVisible();
  expect(new URL(page.url()).searchParams.get("contact")).toBe(contact.key);
});

test("AI search opens a real lead and generated replies remain editable drafts", async ({ page }) => {
  await mockPortal(page);
  const emailWrites: string[] = [];
  page.on("request", req => {
    if (req.method() === "POST" && /\/inbox\/(?:send|outbox)/.test(req.url())) emailWrites.push(req.url());
  });
  await page.route("**/api/crm/inbox-assistant/**", route => {
    const action = new URL(route.request().url()).pathname.split("/").pop();
    if (action === "sources") return route.fulfill({json:{team:true,publicWeb:false}});
    if (action === "preferences") return route.fulfill({json:{autoLabels:false,autoReplies:false}});
    if (action === "search") {
      expect(route.request().postDataJSON()).toMatchObject({query:"Who asked for a call?",answer:{calendar:false,attachments:false,team:false,publicQuery:""}});
      return route.fulfill({ json: {
        hits:[{id:contact.key,name:contact.name,subject:contact.subject,preview:contact.preview,date:contact.at}],
        answer:{claims:[{text:"Avery asked about a Thursday call.",sources:[{kind:"Mail",title:contact.subject,threadId:contact.key,quote:conversation.events[0].body}]}],notices:[]},
      }});
    }
    if (action === "brief") return route.fulfill({ json: {summary:"Avery wants to schedule a call.", category:"Scheduling",
      evidence:[{quote:"Thursday",subject:contact.subject,date:contact.at}],replies:["Would Thursday afternoon work?"]} });
    return route.fulfill({json:{text:"What time on Thursday suits you?"}});
  });
  await page.goto("/crm?view=inbox");
  await page.getByRole("button", {name:"AI search and organization"}).click();
  const search = page.getByRole("dialog", {name:"Ask your inbox"});
  await search.getByRole("textbox", {name:"Ask a question about your inbox"}).fill("Who asked for a call?");
  await search.getByRole("button", {name:"Ask inbox",exact:true}).click();
  await expect(search.getByText("Avery asked about a Thursday call.")).toBeVisible();
  await search.getByText("Sources (1)",{exact:true}).click();
  await expect(search.getByText(conversation.events[0].body,{exact:true})).toBeVisible();
  await search.getByRole("button",{name:"Mail · "+contact.subject,exact:true}).click();
  await expect(page.getByText(conversation.events[0].body,{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"AI assistant",exact:true}).click();
  const helper = page.getByRole("dialog", {name:"Conversation assistant"});
  await expect(helper.getByText("Avery wants to schedule a call.")).toBeVisible();
  await helper.getByRole("button",{name:"Would Thursday afternoon work?"}).click();
  const editor = page.getByRole("textbox",{name:"Email message"});
  await expect(editor).toHaveValue("Would Thursday afternoon work?");
  await editor.fill("What time works?");
  await page.getByRole("button",{name:"AI assistant",exact:true}).click();
  await helper.getByRole("button",{name:"Write a draft"}).click();
  await helper.getByRole("combobox",{name:"Draft type"}).selectOption("rewrite");
  await helper.getByRole("button",{name:"Generate draft"}).click();
  await helper.getByRole("button",{name:"Replace current draft"}).click();
  await expect(editor).toHaveValue("What time on Thursday suits you?");
  expect(emailWrites).toEqual([]);
});

test("automatic AI settings persist per inbox and only run after opt-in", async ({page}) => {
  await mockPortal(page);
  const preferences = {autoLabels:false,autoReplies:false};
  let briefs=0,labels=0;
  await page.route("**/api/crm/inbox-assistant/**",route=>{
    const req=route.request(),path=new URL(req.url()).pathname;
    if (path.endsWith("/preferences")) {
      if(req.method()==="POST"){const {setting,enabled}=req.postDataJSON(); preferences[setting as keyof typeof preferences]=enabled;}
      return route.fulfill({json:preferences});
    }
    if(path.endsWith("/brief")){briefs++;return route.fulfill({json:{summary:"Thursday meeting",category:"Scheduling",evidence:[],replies:["When are you available?"]}});}
    if(path.endsWith("/organize")){labels++;return route.fulfill({json:{hits:[]}});}
    return route.fulfill({json:{}});
  });
  await page.goto(`/crm?contact=${encodeURIComponent(contact.key)}`);
  await expect(page.getByText(conversation.events[0].body, {exact:true})).toBeVisible();
  expect(briefs).toBe(0);expect(labels).toBe(0);
  await page.getByRole("button",{name:"AI search and organization"}).click();
  await page.getByRole("checkbox",{name:"Label new conversations"}).click();
  await expect(page.getByRole("checkbox",{name:"Label new conversations"})).toBeChecked();
  await page.getByRole("checkbox",{name:"Suggest replies when I open mail"}).click();
  await expect(page.getByRole("checkbox",{name:"Suggest replies when I open mail"})).toBeChecked();
  await expect.poll(()=>briefs).toBeGreaterThan(0);await expect.poll(()=>labels).toBeGreaterThan(0);
  await page.keyboard.press("Escape");
  await page.reload();
  await page.getByText(/Suggested replies ·/).click();
  await page.getByRole("button",{name:"When are you available?"}).click();
  await expect(page.getByRole("textbox",{name:"Email message"})).toHaveValue("When are you available?");
  await page.getByRole("button",{name:"AI search and organization"}).click();
  await page.getByRole("checkbox",{name:"Suggest replies when I open mail"}).click();
  await expect.poll(()=>preferences.autoReplies).toBe(false);
});

test("lead inbox shows each email once and lets staff expand quoted history", async ({ page }) => {
  await mockPortal(page);
  const original = conversation.events[0];
  const reply = {
    ...original, id: "inst:reply", source: "Cold email", outgoing: true, sender: operator.email,
    body: "Thursday works.\n\r\rOn Wednesday, Dec 9, Avery <avery@example.test>\nwrote:\n\n> " + original.body,
  };
  await page.route("**/api/crm/inbox/conversation?**", route =>
    route.fulfill({ json: { ...conversation, events: [original, reply] } }));
  await page.goto(`/crm?lead=${encodeURIComponent(contact.key)}`);
  const cards = page.locator(".li-history article");
  await expect(cards).toHaveCount(2);
  await expect(cards.first().getByText("Newest", {exact:true})).toBeVisible();
  await expect(cards.first().getByText("Thursday works.", {exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Oldest first",exact:true}).click();
  await expect(cards.first().getByText("Oldest", {exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:"Oldest first",exact:true})).toHaveAttribute("aria-pressed","true");
  await expect(cards.first().getByText(original.body, { exact: true })).toBeVisible();
  await expect(cards.last().getByText("Thursday works.", { exact: true })).toBeVisible();
  const quote = cards.last().getByText(original.body, { exact: false });
  await expect(quote).toBeHidden();
  await cards.last().getByText("Quoted history", { exact: true }).click();
  await expect(quote).toBeVisible();
});

test("work Gmail can be connected and chosen on an Instantly reply without losing the draft", async ({ page }) => {
  await mockPortal(page);
  const email = "staff@newdawnfranchising.com";
  const source = { ...conversation.events[0], id: "inst:original", sender: "campaign@example.test" };
  let connected = false;
  let queued: any;
  await page.route("**/api/auth/me", route => route.fulfill({json:{ ...operator, email }}));
  await page.route("**/api/crm/inbox/conversation?**", route => route.fulfill({json:{
    ...conversation, events:[source], sender:"franchising@newdawnfranchising.com", senderConfigured:false,
  }}));
  await page.route("**/api/crm/mailboxes", route => route.fulfill({json:{
    accounts:connected ? [{email,provider:"google",id:"fixture"}] : [], configured:{google:true},
  }}));
  await page.route("**/api/crm/inbox/outbox", route => {
    if (route.request().method() !== "POST") return route.fallback();
    queued = route.request().postDataJSON();
    return route.fulfill({status:202,json:{id:queued.requestId,sendAt:new Date(Date.now()+10000).toISOString()}});
  });
  await page.goto(`/crm?contact=${encodeURIComponent(contact.key)}`);
  await page.getByRole("button", {name:"Reply to this email"}).click();
  const from = page.getByRole("combobox",{name:"From",exact:true});
  await from.selectOption(email);
  const body = page.getByRole("textbox",{name:"Email message"});
  await body.fill("Thursday works for me.");
  const send = page.getByRole("button",{name:"Send email",exact:true});
  await expect(send).toBeDisabled();
  await expect(page.getByRole("link",{name:"Connect with Google"})).toHaveAttribute("href","/crm/mailboxes?manage=1");
  connected = true;
  await page.getByRole("button",{name:"Check again"}).click();
  await expect(send).toBeEnabled();
  await expect(body).toHaveValue("Thursday works for me.");
  await send.click();
  await expect.poll(() => queued?.workSender).toBe(email);
  expect(queued.parent).toBe(source.id);
  expect(queued.to).toEqual([contact.email]);
});

test("lead lookup is explicit from an incoming sender and keeps the saved phone", async ({page}) => {
  await mockPortal(page);
  let lookups = 0;
  await page.route("**/api/crm/inbox/card?**",route => route.fulfill({json:{
    lead:{...contact,phone:"+14155550111"}, details:[], campaigns:[], notes:[], firstSeen:contact.at, role:"Broker",
  }}));
  await page.route("**/api/crm/inbox/find-phone",route => {
    lookups++;
    expect(route.request().postDataJSON()).toEqual({key:contact.key});
    return route.fulfill({json:{checkedAt:contact.at, candidates:[{number:"+14155550109",kind:"Mobile",sources:["Apollo","Whitepages"]}],
      checks:[{source:"Apollo",status:"Number found"},{source:"Whitepages",status:"Number found"}]}});
  });
  await page.goto(`/crm?lead=${encodeURIComponent(contact.key)}`);
  await page.locator(".li-message-person").click();
  const card = page.getByRole("dialog",{name:contact.name});
  await expect(card.getByText("+14155550111")).toBeVisible();
  expect(lookups).toBe(0);
  await card.getByRole("button",{name:"Find cell phone"}).click();
  await expect(card.getByText("Apollo · Whitepages")).toBeVisible();
  await expect(card.getByText("+14155550111")).toBeVisible();
  expect(lookups).toBe(1);
});

test("lead card drafts Dylan’s introduction and keeps edits until an explicit send", async ({page}) => {
  await mockPortal(page);
  let queued: any;
  const lead = { ...contact, leadType:"broker", source:"Other" };
  await page.route("**/api/crm/inbox/conversation?**", route => route.fulfill({json:{
    ...conversation, lead, events:[], sender:"franchising@newdawnfranchising.com",
  }}));
  await page.route("**/api/crm/inbox/card?**", route => route.fulfill({json:{
    lead, details:[], campaigns:[], notes:[], firstSeen:contact.at, role:"Broker",
  }}));
  await page.route("**/api/crm/inbox/outbox", route => {
    if (route.request().method() !== "POST") return route.fallback();
    queued = route.request().postDataJSON();
    return route.fulfill({status:202,json:{id:queued.requestId,sendAt:new Date(Date.now()+10000).toISOString()}});
  });
  await page.goto(`/crm?lead=${encodeURIComponent(contact.key)}`);
  const open = async () => {
    await page.locator(".li-person-link").first().click();
    await page.getByRole("button",{name:"Draft Dylan’s introduction"}).click();
  };
  await open();
  const body = page.getByRole("textbox",{name:"Email message"});
  await expect(body).toHaveValue(/^Hi Avery,\n\nI’m Dylan with New Dawn Franchising/);
  await expect(body).toHaveValue(/I won’t reach out again/);
  await expect(page.getByLabel(/^Template/)).toHaveValue("Dylan’s introduction");
  await body.fill((await body.inputValue()).replace("Tuesday","Wednesday"));
  page.once("dialog", dialog => dialog.dismiss());
  await open();
  await expect(body).toHaveValue(/Wednesday afternoon/);
  expect(queued).toBeUndefined();
  await page.getByRole("button",{name:"Send email",exact:true}).click();
  await expect.poll(() => queued?.to).toEqual([contact.email]);
  expect(queued).toMatchObject({mode:"new",parent:null,subject:"A quick hello from New Dawn",hasTemplateSignature:true,cc:[],bcc:[]});
  expect(queued.workSender).toBeUndefined();
  expect(queued.text).toContain("Wednesday afternoon");
  expect(queued.text).toContain("may qualify for an E-2 visa");
  expect(queued.text).toContain("We manage day-to-day operations");
  expect(queued.text).not.toMatch(/commission|compensation|referral fee/i);
});

test("an opted-out lead has no introduction or send action", async ({page}) => {
  await mockPortal(page);
  const lead = { ...contact, status:"opt_out" };
  await page.route("**/api/crm/inbox/conversation?**", route => route.fulfill({json:{
    ...conversation, lead, blocked:true,
  }}));
  await page.route("**/api/crm/inbox/card?**", route => route.fulfill({json:{
    lead, details:[], campaigns:[], notes:[], firstSeen:contact.at, role:"Broker",
  }}));
  await page.goto(`/crm?lead=${encodeURIComponent(contact.key)}`);
  await expect(page.getByText("This lead is on the do-not-contact list.")).toBeVisible();
  await page.locator(".li-person-link").first().click();
  const card = page.getByRole("dialog",{name:contact.name});
  await expect(card.getByText("Opted out")).toBeVisible();
  await expect(card.getByRole("button",{name:/Draft Dylan|Email lead/})).toHaveCount(0);
});

test("phone-only leads reply inline via QUO and clear to Done without needing email", async ({ page }) => {
  await mockPortal(page);
  const phone = "+15185550100", line = "+14075550199";
  const lead = { ...contact, key:"tel:5185550100", name:"", email:"", phone, source:"Text", subject:"Text message",
    latestInboundId:"sms:in", preview:"Please text me back." };
  let folder = "inbox";
  const sent: any[] = [];
  await page.route(/\/api\/crm\/inbox\?/, route => {
    const query = new URL(route.request().url()).searchParams;
    const show = query.get("folder") === folder;
    return route.fulfill({ json:{ leads:show ? [{...lead,folder}] : [], counts:{inbox:Number(folder==="inbox"),done:Number(folder==="done"),snoozed:0},
      recent:{history:1,total:1,unanswered:1,interested:0,preview:[]}, more:false,next:null } });
  });
  await page.route("**/api/crm/inbox/conversation?**", route => route.fulfill({json:{
    ...conversation, lead:{...lead,folder}, events:[{...lead,id:"sms:in",body:lead.preview},
      ...sent.map(s => ({...lead,id:"sms:out",outgoing:true,body:s.body,sender:line}))],
  }}));
  await page.route("**/api/crm/texts/thread?**", route => {
    expect(new URL(route.request().url()).searchParams.get("phone")).toBe(phone);
    return route.fulfill({json:{line,blocked:null,warning:null,messages:[],cursor:null}});
  });
  await page.route("**/api/crm/texts/send", route => {
    sent.push(route.request().postDataJSON());
    return route.fulfill({json:{sent:true,id:"out"}});
  });
  await page.route("**/api/crm/inbox/triage", route => {
    expect(route.request().postDataJSON()).toMatchObject({key:lead.key,folder:"done",latestInboundId:"sms:in"});
    folder="done";
    return route.fulfill({json:{folder}});
  });
  await page.goto("/crm?view=inbox");
  await page.getByRole("button",{name:"Open text thread for "+phone}).click();
  await expect(page.getByText("Add an email to contact this lead")).toHaveCount(0);
  await expect(page.getByText("Text back via QUO from "+line+" to "+phone)).toBeVisible();
  const input = page.getByRole("textbox",{name:"Text message"});
  await input.fill("Tuesday at 10 works.");
  expect(sent).toHaveLength(0);
  await page.getByRole("button",{name:"Send text",exact:true}).click();
  await expect(page.getByText("Tuesday at 10 works.",{exact:true})).toBeVisible();
  await expect(input).toHaveValue("");
  expect(sent).toEqual([{phone,body:"Tuesday at 10 works.",id:expect.any(String)}]);
  await page.getByRole("button",{name:"Clear",exact:true}).click();
  await expect(page.getByText("Marked done.")).toBeVisible();
  await expect(page.getByRole("button",{name:"Open text thread for "+phone})).toHaveCount(0);
  await page.getByRole("button",{name:/^Done\b/}).click();
  await page.getByRole("button",{name:"Open text thread for "+phone}).click();
  await expect(page.getByRole("button",{name:"Move to inbox"})).toBeVisible();
  expect(sent).toHaveLength(1);
});

test("eight-month inbound contacts filter by interest and period without duplicate previews", async ({page}) => {
  await mockPortal(page);
  await page.setViewportSize({width:390,height:844});
  const pages:string[] = [];
  await page.route(/\/api\/crm\/inbox\?/, route => {
    const query = new URL(route.request().url()).searchParams;
    const view = query.get("recent");
    pages.push(view+" "+query.get("period"));
    const row = {...contact, folder:"inbox", latestInboundId:"mail:first", needsReply:false,
      receivedAt:contact.at, inboundCount:4, interest:"Requested details"};
    return route.fulfill({json:{leads:view==="unanswered"?[]:[row],more:false,next:null,
      counts:{inbox:1,snoozed:0,done:1},recent:{history:2,total:1,interested:1,unanswered:0,preview:[row]}}});
  });
  await page.goto("/crm?view=inbox");
  const period = page.getByLabel("Message history period");
  await expect(period).toHaveValue("8 months");
  await expect(page.getByText(contact.name,{exact:true})).toHaveCount(1);
  await page.getByRole("button",{name:/All senders/}).click();
  await expect(page.getByText("4 received")).toBeVisible();
  await page.getByRole("button",{name:/Interested 1/}).click();
  await expect(page.getByText("Requested details")).toBeVisible();
  await period.selectOption("90 days");
  await expect.poll(() => pages).toContain("interested 90 days");
  await page.getByRole("button",{name:/Needs reply 0/}).click();
  await expect(page.getByText("No recent messages need a reply.")).toBeVisible();
  await page.getByRole("button",{name:"Back to full inbox"}).click();
  await expect(page.getByText(contact.name,{exact:true})).toBeVisible();
  expect(pages).toContain("history 8 months");
  expect(pages).toContain("interested 8 months");
  expect(await page.evaluate(() => document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
});

test("mixed contact defaults to the actual text sender and respects QUO blocks", async ({page}) => {
  await mockPortal(page);
  const phone = "+15185550101";
  const checked: string[] = [];
  await page.route("**/api/crm/inbox/conversation?**", route => route.fulfill({json:{
    ...conversation, lead:{...contact,phone:"+14075550122"},
    events:[...conversation.events,{...contact,phone,source:"Text",id:"sms:in",at:"2026-07-04T12:00:00Z",body:"Stop"}],
  }}));
  await page.route("**/api/crm/texts/thread?**", route => {
    checked.push(new URL(route.request().url()).searchParams.get("phone")!);
    return route.fulfill({json:{line:"+14075550199",blocked:"Recipient opted out of texts.",warning:null,messages:[],cursor:null}});
  });
  await page.goto("/crm?view=inbox");
  await page.getByRole("button",{name:"Open conversation with "+contact.name}).click();
  const channels = page.getByRole("group",{name:"Reply channel"});
  const sms = channels.getByRole("button",{name:"Text via QUO"});
  await expect(sms).toHaveAttribute("aria-pressed","true");
  await expect(page.getByText("Recipient opted out of texts.")).toBeVisible();
  expect(checked).toEqual([phone]);
  await expect(page.getByRole("button",{name:"Send text",exact:true})).toHaveCount(0);
  await channels.getByRole("button",{name:"Email",exact:true}).click();
  await expect(sms).toHaveAttribute("aria-pressed","false");
  await sms.click();
  await expect(page.getByText("Recipient opted out of texts.")).toBeVisible();
});

for (const width of [390, 1366]) {
  test(`pipeline shows the inbound evidence and a scrollable lead at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 760 });
    await mockPortal(page);
    await page.route("**/api/crm/inbox/conversation?*", route => route.fulfill({ json: {
      ...conversation,
      events: [...conversation.events, {
        ...conversation.events[0], id: "mail:sent", outgoing: true,
        body: "Later staff email " + "Long message. ".repeat(400),
      }],
    } }));
    await page.goto("/crm");
    await expect(page).toHaveURL(/\/crm\/pipeline$/);
    await expect(page.getByRole("heading", { name: "Interested · 1" })).toBeVisible();
    await expect(page.locator("blockquote")).toHaveText("Are you available");
    await page.route("**/api/crm/inbox/contact-activity?*", async route => {
      const params = new URL(route.request().url()).searchParams;
      expect(params.get("key")).toBe(contact.key);
      expect(params.get("direction")).toBe("inbound");
      expect(params.get("id")).toBe("mail:first");
      await route.fulfill({json:conversation.events[0]});
    });
    await page.getByText("Why Interested?", {exact:true}).click();
    const why = page.getByRole("dialog", {name:"Why Interested?",exact:true});
    await expect(why).toContainText(conversation.events[0].body);
    await expect(why).not.toContainText("Later staff email");
    await why.getByRole("button",{name:"Close"}).click();
    await expect(why).toBeHidden();
    await expect(page.getByRole("article")).toContainText("Immigration consultant");
    await expect(page.getByRole("article")).not.toContainText("Later staff email");
    await expect(page.getByRole("article").locator(".nd-message")).toHaveCount(1);
    await expect(page.locator(".nd-last")).toContainText("We reached out · Email");
    await expect(page.locator(".nd-last time")).toHaveAttribute("datetime","2026-07-05T12:45:00Z");
    await page.getByRole("button", { name: /^All stages/ }).click();
    await page.getByLabel("Search pipeline").fill("Avery");
    const open = page.getByRole("button", {name: /Open lead/});
    await open.click();
    const dialog = page.getByRole("dialog", { name: contact.name });
    await expect(dialog.locator("blockquote")).toHaveText(conversation.events[0].body);
    await dialog.getByRole("button",{name:/^Why Interested/}).click();
    await expect(why).toContainText(conversation.events[0].body);
    await page.keyboard.press("Escape");
    await expect(why).toBeHidden();
    await expect(dialog).toContainText("Follow up Thursday");
    await expect(dialog).toContainText("$125,000");
    await expect(dialog).toContainText("Later staff email");
    const scroll = dialog.getByRole("region");
    expect(await scroll.evaluate(el => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop > 0 && el.scrollWidth <= el.clientWidth;
    })).toBe(true);
    await expect(dialog.getByRole("link", { name: "Open full page" })).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();
    await expect(page.getByLabel("Search pipeline")).toHaveValue("Avery");
    await expect(page.getByRole("button", {name: /^All stages/})).toHaveAttribute("aria-pressed","true");
    await open.click();
    await dialog.getByRole("link", { name: "Open full page" }).click();
    await expect(page).toHaveURL("/crm/pipeline/lead?" + new URLSearchParams({lead:contact.key}));
    await expect(page.getByRole("heading",{name:contact.name})).toBeVisible();
    await expect(page.getByRole("main")).toContainText("Follow up Thursday");
    await expect(page.getByRole("main")).toContainText("Later staff email");
    await expect(page.getByRole("link",{name:"Open in inbox"})).toHaveAttribute("href","/crm?" + new URLSearchParams({view:"inbox",lead:contact.key}));
    expect(await page.locator(".ndw-content").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  });
}

test("a non-interested stage has an inbound preview and enrichment requires a deliberate search", async ({page})=>{
  await mockPortal(page);
  let count=0;
  await page.route("**/api/crm/inbox/pipeline",route=>route.fulfill({json:{
    total:1,counts:{responded:1},rows:[{...contact,stage:"responded",automatic:"responded",manual:false,
    firstAt:contact.at,reason:"Inbound response",lastContact:{id:"text:1",at:contact.at,channel:"Text",outgoing:false,preview:"Which day works?"}}]
  }}));
  await page.route("**/api/crm/inbox/find-phone",route=>{
    count++;
    expect(route.request().postDataJSON()).toEqual({key:contact.key});
    return route.fulfill({json:{checkedAt:contact.at,candidates:[{number:"+12025550112",kind:"Mobile",sources:["Example"]}],checks:[]}});
  });
  await page.goto("/crm/pipeline");
  await page.getByRole("button",{name:/^Responded /}).click();
  await expect(page.getByRole("article")).toContainText("Which day works?");
  await expect(page.locator(".nd-last")).toContainText("They contacted us · Text");
  await page.getByRole("button",{name:"Enrich contact for Avery Ellis"}).click();
  const dialog=page.getByRole("dialog",{name:"Enrich contact"});
  await expect(dialog.getByRole("button",{name:"Find phone number"})).toBeEnabled();
  expect(count).toBe(0);
  await dialog.getByRole("button",{name:"Find phone number"}).click();
  await expect(dialog).toContainText("+12025550112");
  expect(count).toBe(1);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("article")).not.toContainText("+12025550112");
});

test("pipeline keeps failed edits visible, cancels on Escape and confirms only a successful save", async ({page})=>{
  await mockPortal(page);
  let calls=0;
  await page.route("**/api/crm/inbox/pipeline-label",async route=>{
    calls++;
    expect(route.request().postDataJSON()).toEqual({key:contact.key,email:"edited@example.test"});
    await route.fulfill({status:503,json:{message:"Offline"}});
  });
  await page.goto("/crm/pipeline");
  const tile=page.getByRole("article");
  const outside=page.getByRole("heading",{name:"Pipeline",exact:true});
  await tile.getByRole("button",{name:contact.email,exact:true}).dblclick();
  const email=tile.getByRole("textbox",{name:"Email",exact:true});
  await email.fill("bad");
  await outside.click();
  await expect(tile.getByRole("alert")).toContainText("valid email");
  expect(calls).toBe(0);
  await email.fill("edited@example.test");
  await outside.click();
  await expect(tile.getByRole("alert")).toContainText("Not saved");
  await expect(email).toHaveValue("edited@example.test");
  await expect(page.getByText("Saved",{exact:true})).toHaveCount(0);
  await email.press("Escape");
  await expect(tile.getByRole("button",{name:contact.email,exact:true})).toBeFocused();
  await tile.getByRole("button",{name:contact.name,exact:true}).press("F2");
  const name=tile.getByRole("textbox",{name:"Name",exact:true});
  await expect(name).toBeFocused();
  await name.fill("Temporary");
  await name.press("Escape");
  await expect(tile.getByRole("button",{name:contact.name,exact:true})).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(calls).toBe(1);
});

for (const width of [390, 1366]) {
  test(`each stage shows only its own explanation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mockPortal(page);
    const reasons: Record<Stage, string> = {
      new: "Awaiting first contact", contacted: "Outreach recorded", responded: "Inbound response",
      interested: "Requested details", not_interested: "Requested a call",
      call_scheduled: "Calendar booking", fdd_sent: "Disclosure issued", fdd_signed: "Signed FDD receipt",
      agreement_sent: "Agreement issued", agreement_signed: "Signed franchise agreement",
      wire_received: "Payment recorded in CRM", active_partner: "Active in CRM", closed: "Lead declined",
    };
    const inbound = {id:"mail:first",source:"Email",receivedAt:contact.at,preview:"Their actual response"};
    const rows: Deal[] = stageKeys.map(stage => ({
      ...contact, key:"web:"+stage, name:"Lead "+stage, company:"", country:"", firstAt:contact.at,
      stage, manual:stage==="not_interested", manualBy:"Casey", manualAt:contact.at,
      automatic:stage==="not_interested"?"interested":stage, reason:reasons[stage],
      risks:["Follow-up overdue · 72h+"], historicalInterest:"Earlier inquiry",
      previousMessage:{...inbound,id:"mail:prior",preview:"Unrelated early interest"},
      interestMessage:stage==="interested"?inbound:undefined,
      responseMessage:stage==="responded"||stage==="closed"?inbound:undefined,
      lastContact:{id:"mail:last",channel:"Email",outgoing:true,at:contact.at,preview:"Staff email"},
    }));
    await page.route("**/api/crm/inbox/pipeline",route=>{
      const stage=route.request().postDataJSON().stage;
      const result=rows.filter(row=>!stage||row.stage===stage);
      return route.fulfill({json:{rows:result,total:result.length,counts:Object.fromEntries(stageKeys.map(k=>[k,1]))}});
    });
    await page.goto("/crm/pipeline");
    const cards=page.getByRole("article");
    for (const stage of stageKeys) {
      await page.locator('[data-stage="'+stage+'"]').click();
      await expect(page.getByRole("heading",{name:stages[stage]+" · 1",exact:true})).toBeVisible();
      await expect(cards).toHaveCount(1);
      const reason=cards.locator(".nd-message, .nd-risk, .nd-prior, .nd-followup-note");
      await expect(reason).toHaveCount(1);
      await expect(reason).toContainText("Why "+stages[stage]+"?");
      await expect(reason).toContainText(stage==="not_interested"?"Set manually by Casey":reasons[stage]);
      await expect(cards).not.toContainText("Unrelated early interest");
      if (stage==="not_interested") await expect(cards).not.toContainText("Requested a call");
      if (stage==="contacted") await expect(reason).toContainText("Staff email");
      else await expect(cards).not.toContainText("Staff email");
      if (["responded","interested","closed"].includes(stage)) await expect(reason).toContainText(inbound.preview);
      else await expect(reason).not.toContainText(inbound.preview);
    }
    await page.getByRole("button",{name:/^All stages/}).click();
    await expect(cards).toHaveCount(stageKeys.length);
    expect(await cards.evaluateAll(nodes=>nodes.every(card=>
      card.querySelectorAll(".nd-message, .nd-risk, .nd-prior, .nd-followup-note").length===1 &&
      card.scrollWidth<=card.clientWidth
    ))).toBe(true);
  });
}

test("cross-stage reviews keep closed leads visible without changing stage", async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await mockPortal(page);
  const writes:string[]=[];
  await page.route("**/api/crm/inbox/stage",route=>{writes.push("stage"); return route.abort();});
  await page.route("**/api/crm/inbox/pipeline",route=>{
    const {stage,view,historyScope}=route.request().postDataJSON();
    const row={...contact,stage:"closed",automatic:"closed",manual:false,reason:"Lead declined",reviewOnly:true,
      historicalInterest:"Instantly reply",previousMessage:{id:"inst:1",receivedAt:contact.at,preview:"Can we talk about a referral?"},
      risks:["Missed meeting reported","Meeting mail in Spam"],auditedReplies:1,
      riskContext:{missedInMessage:true,inboundAt:contact.at},
      meetings:[{subject:"Strategy session",spam:true,kind:"Meeting reminder",from:contact.email,at:contact.at}]};
    const current={...contact,key:"web:current",name:"Current prospect",stage:"interested",automatic:"responded",
      reason:"Inbound response",manual:true,historicalInterest:"Manual stage history"};
    const rows=view==="history" ? (historyScope==="other"?[row]:historyScope==="current"?[current]:[row,current])
      :stage==="interested"?[current]:[row];
    return route.fulfill({json:{total:rows.length,counts:{closed:1,interested:1},rows,
      review:{history:2,historyCurrent:1,risk:1,audit:1,positives:1,matched:1,excluded:1,scanned:2,checkedAt:contact.at,
        mailCheckedAt:contact.at,missing:[],unmatched:[]}}});
  });
  await page.goto("/crm/pipeline");
  await expect(page.getByText("Set manually.",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"How manual stages work"}).click();
  await expect(page.getByText("Set manually · CRM suggests Responded · Inbound response")).toBeVisible();
  await expect(page.getByText("The stage stays fixed until you select Resume automatic updates.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Interest history 2"}).click();
  const group=page.getByRole("group",{name:"Interest history by current stage"});
  await expect(group.getByRole("button",{name:"All 2"})).toHaveAttribute("aria-pressed","true");
  await expect(page.getByRole("article")).toHaveCount(2);
  await group.getByRole("button",{name:"Currently Interested 1"}).click();
  await expect(page.getByRole("heading",{name:"Interest history · Currently Interested · 1"})).toBeVisible();
  await expect(page.getByRole("article")).toContainText("Current prospect");
  await group.getByRole("button",{name:"Other stages 1"}).click();
  await expect(page.getByRole("heading",{name:"Interest history · Other stages · 1"})).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(page.getByRole("article").locator(".nd-message")).toHaveCount(1);
  await expect(page.getByRole("article").locator(".nd-risk")).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await expect(page.getByText("Can we talk about a referral?")).toBeVisible();
  await expect(page.getByText("Review only · Do not contact")).toBeVisible();
  await page.getByRole("button",{name:"Leads at Risk 1"}).click();
  await expect(page.getByRole("heading",{name:"Leads at Risk · 1"})).toBeVisible();
  const why=page.getByRole("article").getByRole("region",{name:"Why at risk"});
  await expect(why).toContainText("mentioned a missed meeting or call");
  await expect(why).toContainText("Found in Spam · Meeting reminder from "+contact.email);
  await expect(why).toContainText("Review only · Do not contact");
  await expect(why.getByRole("link")).toHaveCount(0);
  await page.getByText("Meeting mail (1)").click();
  await expect(page.getByText("Spam · Meeting reminder", {exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Instantly replies 1 lead"}).click();
  await expect(page.getByText("All positive replies matched to the CRM (1)")).toBeVisible();
  await expect(page.getByText("1 positive reply matched this lead.")).toBeVisible();
  await expect(page.getByRole("article").getByText("Can we talk about a referral?")).toHaveCount(0);
  await expect(page.getByText("Review only · Do not contact")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  await page.locator('[data-stage="interested"]').click();
  await expect(page.getByRole("heading",{name:"Interested · 1"})).toBeVisible();
  await expect(group).toHaveCount(0);
  expect(writes).toHaveLength(0);
});

for (const width of [390,1366]) {
  test(`pipeline explains each risk and separates unmatched Instantly replies at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:844});
    await mockPortal(page);
    const base: Deal = {...contact, company:"",country:"",firstAt:contact.at,
      stage:"interested",automatic:"interested",manual:false,reason:"Requested details"};
    const rows: Deal[] = [
      {...base,stage:"responded",automatic:"responded"},
      {...base,key:"tel:2",name:"Reminder lead"},
      {...base,key:"tel:3",name:"Follow-up lead",
        interestMessage:{id:"mail:first",source:"Email",receivedAt:contact.at,preview:"Please send details."},
        lastContact:{id:"mail:sent",at:contact.at,channel:"Email",outgoing:true,preview:"Here are the details."}},
      {...base,key:"email:invite@example.test",email:"invite@example.test",name:"Meeting lead"},
    ];
    const reply={id:"inst:test",email:contact.email,receivedAt:contact.at,preview:"Please send details."};
    const review=reviewPipeline(rows, rows.map(({key,email},i)=>({
      key,email,statuses:[],signal:null,booking:false,
      inboundAt:i===0?contact.at:undefined,instantIds:i===0?[reply.id]:[],
      reminder:i===1?"2026-07-05T15:00:00Z":undefined,
    })),[
      {kind:"instant",failed:false,checked_at:new Date(contact.at),payload:{scanned:2,replies:[
        reply,{...reply,id:"inst:missing",email:"missing@example.test",preview:"Can we schedule a call?"}
      ]}},
      {kind:"mail",failed:false,payload:{notices:{invite:{kind:"Calendar invitation",at:contact.at,spam:false,from:rows[3].email,subject:"Intro"}}}},
    ],Date.parse("2026-07-06T13:00:00Z"));
    await page.route("**/api/crm/inbox/pipeline",route=>{
      const view=route.request().postDataJSON().view;
      const result=view==="audit"?rows.slice(0,1):rows;
      return route.fulfill({json:{rows:result,total:result.length,counts:{interested:3,responded:1},review}});
    });
    await page.goto("/crm/pipeline");
    const cards=page.getByRole("article");
    await expect(cards.getByRole("button",{name:/^Why Interested/})).toBeVisible();
    await page.getByRole("button",{name:"Leads at Risk 4"}).click();
    await expect(page.getByRole("heading",{name:"Leads at Risk · 4"})).toBeVisible();
    await expect(cards.getByRole("button",{name:/^(Why Interested|Earlier interest|Sent by us|From lead)/})).toHaveCount(0);
    await expect(cards.getByText("Lead overview")).toHaveCount(0);
    const reasons=cards.getByRole("region",{name:"Why at risk"});
    await expect(reasons).toHaveCount(4);
    await expect(reasons.nth(0)).toContainText("No reply from us for at least 24 hours");
    await expect(reasons.nth(0)).toContainText("Jul 3, 2026, 8:00 AM ET");
    await expect(reasons.nth(0)).toContainText("Check whether Responded is still the right stage");
    await expect(reasons.nth(0).getByRole("link")).toHaveAttribute("href","/crm?"+new URLSearchParams({view:"inbox",lead:contact.key}));
    await expect(reasons.nth(1)).toContainText("reminder was due on Jul 5, 2026, 11:00 AM ET");
    await expect(reasons.nth(2)).toContainText("no recorded contact for at least 72 hours");
    await expect(reasons.nth(3)).toContainText("Calendar invitation from invite@example.test");
    await expect(reasons.nth(3)).toContainText("No booking is recorded");
    await cards.nth(2).getByRole("button",{name:/Open lead/}).click();
    const details=page.getByRole("dialog",{name:"Follow-up lead"});
    await expect(details.getByRole("button",{name:/^Why Interested/})).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(details).toBeHidden();
    expect(await reasons.evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().bottom<=n.closest("article")!.querySelector("select")!.getBoundingClientRect().top))).toBe(true);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
    await page.getByRole("button",{name:/1 positive Instantly reply needs a CRM match/}).click();
    await expect(page.getByText("1 of 2 positive replies matched to the CRM")).toBeVisible();
    await expect(page.getByText(/The tab counts matched leads/)).toBeVisible();
    await expect(page.getByText("Unmatched replies (1)")).toBeVisible();
    await expect(page.getByText(/missing@example.test/)).toBeVisible();
    await expect(cards).toHaveCount(1);
    await expect(cards.locator(".nd-message")).toHaveCount(1);
    await expect(cards.locator(".nd-message")).toContainText(reply.preview);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
  });

  test(`pipeline opens the selected full message without changing lead or stage at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:740});
    await mockPortal(page);
    const row={...contact,stage:"responded",automatic:"responded",manual:false,reason:"Inbound response",
      historicalInterest:"Requested details",
      previousMessage:{id:"inst:early",receivedAt:contact.at,source:"Email",preview:"Request preview"},
      lastContact:{id:"campaign:sent",at:contact.at,channel:"Email",outgoing:true,preview:"Staff preview"}};
    await page.route("**/api/crm/inbox/pipeline",route=>route.fulfill({json:{total:1,counts:{responded:1},rows:[row]}}));
    const requests:string[]=[];
    await page.route("**/api/crm/inbox/contact-activity?*",route=>{
      const p=new URL(route.request().url()).searchParams;
      expect(route.request().method()).toBe("GET");
      expect(p.get("key")).toBe(contact.key);
      const id=p.get("id");
      requests.push(p.get("direction")+" "+id);
      const subject=id==="inst:early"?"Early question":"Our follow-up";
      return route.fulfill({json:{id,subject,body:"Start\n\n"+"Long paragraph. ".repeat(600)+"\n"+subject+" ending."}});
    });
    await page.goto("/crm/pipeline");
    await page.getByRole("button",{name:/^Interest history/}).click();
    await page.getByRole("button",{name:"How automatic stages work"}).click();
    await expect(page.getByText("This setting doesn’t send messages.")).toBeVisible();
    await page.keyboard.press("Escape");
    expect(requests).toEqual([]);
    await expect(page.getByRole("article").locator(".nd-message")).toHaveCount(1);
    await expect(page.getByText("Staff preview")).toHaveCount(0);
    for(const [preview,title,subject] of [["Request preview","Earlier interest","Early question"],["We reached out","Sent by us","Our follow-up"]]){
      const trigger=page.getByRole("button",{name:title+" · "+contact.name});
      await trigger.getByText(preview).click();
      const modal=page.getByRole("dialog",{name:title,exact:true});
      await expect(modal.getByRole("heading",{name:subject})).toBeVisible();
      const body=modal.getByRole("region",{name:"Message details"});
      await expect(body).toContainText(subject+" ending.");
      expect(await body.evaluate(e=>{e.scrollTop=e.scrollHeight;return e.scrollTop>0 && e.scrollWidth<=e.clientWidth;})).toBe(true);
      await expect(modal.getByRole("button",{name:"Close"})).toBeInViewport();
      await page.keyboard.press("Escape");
      await expect(modal).toBeHidden();
      await expect(trigger).toBeFocused();
    }
    expect(requests).toEqual(["inbound inst:early","outbound campaign:sent"]);
    await expect(page.getByRole("button",{name:/^Interest history/})).toHaveAttribute("aria-pressed","true");
    await expect(page).toHaveURL(/\/crm\/pipeline$/);
  });
}
test("a missing message shows a labeled preview and retries only that message",async({page})=>{
  await mockPortal(page);
  let attempts=0;
  await page.route("**/api/crm/inbox/contact-activity?*",route=>++attempts===1
    ?route.fulfill({status:404,json:{message:"Unavailable"}})
    :route.fulfill({json:{id:"mail:sent",subject:"Reply",body:"Complete message after retry"}}));
  await page.goto("/crm/pipeline");
  await page.getByRole("button",{name:/^Sent by us/}).click();
  const modal=page.getByRole("dialog",{name:"Sent by us"});
  await expect(modal.getByText("Saved preview")).toBeVisible();
  await modal.getByRole("button",{name:"Retry"}).click();
  await expect(modal.getByText("Complete message after retry")).toBeVisible();
});

for (const width of [390, 1366]) {
  test(`pipeline saves a name on blur after F2 at ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:760});
    await mockPortal(page);
    let saved = "";
    let writes = 0;
    await page.route("**/api/crm/inbox/pipeline", route => route.fulfill({json:{
      total:1, counts:{interested:1}, rows:[{...contact,name:saved || contact.name,
        stage:"interested",automatic:"interested",manual:false,reason:"Requested details"}],
    }}));
    await page.route("**/api/crm/inbox/pipeline-label", async route => {
      expect(route.request().postDataJSON()).toEqual({key:contact.key,name:"Avery Morgan"});
      writes++;
      saved = "Avery Morgan";
      await route.fulfill({json:{ok:true}});
    });
    await page.goto("/crm/pipeline");
    const tile=page.getByRole("article");
    await tile.getByRole("button",{name:contact.name,exact:true}).press("F2");
    const name=tile.getByRole("textbox",{name:"Name",exact:true});
    await expect(name).toBeFocused();
    await page.keyboard.type("Avery Morgan");
    await expect(name).toHaveValue("Avery Morgan");
    await page.getByRole("heading",{name:"Pipeline",exact:true}).click();
    await expect(page.getByText("Name saved",{exact:true}).first()).toBeVisible();
    await expect(tile.getByRole("button",{name:"Avery Morgan",exact:true})).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.reload();
    await expect(tile.getByRole("button",{name:"Avery Morgan",exact:true})).toBeVisible();
    expect(writes).toBe(1);
  });
}

for (const width of [390, 1366]) {
  test(`pipeline reminders and editable templates never queue outreach at ${width}px`, async ({page}) => {
    await page.setViewportSize({width, height: 820});
    await mockPortal(page);
    const writes:string[] = [];
    page.on("request", req => {
      if (req.url().includes("/pipeline-followups") ||
          (req.method()==="POST" && /\/inbox\/(?:send|outbox)/.test(req.url()))) writes.push(req.url());
    });
    const ago = (hours:number) => new Date(Date.now() - hours*3600000).toISOString();
    const lead = {...contact,stage:"interested",automatic:"interested",manual:false,
      interestMessage:{id:"mail:first",receivedAt:ago(96),preview:"Can we talk?"},
      lastContact:{id:"mail:sent",at:ago(76),outgoing:true,channel:"Email",preview:"Yes"}};
    await page.route("**/api/crm/inbox/pipeline", route => route.fulfill({
      json:{rows:[lead],total:1,counts:{interested:1}}
    }));
    await page.goto("/crm/pipeline");
    await expect(page.getByText("Follow-up due",{exact:true})).toBeVisible();
    await expect(page.getByText(/Warm lead follow-ups|Automatic check-ins|Automatic sending/)).toHaveCount(0);
    await page.getByRole("link",{name:"Open conversation",exact:true}).click();
    await page.getByRole("button",{name:"Reply to this email"}).click();
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("combobox",{name:"Template",exact:true}).selectOption({label:"Interest check-in"});
    const body = page.getByRole("textbox",{name:"Email message"});
    await expect(body).toHaveValue(/Hi Avery,[\s\S]+previous conversation/);
    await body.fill("My personal follow-up");
    await page.getByRole("button",{name:"Schedule & remind"}).click();
    await expect(page.getByLabel("Remind me if no reply")).toBeVisible();
    expect(writes).toEqual([]);
  });
}

test("delayed mobile updates the pipeline without a second paid lookup", async ({ page }) => {
  await mockPortal(page);
  const number = "+12025550113";
  let count = 0;
  let complete = false;
  const partial = {
    checkedAt: contact.at, pending: true,
    candidates: [{ number, kind: "Mobile", sources: ["Contact & replies"] }],
    checks: [{ source: "Apollo", status: "Still pending" }, { source: "Seamless.AI", status: "No match" }],
  };
  await page.route("**/api/crm/inbox/find-phone", route => {
    count++;
    return route.fulfill({json:partial});
  });
  await page.route("**/api/crm/inbox/card?**", route => {
    if (!count) return route.fallback();
    complete = true;
    return route.fulfill({json:{
      lead:{...contact,phone:number}, details:[], campaigns:[], notes:[],
      phoneResult:{...partial, pending:false, savedMobile:number, checks:[{source:"Apollo",status:"Number found"}]},
    }});
  });
  await page.route("**/api/crm/inbox/pipeline", route => complete ? route.fulfill({json:{
    total:1,counts:{interested:1},rows:[{...contact,phone:number,stage:"interested",automatic:"interested",manual:false,firstAt:contact.at}],
  }}) : route.fallback());
  await page.goto("/crm/pipeline");
  await page.getByRole("button",{name:"Enrich contact for Avery Ellis"}).click();
  const dialog=page.getByRole("dialog",{name:"Enrich contact"});
  await dialog.getByRole("button",{name:"Find phone number"}).click();
  await expect(dialog).toContainText("Waiting for Apollo");
  await expect(dialog).toContainText("Mobile found");
  await expect(dialog).not.toContainText(/No match|No phone number found/);
  await expect(dialog.getByRole("button",{name:"Searching…"})).toBeDisabled();
  await expect(dialog).toContainText("Mobile saved to lead",{timeout:12000});
  await page.keyboard.press("Escape");
  await expect(page.getByRole("article").getByRole("button",{name:number, exact:true})).toBeVisible();
  expect(count).toBe(1);
});

test("an earlier mobile can be saved without starting another enrichment", async ({page}) => {
  await mockPortal(page);
  const number="+12025550114";
  const previous = {
    checkedAt:contact.at,candidates:[{number,kind:"Mobile",sources:["Contact & replies"]}],
    checks:[{source:"Apollo",status:"Check incomplete"},{source:"Seamless.AI",status:"No match"}],
  };
  let saved=false;
  await page.route("**/api/crm/inbox/card?**", route=>route.fulfill({json:{
    lead:{...contact,phone:saved ? number : ""},details:[],campaigns:[],notes:[],
    phoneResult:saved ? {...previous,savedMobile:number} : previous,
  }}));
  await page.route("**/api/crm/inbox/find-phone",route=>{
    expect(route.request().postDataJSON()).toEqual({key:contact.key,saveCheckedAt:contact.at});
    saved=true;
    return route.fulfill({json:{...previous,savedMobile:number}});
  });
  await page.goto("/crm/pipeline");
  await page.getByRole("button",{name:"Enrich contact for Avery Ellis"}).click();
  const dialog=page.getByRole("dialog",{name:"Enrich contact"});
  await expect(dialog).toContainText("Mobile found");
  await dialog.getByRole("button",{name:"Save mobile to lead"}).click();
  await expect(dialog).toContainText("Mobile saved to lead");
  expect(saved).toBe(true);
});

test("pipeline clicks compose for the displayed recipient and double-clicks edit in place", async ({ page }) => {
  await mockPortal(page);
  const row = { ...contact, phone: "(305) 555-0100", firstAt: contact.at, stage: "interested",
    automatic: "interested", reason: "Instantly interest", manual: false };
  const sends: unknown[] = [];
  await page.route("**/api/crm/inbox/pipeline", route =>
    route.fulfill({ json: { rows: [row], total: 1, counts: { interested: 1 } } }));
  await page.route("**/api/crm/inbox/pipeline-label", route => {
    const changes = route.request().postDataJSON();
    expect(changes.key).toBe(contact.key);
    Object.assign(row, changes);
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/crm/texts/thread?*", route =>
    route.fulfill({ json: { line: "+14075550100", messages: [], warning: null, blocked: null } }));
  await page.route("**/api/crm/texts/send", route => {
    sends.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("**/api/crm/inbox/outbox", route => {
    sends.push(route.request().postDataJSON());
    return route.fulfill({ json: { id: "fixture", sendAt: new Date(Date.now() + 10000).toISOString() } });
  });
  await page.goto("/crm/pipeline");
  const button = (name: string) => page.getByRole("button", { name, exact: true });
  const modal = page.getByRole("dialog");
  await button(contact.email).click();
  await expect(modal.getByLabel("To", { exact: true })).toHaveValue(contact.email);
  await modal.getByLabel("Email message").fill("Original draft");
  await modal.getByRole("button", { name: "Close" }).click();

  const updated = "corrected@example.test";
  await button(contact.email).dblclick();
  const email = page.getByRole("textbox", { name: "Email", exact: true });
  await email.fill(updated);
  await email.press("Enter");
  await expect(button(updated)).toBeVisible();
  await button(row.phone).dblclick();
  const phone = page.getByRole("textbox", { name: "Phone", exact: true });
  await phone.fill("123");
  await phone.press("Tab");
  await expect(page.getByRole("alert")).toContainText("10-digit");
  await phone.fill("(407) 555-0111");
  await page.getByRole("heading", { name: "Pipeline", exact: true }).click();
  await expect(button("(407) 555-0111")).toBeVisible();
  await expect(modal).toHaveCount(0);
  await page.reload();
  await button(updated).click();
  await expect(modal.getByLabel("To", { exact: true })).toHaveValue(updated);
  await expect(modal.getByLabel("Email message")).toHaveValue("");
  await modal.getByLabel("Subject").fill("Checking in");
  await modal.getByLabel("Email message").fill("New draft");
  expect(sends).toHaveLength(0);
  await button("Send email").click();
  await expect(modal).toContainText("Queued for delivery");
  expect(sends[0]).toMatchObject({ key: "email:" + updated, to: [updated], text: "New draft" });
  await button("Close").click();
  await button("(407) 555-0111").click();
  await expect(modal).toContainText("to +14075550111");
  await modal.getByLabel("Text message").fill("Text draft");
  expect(sends).toHaveLength(1);
  await button("Send text").click();
  await expect(modal).toContainText("Accepted by QUO");
  expect(sends[1]).toMatchObject({ phone: "+14075550111", body: "Text draft" });
});
