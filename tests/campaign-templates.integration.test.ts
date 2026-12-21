import assert from "node:assert/strict";
import { before, after, test, mock } from "node:test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import type { Server } from "node:http";
import express from "express";
import session from "express-session";
import { pool } from "../server/db";
import { ensureSchema } from "../server/ensure-schema";
import { createTemplateCampaign, registerCampaignTemplateRoutes } from "../server/campaign-template-routes";
import { getTemplateSmsPermission, templateRecipientReplied, templateRecipientOptedOut } from "../server/campaign-template-dispatch";
import { smsPermissionIssue } from "../server/campaign-template-safety";
import nodemailer from "nodemailer";
import { prepareInbox } from "../server/lead-inbox-store";
import { bookingSchema } from "../server/calendar-bookings";
import { invalidatePipeline, pipeline } from "../server/lead-pipeline";

const testUrl = process.env.TEMPLATE_TEST_DATABASE_URL;
const skip = !testUrl;
let server: Server;
let base: string;
let processDripEmails: typeof import("../server/drip-processor").processDripEmails;
before(async () => {
  if (skip) return;
  const url = new URL(testUrl!);
  assert.ok(["localhost", "127.0.0.1"].includes(url.hostname) && ["/new_dawn_campaign_templates_test", "/new_dawn_outreach_desk_test"].includes(url.pathname));
  assert.equal(process.env.DATABASE_URL, testUrl);
  process.env.QUO_API_KEY = "fixture-only-provider-mocked";
  process.env.QUO_PHONE_NUMBER_ID = "fixture-only-provider-mocked";
  ({ processDripEmails } = await import("../server/drip-processor"));
  const exists = await pool.query("SELECT to_regclass('public.drip_campaigns') AS name");
  if (!exists.rows[0].name) {
    const schema = execFileSync(process.execPath, ["node_modules/drizzle-kit/bin.cjs", "export", "--dialect", "postgresql", "--schema", "./shared/schema.ts"], { encoding: "utf8" });
    await pool.query(schema);
  }
  await ensureSchema();
  await pool.query("INSERT INTO deliverability_settings(id,outreach_autopilot_paused,daily_cap_override,hourly_cap_override,domain_gap_override_seconds) VALUES('singleton',false,10,10,0) ON CONFLICT(id) DO UPDATE SET outreach_autopilot_paused=false,daily_cap_override=10,hourly_cap_override=10,domain_gap_override_seconds=0");
  const app = express();
  app.use(express.json());
  app.use(session({ secret: "campaign-template-local-test-only", resave: false, saveUninitialized: false }));
  registerCampaignTemplateRoutes(app, (req,res,next) => {
    if (req.headers["x-test-admin"] !== "fixture") { res.status(401).json({ message: "Unauthorized" }); return; }
    req.session.adminId = "test-admin"; next();
  });
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.on("listening", resolve));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  base = `http://127.0.0.1:${address.port}`;
});

