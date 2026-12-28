import { matchLeadMail, reconcileLeadMail } from "../server/lead-mail-reconcile";
import { leadMailIndex } from "../server/lead-inbox-store";
import { importManualReply } from "../server/manual-lead-mail";
import nodemailer from "nodemailer";
import { Pool } from "pg";
import assert from "node:assert/strict";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { pool } from "../server/db";
import { searchSchema } from "../server/inbox-ai-model";
import { listLeads, readLead, saveEvent, searchLeadMail } from "../server/lead-inbox-store";
import {
  fromInstantly,
  refreshFeed,
  refreshDirectory,
  feedStatus,
} from "../server/lead-inbox-instantly";
import { draftPartnerEmail } from "../server/partner-draft";
import { registerLeadInbox } from "../server/lead-inbox-routes";
import { randomUUID } from "node:crypto";
import { processOutbox, queuePrivateDraft } from "../server/mail-outbox";
import { checkPrivateReminders } from "../server/staff-mailboxes/outbox";
import { staffMailboxSchema } from "../server/staff-mailboxes/schema";
import { seal, tokenBinding, type MailAccess } from "../server/staff-mailboxes/access";
import { getSharedMailboxPassword } from "../server/email-service";
import { saveVerifiedGmailPassword } from "../server/staff-mailboxes/app-password-store";
import { validateMailDelivery } from "../server/mail-compose";
const dsn = process.env.DESK_TEST_DATABASE_URL;
if (!dsn)
  throw Error(
    "Set DESK_TEST_DATABASE_URL to run the inbox PostgreSQL integration test.",
  );
const testPool = new Pool({ connectionString: dsn });
const conn = await testPool.connect();
const sql = (q: string, values: any[] = []) => conn.query(q, values);
await conn.query("BEGIN");
await conn.query("CREATE SCHEMA inbox_test_" + process.pid);
await conn.query("SET LOCAL search_path TO inbox_test_" + process.pid);
(pool as any).query = async (q: any, p: any) =>
  sql(typeof q === "string" ? q : q.text, p || []);
