import { expect, test } from "@playwright/test";
import { CAMPAIGN_TEMPLATES } from "../shared/campaign-templates";
import type { Deal } from "../shared/lead-pipeline";

const at = "2026-12-18T19:00:00Z";
const imported: Deal = {
  key:"email:avery@example.test", email:"avery@example.test", name:"Avery Ellis",
  company:"Ellis Advisors", phone:"", country:"", sources:["Instantly"],
  stage:"new", automatic:"new", reason:"Awaiting first contact", manual:false, at, firstAt:at,
};
const interested: Deal = {
  ...imported, key:"email:morgan@example.test", email:"morgan@example.test", name:"Morgan Reed",
  stage:"interested", automatic:"interested", reason:"Requested details", sources:["Website"],
};

for (const width of [390,1366]) {
  test(`staff can open outreach on Interested and New and create a paused draft at ${width}px`,async ({page})=>{
    await page.setViewportSize({width,height:850});
    const writes: {path:string;body:Record<string,unknown>}[] = [];
    const requests: string[] = [];
    await page.route("**/api/**",async route=>{
      const req=route.request(), path=new URL(req.url()).pathname;
      if (path==="/api/auth/me") return route.fulfill({json:{role:"admin",email:"staff@example.test"}});
      if (req.method()==="POST" && path==="/api/crm/inbox/pipeline") {
        const input=req.postDataJSON();
        requests.push(input.stage);
        const rows=[imported,interested].filter(deal=>input.keys
          ? input.keys.includes(deal.key) : !input.stage || input.stage===deal.stage);
        return route.fulfill({json:{rows,total:rows.length,counts:{new:1,interested:1},outreachCounts:{all:0,due:0}}});
      }
      if (path==="/api/crm/campaign-templates" && req.method()==="GET")
        return route.fulfill({json:{templates:CAMPAIGN_TEMPLATES}});
      if (path.endsWith("/card") || path.endsWith("/conversation")) {
        const lead=new URL(req.url()).searchParams.get("key")===imported.key ? imported : interested;
        return route.fulfill({json:{lead,directoryOrigins:[],details:[],campaigns:[],notes:[],events:[],blocked:false}});
      }
      if (path.endsWith("/review")) {
        const template = CAMPAIGN_TEMPLATES.find(t => path.endsWith(`/${t.id}/review`))!;
        const broker = template.id === "broker-introductions";
        const lead = broker ? interested : imported;
        expect(req.postDataJSON()).toEqual({key:lead.key,email:lead.email});
        return route.fulfill({json:{template:broker ? {...template,steps:template.steps.map(step=>step.day===0
          ? {...step,subject:"Your offer to help with Dallas–Fort Worth clients",body:"Hi {{firstName}},\n\nThanks for your offer."} : step)} : template,
          note:broker?"Using the latest Instantly reply.":"No personal Instantly reply found.",personalized:broker,version:"a".repeat(64)}});
      }
      if (req.method()!=="GET") writes.push({path,body:req.postDataJSON()});
      if (path==="/api/crm/campaign-templates/direct-client/create")
        return route.fulfill({status:201,json:{id:"saved-campaign",isActive:false}});
      return route.fulfill({json:[]});
    });

    await page.goto("/crm");
    await expect(page).toHaveURL(/\/crm\/pipeline$/);
    await expect(page.getByRole("button",{name:/^Interested 1$/})).toHaveAttribute("aria-pressed","true");
    const interestedName=page.getByRole("button",{name:interested.name,exact:true});
    await interestedName.click();
    const interestDialog=page.getByRole("dialog",{name:interested.name});
    await expect(interestDialog.getByRole("group",{name:"Manual outreach",exact:true})).toBeVisible();
    await interestDialog.getByRole("button",{name:"Campaign templates",exact:true}).click();
    await expect(interestDialog.getByRole("combobox",{name:"Campaign template"})).toBeVisible();
    await interestDialog.getByRole("combobox",{name:"Campaign template"}).selectOption("broker-introductions");
    await interestDialog.getByRole("button",{name:"Review campaign"}).click();
    await expect(interestDialog.getByText(/Day 0 · Your offer to help/)).toBeVisible();
    await expect(interestDialog.locator("details[open]").getByText(/Hi Morgan,/)).toBeVisible();
    await expect(interestDialog.getByText(/restricted to this recipient/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(interestedName).toBeFocused();

    await page.getByRole("button",{name:/^New 1$/}).click();
    const card=page.locator(".nd-grid article");
    await expect(card.getByText("Instantly",{exact:true})).toBeVisible();
    await card.locator(".nd-identity > span").click();
    const newDialog=page.getByRole("dialog",{name:imported.name});
    const setup=newDialog.getByRole("group",{name:"Campaign setup"});
    await expect(setup).toBeVisible();
    await setup.getByRole("combobox",{name:"Campaign template"}).selectOption("direct-client");
    await setup.getByRole("textbox",{name:"Campaign name"}).fill("Avery franchise inquiry");
    await setup.getByRole("button",{name:"Review campaign"}).click();
    await expect(setup.getByText(imported.email,{exact:true})).toBeVisible();
    await expect(setup.locator("details[open]").getByText(/Hi Avery,/)).toBeVisible();
    await expect(setup.locator("summary").filter({hasText:/^Day /})).toHaveCount(4);
    expect(writes).toEqual([]);
    await setup.getByRole("button",{name:"Create paused campaign"}).click();
    await expect(setup.getByRole("status").filter({hasText:"Paused draft created"})).toBeVisible();
    await expect(setup.getByRole("link",{name:"Open campaign editor"})).toHaveAttribute("href","/crm/tools?tab=emails&campaign=saved-campaign");
    expect(requests[0]).toBe("interested");
    expect(writes).toEqual([{
      path:"/api/crm/campaign-templates/direct-client/create",
      body:{name:"Avery franchise inquiry",includeSms:false,requestKey:expect.any(String),reviewVersion:"a".repeat(64),lead:{key:imported.key,email:imported.email}},
    }]);
  });
}