test("consented text is sent once in local hours and a delayed next touch waits", { skip }, async () => {
  const id=randomUUID(),email=`${id}@example.com`,phone=fixturePhone();
  const clock=new Date(); clock.setUTCHours(15,0,0,0);
  while ([0,6].includes(clock.getUTCDay())) clock.setUTCDate(clock.getUTCDate()+1);
  mock.timers.enable({ apis:["Date"], now:clock.getTime() });
  let providerCalls=0;
  const provider=mock.method(globalThis,"fetch",async (url: string | URL | Request, options?: RequestInit) => {
    assert.equal(String(url),"https://api.openphone.com/v1/messages");
    providerCalls++;
    const payload=JSON.parse(String(options?.body));
    assert.deepEqual(payload.to,[phone]); assert.match(payload.content,/Hi Fixture/);
    return new Response(JSON.stringify({data:{id:"fixture-accepted"}}),{status:202});
  });
  try {
    await pool.query("INSERT INTO prospects(id,name,email,phone,category,location) VALUES($1,'Fixture Person',$2,$3,'broker','US')",[id,email,phone]);
    await pool.query("INSERT INTO drip_campaigns(id,name,is_active,outreach_policy,template_id) VALUES($1,'Consented fixture',true,'template_drip','broker-introductions')",[id]);
    await pool.query("INSERT INTO drip_steps(id,campaign_id,step_order,delay_days,step_type,subject,body_html) VALUES($1,$3,1,0,'sms','','Hi {{firstName}}, New Dawn Franchising. Reply STOP to opt out.'),($2,$3,2,4,'sms','','New Dawn Franchising. Reply STOP to opt out.')",[randomUUID(),randomUUID(),id]);
    await pool.query("INSERT INTO drip_enrollments(id,campaign_id,prospect_id,prospect_email,prospect_name,enrolled_at) VALUES($1,$1,$1,$2,'Fixture Person',now()-interval '1 day')",[id,email]);
    await pool.query("INSERT INTO campaign_sms_permissions(id,email,phone,consented_at,source,disclosure,evidence,timezone,recorded_by) VALUES($1,$2,$3,now()-interval '1 day','Signed opt-in','New Dawn marketing texts','Signed record fixture','America/New_York','fixture')",[randomUUID(),email,phone]);
    await processDripEmails({templateTextsOnly:true,force:true,campaignId:id});
    await processDripEmails({templateTextsOnly:true,force:true,campaignId:id});
    assert.equal(providerCalls,1);
    const sends=await pool.query("SELECT status,channel FROM drip_sends WHERE enrollment_id=$1",[id]);
    assert.deepEqual(sends.rows,[{status:'sent',channel:'sms'}]);
    const enrollment=await pool.query("SELECT current_step FROM drip_enrollments WHERE id=$1",[id]); assert.equal(enrollment.rows[0].current_step,1);
  } finally {
    provider.mock.restore(); mock.timers.reset();
    await pool.query("UPDATE drip_campaigns SET is_active=false WHERE id=$1",[id]);
  }
});

