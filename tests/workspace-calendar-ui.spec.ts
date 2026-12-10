import { test, expect } from "@playwright/test";

test.use({ timezoneId:"America/New_York", locale:"en-US" });

test("finds a team opening and prepares an invitation for review", async ({page}) => {
  const owner="owner@example.test", peer="teammate@example.test";
  let available=false;
  const invitations: any[] = [];
  await page.route("**/api/**", route=>{
    const req=route.request(), path=new URL(req.url()).pathname;
    if(path==="/api/auth/me") return route.fulfill({json:{role:"admin",email:owner}});
    if(path==="/api/crm/mailboxes") return route.fulfill({json:{accounts:[
      {id:"connected",email:owner,transport:"oauth"}, {id:"mail-only",email:"mail-only@example.test",transport:"imap"},
    ]}});
    if(path.endsWith("/calendar/team/settings")) return route.fulfill({json:{members:[peer],sharing:false}});
    if(path.endsWith("/calendar/connected/availability")){
      expect(req.postDataJSON()).toEqual({members:[peer],start:"2028-04-05T04:00:00.000Z",end:"2028-04-06T04:00:00.000Z"});
      return route.fulfill({json:{busy:[{start:"2028-04-05T13:00:00.000Z",end:"2028-04-05T14:00:00.000Z"}],unavailable:available?[]:[peer]}});
    }
    if(path.startsWith("/api/crm/calendar/")){
      if(req.method()==="POST") invitations.push(req.postDataJSON());
      return route.fulfill({json:{events:[]}});
    }
    return route.fulfill({json:[]});
  });
  await page.goto("/crm/calendar");
  await page.getByLabel("Calendar date").fill("2028-04-05");
  await page.getByLabel("Meeting length").selectOption("60");
  const finder=page.locator("section.wc-team");
  await expect(finder.getByRole("option",{name:"mail-only@example.test"})).toHaveCount(0);
  await finder.getByLabel(peer).check();
  await finder.getByRole("button",{name:"Find time"}).click();
  await expect(finder.getByText(/Availability is unknown/)).toBeVisible();
  await expect(finder.getByRole("button",{name:"10:00 AM"})).toHaveCount(0);
  available=true;
  await finder.getByRole("button",{name:"Find time"}).click();
  await expect(finder.getByRole("button",{name:"9:30 AM"})).toHaveCount(0);
  await finder.getByRole("button",{name:"10:00 AM"}).click();
  const dialog=page.getByRole("dialog");
  await expect(dialog.getByLabel("Invitees")).toHaveValue(peer);
  await expect(dialog.getByLabel("Starts")).toHaveValue("2028-04-05T10:00");
  await expect(dialog.getByLabel("Ends")).toHaveValue("2028-04-05T11:00");
  expect(invitations).toHaveLength(0);
  await dialog.getByLabel("Event title").fill("Team meeting");
  await dialog.getByRole("button",{name:"Create and send invitations"}).click();
  await expect(dialog).toHaveCount(0);
  expect(invitations).toHaveLength(1);
  expect(invitations[0]).toMatchObject({start:"2028-04-05T14:00:00.000Z",end:"2028-04-05T15:00:00.000Z",attendees:[peer]});
});

test("provider calendar changes are reviewed before notifying guests", async ({page}) => {
  const staff = "owner@example.test", account = "connected";
  const writes: {method:string;body:any}[] = [];
  let name = "Contract review", version = "initial", cancelled = false;
  await page.clock.setFixedTime(new Date("2031-11-19T15:00:00Z"));
  await page.route("**/api/**", route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname === "/api/crm/mail-preferences") return route.fulfill({json:[]});
    if (url.pathname === "/api/auth/me") return route.fulfill({json:{role:"admin",email:staff}});
    if (url.pathname === "/api/crm/mailboxes") return route.fulfill({json:{accounts:[{id:account,email:staff,provider:"google",transport:"oauth"}]}});
    if (url.pathname === "/api/crm/calendar/connected/events/e1") {
      writes.push({method:req.method(),body:req.postDataJSON()});
      if(req.method() === "PATCH") {name=req.postDataJSON().title;version="updated";}
      if(req.method() === "DELETE") cancelled = true;
      return route.fulfill({json:{ok:true}});
    }
    if(url.pathname === "/api/crm/calendar/connected") {
      const start=url.searchParams.get("start")!,end = new Date(Date.parse(start)+3600000).toISOString();
      return route.fulfill({json:{events:cancelled ? [] : [{id:"e1",title:name,start,end,location:"",allDay:false,busy:true,
        change:{version,guests:true,occurrence:true}}]}});
    }
    if(url.pathname.endsWith("/team/settings")) return route.fulfill({json:{members:[],sharing:false}});
    if(url.pathname === "/api/crm/chat/events") return route.fulfill({status:204});
    return route.fulfill({json:{events:[],rooms:[],members:[]}});
  });
  await page.goto("/crm/calendar");
  await expect(page.getByText("Contract review",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Edit occurrence"}).click();
  const dialog=page.getByRole("dialog");
  await expect(dialog.getByText(/This occurrence only/)).toBeVisible();
  await dialog.getByLabel("Event title").fill("Updated contract review");
  expect(writes).toHaveLength(0);
  await dialog.getByRole("button",{name:"Save and notify guests"}).click();
  await expect(page.getByText("Updated contract review",{exact:true})).toBeVisible();
  expect(writes[0]).toEqual({method:"PATCH",body:{version:"initial",notifyGuests:true,title:"Updated contract review"}});
  await page.getByRole("button",{name:"Cancel occurrence"}).click();
  expect(writes).toHaveLength(1);
  await dialog.getByRole("button",{name:"Cancel and notify guests"}).click();
  await expect(page.getByText("Event cancelled.",{exact:true})).toBeVisible();
  expect(writes[1]).toEqual({method:"DELETE",body:{version:"updated",notifyGuests:true}});
});