try {
  for (const table of [
    schema.leads,
    schema.crmClients,
    schema.phoneCalls,
    schema.contacts,
    schema.crmDirectEmails,
    schema.crmClientActivities,
    schema.contactActivities,
    schema.agentDnc,
    schema.prospects,
    schema.brokers,
    schema.agentLeads,
    schema.partnerLeads,
    schema.outreachLeads,
    schema.dripSends,
    schema.agentMessages,
    schema.outreachSequenceEvents,
    schema.partnerSequenceEvents,
    schema.callQueue,
    schema.callQueueAttempts,
  ]) {
    const t = getTableConfig(table);
    await sql(
      "CREATE TABLE " +
        t.name +
        " (" +
        t.columns.map((c) => '"' + c.name + '" ' + c.getSQLType()).join(",") +
        ")",
    );
  }
  for (const stmt of staffMailboxSchema) await sql(stmt);
  process.env.STAFF_MAILBOX_ENCRYPTION_KEY = Buffer.alloc(32, 41).toString("base64");
  const add = (table: string, v: Record<string, unknown>) =>
    sql(
      "insert into " +
        table +
        " (" +
        Object.keys(v).join(",") +
        ") values (" +
        Object.keys(v)
          .map((_, i) => "$" + (i + 1))
          .join(",") +
        ")",
      Object.values(v),
    );
  const a = "case@example.com",
    t = "2026-11-02T17:00:00Z";
  await add("leads", {
    id: "w1",
    email: a.toUpperCase(),
    full_name: "Case Smith",
    phone: "(305) 555-0123",
    message: "Information please",
    created_at: t,
  });
  await add("leads", {
    id: "w2",
    email: "newsletter@example.com",
    full_name: "Subscriber",
    message: "[Newsletter Signup] Test",
    created_at: t,
  });
  await add("crm_clients", {
    id: "c1",
    email: a,
    full_name: "Case Smith",
    phone: "+13055550123",
    created_at: t,
  });
  await add("phone_calls", {
    id: "p1",
    direction: "incoming",
    from_number: "+13055550123",
    status: "completed",
    synced_at: "2026-11-04T12:00:00Z",
  });
  await add("phone_calls", {
    id: "p2",
    direction: "inbound",
    from_number: "+13055550124",
    status: "missed",
    synced_at: t,
  });
  const org = "org1";
  const raw = {
    id: "m1",
    thread_id: "thread-1",
    lead: a,
    from_address_email: a,
    eaccount: "dylan@example.org",
    ue_type: 2,
    organization_id: org,
    campaign_id: "c1",
    timestamp_email: "2026-11-03T10:00:00Z",
    subject: "Options",
    body: { text: "The actual reply" },
  };
  assert.equal(fromInstantly(raw, "other"), null);
  const ev = fromInstantly(raw, org)!;
  await saveEvent(ev);
  await saveEvent(ev);
  let l = await listLeads("", "");
  assert.equal(l.leads.length, 2);
  const before = await readLead("email:" + a);
  assert.equal(before?.events.length, 3);
  assert.equal(before?.lead.source, "Website");
  // Manual outreach reads the lead's own stored email, not directory or call rows.
  const introduction = await draftPartnerEmail({ key: "email:" + a, email: a, name: "Case Smith" } as any, "consultant", 0,
    async (_prompt, data: any) => {
      assert.equal(data.evidence.at(-1).body, "The actual reply");
      return { subject: "Your reply", body: "Thanks for the note." };
    });
  assert.equal(introduction.ai?.at, "2026-11-03T10:00:00.000Z");
  assert.equal(introduction.ai?.excerpt, "The actual reply");
  assert.equal(introduction.ai?.followUp, false);
  assert.equal((await listLeads("Case", "Website")).leads.length, 1);
  assert.equal((await listLeads("", "Phone call")).leads.length, 1);
  const routes = new Map<string, Function>();
  registerLeadInbox(
    {
      get: (p: string, ...h: Function[]) => routes.set("GET " + p, h.at(-1)!),
      post: (p: string, ...h: Function[]) => routes.set("POST " + p, h.at(-1)!),
    } as any,
    () => {},
  );
  const invoke = async (method: string, path: string, data: any, adminId = "admin-a", params: Record<string, string> = {}) => {
    const output: any = { status: 200 };
    const res: any = {
      set: () => res,
      status: (n: number) => {
        output.status = n;
        return res;
      },
      json: (j: any) => {
        output.data = j;
      },
    };
    await routes.get(method + " /api/crm/inbox" + path)!(
      { body: data, query: data, session: { adminId }, params },
      res,
      () => {},
    );
    return output;
  };
  for (const method of ["GET", "POST"])
    assert.equal(routes.has(method + " /api/crm/inbox/pipeline-followups"), false);
  {
    const input = {key:"email:"+a, parent:null, to:[a], subject:"Check in",
      text:"Legacy request", requestId:randomUUID(), origin:"pipeline-followup"};
    for (const path of ["/send", "/outbox"])
      assert.equal((await invoke("POST", path, input)).status, 400);
    // Legacy work can arrive from an old instance after prepareInbox has run.
    for (const marker of ["column", "payload"]) {
      const id = randomUUID();
      await sql(`INSERT INTO lead_mail_outbox
        (id,admin_id,fingerprint,payload,recipient_key,recipients,subject,send_at,automation_origin)
        VALUES ($1,'admin-a','test',$2,$3,$4,'Check in',now(),$5)`,
        [id, {...input, origin:marker==="payload" ? input.origin : undefined}, input.key, input.to, marker==="column" ? input.origin : null]);
      let calls = 0;
      const blocked = async (): Promise<never> => { calls++; throw Error("Unexpected delivery"); };
      assert.equal(await processOutbox({validate:blocked,send:blocked}), true);
      assert.equal(calls, 0);
      assert.equal((await sql("SELECT state FROM lead_mail_outbox WHERE id=$1",[id])).rows[0].state,"cancelled");
      assert.equal((await invoke("POST","/outbox/:id/retry",{},"admin-a",{id})).status,409);
    }
  }
  {
    const originalFetch = global.fetch;
    const key = "email:" + a;
    const env = process.env;
    let lookups = 0;
    try {
      process.env = { ...env, APOLLO_API_KEY: "fixture", SEAMLESS_API_KEY: "", LEAD_PDL_API_KEY: "", PEOPLE_DATA_LABS_API_KEY: "", LEAD_WHITEPAGES_API_KEY: "", WHITEPAGES_API_KEY: "" };
      global.fetch = async (_url, opts) => {
        lookups++;
        assert.equal(JSON.parse(String(opts?.body)).email, a);
        return Response.json({ person: { email: a, name: "Case Smith", phone_numbers: [{type:"mobile", sanitized_number:"+14155550102"}] } });
      };
      assert.equal((await invoke("POST", "/find-phone", {key, email:"other@example.com"})).status,400);
      assert.equal((await invoke("POST", "/find-phone", {key:"email:absent@example.com"})).status,404);
      assert.equal(lookups,0);
      const found = await invoke("POST", "/find-phone", {key});
      assert.equal(found.data.candidates[0].number,"+14155550102");
      const saved = await invoke("GET", "/card", {key});
      assert.deepEqual(saved.data.phoneResult, found.data);
      assert.equal(saved.data.lead.phone, before?.lead.phone);
      await invoke("POST", "/find-phone", {key});
      assert.equal(lookups,1);
      const corrected="corrected@example.test";
      await add("lead_pipeline_labels",{anchor:"web:w1",name:"Case Smith",role:"Attorney",admin_id:"operator",contact_email:corrected});
      assert.equal((await invoke("GET","/card",{key})).data.phoneResult,undefined);
      await add("agent_dnc",{email:corrected});
      assert.equal((await invoke("POST","/find-phone",{key})).status,403);
      assert.equal(lookups,1);
      await sql("DELETE FROM agent_dnc WHERE email=$1",[corrected]);
      global.fetch = async (_url, opts) => {
        lookups++;
        assert.equal(JSON.parse(String(opts?.body)).email,corrected);
        return Response.json({ person:{email:corrected, name:"Case Smith",phone_numbers:[{type:"mobile",sanitized_number:"+14155550103"}]} });
      };
      const enriched=await invoke("POST","/find-phone",{key});
      assert.equal(enriched.data.candidates[0].number,"+14155550103");
      assert.equal(lookups,2);
      assert.equal((await readLead(key))?.lead.email,a);
      await sql("DELETE FROM lead_pipeline_labels WHERE anchor='web:w1'");
      await add("agent_dnc", {phone:"415-555-0102"});
      assert.equal((await invoke("GET", "/card", {key})).data.phoneResult.candidates.length,1);
      await add("agent_dnc", {email:a});
      assert.equal((await invoke("POST", "/find-phone", {key})).status,403);
      assert.equal((await invoke("GET", "/card", {key})).data.phoneResult,undefined);
      await sql("DELETE FROM agent_dnc WHERE email=$1 OR phone='415-555-0102'",[a]);
      await sql("SAVEPOINT enrichment");
      const {resumePhoneSearches} = await import("../server/lead-phone-search");
      const {pipelineSQL} = await import("../server/lead-pipeline");
      await sql(`CREATE TABLE signature_requests(client_id text,document_type text,signed_at timestamptz);
        CREATE TABLE staff_booking_receipts(guest_email text,owner_id text,event_id text);
        CREATE TABLE staff_calendar_events(owner_id text,id text,ends_at timestamptz);
        CREATE TABLE pipeline_deals(contact_id text,stage text,moved_at timestamptz);`);
      const email = "mobile@example.com", phone = "+12125550131";
      const target = {key:"email:"+email};
      await saveEvent({...ev,id:"inst:mobile",name:"Gary",email,phone:"",body:"Mobile: 212-555-0131"});
      let submissions=0;
      global.fetch = async url => {
        if (String(url).endsWith("people/match")) {
          submissions++;
          return Response.json({request_id:"123",person:{id:"p",email},phone_enrichment:{status:"pending"}});
        }
        return Response.json({people:[{id:"p",phone_numbers:[]}]});
      };
      const partial = (await invoke("POST","/find-phone",target)).data;
      assert.equal(partial.pending,true);
      assert.equal(partial.candidates[0].number,phone);
      assert.equal(partial.savedMobile,undefined);
      assert.ok(!JSON.stringify(partial).includes("personId"));
      await invoke("POST","/find-phone",target);
      assert.equal(submissions,1);
      await sql(`UPDATE lead_inbox_phone_results SET poll_at=now(),
        pending_search=jsonb_set(pending_search,'{checks,1,job,next}','0') WHERE lead_key=$1`,[target.key]);
      await resumePhoneSearches();
      const finished = (await invoke("GET","/card",target)).data;
      assert.equal(finished.phoneResult.pending,false);
      assert.equal(finished.phoneResult.savedMobile,phone);
      assert.equal(finished.lead.phone,phone);
      assert.equal(submissions,1);
      await sql("UPDATE lead_inbox_phone_results SET checked_at=now()-interval '2 days' WHERE lead_key=$1",[target.key]);
      assert.equal((await invoke("GET","/card",target)).data.phoneResult,undefined);
      assert.equal((await readLead(target.key))?.lead.phone,phone);
      assert.equal((await listLeads(phone,"")).leads[0].key,target.key);
      assert.equal((await sql(pipelineSQL)).rows.find(r=>r.key===target.key).savedMobile,phone);
      await add("agent_dnc",{phone:"212-555-0131"});
      assert.equal((await readLead(target.key))?.lead.phone,"");
      await sql("DELETE FROM agent_dnc WHERE phone='212-555-0131'");
      await sql(`UPDATE lead_inbox_phone_results SET saved_mobile=NULL,checked_at=clock_timestamp(),result=$2
        WHERE lead_key=$1`,[target.key,{checkedAt:partial.checkedAt,candidates:partial.candidates,checks:partial.checks}]);
      assert.equal((await invoke("POST","/find-phone",{...target,saveCheckedAt:new Date(0).toISOString()})).status,409);
      assert.equal((await invoke("POST","/find-phone",{...target,saveCheckedAt:partial.checkedAt})).data.savedMobile,phone);
      assert.equal((await readLead(target.key))?.lead.phone,phone);
      assert.equal(submissions,1);
      await sql("ROLLBACK TO SAVEPOINT enrichment");
      console.log("PASS: delayed enrichment, persistent pipeline and inbox phone, DNC, credit-free recovery.");
      console.log("PASS: phone searches use saved identity, honor suppression and reuse recent results.");
    } finally {
      process.env = env;
      global.fetch = originalFetch;
    }
  }
  let sends = 0;
  const outgoing = {
    ...raw,
    id: "m2",
    to_address_email_list: a,
    ue_type: 3,
    from_address_email: raw.eaccount,
    body: { text: "Thanks for asking." },
    timestamp_email: "2026-11-06T03:00:00Z",
  };
  process.env.INSTANTLY_API_KEY = "fixture";
  global.fetch = (async (url: string, opts: any) => {
    const u = new URL(url);
    let result: any;
    if (u.pathname.endsWith("/workspaces/current"))
      result = { name: "New Dawn Franchising", id: org };
    else if (u.pathname.endsWith("/emails/m1")) result = raw;
    else if (u.pathname.endsWith("/emails/reply")) {
      const b = JSON.parse(opts.body);
      assert.equal(b.reply_to_uuid, "m1");
      assert.equal(b.eaccount, raw.eaccount);
      assert.equal(b.to_address_email_list, undefined);
      sends++;
      result = outgoing;
    } else if (u.pathname.endsWith("/emails"))
      result = {
        items:
          u.searchParams.get("email_type") === "sent"
            ? [
                {
                  ...outgoing,
                  id: "campaign-1",
                  ue_type: 1,
                  lead: "solo@example.net",
                  body: { text: "Original campaign email." },
                },
              ]
            : u.searchParams.get("email_type") === "manual"
              ? []
              : [raw],
      };
    else if (u.pathname.includes("/campaigns/"))
      result = { name: "E-2 brokers" };
    else throw Error("Unexpected " + u.pathname);
    return Response.json(result);
  }) as any;
  await refreshFeed();
  assert.equal(feedStatus.warning, null);
  const request = {
    requestId: randomUUID(),
    key: "email:" + a,
    parent: ev.id,
    text: "Thanks for asking.",
    subject: "Options",
  };
  let send = await invoke("POST", "/send", request);
  assert.deepEqual(send, { status: 200, data: { sent: true } });
  await invoke("POST", "/send", request);
  assert.equal(sends, 1);
  const r = await invoke("GET", "/conversation", { key: "email:" + a });
  assert.equal(r.status, 200);
  assert.equal(r.data.events.length, 4);
  assert.equal(r.data.campaigns.c1, "E-2 brokers");
  assert.equal(r.data.lead.source, "Website");
  // Replying from our sent card must use the inbound message in that thread.
  const fromSent = { ...request, parent: "inst:m2", requestId: randomUUID(),
    to: [a, "partner@example.com"], bcc: ["archive@example.org"] };
  const fixtureFetch = global.fetch;
  let routed = 0;
  global.fetch = (async (url, opts) => {
    if (!String(url).endsWith("/emails/reply")) return fixtureFetch(url, opts);
    const body = JSON.parse(String(opts?.body));
    assert.equal(body.reply_to_uuid, "m1");
    assert.deepEqual(body.additional_recipients, ["partner@example.com"]);
    assert.equal(body.bcc_address_email_list, "archive@example.org");
    routed++;
    return Response.json({ ...outgoing, id: "reply-" + routed,
      to_address_email_list: routed === 1 ? fromSent.to.join(",") : raw.eaccount,
      bcc_address_email_list: "archive@example.org" });
  }) as typeof fetch;
  assert.equal((await invoke("POST","/send",fromSent)).status,200);
  assert.equal((await invoke("POST","/send",{...fromSent,to:["other@example.com"],requestId:randomUUID()})).status,409);
  assert.equal(routed,1);
  assert.equal((await invoke("POST","/send",{...fromSent,requestId:randomUUID()})).status,502);
  assert.equal(routed,2);
  global.fetch = fixtureFetch;
  const originalFetch = global.fetch;
  const sentFixture = {
    ...raw,
    id: "s1",
    ue_type: 1,
    to_address_email_list: a,
    to_address_json: [{ name: "Case Smith" }],
  };
  global.fetch = (async (url: string, options: any) => {
    const u = new URL(url);
    if (u.pathname.endsWith("/analytics/overview")) {
      assert.match(
        u.searchParams.get("start_date") || "",
        /^\d{4}-\d{2}-\d{2}$/,
      );
      return Response.json({ emails_sent_count: 73 });
    }
    if (
      u.pathname.endsWith("/emails") &&
      u.searchParams.get("preview_only") === "true"
    ) {
      assert.equal(u.searchParams.get("lead"), a);
      if (u.searchParams.get("starting_after") === "p2")
        return Response.json({ items: [] });
      const item =
        u.searchParams.get("email_type") === "manual"
          ? { ...sentFixture, ue_type: 3, id: "s2" }
          : sentFixture;
      return Response.json({
        items: [
          item,
          raw,
          { ...sentFixture, organization_id: "different-org" },
          { ...sentFixture, ue_type: 4 },
        ],
        next_starting_after: "p2",
      });
    }
    return originalFetch(url, options);
  }) as any;
  for (const kind of ["sent", "manual"]) {
    const q = { kind, recipient: a };
    const sent = await invoke("GET", "/sent", q);
    assert.equal(sent.status, 200);
    assert.deepEqual(
      sent.data.messages.map((m: any) => [
        m.id,
        m.recipient,
        m.name,
        m.campaign,
      ]),
      [[kind === "sent" ? "s1" : "s2", a, "Case Smith", "E-2 brokers"]],
    );
    assert.equal(sent.data.next, "p2");
    assert.equal(
      (await invoke("GET", "/sent", { ...q, cursor: sent.data.next })).data
        .messages.length,
      0,
    );
  }
  assert.equal((await invoke("GET", "/sent-summary", {})).data.sent, 73);
  const detailId = randomUUID();
  let sentDetail = {
    ...raw,
    id: detailId,
    ue_type: 1,
    body: { text: "Full campaign message", html: "" },
  };
  global.fetch = (async (url: string) => {
    assert(new URL(url).pathname.endsWith("/emails/" + detailId));
    return Response.json(sentDetail);
  }) as any;
  const openSent = () => invoke("GET", "/sent-message", { id: detailId });
  assert.equal((await openSent()).data.body, "Full campaign message");
  sentDetail = {
    ...sentDetail,
    ue_type: 3,
    body: {
      text: "",
      html: "<div>Manual reply</div><div>Second paragraph</div>",
    },
  };
  assert.match((await openSent()).data.body, /Manual reply\nSecond paragraph/);
  sentDetail.ue_type = 2;
  assert.equal((await openSent()).status, 404);
  sentDetail.ue_type = 1;
  sentDetail.organization_id = "other";
  assert.equal((await openSent()).status, 404);
  global.fetch = originalFetch;
  const phoneKey = "tel:3055550124";
  const note = {
    key: phoneKey,
    id: randomUUID(),
    body: "Follow up after the tour.",
  };
  assert.equal((await invoke("POST", "/notes", note)).status, 200);
  assert.equal((await invoke("POST", "/notes", note)).status, 200);
  const setType = (key: string, leadType: string) =>
    invoke("POST", "/lead-type", { key, leadType });
  assert.equal((await readLead(phoneKey))?.lead.leadType, "unassigned");
  assert.equal((await setType(phoneKey, "broker")).status, 200);
  assert.equal((await setType(phoneKey, "unknown")).status, 400);
  assert.equal((await setType("record:missing", "broker")).status, 404);
  const linked = await invoke("POST", "/address", {
    key: "tel:3055550124",
    email: "caller@example.com",
  });
  assert.equal(linked.data.key, "email:caller@example.com");
  assert.equal((await readLead(linked.data.key))?.lead.source, "Phone call");
  assert.equal((await readLead(linked.data.key))?.lead.leadType, "broker");
  const brokers = await invoke("GET", "", {
    source: "Phone call",
    status: "needs_reply",
    sort: "oldest",
    leadType: "broker",
  });
  assert.deepEqual(
    brokers.data.leads.map((l: any) => l.key),
    [linked.data.key],
  );
  assert.equal((await setType(linked.data.key, "direct_client")).status, 200);
  assert.equal(
    (await invoke("GET", "", { leadType: "broker" })).data.leads.length,
    0,
  );
  assert.equal(
    (await invoke("GET", "/card", { key: linked.data.key })).data.lead.leadType,
    "direct_client",
  );
  assert.equal((await setType(linked.data.key, "unassigned")).status, 200);
  assert(
    (await invoke("GET", "", { leadType: "unassigned" })).data.leads.some(
      (l: any) => l.key === linked.data.key,
    ),
  );
  const added = await invoke("POST", "/lead", {
    source: "LinkedIn",
    name: "Case Two",
    note: "LinkedIn DM",
    email: "other@example.com",
    phone: "",
  });
  assert.equal(added.status, 201);
  assert.equal((await listLeads("Case Two", "LinkedIn")).leads.length, 1);
  const card = await invoke("GET", "/card", { key: linked.data.key });
  assert.equal(card.status, 200);
  assert.deepEqual(
    card.data.notes.map((n: any) => n.body),
    [note.body],
  );
  await sql(
    "update crm_clients set notes='Original CRM note',company_name='Fixture Realty' where id='c1'",
  );
  const existing = await invoke("GET", "/card", { key: "email:" + a });
  assert(existing.data.notes.some((n: any) => n.body === "Original CRM note"));
  assert(
    existing.data.details.some((p: any) => p.company === "Fixture Realty"),
  );
  assert.equal(
    (await invoke("GET", "/card", { key: added.data.key })).data.notes[0].body,
    "LinkedIn DM",
  );
  const intake = {
    requestId: randomUUID(),
    name: "New broker",
    email: "NewBroker@example.net",
    phone: "",
    source: "Referral",
    leadType: "broker",
    note: "Asked for the franchise overview.",
  };
  const manual = await invoke("POST", "/lead", intake);
  assert.equal(manual.status, 201);
  assert.equal(manual.data.key, "email:newbroker@example.net");
  assert.equal(
    (await invoke("POST", "/lead", intake)).data.key,
    manual.data.key,
  );
  const manualCard = (await invoke("GET", "/card", { key: manual.data.key }))
    .data;
  assert.equal(manualCard.lead.leadType, "broker");
  assert.equal(manualCard.lead.subject, "Manual lead");
  await sql(
    "UPDATE lead_inbox_events SET source='Other', subject='Other inquiry' WHERE id=$1",
    ["entry:" + intake.requestId],
  );
  const legacy = await readLead(manual.data.key);
  assert.equal(legacy?.events[0].subject, "Manual lead");
  assert.equal(legacy?.lead.source, "Other");
  assert.equal(
    (await listLeads("Manual lead", "Other")).leads[0].key,
    manual.data.key,
  );
  assert.deepEqual(
    manualCard.notes.map((n: any) => n.body),
    [intake.note],
  );
  await add("contacts",{ id:"historical-broker",email:"newbroker@example.net",first_name:"New",last_name:"Broker" });
  await add("contact_activities",{ id:"historical-reply",contact_id:"historical-broker",activity_type:"email_received",
    created_at:"2030-01-01T12:00:00Z",metadata:{inboxSource:"Cold email",subject:"Re: franchise outreach",replyText:"Thanks for reaching out."} });
  const attributed = await readLead(manual.data.key);
  assert.equal(attributed?.lead.source,"Cold email");
  assert.equal(attributed?.events.find(e=>e.id==="activity:historical-reply")?.source,"Cold email");
  assert.equal((await listLeads("newbroker@example.net","Cold email")).leads[0]?.key,manual.data.key);
  const tel = await invoke("POST", "/lead", {
    ...intake,
    requestId: randomUUID(),
    email: "",
    phone: "305-555-0124",
    source: "Phone call",
    leadType: "unassigned",
  });
  assert.equal(tel.data.key, linked.data.key);
  assert.equal(
    (await invoke("POST", "/lead", { ...intake, email: "", phone: "" })).status,
    400,
  );
  const samples = [
    ["Adam", "Stop.", "opt_out"],
    ["Zoe", "No thanks.", "declined"],
    ["Beth", "Please send me the brochure.", "interested"],
    ["Chris", "I am out of office.", "automated"],
    [
      "Dee",
      "Got the email.\n\nOn Friday, Jamie wrote:\n> Reply STOP to opt out.",
      "needs_reply",
    ],
    ["Frank", "Hello", "dnc"],
  ] as const;
  for (const [name, body] of samples) {
    await saveEvent({
      ...ev,
      id: "sample:" + name,
      email: name.toLowerCase() + "@example.net",
      name,
      body,
    });
  }
  await add("agent_dnc", { email: "frank@example.net" });
  await saveEvent({
    ...ev,
    id: "out:adam",
    email: "adam@example.net",
    name: "Adam",
    outgoing: true,
    at: "2026-11-25T10:00:00Z",
    body: "Historical outgoing message",
  });
  for (const [name, , status] of samples) {
    assert.deepEqual(
      (await listLeads(name, "Cold email", undefined, status)).leads.map(
        (l) => l.name,
      ),
      [name],
    );
  }
  assert.equal(
    (await listLeads("Case Smith", "Website", undefined, "waiting")).leads
      .length,
    1,
  );
  const blocked = await invoke("POST", "/send", {
    ...request,
    key: "email:adam@example.net",
    parent: "sample:Adam",
    requestId: randomUUID(),
  });
  assert.equal(blocked.status, 409);
  assert.match(blocked.data.message, /disabled/);
  assert.equal(sends, 1);
  for (let i = 0; i < 52; i++)
    await saveEvent({
      ...ev,
      id: "tie:" + i,
      email: "p" + i + "@example.net",
      name: "Same name",
      body: "Hello",
    });
  for (const sort of ["newest", "oldest", "name"] as const) {
    const first = await listLeads("Same name", "", undefined, "", sort);
    assert(first.next);
    const second = await listLeads("Same name", "", first.next, "", sort);
    assert.equal(
      new Set([...first.leads, ...second.leads].map((l) => l.key)).size,
      52,
    );
    assert.equal(second.leads.length, 2);
  }
  console.log(
    "PASS: all seven statuses, sticky opt-out and send blocking, combined filters, paginated sorts, contact details and persistent notes.",
  );
  console.log(
    "PASS: PostgreSQL timeline, original source, phone/email identity, sender, campaign, reply ID, outbound history, repeat-send guard, LinkedIn intake and search.",
  );
  // Keep the send handler's nested transaction inside the isolated fixture.
  (pool as any).connect = async () => ({
    query: (query: string, values?: any[]) =>
      sql(
        (
          {
            BEGIN: "SAVEPOINT ensure_client",
            COMMIT: "RELEASE SAVEPOINT ensure_client",
            ROLLBACK: "ROLLBACK TO SAVEPOINT ensure_client",
          } as Record<string, string>
        )[query] || query,
        values,
      ),
    release() {},
  });
  const mailbox = "franchising@newdawnfranchising.com";
  const direct = {
    ...request,
    parent: null,
    requestId: randomUUID(),
    subject: "Franchise information",
    text: "Here are the details.",
  };
  delete process.env.GMAIL_APP_PASSWORD_FRANCHISING;
  const missingMailbox = await invoke("POST", "/send", direct);
  assert.equal(missingMailbox.status, 503);
  assert.equal(
    (
      await sql("SELECT id FROM lead_inbox_dispatch WHERE id=$1", [
        direct.requestId,
      ])
    ).rows.length,
    0,
  );
  process.env.GMAIL_APP_PASSWORD_FRANCHISING = "fixture-password";
  let expectedPassword = "fixture-password";
  const messages: any[] = [];
  nodemailer.createTransport = ((options: any) => {
    assert.equal(options.auth.user, mailbox);
    return {
      sendMail: async (mail: any) => {
        assert.equal(options.auth.pass, expectedPassword);
        messages.push(mail);
        assert.match(mail.from, /<franchising@newdawnfranchising\.com>$/);
        assert.equal(mail.replyTo, mailbox);
        if (messages.length === 1)
          assert.ok(mail.html.includes("mailto:" + mailbox));
        if (messages.length <= 2) assert.equal(mail.to, a);
        return { accepted: [a], messageId: mail.messageId };
      },
    };
  }) as typeof nodemailer.createTransport;
  await sql(
    "ALTER TABLE crm_direct_emails ALTER COLUMN id SET DEFAULT gen_random_uuid(), ALTER COLUMN sent_at SET DEFAULT now(), ALTER COLUMN direction SET DEFAULT 'outbound'",
  );
  assert.equal((await invoke("POST", "/send", direct)).status, 200);
  assert.equal((await invoke("POST", "/send", direct)).status, 200);
  assert.equal(messages.length, 1);
  const conversation = (
    await invoke("GET", "/conversation", { key: direct.key })
  ).data;
  assert.equal(conversation.sender, mailbox);
  assert.equal(conversation.senderConfigured, true);
  const delivered = conversation.events.find(
    (e: any) => e.messageId === messages[0].messageId,
  );
  assert.ok(delivered?.outgoing);
  assert.equal(delivered.sender, mailbox);
  assert.equal(delivered.body, direct.text);
  expectedPassword = "abcdefghijklmnop";
  await saveVerifiedGmailPassword(mailbox, expectedPassword, "admin@example.net");
  assert.equal(await getSharedMailboxPassword(), expectedPassword);
  delete process.env.GMAIL_APP_PASSWORD_FRANCHISING;
  assert.equal((await invoke("GET", "/conversation", { key: direct.key })).data.senderConfigured, true);
  assert.equal(
    (
      await invoke("POST", "/send", {
        ...direct,
        parent: delivered.id,
        hasTemplateSignature: true,
        text: "Hi Case,\n\nCan we talk?\n\nDylan\nNew Dawn Franchising\n(346) 597-9994",
        requestId: randomUUID(),
      })
    ).status,
    200,
  );
  assert.equal(messages.length, 2);
  assert.equal(messages[1].inReplyTo, messages[0].messageId);
  assert.equal(messages[1].html.split("(346) 597-9994").length, 2);
  assert.ok(messages[1].html.includes("Dylan<br>New Dawn Franchising"));
  assert.ok(messages[1].html.includes("Unsubscribe"));
  assert.equal(sends, 1);
  console.log(
    "PASS: franchising mailbox, From, Reply-To, signature, lead history, duplicate protection and reply threading.",
  );
  const priorFetch = global.fetch;
  global.fetch = (async (url: string, opts: any) => {
    if (!url.endsWith("/leads/list")) return priorFetch(url, opts);
    const payload = JSON.parse(opts.body);
    const item = {
      id: "inst-only",
      organization: org,
      email: " SOLO@example.net ",
      first_name: "Solo",
      last_name: "Person",
      company_name: "Sun Partners",
      payload: { jobTitle: "Immigration Attorney" },
      status: 1,
      timestamp_created: t,
    };
    return Response.json(
      payload.starting_after
        ? {
            items: [
              { ...item, id: "dupe", email: a },
              {
                ...item,
                id: "unsub",
                email: "blocked@example.net",
                status: -2,
              },
              { ...item, id: "foreign", organization: "other-org" },
            ],
          }
        : { items: [item], next_starting_after: "page2" },
    );
  }) as any;
  await refreshDirectory();
  const directory = await invoke("GET", "/contacts", {
    role: "Attorney",
    source: "Instantly",
  });
  assert.equal(directory.status, 200);
  assert.equal(directory.data.total, 3);
  const directoryMatch = await invoke("GET", "/contacts", {
    q: intake.email,
    source: "CRM",
  });
  assert.deepEqual(
    directoryMatch.data.contacts.map((c: { key: string }) => c.key),
    [manual.data.key],
  );
  assert.equal(
    (await listLeads(intake.email, "")).leads[0].key,
    manual.data.key,
  );
  const both = directory.data.contacts.find((p: any) => p.email === a);
  assert.deepEqual(both.origins.sort(), ["CRM", "Instantly"]);
  const solo = "email:solo@example.net";
  assert.equal(
    (await invoke("GET", "/card", { key: solo })).data.role,
    "Attorney",
  );
  assert.equal(
    (
      await invoke("POST", "/notes", {
        id: randomUUID(),
        key: solo,
        body: "Discuss referral options",
      })
    ).status,
    200,
  );
  assert.equal(
    (await invoke("POST", "/lead-type", { key: solo, leadType: "broker" }))
      .status,
    200,
  );
  assert.equal(
    (await invoke("POST", "/contact-role", { key: solo, role: "Consultant" }))
      .status,
    200,
  );
  const edited = (await invoke("GET", "/card", { key: solo })).data;
  assert.equal(edited.role, "Consultant");
  assert.equal(edited.lead.leadType, "broker");
  assert.ok(
    edited.notes.some((n: any) => n.body === "Discuss referral options"),
  );
  assert.equal(
    (
      await invoke("GET", "/contacts", {
        q: "solo@example.net",
        role: "Attorney",
      })
    ).data.total,
    0,
  );
  assert.equal(
    (
      await invoke("GET", "/contacts", {
        q: "solo@example.net",
        role: "Consultant",
      })
    ).data.total,
    1,
  );
  assert.equal((await listLeads("solo@example.net", "")).leads.length, 0);
  await saveEvent({
    ...ev,
    id: "inst:solo-reply",
    name: "Solo",
    email: "solo@example.net",
    body: "Hello!",
  });
  assert.equal(
    (await listLeads("solo@example.net", "")).leads[0].leadType,
    "broker",
  );
  assert.equal(
    (await invoke("GET", "/card", { key: solo })).data.role,
    "Consultant",
  );
  assert.equal(
    (
      await invoke("POST", "/send", {
        ...direct,
        key: "email:blocked@example.net",
        requestId: randomUUID(),
      })
    ).status,
    409,
  );
  console.log(
    "PASS: Instantly pagination, directory-only contacts, normalized email deduplication, role correction, source/role filters, contact notes and blocked sends.",
  );
  const directoryPerson = async (email: string) =>
    (await invoke("GET", "/contacts", { q: email })).data.contacts.find(
      (c: any) => c.email === email,
    );
  const touch = await directoryPerson("solo@example.net");
  const incoming = { key: solo, id: "inst:solo-reply", direction: "inbound" };
  const activityPath = "/contact-activity";
  assert.equal((await invoke("GET",activityPath,incoming)).data.body,"Hello!");
  for (const mismatch of [{key:direct.key},{id:touch.lastContact.id},{direction:"outbound"}]) {
    assert.equal((await invoke("GET",activityPath,{...incoming,...mismatch})).status,404);
  }
  assert.equal((await invoke("GET",activityPath,{...incoming,direction:"invalid"})).status,400);
  assert.equal(touch.lastContact.id, "campaign:campaign-1");
  const getDetail = (key: string, id: string) =>
    invoke("GET", "/contact-activity", { key, id });
  assert.equal(
    (await getDetail(solo, touch.lastContact.id)).data.body,
    "Original campaign email.",
  );
  assert.equal(
    (await getDetail("email:wrong@example.net", touch.lastContact.id)).status,
    404,
  );
  assert.equal(
    (await directoryPerson("blocked@example.net")).lastContact,
    null,
  );
  await sql(
    "UPDATE crm_clients SET address='101 Main St',company_name='Fixture Realty' WHERE id='c1'",
  );
  const profile = (await invoke("GET", "/card", { key: direct.key })).data;
  assert(
    profile.details.some(
      (d: any) => d.address === "101 Main St" && d.company === "Fixture Realty",
    ),
  );
  await sql("UPDATE crm_direct_emails SET sent_at=$1 WHERE message_id=$2", [
    "2032-12-01T08:00:00Z",
    messages[1].messageId,
  ]);
  const lastMail = (await directoryPerson(a)).lastContact;
  assert.equal(lastMail.channel, "Email");
  assert.equal(
    (await getDetail(direct.key, lastMail.id)).data.body,
    "Hi Case,\n\nCan we talk?\n\nDylan\nNew Dawn Franchising\n(346) 597-9994",
  );
  await add("crm_client_activities", {
    id: "sms-qa",
    client_id: "c1",
    activity_type: "sms_sent",
    metadata: { body: "Sent text." },
    created_at: "2033-01-01T11:00:00Z",
  });
  await add("crm_client_activities", {
    id: "in-qa",
    client_id: "c1",
    activity_type: "sms_received",
    metadata: { body: "Later reply", from: "+15185550100" },
    created_at: "2033-01-02T11:00:00Z",
  });
  const linkedSmsConversation = (await invoke("GET", "/conversation", { key: direct.key })).data;
  assert.equal(linkedSmsConversation.events.find((event: any) => event.id === "activity:in-qa").phone, "+15185550100");
  const sms = (await directoryPerson(a)).lastContact;
  assert.equal(sms.id, "activity:sms-qa");
  assert.equal((await getDetail(direct.key, sms.id)).data.body, "Sent text.");
  await add("phone_calls", {
    id: "call-qa",
    crm_client_id: "c1",
    direction: "outbound",
    to_number: "+13055550123",
    status: "completed",
    openphone_created_at: "2033-01-03T11:00:00Z",
    transcript_text: "Called the lead.",
  });
  assert.equal((await directoryPerson(a)).lastContact.channel, "Phone call");
  assert.equal(
    (await getDetail(direct.key, "call:call-qa")).data.body,
    "Called the lead.",
  );
  console.log(
    "PASS: card mailing address, exact campaign, direct email, text and call links, inbound exclusion and empty history.",
  );

  {
    await sql("SAVEPOINT recent_tests");
    // Hold now() fixed at the transaction start, including the exact boundary.
    await sql(`INSERT INTO lead_inbox_events(id,source,name,email,at,body,outgoing)
      SELECT id,source,person,person||'@recent.test',now()-age::interval,body,outgoing FROM (VALUES
        ('web:in','Website','Alex','90 days','Inquiry',false),
        ('gmail:ack:in','Email','Alex','89 days','We received your inquiry',true),
        ('entry:alex','Email','Alex','2 hours','Manual note',false),
        ('mail:old','Email','Old','90 days 1 second','Old',false),
        ('mail:sent','Email','Old','1 day','Checking in',true),
        ('mail:future','Email','Future','-1 day','Soon',false),
        ('sms:in','Text','Beth','4 days','Can we meet?',false),
        ('mail:in','Email','Beth','3 days','Please send details',false),
        ('mail:out','Email','Beth','1 day','Here you go',true),
        ('inst:in','Cold email','Casey','6 days','Yes please',false),
        ('mail:auto','Email','Casey','1 day','I am out of office.',false),
        ('web:bot','Website','Random','1 day',E'Visitor type: Investor\\nGhDaQpUkFoRmTeSt',false),
        ('sms:code','Text','Verification','1 day','Your verification code is 000000.',false),
        ('mail:ack','Email','Receipt','1 day','Thank you for submitting your request.',false),
        ('mail:interested','Email','Refusal','2 days','Yes please',false),
        ('mail:refuse','Email','Refusal','1 day',E'NO\\nFrom: Original sender',false),
        ('mail:list','Email','Removal','1 day','Please remove this email from your list.',false),
        ('mail:bounce','Email','mailer-daemon','1 day','Permanent delivery failure',false),
        ('mail:robot','Email','Robot','1 day','Automatic reply',false),
        ('entry:manual','Text','Manual','1 day','Manual note',false),
        ('call:only','Phone call','Caller','1 day','Missed call',false),
        ('mail:no','Email','Declined','1 day','No thanks.',false),
        ('mail:stop','Email','Stop','2 days','Stop.',false),
        ('mail:dnc','Email','Blocked','1 day','Hello',false),
        ('mail:done','Email','Done','1 day','Hello',false),
        ('mail:snooze','Email','Later','1 day','Hello',false)
      ) AS v(id,source,person,age,body,outgoing)`);
    await add("agent_dnc", { email:"blocked@recent.test" });
    await sql(`INSERT INTO lead_inbox_triage VALUES
      ('admin-a','mail:done','done',NULL), ('admin-a','mail:snooze','snoozed',now()+interval '2 days')`);
    const recentPage = async (recent = "", params = {}) =>
      (await invoke("GET", "", { q:"@recent.test", recent, ...params })).data;
    const overview = await recentPage();
    assert.equal(overview.recent.total, 3);
    assert.equal(overview.recent.unanswered, 2);
    assert.deepEqual(overview.recent.preview.map((p: any) => [p.name,p.needsReply]),
      [["Casey",true],["Alex",true],["Beth",false]]);
    const interested = await recentPage("interested");
    assert.equal(interested.recent.interested, 2);
    assert.deepEqual(interested.leads.map((l: any) => [l.name,l.interest,l.inboundCount,l.needsReply]),
      [["Beth","Requested details",2,false],["Casey","Expressed interest",1,true]]);
    const history = await recentPage("history",{period:"8 months"});
    assert.equal(history.recent.history, history.leads.length);
    assert.ok(history.leads.some((l: any) => l.name === "Old" && l.preview === "Old"));
    assert.ok(history.leads.some((l: any) => l.name === "Done" && l.folder === "done"));
    assert.ok(history.leads.some((l: any) => l.name === "Later" && l.folder === "snoozed"));
    assert.ok(history.leads.some((l: any) => l.name === "Refusal" && l.declined && !l.interest));
    assert.ok(!history.leads.some((l: any) => ["Robot","Manual","Random","Receipt","Future","Verification","Caller"].includes(l.name)));
    assert.equal((await invoke("GET","",{period:"500 years"})).status,400);
    await sql("SAVEPOINT eight_months");
    await sql(`INSERT INTO lead_inbox_events(id,source,email,at,body,intake_interest) VALUES
      ('mail:edge','Email','edge@recent.test',now()-interval '8 months','I am interested in this.',null),
      ('mail:before','Email','before@recent.test',now()-interval '8 months 1 second','I am interested',null),
      ('inst:positive','Cold email','positive@recent.test',now()-interval '7 months','Sounds good',true),
      ('sms:later','Text','negative@recent.test',now()-interval '7 months','I am not interested',null)`);
    const eight = await recentPage("interested",{period:"8 months"});
    assert.deepEqual(eight.leads.map((l: any) => l.email),["beth@recent.test","casey@recent.test","positive@recent.test","edge@recent.test"]);
    assert.equal((await recentPage("history",{period:"6 months"})).leads.length, history.leads.length);
    await sql("ROLLBACK TO SAVEPOINT eight_months");
    const recent = await recentPage("recent");
    assert.deepEqual(recent.leads.map((l: any) => l.name), ["Beth","Casey","Alex"]);
    assert.equal(recent.leads[0].needsReply, false);
    assert.equal(recent.leads[0].preview, "Please send details");
    assert.equal(recent.leads[1].preview, "Yes please");
    assert.equal(recent.leads[2].preview, "Inquiry");
    assert.ok(+new Date(recent.leads[0].receivedAt) < +new Date(recent.leads[0].at));
    assert.deepEqual((await recentPage("unanswered", {sort:"oldest"})).leads.map((l: any) => l.name), ["Alex","Casey"]);
    assert.equal((await recentPage("", {source:"Website"})).recent.total,1);
    assert.equal((await recentPage("", {folder:"done"})).recent,null);
    assert.equal((await invoke("GET", "", {q:"@recent.test"}, "admin-b")).data.recent.total,5);
    await sql(`INSERT INTO lead_inbox_events(id,source,email,at,body) VALUES
      ('mail:back','Email','done@recent.test',now(),'Another question'),
      ('sms:more','Text','beth@recent.test',now(),'Thanks, can we talk?')`);
    assert.equal((await recentPage()).recent.unanswered, 4);
    await sql(`INSERT INTO lead_inbox_events(id,source,email,at,body)
      SELECT 'mail:page'||n,'Email',n||'@recent.test',now(),'Hello' FROM generate_series(1,51) n`);
    const first = await recentPage("unanswered");
    assert.equal(first.recent.unanswered,55);
    assert.equal(first.recent.preview.length,3);
    const second = await recentPage("unanswered", JSON.parse(JSON.stringify(first.next)));
    assert.equal(second.leads.length,5);
    assert.equal(new Set([...first.leads,...second.leads].map(l=>l.key)).size,55);
    await sql(`INSERT INTO lead_inbox_events(id,name,email,source,at,body) VALUES
      ('mail:primary','Alex Rivers','rivers@broker.test','Email',now()-interval '1 day','Can we meet?'),
      ('mail:cc','Copied Partner','rivers@broker.test','Email',now(),'What time?')`);
    const copied = (await invoke("GET", "", {q:"rivers@broker.test", recent:"recent"})).data;
    assert.equal(copied.recent.preview[0].name, "Alex Rivers");
    assert.equal(copied.leads[0].preview, "What time?");
    await sql("ROLLBACK TO SAVEPOINT recent_tests");
    console.log("PASS: 90-day inbound leads, replies, suppression, triage, identity, filters and pagination.");
  }
  const fresh = {
    ...ev,
    id: "triage:first",
    email: "triage-fixture@example.net",
    at: "2034-01-01T10:00:00Z",
    outgoing: false,
  };
  await saveEvent(fresh);
  const triageKey = "email:" + fresh.email;
  const move = (folder: string, fields: Record<string, string> = {}) =>
    invoke("POST", "/triage", { key: triageKey, folder, latestInboundId: fresh.id, ...fields });
  const page = (folder: "inbox" | "done" | "snoozed", adminId = "admin-a") =>
    listLeads(fresh.email, "", undefined, "", "newest", "", adminId, folder);
  assert.equal((await move("done", { forAccount: "other@example.test" })).status, 403);
  assert.equal((await move("done")).status, 200);
  assert.deepEqual((await page("inbox")).counts, { inbox: 0, done: 1, snoozed: 0 });
  assert.equal((await page("inbox")).leads.length, 0);
  assert.equal((await page("done")).leads[0].latestInboundId, fresh.id);
  assert.equal((await page("inbox", "admin-b")).leads.length, 1);
  assert.equal((await readLead(triageKey, "admin-a"))?.lead.folder, "done");
  const searchCriteria = searchSchema.parse({ terms: [fresh.email], folder: "done", after: "2034-01-01", before: "2034-01-02" });
  assert.deepEqual((await searchLeadMail("admin-a", searchCriteria, "UTC")).map(hit => hit.id), [triageKey]);
  assert.deepEqual(await searchLeadMail("admin-b", searchCriteria, "UTC"), []);
  assert.deepEqual(await searchLeadMail("admin-a", { ...searchCriteria, terms:["nonexistent historical text"] }, "UTC"), []);
  assert.equal((await readLead(triageKey, "admin-b"))?.lead.folder, "inbox");
  assert.equal((await move("snoozed", { snoozedUntil: "2000-01-01T00:00:00Z" })).status, 400);
  const until = new Date(Date.now() + 86_400_000).toISOString();
  assert.equal((await move("snoozed", { snoozedUntil: until })).status, 200);
  assert.equal(new Date((await page("snoozed")).leads[0].snoozedUntil!).toISOString(), until);
  await sql("UPDATE lead_inbox_triage SET snoozed_until=now()-interval '1 minute' WHERE inbound_id=$1", [fresh.id]);
  assert.equal((await page("inbox")).leads.length, 1);
  assert.equal((await move("done")).status, 200);
  assert.equal((await move("inbox")).status, 200);
  assert.equal((await page("done")).leads.length, 0);
  assert.equal((await move("done")).status, 200);
  await saveEvent({ ...fresh, id: "triage:out", at: "2034-01-02T10:00:00Z", outgoing: true });
  assert.equal((await page("done")).leads.length, 1);
  await saveEvent({ ...fresh, id: "triage:next", at: "2034-01-03T10:00:00Z" });
  assert.equal((await page("inbox")).leads[0].latestInboundId, "triage:next");
  assert.equal((await move("done")).status, 409);
  assert.equal((await page("inbox")).leads.length, 1);
  assert.equal((await invoke("POST", "/triage", { key: "email:missing@example.net", folder: "done" })).status, 404);
  console.log("PASS: personal inbox triage, filtered counts, snooze expiry, restoration and concurrent new replies.");

  const queue = (fields: Record<string, unknown> = {}) => invoke("POST", "/outbox", {
    key: "email:outbox@example.net", to: ["outbox@example.net"], parent: null, subject: "Outbox test",
    text: "Is tomorrow a good time?", requestId: randomUUID(), ...fields,
  });
  const cancel = (id: string, owner = "admin-a") =>
    invoke("POST", "/outbox/:id/cancel", {}, owner, { id });
  const due = (id: string) => sql("UPDATE lead_mail_outbox SET send_at=now()-interval '1 minute' WHERE id=$1", [id]);
  const outbox = (view: string, owner = "admin-a") => invoke("GET", "/outbox", { view }, owner);
  const queued = await queue();
  assert.equal(queued.status, 202, JSON.stringify(queued.data));
  assert.ok(Date.parse(queued.data.sendAt) >= Date.now() + 9000);
  assert.equal((await outbox("scheduled", "admin-b")).data.items.length, 0);
  assert.equal((await cancel(queued.data.id, "admin-b")).status, 409);
  assert.equal((await cancel(queued.data.id)).status, 200);
  await due(queued.data.id);
  assert.equal(await processOutbox(), false);

  const fromHandoff=await queue({origin:"lead-intake"});
  assert.equal(fromHandoff.status,202);
  process.env.LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED="false";
  try {
    assert.equal((await queue({origin:"lead-intake"})).status,409);
    const fromCrm=await queue();
    assert.equal(fromCrm.status,202);
    await cancel(fromCrm.data.id);
    await due(fromHandoff.data.id);
    let attempts=0;
    assert.equal(await processOutbox({validate:validateMailDelivery,send:async input=>{attempts++;return {sent:true,key:input.key};}}),true);
    assert.equal(attempts,0);
    const stopped=(await outbox("attention")).data.items.find((row:{id:string})=>row.id===fromHandoff.data.id);
    assert.match(stopped.error,/lead intake is paused/i);
    await cancel(fromHandoff.data.id);
  } finally { delete process.env.LEAD_INTAKE_EXTERNAL_ACTIONS_ENABLED; }

  const scheduledTime = new Date(Date.now() + 3600_000).toISOString();
  const reminderTime = new Date(Date.now() + 86400_000).toISOString();
  const scheduleOptions = { requestId: randomUUID(), sendAt: scheduledTime, remindAt: reminderTime };
  const scheduled = await queue(scheduleOptions);
  assert.equal(scheduled.status, 202);
  assert.equal(new Date(scheduled.data.sendAt).toISOString(), scheduledTime);
  assert.equal((await queue(scheduleOptions)).data.id, scheduled.data.id);
  assert.equal((await queue({ ...scheduleOptions, text: "changed" })).status, 409);
  const later = new Date(Date.now() + 7200_000).toISOString();
  const moved = await invoke("POST", "/outbox/:id/reschedule", { sendAt: later }, "admin-a", { id: scheduled.data.id });
  assert.equal(moved.status, 200);
  assert.equal(new Date(moved.data.sendAt).toISOString(), later);
  assert.ok(new Date(moved.data.remindAt).getTime() > Date.parse(reminderTime));
  await due(scheduled.data.id);
  const outboundCount = messages.length;
  await sql("INSERT INTO agent_dnc(email) VALUES('outbox@example.net')");
  assert.equal(await processOutbox(), true);
  assert.equal((await outbox("attention")).data.items[0].state, "failed");
  assert.equal(messages.length, outboundCount);
  await sql("DELETE FROM agent_dnc WHERE email='outbox@example.net'");
  assert.equal((await invoke("POST", "/outbox/:id/retry", {}, "admin-a", { id: scheduled.data.id })).status, 200);
  await due(scheduled.data.id);
  let deliveries = 0;
  const mockDelivery = {
    validate: validateMailDelivery,
    send: async (input: typeof direct) => {
      deliveries++;
      return { sent: true as const, key: input.key };
    },
  };
  assert.equal(await processOutbox(mockDelivery), true);
  assert.equal(await processOutbox(mockDelivery), false);
  assert.equal(deliveries, 1);
  assert.equal((await cancel(scheduled.data.id)).status, 409);
  await sql("UPDATE lead_mail_outbox SET started_at=now()-interval '1 day',remind_at=now()-interval '1 minute' WHERE id=$1", [scheduled.data.id]);
  const reminded = await listLeads("outbox@example.net", "", undefined, "", "newest", "", "admin-a");
  assert.equal(reminded.leads[0].latestInboundId, "reminder:"+scheduled.data.id);
  assert.equal((await readLead("email:outbox@example.net","admin-a"))?.events[0].id, "reminder:"+scheduled.data.id);
  assert.equal((await listLeads("outbox@example.net","",undefined,"","newest","","admin-b")).leads.length, 0);
  await saveEvent({ ...fresh, id: "outbox:reply", source: "Email", email: "outbox@example.net", at: new Date().toISOString() });
  assert.equal((await readLead("email:outbox@example.net","admin-a"))?.events.some(e => e.id.startsWith("reminder:")), false);
  assert.equal((await outbox("reminders")).data.items[0].reminderReplied, true);
  assert.equal((await invoke("POST", "/outbox/:id/remove-reminder", {}, "admin-a", { id: scheduled.data.id })).status, 200);
  assert.equal((await outbox("reminders")).data.items.length, 0);

  const uncertain = await queue();
  await due(uncertain.data.id);
  assert.equal(await processOutbox({ validate: validateMailDelivery, send: async () => { throw Error("lost provider response"); } }), true);
  assert.equal((await outbox("attention")).data.items[0].state, "unconfirmed");
  assert.equal((await invoke("POST", "/outbox/:id/retry", {}, "admin-a", { id: uncertain.data.id })).status, 409);
  assert.equal(await processOutbox(mockDelivery), false);
  console.log("PASS: queued send grace, schedule, cancel, safe retry, per-admin no-reply reminders and ambiguous delivery.");
  await sql("ALTER TABLE crm_clients ALTER COLUMN id SET DEFAULT gen_random_uuid()");
  const sharedDraft = {
    ...direct, key:"email:buyer@example.org", parent:null, mode:"new", to:["buyer@example.org","partner@example.org"],
    cc:["adviser@example.org"],bcc:["private@example.org"],requestId:randomUUID(),
    attachments:[{filename:"agenda.txt",contentType:"text/plain",data:Buffer.from("Agenda").toString("base64")}]
  };
  const copySent = await invoke("POST","/send",sharedDraft);
  assert.equal(copySent.status,200,JSON.stringify(copySent.data));
  assert.equal(messages.at(-1).to,"buyer@example.org, partner@example.org");
  assert.equal(messages.at(-1).cc,"adviser@example.org");
  assert.equal(messages.at(-1).bcc,"private@example.org");
  assert.equal(messages.at(-1).attachments[0].content.toString(),"Agenda");
  const storedMail = await sql("SELECT m.id, e.recipients,e.cc FROM crm_direct_emails m JOIN lead_mail_envelopes e ON e.event_id='mail:'||m.id WHERE m.message_id=$1",[messages.at(-1).messageId]);
  assert.deepEqual(storedMail.rows[0].recipients,sharedDraft.to);
  assert.deepEqual(storedMail.rows[0].cc,sharedDraft.cc);
  const beforeBlockedCopies = messages.length;
  assert.equal((await invoke("POST","/send",{...sharedDraft,requestId:randomUUID(),bcc:["adam@example.net"]})).status,409);
  assert.equal(messages.length,beforeBlockedCopies);
  assert.equal((await invoke("POST","/send",{...sharedDraft,requestId:randomUUID(),bcc:["invalid,addr"]})).status,400);
  assert.equal((await invoke("POST","/send",{...direct,mode:"forward",parent:delivered.id,to:["forward@example.org"],requestId:randomUUID(),subject:"Fwd: Franchise information"})).status,200);
  assert.equal(messages.at(-1).subject,"Fwd: Franchise information");
  assert.equal(messages.at(-1).inReplyTo,undefined);
  const sharedSent = await invoke("GET","/sent",{kind:"shared",recipient:"partner@example.org"});
  assert.equal(sharedSent.data.messages[0].id,"mail:"+storedMail.rows[0].id);
  assert.equal((await invoke("GET","/sent-message",{id:sharedSent.data.messages[0].id})).data.body,sharedDraft.text);
  const copied=await invoke("POST","/send",{...sharedDraft,mode:"forward",parent:"mail:"+storedMail.rows[0].id,
    to:["forward@example.org"],cc:[],bcc:[],forwardFiles:[0],attachments:[],requestId:randomUUID(),subject:"Fwd: Agenda"});
  assert.equal(copied.status,200,JSON.stringify(copied.data));
  assert.equal(messages.at(-1).attachments[0].content.toString(),"Agenda");
  assert.equal((await invoke("POST","/send",{...direct,mode:"forward",parent:delivered.id,
    to:["forward@example.org"],forwardFiles:[0],requestId:randomUUID()})).status,409);
  const readRequest={...direct,requestId:randomUUID(),trackReads:true};
  assert.equal((await invoke("POST","/send",readRequest)).status,200);
  const pixelToken=messages.at(-1).html.match(/\/l\/mail\/([a-f0-9-]{36})\.gif/)?.[1];
  assert.ok(pixelToken);
  const trackedId="mail:"+(await sql("SELECT id FROM crm_direct_emails WHERE message_id=$1",[messages.at(-1).messageId])).rows[0].id;
  const statusFor=(owner:string)=>invoke("GET","/read-status",{source:"shared",messageKey:trackedId},owner);
  assert.equal((await statusFor("admin-b")).data.receipt,null);
  assert.equal((await statusFor("admin-a")).data.receipt.loads,0);
  const getPixel=async(method:string,userAgent:string)=>{
    const response={set(){return this;},send(value:Buffer){assert.equal(value.toString("ascii",0,3),"GIF");}};
    await routes.get("GET /l/mail/:token.gif")!({method,params:{token:pixelToken},headers:{"user-agent":userAgent}},response);
  };
  await getPixel("HEAD","Mozilla/5.0");await getPixel("GET","curl/8.0");
  assert.equal((await statusFor("admin-a")).data.receipt.loads,0);
  await getPixel("GET","Mozilla/5.0");
  const readReceipt=(await statusFor("admin-a")).data.receipt;
  assert.equal(readReceipt.loads,1);assert.ok(readReceipt.firstOpen);assert.ok(readReceipt.lastOpen);
  assert.equal((await invoke("POST","/send",{...sharedDraft,requestId:randomUUID(),trackReads:true})).status,400);
  console.log("PASS: explicit single-recipient image tracking, owner-only read evidence, scanner/HEAD handling.");
  console.log("PASS: standalone compose, all envelope recipients, Bcc privacy, attachment bytes, suppressed copies, forwarding and shared Sent history.");

  // An Instantly conversation can be answered from the signed-in staff member's
  // own Gmail. Neither the original campaign nor the shared SMTP account sends.
  const workSender = "staff@newdawnfranchising.com";
  const workAccount = randomUUID();
  const original = { ...ev, id: "inst:work-inbound", email: "buyer@example.org",
    messageId: "<prior-message@example.org>", subject: "Meeting", sender: "outreach@example.org" };
  await saveEvent(original);
  const workReply = { ...request, key: "email:" + original.email, parent: original.id,
    mode: "reply", workSender, requestId: randomUUID(), to: [original.email] };
  assert.equal((await invoke("POST", "/outbox", workReply, workSender)).status, 409);
  const workTokens = {access:"staff-test", refresh:"test", expires:Date.now()+3600_000};
  await sql("INSERT INTO staff_mailboxes(id,owner_id,provider,email,tokens) VALUES($1,$2,'google',$2,$3)",
    [workAccount, workSender, seal(JSON.stringify(workTokens),tokenBinding(workSender,"google",workSender))]);
  assert.equal((await invoke("POST","/outbox",workReply,"other@newdawnfranchising.com")).status,403);
  const originalCount = messages.length;
  const workJob = await invoke("POST", "/outbox", workReply, workSender);
  assert.equal(workJob.status,202,JSON.stringify(workJob.data));
  assert.equal(workJob.data.mailboxEmail, workSender);
  const sentMime: Buffer[] = [];
  global.fetch = (async (url: string, opts: RequestInit) => {
    assert.equal(url, "https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    assert.equal(opts.method, "POST");
    assert.equal(new Headers(opts.headers).get("Authorization"), "Bearer staff-test");
    sentMime.push(Buffer.from(JSON.parse(String(opts.body)).raw,"base64url"));
    return Response.json({id:"sent-from-work"});
  }) as typeof fetch;
  await due(workJob.data.id);
  assert.equal(await processOutbox(),true);
  assert.equal(sentMime.length,1);
  const parsed = await (await import("mailparser")).simpleParser(sentMime[0]);
  assert.equal(parsed.from?.value[0].address,workSender);
  assert.equal(parsed.replyTo?.value[0].address,workSender);
  assert.equal(parsed.inReplyTo,original.messageId);
  assert.equal(parsed.references,original.messageId);
  assert.equal(parsed.subject,"Re: Meeting");
  assert.doesNotMatch(parsed.text ?? "", /Dylan/);
  assert.equal((await sql("SELECT from_email FROM crm_direct_emails WHERE message_id=$1",[parsed.messageId])).rows[0].from_email,workSender);
  const disconnected = await invoke("POST","/outbox",{...workReply,requestId:randomUUID()},workSender);
  await sql("DELETE FROM staff_mailboxes WHERE id=$1",[workAccount]);
  await due(disconnected.data.id);
  assert.equal(await processOutbox(),true);
  assert.equal((await outbox("attention",workSender)).data.items[0].state,"failed");
  assert.equal(sentMime.length,1);
  assert.equal(messages.length,originalCount);
  console.log("PASS: personal Gmail replies on Instantly messages, sender ownership, threading and disconnect protection.");

  // Provider responses are entirely local. Each draft belongs to the account's actual owner.
  const ownerEmail = "owner@example.org";
  for (const provider of ["google", "microsoft"] as const) {
    const account = randomUUID(), draftId = "private-draft";
    const access: MailAccess = { email: ownerEmail, provider, accessToken: "fixture-token" };
    const tokens = {access:access.accessToken, refresh:"fixture-refresh", expires:Date.now()+3600_000};
    await sql("INSERT INTO staff_mailboxes(id,owner_id,provider,email,tokens) VALUES($1,$2,$3,$4,$5)",
      [account, ownerEmail, provider, ownerEmail, seal(JSON.stringify(tokens),tokenBinding(ownerEmail,provider,ownerEmail))]);
    let version = "initial", providerSends = 0, hasReply = false;
    global.fetch = (async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      assert.ok(url.startsWith(provider === "google" ? "https://gmail.googleapis.com/" : "https://graph.microsoft.com/"));
      if ((path.endsWith("/drafts/send") || path.endsWith("/send")) && options.method === "POST") {
        providerSends++;
        return Response.json(provider === "google" ? { id:"sent", threadId:"delivered-thread" } : {});
      }
      if (path.endsWith("/drafts/"+draftId)) return Response.json({message:{id:version, threadId:"draft-thread",
        payload:{headers:[{name:"To",value:"Person <private@example.net>"},{name:"Subject",value:"Private message"}]}}});
      if (path.endsWith("/messages/"+draftId)) return Response.json({isDraft:true,changeKey:version,conversationId:"draft-thread",
        subject:"Private message",toRecipients:[{emailAddress:{address:"private@example.net"}}]});
      const now = Date.now();
      if (path.includes("/threads/")) return Response.json({messages:[{id:"sent",threadId:"delivered-thread",internalDate:now-500,payload:{headers:[{name:"From",value:ownerEmail}]}},
        ...(hasReply ? [{id:"reply",internalDate:now,payload:{headers:[{name:"From",value:"private@example.net"}]}}] : [])]});
      assert.ok(path.endsWith("/messages"));
      return Response.json({value:[{id:"sent",receivedDateTime:new Date(now-500).toISOString(),from:{emailAddress:{address:ownerEmail}}},
        ...(hasReply ? [{id:"reply",receivedDateTime:new Date(now).toISOString(),from:{emailAddress:{address:"private@example.net"}}}] : [])]});
    }) as any;
    const draft = {requestId:randomUUID(), mailboxId:account, draftId, mailboxOwner:ownerEmail};
    const queued = await queuePrivateDraft("admin-a",draft,{remindAt:reminderTime},access);
    assert.equal(queued.mailboxId, account);
    assert.equal((await queuePrivateDraft("admin-a",draft,{remindAt:reminderTime},access)).id,queued.id);
    await assert.rejects(queuePrivateDraft("admin-a",{...draft,requestId:randomUUID()},{},access),/already has a send request/);
    version = "edited";
    await due(queued.id);
    assert.equal(await processOutbox(), true);
    assert.equal((await sql("SELECT state FROM lead_mail_outbox WHERE id=$1", [queued.id])).rows[0].state,"failed");
    assert.equal(providerSends,0);
    await cancel(queued.id);
    const next = await queuePrivateDraft("admin-a",{...draft,requestId:randomUUID()},{remindAt:reminderTime},access);
    await due(next.id);
    assert.equal(await processOutbox(),true);
    assert.equal(providerSends,1);
    await sql("UPDATE lead_mail_outbox SET started_at=now()-interval '1 day',remind_at=now()-interval '1 minute' WHERE id=$1",[next.id]);
    assert.equal(await checkPrivateReminders(),true);
    let checked = (await sql("SELECT * FROM lead_mail_outbox WHERE id=$1",[next.id])).rows[0];
    assert.equal(checked.reminder_ready,true);
    assert.equal(checked.thread_id,provider === "google" ? "delivered-thread" : "draft-thread");
    assert.equal((await listLeads("private@example.net","",undefined,"","newest","","admin-a")).leads.length,0);
    hasReply=true;
    await sql("UPDATE lead_mail_outbox SET reminder_checked_at=NULL WHERE id=$1",[next.id]);
    assert.equal(await checkPrivateReminders(),true);
    checked = (await sql("SELECT * FROM lead_mail_outbox WHERE id=$1",[next.id])).rows[0];
    assert.equal(checked.reminder_ready,false);
    assert.equal(checked.reminder_replied,true);
  }
  console.log("PASS: Gmail and Microsoft private draft scheduling, undo, version guards and thread-specific no-reply reminders.");
  const manualBox = "shared@example.org", email = "lead@example.org";
  await saveEvent({ ...fresh, id: "entry:manual", source: "Other", email, name: "Lead", outgoing: false });
  const mail = { mailbox: manualBox, from: email, name: "Lead", messageId: "<one@example.org>", at: new Date(),
    subject: "Inquiry", body: "Hello", to: [manualBox], cc: [], replyTo: [], references: [] };
  assert.ok(await importManualReply(pool, mail));
  assert.equal(await importManualReply(pool, mail), undefined);
  const other = { ...mail, name: "Partner", from: "partner@example.org", messageId: "<two@example.org>", cc: [email] };
  assert.equal(await importManualReply(pool, other), undefined);
  assert.ok(await importManualReply(pool, { ...other, references: [mail.messageId] }));
  const manualThread = await readLead("email:" + email);
  assert.equal(manualThread?.lead.name, "Lead");
  assert.equal(manualThread?.events.length, 3);
  assert.deepEqual(manualThread?.events.find(e => e.name === "Partner")?.replyTo, [other.from]);
  console.log("PASS: manual lead, duplicate prevention, copied participant and reply addressing.");
  const from = "franchising@newdawnfranchising.com";
  const proposalMessage = { uid: 9, seq: 9, labels: new Set(["\\Sent"]), flags: new Set<string>(),
    envelope: { from: [{address:from}], to:[{address:email}], date:new Date(), subject:"Proposal",
      messageId:"<proposal@example.org>" } };
  const idx = await leadMailIndex();
  assert.equal(matchLeadMail(proposalMessage,from,idx)?.email,email);
  assert.equal(matchLeadMail({...proposalMessage,labels:new Set()},from,idx),undefined);
  assert.equal(matchLeadMail({...proposalMessage,flags:new Set(["\\Draft"])},from,idx),undefined);
  assert.equal(matchLeadMail({...proposalMessage,envelope:{...proposalMessage.envelope,to:[{address:"unrelated@example.org"}]}},from,idx),undefined);
  assert.equal(matchLeadMail({...proposalMessage,envelope:{...proposalMessage.envelope,messageId:mail.messageId}},from,idx),undefined);
  assert.equal(matchLeadMail({...proposalMessage,envelope:{...proposalMessage.envelope,subject:"New Dawn staff portal password reset"}},from,idx),undefined);
  const fakeMail = {
    async *fetch(_range: unknown, opts: {source?:boolean}) {
      if (opts.source) yield {uid:9,source:Buffer.from([
        "From: "+from,"To: "+email,"Subject: Proposal","Message-ID: <proposal@example.org>","","Full text"
      ].join("\r\n"))};
      else yield proposalMessage;
    }
  } as unknown as import("imapflow").ImapFlow;
  assert.equal(await reconcileLeadMail(fakeMail,from,true),1);
  assert.equal(await reconcileLeadMail(fakeMail,from,true),0);
  assert.equal((await readLead("email:"+email))?.events.find(e=>e.messageId===proposalMessage.envelope.messageId)?.body,"Full text");
  console.log("PASS: historical sent recovery, safe exclusions and idempotent replay.");

} finally {
  await conn.query("ROLLBACK");
  conn.release();
  await testPool.end();
}