test("provider outages and unreadable responses are uncertain; rate limits are known rejections", { skip }, async () => {
  const {sendSmsViaQuo}=await import("../server/quo-service");
  const provider=mock.method(globalThis,"fetch",async () => new Response("unreadable",{status:202}));
  try {
    assert.equal((await sendSmsViaQuo("+14155552671","Fixture")).uncertain,true);
    provider.mock.mockImplementation(async () => { throw new Error("fetch failed"); });
    assert.equal((await sendSmsViaQuo("+14155552671","Fixture")).uncertain,true);
    provider.mock.mockImplementation(async () => new Response(JSON.stringify({message:'Provider unavailable'}),{status:503}));
    assert.equal((await sendSmsViaQuo("+14155552671","Fixture")).uncertain,true);
    provider.mock.mockImplementation(async () => new Response(JSON.stringify({message:'Rate limited'}),{status:429}));
    const rejection=await sendSmsViaQuo("+14155552671","Fixture"); assert.equal(rejection.success,false); assert.equal(rejection.uncertain,false);
  } finally { provider.mock.restore(); }
});
after(async () => {
  if (server) await new Promise<void>(resolve => server.close(() => resolve()));
  await pool.end();
});
async function request(path: string, body?: unknown, admin = true) {
  return fetch(base+path, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json", ...(admin ? { "x-test-admin": "fixture" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
}
function fixturePhone() { return "+1512"+String(Math.floor(Math.random()*10000000)).padStart(7,"0"); }

test("newsletter-only records stay out of Pipeline and Instantly leads can seed one paused campaign", { skip }, async () => {
  await prepareInbox();
  await pool.query(bookingSchema);
  const id=randomUUID();
  const newsletter=`newsletter-${id}@example.com`;
  const imported=`imported-${id}@example.com`;
  const other=`other-${id}@example.com`;
  await pool.query(`INSERT INTO crm_clients(full_name,email,lead_source,status) VALUES
    ('Newsletter Subscriber',$1,'newsletter','new'),('Newsletter Subscriber',$2,'newsletter','new'),('Morgan Ellis',$3,'apollo','new')`,
  [newsletter,imported,other]);
  await pool.query(`INSERT INTO directory_instantly_leads(id,name,email,phone,company,title,blocked,created_at,seen_at)
    VALUES($1,'Casey Reeves',$2,'','Reeves Co','Broker',false,now(),now())`,[id,imported]);
  await pool.query("INSERT INTO leads(full_name,email,message) VALUES ('Newsletter Subscriber',$1,'[Newsletter Signup] Website footer')",[newsletter]);
  invalidatePipeline();
  const board=(await pipeline()).map(({deal})=>deal);
  assert.ok(!board.some(row=>row.email===newsletter));
  const lead=board.find(row=>row.email===imported)!;
  assert.equal(lead.name,"Casey Reeves");
  assert.equal(lead.stage,"new");
  assert.deepEqual(lead.sources,["Instantly"]);
  assert.deepEqual(board.find(row=>row.email===other)?.sources,["Apollo"]);

  const path="/api/crm/campaign-templates/direct-client/create";
  const target={key:lead.key,email:lead.email};
  const review = await request(path.replace("/create","/review"),target);
  assert.equal(review.status,200);
  const { version, personalized }=await review.json();
  assert.equal(personalized,false);
  const input={name:"Fixture imported lead",includeSms:true,requestKey:randomUUID(),lead:target,reviewVersion:version};
  assert.equal((await request(path,{...input,lead:{...input.lead,email:other}})).status,409);
  const results=await Promise.all([request(path,input),request(path,input)]);
  assert.deepEqual(results.map(response=>response.status).sort(),[200,201]);
  const [first,second]=await Promise.all(results.map(response=>response.json()));
  assert.equal(first.id,second.id);
  const saved=await pool.query("SELECT is_active FROM drip_campaigns WHERE id=$1",[first.id]);
  assert.equal(saved.rows[0].is_active,false);
  const audience=await pool.query("SELECT prospect_email,prospect_name FROM drip_enrollments WHERE campaign_id=$1",[first.id]);
  assert.deepEqual(audience.rows,[{prospect_email:imported,prospect_name:"Casey Reeves"}]);
  const steps=await pool.query("SELECT DISTINCT step_type FROM drip_steps WHERE campaign_id=$1",[first.id]);
  assert.deepEqual(steps.rows,[{step_type:"email"}]);
  const savedPassword=process.env.GMAIL_APP_PASSWORD_DYLAN;
  process.env.GMAIL_APP_PASSWORD_DYLAN="fixture-only-never-used";
  const transport=mock.method(nodemailer,"createTransport",()=>{throw new Error("Paused campaigns must not open a transport");});
  try {
    await processDripEmails({force:true,campaignId:first.id});
    assert.equal(transport.mock.callCount(),0);
  } finally {
    transport.mock.restore();
    if (savedPassword===undefined) delete process.env.GMAIL_APP_PASSWORD_DYLAN;
    else process.env.GMAIL_APP_PASSWORD_DYLAN=savedPassword;
  }
  const sent=await pool.query("SELECT 1 FROM drip_sends s JOIN drip_enrollments e ON e.id=s.enrollment_id WHERE e.campaign_id=$1",[first.id]);
  assert.equal(sent.rowCount,0);
  await pool.query("UPDATE directory_instantly_leads SET blocked=true WHERE id=$1",[id]);
  assert.equal((await request(path,{...input,requestKey:randomUUID()})).status,409);
});

test("library, creation and permissions are admin-only", { skip }, async () => {
  for (const [path,body] of [["/api/crm/campaign-templates",undefined],["/api/crm/campaign-templates/broker-introductions/create",{}],["/api/crm/campaign-templates/broker-introductions/review",{}],["/api/crm/sms-permissions",undefined],["/api/crm/sms-permissions",{}],[`/api/crm/sms-permissions/${randomUUID()}/revoke`,{}]] as const) assert.equal((await request(path,body,false)).status,401);
  const response = await request("/api/crm/campaign-templates");
  assert.equal(response.status,200); assert.equal((await response.json()).templates.length,4);
});
test("all three multi-step templates persist correct audiences and channels as paused drafts", { skip }, async () => {
  for (const [id,audience] of [["broker-introductions","broker"],["attorney-introductions","broker"],["direct-client","client"]]) {
    const response = await request(`/api/crm/campaign-templates/${id}/create`, { name: `Integration ${id}`, includeSms:true, requestKey:randomUUID() });
    assert.equal(response.status,201);
    const campaign = await response.json(); assert.equal(campaign.isActive,false);
    const saved = await pool.query("SELECT * FROM drip_campaigns WHERE id=$1", [campaign.id]);
    assert.equal(saved.rows[0].audience_type,audience); assert.equal(saved.rows[0].template_id,id);
    const steps = await pool.query("SELECT * FROM drip_steps WHERE campaign_id=$1 ORDER BY step_order", [campaign.id]);
    assert.deepEqual(steps.rows.map(s=>s.step_type),["email","email","sms","email","sms","email"]);
    assert.deepEqual(steps.rows.map(s=>s.delay_days),[0,4,7,11,16,21]);
    const enrolled = await pool.query("SELECT count(*)::int AS n FROM drip_enrollments WHERE campaign_id=$1",[campaign.id]); assert.equal(enrolled.rows[0].n,0);
  }
});
test("concurrent retries create one campaign and conflicting reuse is rejected", { skip }, async () => {
  const input = { name:"Idempotent test", includeSms:false, requestKey:randomUUID() };
  const responses = await Promise.all([request("/api/crm/campaign-templates/direct-client/create",input),request("/api/crm/campaign-templates/direct-client/create",input)]);
  const records = await Promise.all(responses.map(r=>r.json())); assert.equal(records[0].id,records[1].id);
  const steps = await pool.query("SELECT * FROM drip_steps WHERE campaign_id=$1 ORDER BY step_order", [records[0].id]); assert.equal(steps.rows.length,4); assert.ok(steps.rows.every(s=>s.step_type==="email"));
  assert.equal((await request("/api/crm/campaign-templates/broker-introductions/create",input)).status,409);
});
test("a failed step insert rolls back the campaign and permits a clean retry", { skip }, async () => {
  const input = { name:"Atomic draft", includeSms:true, requestKey:randomUUID() };
  await pool.query("ALTER TABLE drip_steps ADD CONSTRAINT template_insert_failure CHECK (step_order<>3) NOT VALID");
  try { await assert.rejects(createTemplateCampaign("broker-introductions",input)); }
  finally { await pool.query("ALTER TABLE drip_steps DROP CONSTRAINT template_insert_failure"); }
  const saved = await pool.query("SELECT id FROM drip_campaigns WHERE template_request_key=$1",[input.requestKey]); assert.equal(saved.rows.length,0);
  assert.ok(await createTemplateCampaign("broker-introductions",input));
});
test("invalid and unknown creation requests never write a campaign", { skip }, async () => {
  assert.equal((await request("/api/crm/campaign-templates/direct-client/create",{name:"Test",requestKey:randomUUID(),isActive:true})).status,400);
  assert.equal((await request("/api/crm/campaign-templates/unknown/create",{name:"Test",requestKey:randomUUID()})).status,404);
});
test("phone/email matching and revocation control consent without erasing proof", { skip }, async () => {
  const email=`${randomUUID()}@example.com`, phone="+14155552671";
  const body={email,phone,consentedAt:"2026-09-01T15:00:00Z",source:"Signed opt-in form record",disclosure:"New Dawn marketing texts about franchise business review",evidence:"Stored signed opt-in record reference 1234",timezone:"America/New_York"};
  const response=await request("/api/crm/sms-permissions",body); assert.equal(response.status,201);
  const saved=await response.json();
  assert.equal(smsPermissionIssue(await getTemplateSmsPermission(email,phone)),null);
  assert.ok(smsPermissionIssue(await getTemplateSmsPermission("other@example.com",phone)));
  assert.ok(smsPermissionIssue(await getTemplateSmsPermission(email,"+14155552672")));
  assert.equal((await request(`/api/crm/sms-permissions/${saved.id}/revoke`,{})).status,200);
  assert.ok(smsPermissionIssue(await getTemplateSmsPermission(email,phone)));
  const revoked=await pool.query("SELECT evidence,revoked_at FROM campaign_sms_permissions WHERE id=$1",[saved.id]); assert.equal(revoked.rows[0].evidence,body.evidence); assert.ok(revoked.rows[0].revoked_at);
});
test("inbound email, texts and confirmed meetings stop template outreach", { skip }, async () => {
  const id=randomUUID(),email=`${id}@example.com`;
  const phone=fixturePhone();
  const enrolledAt=new Date(Date.now()-60000);
  assert.equal(await templateRecipientReplied(email,null,enrolledAt),false);
  await pool.query("INSERT INTO contacts(id,first_name,last_name,email,phone) VALUES($1,'Fixture','Person',$2,$3)",[id,email,phone]);
  await pool.query("INSERT INTO contact_activities(contact_id,activity_type,metadata) VALUES($1,'sms_received','{}')",[id]);
  assert.equal(await templateRecipientReplied(email,phone,enrolledAt),true);
  assert.equal(await templateRecipientReplied(email,phone,new Date(Date.now()+60000)),false);
  await pool.query("INSERT INTO meetings(id,invitee_email,invitee_name,status,scheduled_at) VALUES($1,$2,'Fixture Person','confirmed',now())",[randomUUID(),email]);
  assert.equal(await templateRecipientReplied(email,null,new Date(Date.now()+60000)),true);
  assert.equal(await templateRecipientOptedOut(email,phone),false);
  await pool.query("INSERT INTO contact_activities(contact_id,activity_type,metadata) VALUES($1,'sms_received',$2)",[id,JSON.stringify({replyText:"STOP"})]);
  assert.equal(await templateRecipientOptedOut(email,phone),true);
});

test("dispatcher skips unconsented texts and preserves a future email even when forced", { skip }, async () => {
  process.env.GMAIL_APP_PASSWORD_DYLAN="fixture-only-never-used";
  const transport=mock.method(nodemailer,"createTransport",()=> { throw new Error("No provider should be called in this fixture"); });
  const id=randomUUID(),email=`${id}@example.com`;
  const phone=fixturePhone();
  try {
    await pool.query("INSERT INTO prospects(id,name,email,phone,category,location,email_status,email_verified_at) VALUES($1,'Fixture Person',$2,$3,'broker','US','valid',now())",[id,email,phone]);
    await pool.query("INSERT INTO drip_campaigns(id,name,is_active,outreach_policy,template_id) VALUES($1,'No permission fixture',true,'template_drip','broker-introductions')",[id]);
    await pool.query("INSERT INTO drip_steps(id,campaign_id,step_order,delay_days,step_type,subject,body_html) VALUES($1,$3,1,0,'sms','','Text one'),($2,$3,2,0,'sms','','Text two'),($4,$3,3,4,'email','Future','<p>Future</p>')",[randomUUID(),randomUUID(),id,randomUUID()]);
    await pool.query("INSERT INTO drip_enrollments(id,campaign_id,prospect_id,prospect_email,prospect_name,enrolled_at) VALUES($1,$1,$1,$2,'Fixture Person',now()-interval '1 day')",[id,email]);
    await processDripEmails({force:true,campaignId:id});
    const enrollment=await pool.query("SELECT current_step,status FROM drip_enrollments WHERE id=$1",[id]);
    assert.equal(enrollment.rows[0].current_step,2); assert.equal(enrollment.rows[0].status,"active");
    const sends=await pool.query("SELECT channel,status,error_message FROM drip_sends WHERE enrollment_id=$1",[id]);
    assert.equal(sends.rows.length,2); assert.ok(sends.rows.every(s=>s.channel==='sms' && s.status==='skipped' && /permission/.test(s.error_message)));
    await processDripEmails({templateTextsOnly:true,campaignId:id});
    const afterTextSweep=await pool.query("SELECT current_step FROM drip_enrollments WHERE id=$1",[id]); assert.equal(afterTextSweep.rows[0].current_step,2,"text-only sweep cannot release the pending email");
    await pool.query("UPDATE drip_campaigns SET is_active=false WHERE id=$1",[id]);
  } finally { transport.mock.restore(); delete process.env.GMAIL_APP_PASSWORD_DYLAN; }
});

test("dispatcher reconciles uncertain SMS outcomes and suppresses recorded STOP across channels", { skip }, async () => {
  process.env.GMAIL_APP_PASSWORD_DYLAN="fixture-only-never-used";
  const id=randomUUID(),email=`${id}@example.com`,stepId=randomUUID();
  const phone=fixturePhone();
  try {
    await pool.query("INSERT INTO prospects(id,name,email,phone,category,location) VALUES($1,'Stop Fixture',$2,$3,'broker','US')",[id,email,phone]);
    await pool.query("INSERT INTO drip_campaigns(id,name,is_active,outreach_policy,template_id) VALUES($1,'Unknown fixture',true,'template_drip','broker-introductions')",[id]);
    await pool.query("INSERT INTO drip_steps(id,campaign_id,step_order,delay_days,step_type,subject,body_html) VALUES($1,$2,1,0,'sms','','Text')",[stepId,id]);
    await pool.query("INSERT INTO drip_enrollments(id,campaign_id,prospect_id,prospect_email,prospect_name,enrolled_at) VALUES($1,$1,$1,$2,'Stop Fixture',now()-interval '1 day')",[id,email]);
    await pool.query("INSERT INTO drip_sends(enrollment_id,step_id,recipient_email,recipient_name,subject,channel,status) VALUES($1,$2,$3,'Stop Fixture','Text','sms','unknown')",[id,stepId,phone]);
    await processDripEmails({force:true,campaignId:id});
    const held=await pool.query("SELECT current_step,hold_reason FROM drip_enrollments WHERE id=$1",[id]); assert.equal(held.rows[0].current_step,0); assert.match(held.rows[0].hold_reason,/uncertain outcome/);
    await pool.query("INSERT INTO contacts(id,first_name,last_name,email,phone) VALUES($1,'Stop','Fixture',$2,$3)",[id,email,phone]);
    await pool.query("INSERT INTO contact_activities(contact_id,activity_type,metadata) VALUES($1,'sms_received',$2)",[id,JSON.stringify({replyText:'STOP'})]);
    await processDripEmails({force:true,campaignId:id});
    const suppressed=await pool.query("SELECT status FROM drip_enrollments WHERE id=$1",[id]); assert.equal(suppressed.rows[0].status,'suppressed');
    const dnc=await pool.query("SELECT * FROM agent_dnc WHERE email=$1",[email]); assert.ok(dnc.rows.length);
    const count=await pool.query("SELECT count(*)::int AS n FROM drip_sends WHERE enrollment_id=$1",[id]); assert.equal(count.rows[0].n,1);
    await pool.query("UPDATE drip_campaigns SET is_active=false WHERE id=$1",[id]);
  } finally { delete process.env.GMAIL_APP_PASSWORD_DYLAN; }
});

test("Dylan intro creates one paused email and dispatches once through a mock mailbox", { skip }, async () => {
  const input = { name: "Dylan intro fixture", requestKey: randomUUID() };
  const create = () => request("/api/crm/campaign-templates/dylan-intro/create", input);
  const first = await create();
  assert.equal(first.status, 201);
  const { id, isActive } = await first.json();
  assert.equal(isActive, false);
  assert.equal((await (await create()).json()).id, id);
  const steps = await pool.query("SELECT step_type,delay_days FROM drip_steps WHERE campaign_id=$1", [id]);
  assert.deepEqual(steps.rows, [{step_type:"email",delay_days:0}]);
  assert.equal((await pool.query("SELECT 1 FROM drip_enrollments WHERE campaign_id=$1", [id])).rowCount, 0);
  const email = `avery@${id}.example.com`;
  const messages: { from:string; to:string; html:string }[] = [];
  process.env.GMAIL_APP_PASSWORD_DYLAN = "fixture-only-never-used";
  const transport = mock.method(nodemailer, "createTransport", () => ({
    sendMail: async (message: typeof messages[number]) => {
      messages.push(message);
      return { accepted:[email], messageId:"fixture" };
    },
  }));
  try {
    await pool.query("INSERT INTO prospects(id,name,email,category,location,email_status,email_verified_at) VALUES($1,'Avery Ellis',$2,'broker','US','valid',now())",[id,email]);
    await pool.query("INSERT INTO outreach_qualifications(email,status,audience,source_url,reason,role,firm_domain) VALUES($1,'approved','broker','https://example.com','Internal qualification note for a referral partner','broker',$2)",[email,email.split("@")[1]]);
    await pool.query("INSERT INTO drip_enrollments(id,campaign_id,prospect_id,prospect_email,prospect_name,enrolled_at) VALUES($1,$1,$1,$2,'Avery Ellis',now()-interval '1 day')",[id,email]);
    await pool.query("UPDATE drip_campaigns SET is_active=true WHERE id=$1",[id]);
    await processDripEmails({force:true,campaignId:id});
    await processDripEmails({force:true,campaignId:id});
    assert.equal(messages.length,1);
    assert.match(messages[0].from,/Dylan Delaney.*dylan@newdawnfranchising.com/);
    assert.equal(messages[0].to,email);
    assert.match(messages[0].html,/Hi Avery,/);
    assert.match(messages[0].html,/may qualify for an E-2 visa/);
    assert.match(messages[0].html,/We manage day-to-day operations/);
    assert.doesNotMatch(messages[0].html,/commission|compensation|referral fee/i);
    assert.match(messages[0].html,/Unsubscribe/);
    assert.doesNotMatch(messages[0].html,/Internal qualification/);
    assert.equal(messages[0].html.match(/Dylan Delaney/g)?.length,1);
  } finally {
    transport.mock.restore();
    delete process.env.GMAIL_APP_PASSWORD_DYLAN;
    await pool.query("UPDATE drip_campaigns SET is_active=false WHERE id=$1",[id]);
  }
});

test("pipeline review uses only the recipient's authored reply and saves the reviewed sequence once", { skip }, async () => {
  const id = randomUUID(), email = `broker-${id}@example.com`;
  const lead = {key: "email:" + email, email};
  const path = "/api/crm/campaign-templates/broker-introductions";
  const offer = "I’m happy to help buyers and sellers in DFW.\nCheers\nPrivate signature";
  await pool.query(`INSERT INTO lead_inbox_events(id,source,name,email,at,body,intake_interest,outgoing) VALUES
    ($1,'Cold email','Morgan Reed',$2,now()-interval '2 hours',$3,true,false),
    ($4,'Cold email','Morgan Reed',$2,now()-interval '1 hour','Our own message',false,true)`,
    ["inst:"+id, email, offer, "inst:out:"+id]);
  const preview = await request(path+"/review",lead);
  assert.equal(preview.status,200);
  const { template, version, personalized } = await preview.json();
  assert.ok(personalized);
  assert.equal(template.steps[0].subject,"Your offer to help with Dallas–Fort Worth clients");
  assert.match(template.steps[0].body,/your earlier offer to be a resource for buyers or sellers in the Dallas–Fort Worth market/);
  assert.doesNotMatch(template.steps[0].body,/Private signature|Our own message/);
  assert.match(template.steps[1].body,/Which Dallas–Fort Worth areas interest you/);
  const input={ name:"Broker review", requestKey:randomUUID(), lead, reviewVersion:version };
  assert.equal((await request(path+"/create",{...input,reviewVersion:"0".repeat(64)})).status,409);
  const saved=await request(path+"/create",input);
  assert.equal(saved.status,201);
  const draft=await saved.json();
  assert.equal(draft.isActive,false);
  const result=await pool.query(`SELECT subject,body_html,delay_days,personalized_email FROM drip_steps
    JOIN drip_campaigns ON drip_campaigns.id=campaign_id WHERE campaign_id=$1 ORDER BY step_order`,[draft.id]);
  assert.deepEqual(result.rows.map(s=>s.delay_days),[0,4,11,21]);
  assert.equal(result.rows[0].personalized_email,email);
  assert.equal(result.rows[0].subject,template.steps[0].subject);
  assert.match(result.rows[0].body_html,/earlier offer/);
  assert.match(result.rows[1].body_html,/Dallas–Fort Worth/);
  await pool.query("UPDATE lead_inbox_events SET body='Thank you for your email. Our office will be closed beginning Friday.',intake_interest=false WHERE id=$1",["inst:"+id]);
  assert.equal((await request(path+"/create",{...input,requestKey:randomUUID()})).status,409);
  assert.equal((await (await request(path+"/create",input)).json()).id,draft.id);
  const cold=await request("/api/crm/campaign-templates/attorney-introductions/review",lead);
  assert.equal(cold.status,200);
  const attorney=await cold.json();
  assert.equal(attorney.personalized,false);
  assert.match(attorney.template.steps[0].body,/I’m Dylan Delaney with New Dawn Franchising/);
  assert.doesNotMatch(JSON.stringify(attorney.template),/Dallas|your earlier offer/);

  const other = randomUUID();
  await pool.query("INSERT INTO prospects(id,name,email,category,location) VALUES($1,'Different Recipient',$2,'broker','US')",[other,other+"@example.com"]);
  await pool.query("INSERT INTO drip_enrollments(id,campaign_id,prospect_id,prospect_email,prospect_name) VALUES($1,$2,$1,$3,'Different Recipient')",[other,draft.id,other+"@example.com"]);
  await pool.query("UPDATE drip_enrollments SET status='paused' WHERE campaign_id=$1 AND id<>$2",[draft.id,other]);
  await pool.query("UPDATE drip_campaigns SET is_active=true WHERE id=$1",[draft.id]);
  const password=process.env.GMAIL_APP_PASSWORD_DYLAN;
  process.env.GMAIL_APP_PASSWORD_DYLAN="fixture-only";
  const transport=mock.method(nodemailer,"createTransport",()=>{throw new Error("Wrong recipient");});
  try {
    await processDripEmails({force:true,campaignId:draft.id});
    assert.equal(transport.mock.callCount(),0);
    const held=await pool.query("SELECT status,hold_reason FROM drip_enrollments WHERE id=$1",[other]);
    assert.equal(held.rows[0].status,"paused");
    assert.match(held.rows[0].hold_reason,/different lead/);
  } finally {
    transport.mock.restore();
    if (password === undefined) delete process.env.GMAIL_APP_PASSWORD_DYLAN;
    else process.env.GMAIL_APP_PASSWORD_DYLAN=password;
    await pool.query("UPDATE drip_campaigns SET is_active=false WHERE id=$1",[draft.id]);
  }
});

test("Grok can select only supported openings and failure falls back without resending the reply", { skip }, async () => {
  const { reviewIntroduction } = await import("../server/campaign-introduction");
  const { CAMPAIGN_TEMPLATES } = await import("../shared/campaign-templates");
  const email = randomUUID()+"@example.com";
  const lead = { key:"email:"+email, email, name:"Alex Reed", stage:"interested" as const, automatic:"interested" as const,
    company:"",phone:"",country:"",manual:false,reason:"Reply",at:"",firstAt:"" };
  await pool.query(`INSERT INTO lead_inbox_events(id,source,email,at,body) VALUES
    ($1,'Cold email',$2,now(),'Could you explain costs and staffing? Contact me at private@example.com')`, ["inst:"+randomUUID(),email]);
  const previous = process.env.XAI_API_KEY;
  process.env.XAI_API_KEY = "fixture-only";
  let choice="staffing";
  const api=mock.method(globalThis, "fetch", async (url: string | Request, options?: RequestInit) => {
    assert.equal(String(url),"https://api.grok.com/v1/responses");
    const payload=JSON.parse(String(options?.body));
    assert.equal(payload.store,false);
    assert.doesNotMatch(payload.input,/private@example.com/);
    assert.deepEqual(payload.text.format.schema.properties.opening.enum,["costs","staffing","reply"]);
    return Response.json({model:"mock",status:"completed",output:[{type:"message",role:"assistant",
      content:[{type:"output_text",text:JSON.stringify({opening:choice})}]}]});
  });
  const review = (version?: string) => reviewIntroduction(pool,CAMPAIGN_TEMPLATES[1],lead,version);
  try {
    const selected=await review();
    assert.match(selected.note || "", /Grok selected/);
    assert.match(selected.template.steps[0].body,/note about staffing/);
    assert.deepEqual((await review(selected.version)).template,selected.template);
    assert.equal(api.mock.callCount(),1);
    choice="dfw";
    const fallback=await review();
    assert.match(fallback.template.steps[0].body,/note about the costs/);
    assert.doesNotMatch(fallback.template.steps[0].body,/Dallas/);
    await review();
    assert.equal(api.mock.callCount(),2);
    let now = Date.now();
    const clock=mock.method(Date,"now",()=>now);
    try {
      for (const status of [401,429,408]) {
        now += 65_000;
        api.mock.mockImplementation(async () => Response.json({error:{message:"fixture"}},{status,headers:{"retry-after-ms":"1"}}));
        const before = api.mock.callCount();
        const failed = await review();
        assert.ok(api.mock.callCount()>before);
        assert.match(failed.note || "",/local matching/);
        assert.match(failed.template.steps[0].body,/note about the costs/);
      }
    } finally { clock.mock.restore(); }
  } finally {
    api.mock.restore();
    if (previous === undefined) delete process.env.XAI_API_KEY;
    else process.env.XAI_API_KEY = previous;
  }
});
