import nodemailer from "nodemailer";
import { Pool } from "pg";
import assert from "node:assert/strict";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../shared/schema";
import { pool } from "../server/db";
import { listLeads, readLead, saveEvent } from "../server/lead-inbox-store";
import {
  fromInstantly,
  refreshFeed,
  refreshDirectory,
  feedStatus,
} from "../server/lead-inbox-instantly";
import { registerLeadInbox } from "../server/lead-inbox-routes";
import { randomUUID } from "node:crypto";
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
  const invoke = async (method: string, path: string, data: any, adminId = "admin-a") => {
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
      { body: data, query: data, session: { adminId } },
      res,
      () => {},
    );
    return output;
  };
  let sends = 0;
  const outgoing = {
    ...raw,
    id: "m2",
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
    else if (u.pathname.endsWith("/emails/reply")) {
      const b = JSON.parse(opts.body);
      assert.equal(b.reply_to_uuid, "m1");
      assert.equal(b.eaccount, raw.eaccount);
      assert.equal(b.to_address_email_list, a);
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
  const messages: any[] = [];
  nodemailer.createTransport = ((options: any) => {
    assert.equal(options.auth.user, mailbox);
    return {
      sendMail: async (mail: any) => {
        messages.push(mail);
        assert.match(mail.from, /<franchising@newdawnfranchising\.com>$/);
        assert.equal(mail.replyTo, mailbox);
        if (messages.length === 1)
          assert.ok(mail.html.includes("mailto:" + mailbox));
        assert.equal(mail.to, a);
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
    metadata: { body: "Later reply" },
    created_at: "2033-01-02T11:00:00Z",
  });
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
  assert.equal((await move("done")).status, 200);
  assert.deepEqual((await page("inbox")).counts, { inbox: 0, done: 1, snoozed: 0 });
  assert.equal((await page("inbox")).leads.length, 0);
  assert.equal((await page("done")).leads[0].latestInboundId, fresh.id);
  assert.equal((await page("inbox", "admin-b")).leads.length, 1);
  assert.equal((await readLead(triageKey, "admin-a"))?.lead.folder, "done");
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
} finally {
  await conn.query("ROLLBACK");
  conn.release();
  await testPool.end();
}
