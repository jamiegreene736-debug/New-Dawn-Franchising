import assert from "node:assert/strict";
import { test } from "node:test";
import { availableCrms, lookupContact, publicConnection } from "../server/sales-crm";
import { contactEmail } from "../server/sales-crm-routes";
import type { MailMessage } from "../shared/staff-mailboxes";

const email = "buyer@example.test";
const config = { id:"partners",label:"Partners",provider:"hubspot" as const,tenant:"700",
  staff:["dylan@example.test"],secretEnv:"SALES_CRM_SECRET_PARTNERS" };
const env = {SALES_CRM_CONNECTIONS:JSON.stringify([config]),SALES_CRM_SECRET_PARTNERS:"fixture-token"};
function fixtures(responses:unknown[]) {
  const calls: {url:URL;init:RequestInit}[] = [];
  const request:typeof fetch = async (url,init) => {
    calls.push({url:new URL(String(url)),init:init!});
    assert.equal(init?.redirect,"error");
    assert.ok(responses.length);
    return Response.json(responses.shift());
  };
  return {calls,request};
}
test("staff can only see their configured connections and credentials remain server-side", () => {
  assert.equal(availableCrms("outsider@example.test",env).length,0);
  assert.deepEqual(availableCrms("DYLAN@example.test",env).map(publicConnection),[{id:"partners",label:"Partners",provider:"hubspot"}]);
  assert.equal(availableCrms("dylan@example.test",{...env,SALES_CRM_SECRET_PARTNERS:""}).length,0);
  for (const tenant of ["valid.my.salesforce.com.example.test", "valid.my.salesforce.com/"]) {
    assert.equal(availableCrms("dylan@example.test",{...env,SALES_CRM_CONNECTIONS:JSON.stringify([{...config,tenant,provider:"salesforce"}])}).length,0);
  }
});
test("HubSpot verifies portal identity before exact single contact lookup",async () => {
  const {calls,request}=fixtures([{hubId:700},{id:"123",properties:{email:"Buyer@Example.Test",firstname:"Avery",lastname:"Test",company:"Example",jobtitle:"Director"}}]);
  const result=await lookupContact(config,email,"fixture-token",request);
  assert.equal(result?.name,"Avery Test");
  assert.equal(result?.email,email);
  assert.equal(result?.url,"https://app.hubspot.com/contacts/700/record/0-1/123");
  assert.equal(calls[0].url.hostname,"api.hubapi.com");
  assert.equal(calls[1].url.searchParams.get("idProperty"),"email");
  assert.equal(new Headers(calls[1].init.headers).get("Authorization"),"Bearer fixture-token");
  const wrong=fixtures([{hubId:888}]);
  await assert.rejects(lookupContact(config,email,"fixture-token",wrong.request));
  assert.equal(wrong.calls.length,1);
  assert.equal(await lookupContact(config,email,"fixture-token",fixtures([{hubId:700},{id:"123",properties:{email:"other@example.test"}}]).request),null);
});
test("Pipedrive checks domain and exact person email on the selected record",async () => {
  const cfg={...config,provider:"pipedrive" as const,tenant:"test-company"};
  const responses=[{data:{company_domain:cfg.tenant}},{data:{items:[{item:{id:321,organization:{name:"Example"}}}]}}];
  const {calls,request}=fixtures([...responses,{data:{id:321,name:"Avery",emails:[{value:email}]}}]);
  const result=await lookupContact(cfg,email,"fixture-token",request);
  assert.equal(result?.company,"Example");
  assert.equal(result?.url,"https://test-company.pipedrive.com/person/321");
  assert.equal(calls[1].url.searchParams.get("term"),email);
  assert.equal(calls[1].url.searchParams.get("exact_match"),"true");
  assert.ok(calls.every(c => c.url.hostname==="test-company.pipedrive.com" && new Headers(c.init.headers).get("x-api-token")==="fixture-token"));
  assert.equal(await lookupContact(cfg,email,"fixture-token",fixtures([...responses,{data:{id:321,emails:[{value:"other@example.test"}]}}]).request),null);
});
test("Salesforce pins the tenant, escapes email literals, and suppresses ambiguous results",async () => {
  const cfg={...config,provider:"salesforce" as const,tenant:"test-org.my.salesforce.com",clientId:"fixture-client"};
  const recipient="a'very@example.test";
  const record={Id:"003000000000001AAA",Email:recipient,Name:"Avery",Title:"Director",Account:{Name:"Example"}};
  const token={access_token:"short-lived",instance_url:"https://"+cfg.tenant};
  const {calls,request}=fixtures([token,{records:[record]}]);
  const result=await lookupContact(cfg,recipient,"fixture-secret",request);
  assert.equal(result?.title,"Director");
  assert.equal(new Headers(calls[1].init.headers).get("Authorization"),"Bearer short-lived");
  assert.ok(calls[1].url.searchParams.get("q")?.includes("a\\'very@example.test"));
  const wrong=fixtures([{...token,instance_url:"https://other.my.salesforce.com"}]);
  await assert.rejects(lookupContact(cfg,recipient,"fixture-secret",wrong.request));
  assert.equal(wrong.calls.length,1);
  assert.equal(await lookupContact(cfg,recipient,"fixture-secret",fixtures([token,{records:[record,record]}]).request),null);
});
test("mailbox lookup uses the selected saved message and avoids ambiguous recipients or drafts", () => {
  const msg={from:'"Test, Avery" <buyer@example.test>',to:"staff@example.test"} as MailMessage;
  assert.equal(contactEmail(msg,"staff@example.test"),email);
  assert.equal(contactEmail({...msg,isDraft:true},"staff@example.test"),null);
  assert.equal(contactEmail({...msg,from:"staff@example.test",to:"a@example.test, b@example.test"},"staff@example.test"),null);
  assert.equal(contactEmail({...msg,from:"staff@example.test",to:email},"staff@example.test"),email);
});
