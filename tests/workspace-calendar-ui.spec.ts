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
