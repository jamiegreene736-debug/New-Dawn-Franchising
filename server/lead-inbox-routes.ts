import { normalizePhone } from "../shared/workspace-texts";
import { pipeline, chooseStage, editPipelineLabel } from "./lead-pipeline";
import { usableName } from "./pipeline-contacts";
import { stageKeys, type Stage } from "../shared/lead-pipeline";
import { leadMailWarning } from "./lead-mail-reconcile";
import { findLeadPhones } from "./lead-phone-lookup";
import type { InboxLead, LeadPhoneResult } from "../shared/lead-inbox";
import { directText, TextProvider } from "./workspace-text-provider";
import { rememberVerifiedTexts } from "./workspace-texts";
import { registerMailReceipts } from "./mail-read-status";
import { registerMailOutbox } from "./mail-outbox";
import { sharedLeadReplyTicket } from "./reply-presence";
import { deliverMail, mailSendSchema, parseMailBody } from "./mail-compose";
import { randomUUID } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import {
  FRANCHISING_MAILBOX,
  getSharedMailboxPassword,
} from "./email-service";

import {
  sources,
  inboxFolders,
  contactRoles,
  leadStatuses,
  leadTypes,
  leadSorts,
  recentViews,
  recentPeriods,
  type InboxEvent,
} from "../shared/lead-inbox";
import {
  createManualLead,
  listLeads,
  listDirectory,
  readDirectoryActivity,
  prepareInbox,
  readLead,
  setInboxFolder,
} from "./lead-inbox-store";

import {
  connectInstantly,
  refreshDirectory,
  directorySyncMessage,
  addressPattern,
  campaignName,
  listSentEmails,
  readSentEmail,
  sentCampaignSummary,
  feedStatus,
  hydrate,
  InboxError,
  refreshFeed,
} from "./lead-inbox-instantly";

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254)
  .refine((v) => addressPattern.test(v));
const keyField = z.string().min(3).max(400);
const guarded =
  (fn: RequestHandler): RequestHandler =>
  async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    try {
      await fn(req, res, next);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res
          .status(400)
          .json({ message: "Check the contact details and try again." });
        return;
      }
      if (err instanceof InboxError) {
        res.status(err.status).json({ message: err.message });
        return;
      }
      console.error(
        "[Lead inbox]",
        err instanceof Error ? err.name : "request failed",
      );
      res.status(503).json({
        message:
          "The inbox could not complete that request. Refresh and check the conversation.",
      });
    }
  };

export async function recordIncomingText(id: string) {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) return;
  const token = process.env.QUO_API_KEY;
  if (!token || !process.env.QUO_PHONE_NUMBER_ID)
    throw new Error("Quo line is not configured");
  const res = await fetch(
    "https://api.quo.com/v1/messages/" + encodeURIComponent(id),
    { headers: { Authorization: token }, signal: AbortSignal.timeout(7000) },
  );
  if (res.status === 404) return;
  if (!res.ok) throw new Error("Quo message lookup failed");
  const { data: m } = await res.json();
  if (
    m?.id !== id ||
    m.direction !== "incoming" ||
    m.phoneNumberId !== process.env.QUO_PHONE_NUMBER_ID ||
    !m.from
  )
    return;
  const line = process.env.QUO_PHONE_NUMBER_ID;
  const provider = new TextProvider(line, token);
  const message = directText(m, line, await provider.line());
  if (message) await rememberVerifiedTexts(line, [message]);
}

const phoneSearches = new Map<string, Promise<LeadPhoneResult>>();

async function visibleNumbers(result: LeadPhoneResult) {
  if (!result.candidates.length) return result;
  const digits = (n: string) => n.replace(/^\+1(?=\d{10}$)|^\+/, "");
  const { rows } = await pool.query(
    `SELECT DISTINCT digits FROM (
      SELECT regexp_replace(regexp_replace(phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') digits
      FROM agent_dnc WHERE phone IS NOT NULL
    ) suppressed WHERE digits=ANY($1::text[])`,
    [result.candidates.map(c => digits(c.number))],
  );
  const blocked = new Set(rows.map(row => row.digits));
  return {...result, candidates: result.candidates.filter(c => !blocked.has(digits(c.number)))};
}

async function recentPhones(lead: InboxLead, minutes: number): Promise<LeadPhoneResult | undefined> {
  if (["opt_out","dnc"].includes(lead.status)) return;
  const {rows} = await pool.query(
    `SELECT result FROM lead_inbox_phone_results WHERE lead_key=$1 AND name=$2
      AND checked_at > now() - $3::int * interval '1 minute'`,
    [lead.key, lead.name || "", minutes],
  );
  if (rows[0]) return visibleNumbers(rows[0].result);
}

async function lookupIdentity(lead: InboxLead, anchors: string[]) {
  const {rows} = await pool.query(
    "SELECT name,contact_email FROM lead_pipeline_labels WHERE anchor=ANY($1::text[]) ORDER BY changed_at DESC,anchor LIMIT 1",
    [anchors],
  );
  const email = rows[0]?.contact_email || lead.email;
  const name = rows[0]?.name || usableName(lead.name);
  if (email === lead.email) return {...lead,name};
  // Do not reuse another address's cached matches or bypass suppression.
  const blocked = await pool.query(
    `SELECT 1 FROM agent_dnc WHERE lower(trim(email))=$1 OR lower(trim(domain))=split_part($1,'@',2)
     UNION ALL SELECT 1 FROM lead_inbox_events e JOIN lead_inbox_signals s ON s.id=e.id
       WHERE lower(trim(e.email))=$1 AND NOT e.outgoing AND s.signal='opt_out'
     UNION ALL SELECT 1 FROM crm_clients WHERE lower(trim(email))=$1 AND lower(status) IN ('unsubscribed','bounced','opted_out','dnc')
     UNION ALL SELECT 1 FROM contacts WHERE lower(trim(email))=$1 AND lower(status) IN ('unsubscribed','bounced','opted_out','dnc')
     UNION ALL SELECT 1 FROM directory_instantly_leads WHERE email=$1 AND blocked
     UNION ALL SELECT 1 FROM agent_leads WHERE lower(trim(email))=$1 AND dnc
     UNION ALL SELECT 1 FROM partner_leads WHERE lower(trim(email))=$1 AND opted_out
     UNION ALL SELECT 1 FROM outreach_leads WHERE lower(trim(email))=$1 AND opted_out LIMIT 1`,
    [email],
  );
  return {...lead, name, email, key: JSON.stringify([lead.key,email]), status:blocked.rows.length ? "dnc" as const : lead.status};
}

async function runPhoneSearch(lead: InboxLead, events: InboxEvent[]) {
  const recent = await recentPhones(lead, 1);
  if (recent) return recent;
  const result = await visibleNumbers(await findLeadPhones(lead, events));
  await pool.query(
    `INSERT INTO lead_inbox_phone_results(lead_key,name,result) VALUES($1,$2,$3)
     ON CONFLICT(lead_key) DO UPDATE SET name=excluded.name,result=excluded.result,checked_at=clock_timestamp()`,
    [lead.key, lead.name || "", result],
  );
  return result;
}

export function registerLeadInbox(app: Express, auth: RequestHandler, primaryEmail?: string) {
  const path = "/api/crm/inbox";
  app.get(path+"/pipeline-followups",auth,guarded(async(_req,res)=>{
    const {followupSettings}=await import('./pipeline-followups');
    const settings=await followupSettings();
    const {rows}=await pool.query(`SELECT recipient_key AS key,state,error,send_at AS "sendAt",sent_at AS "sentAt" FROM (SELECT DISTINCT ON (recipient_key) recipient_key,state,error,send_at,sent_at FROM lead_mail_outbox WHERE automation_origin='pipeline-followup' ORDER BY recipient_key,created_at DESC) latest`);
    const holds=(await pool.query(`SELECT recipient_key AS key,reason FROM pipeline_followup_holds WHERE checked_at>now()-interval '1 day'`)).rows;
    res.json({enabled:settings.enabled,actions:rows,holds,checkedAt:settings.checked_at,holdReason:settings.hold_reason});
  }));
  app.post(path+"/pipeline-followups",auth,guarded(async(req,res)=>{
    const {enabled}=z.object({enabled:z.boolean()}).strict().parse(req.body);
    const {setFollowups}=await import('./pipeline-followups');
    await setFollowups(enabled,req.session.adminId!);
    res.json({enabled});
  }));
  app.post(path+"/pipeline",auth,guarded(async(req,res)=>{
    const {keys,contactId,q,stage,mode,limit,offset,sort,view,historyScope} = z.object({
      view:z.enum(["history","risk","audit"]).optional(),
      historyScope:z.enum(["all","current","other"]).default("all"),
      sort:z.enum(["latest","oldest"]).default("latest"),offset:z.number().int().nonnegative().default(0),keys:z.array(keyField).max(500).optional(), contactId:keyField.optional(),
      q:z.string().max(200).default(""),stage:z.enum(["",...stageKeys]).default(""),
      mode:z.enum(["all","auto","manual"]).default("all"),limit:z.number().int().min(1).max(1000).default(60)
    }).strict().parse(req.body);
    const selected = keys && new Set(keys);
    const search = q.trim().toLowerCase();
    const counts = Object.fromEntries(stageKeys.map(s=>[s,0])) as Record<Stage,number>;
    const rows = [];
    let total = 0;
    const all = await pipeline();
    const review = {...all.review,history:0,historyCurrent:0,risk:0,audit:0};
    const ordered = sort==="oldest" ? [...all].sort((a,b)=>
      new Date(a.deal.firstAt).getTime()-new Date(b.deal.firstAt).getTime() || a.deal.key.localeCompare(b.deal.key)) : all;
    for (const {deal,contacts} of ordered) {
      if (selected && !selected.has(deal.key) || contactId && !contacts.includes(contactId)) continue;
      if (mode!=="all" && deal.manual !== (mode==="manual")) continue;
      if (search && ![deal.name,deal.email,deal.inboxEmail || "",deal.phone,deal.company,deal.country,deal.role || ""].some(v=>v.toLowerCase().includes(search))) continue;
      counts[deal.stage]++;
      if (deal.historicalInterest) {
        review.history++;
        if (deal.stage==="interested") review.historyCurrent++;
      }
      if (deal.risks?.length) review.risk++;
      if (deal.auditedReplies) review.audit++;
      if (view==="history") {
        if (!deal.historicalInterest) continue;
        if (historyScope==="current" && deal.stage!=="interested") continue;
        if (historyScope==="other" && deal.stage==="interested") continue;
      }
      if (view==="risk" && !deal.risks?.length) continue;
      if (view==="audit" && !deal.auditedReplies) continue;
      if (!view && stage && stage!==deal.stage) continue;
      total++;
      if (total > offset && rows.length < (keys?.length ?? limit)) rows.push(deal);
    }
    if (view!=="risk") review.unmatched=[];
    if (view!=="audit") review.missing=[];
    res.json({counts,total,rows,review});
  }));
  app.post(path+"/pipeline-label",auth,guarded(async(req,res)=>{
    const label = z.string().trim().max(90).regex(/^[^\r\n]*$/);
    const {key,...fields}=z.object({
      key:keyField,name:label.optional(),role:label.optional(),
      email:z.union([emailField,z.literal("")]).optional(),
      phone:z.string().trim().max(50).refine(v=>!v || !!normalizePhone(v)).optional(),
    }).strict().refine(v=>v.name!==undefined || v.role!==undefined || v.email!==undefined || v.phone!==undefined).parse(req.body);
    if (!await editPipelineLabel(key,fields,req.session.adminId!))
      throw new InboxError(404,"Lead not found.");
    res.json({ok:true});
  }));
  app.post(path+"/stage",auth,guarded(async(req,res)=>{
    const {key,stage}=z.object({key:keyField,stage:z.enum(["auto",...stageKeys])}).strict().parse(req.body);
    if (!await chooseStage(key,stage,req.session.adminId!)) return res.status(404).json({message:"Lead not found"});
    res.json({ok:true});
  }));
  registerMailOutbox(app, auth, guarded);
  registerMailReceipts(app, auth);
  app.get(path+"/attachment",auth,guarded(async(req,res)=>{
    const event=keyField.parse(req.query.event),id=z.coerce.number().int().min(0).max(63).parse(req.query.id);
    const {rows}=await pool.query("SELECT filename,bytes FROM lead_mail_files WHERE event_id=$1 AND file_no=$2 AND bytes IS NOT NULL",[event,id]);
    if(!rows.length)throw new InboxError(404,"This attachment is unavailable.");
    res.set("X-Content-Type-Options","nosniff").attachment(rows[0].filename).type("application/octet-stream").send(rows[0].bytes);
  }));
  const timer = setInterval(() => {
    void refreshFeed();
    void refreshDirectory();
  }, 15000);
  timer.unref();
  app.get(
    path,
    auth,
    guarded(async (req, res) => {
      const { q, source, status, leadType, sort, at, key, name, folder, recent, period } = z
        .object({
          q: z.string().max(200).default(""),
          source: z.union([z.enum(sources), z.literal("")]).default(""),
          status: z.union([z.enum(leadStatuses), z.literal("")]).default(""),
          leadType: z.union([z.enum(leadTypes), z.literal("")]).default(""),
          sort: z.enum(leadSorts).default("newest"),
          recent: z.enum(recentViews).default(""),
          period: z.enum(recentPeriods).default("90 days"),
          folder: z.enum(inboxFolders).default("inbox"),
          name: z.string().optional(),
          at: z.string().datetime({ offset: true }).optional(),
          key: keyField.optional(),
        })
        .parse(req.query);
      void refreshFeed();
      const list = await listLeads(
        q,
        source,
        at && key ? { at, key, name } : undefined,
        status,
        sort,
        leadType,
        req.session.adminId!,
        folder,
        recent,
        period,
      );
      res.json({ ...list, status: { ...feedStatus, gmailWarning: leadMailWarning() } });
    }),
  );
  app.post(
    path + "/triage",
    auth,
    guarded(async (req, res) => {
      const { key, folder, snoozedUntil, latestInboundId, forAccount } = z
        .object({
          key: keyField,
          folder: z.enum(inboxFolders),
          forAccount: z.string().email().max(254).optional(),
          snoozedUntil: z.string().datetime({ offset: true }).optional(),
          latestInboundId: z.string().min(1).max(500).optional(),
        })
        .parse(req.body);
      const staff = req.session.adminId === "admin" ? primaryEmail : req.session.adminId;
      if (forAccount && staff?.toLowerCase() !== forAccount.toLowerCase()) {
        throw new InboxError(403, "The signed-in account has changed.");
      }
      if (folder === "snoozed" && (!snoozedUntil || Date.parse(snoozedUntil) <= Date.now())) {
        throw new InboxError(400, "Choose a future time to return this conversation to your inbox.");
      }
      const result = await setInboxFolder(
        req.session.adminId!,
        key,
        folder,
        folder === "snoozed" ? snoozedUntil! : null,
        latestInboundId,
      );
      if (result === "missing") {
        throw new InboxError(404, "Conversation not found in the inbox.");
      }
      if (result === "stale") {
        throw new InboxError(409, "A new reply arrived. Refresh the conversation and try again.");
      }
      res.json({ ok: true });
    }),
  );
  app.get(
    path + "/contacts",
    auth,
    guarded(async (req, res) => {
      const { q, role, source, offset } = z
        .object({
          q: z.string().max(200).default(""),
          role: z.enum(contactRoles).or(z.literal("")).default(""),
          source: z.enum(["CRM", "Instantly", ""]).default(""),
          offset: z.coerce.number().int().min(0).default(0),
        })
        .parse(req.query);
      void refreshDirectory();
      res.json({
        ...(await listDirectory(q, role, source, offset)),
        syncMessage:
          directorySyncMessage ||
          feedStatus.warning ||
          (feedStatus.campaignHistoryPending
            ? "Syncing Instantly email history…"
            : null),
      });
    }),
  );
  app.get(
    path + "/contact-activity",
    auth,
    guarded(async (req, res) => {
      const { key, id, direction } = z
        .object({ key: keyField, id: z.string().min(1).max(400),
          direction: z.enum(["inbound", "outbound"]).default("outbound") })
        .parse(req.query);
      const record = await readDirectoryActivity(key, id, direction);
      if (!record)
        throw new InboxError(
          404,
          "This contact activity is no longer available.",
        );
      res.json(record);
    }),
  );
  app.post(
    path + "/contact-role",
    auth,
    guarded(async (req, res) => {
      const { key, role } = z
        .object({ key: keyField, role: z.enum(contactRoles) })
        .parse(req.body);
      const contact = await readLead(key);
      if (!contact) throw new InboxError(404, "Contact not found.");
      await pool.query(
        "INSERT INTO directory_contact_roles(event_id,role) VALUES($1,$2) ON CONFLICT(event_id) DO UPDATE SET role=excluded.role,updated_at=clock_timestamp()",
        [contact.editAnchor, role],
      );
      res.json({ role });
    }),
  );
  app.get(
    path + "/sent",
    auth,
    guarded(async (req, res) => {
      const { kind, recipient, cursor } = z
        .object({
          kind: z.enum(["sent", "manual", "shared"]).default("sent"),
          recipient: emailField.or(z.literal("")).default(""),
          cursor: z.string().min(1).max(500).optional(),
        })
        .parse(req.query);
      if (kind === "shared") {
        const result = await pool.query(`SELECT 'mail:'||m.id AS id,m.to_email AS recipient,c.full_name AS name,
          m.from_email AS sender,m.subject,m.sent_at AS at,'' AS campaign
          FROM crm_direct_emails m JOIN crm_clients c ON c.id=m.client_id
          WHERE lower(m.from_email)=$1 AND m.direction='outbound' AND m.status NOT IN ('failed','draft','pending','scheduled','bounced')
          AND ($2='' OR $2=ANY(regexp_split_to_array(lower(m.to_email),'[[:space:]]*,[[:space:]]*')))
          AND ($3::text IS NULL OR (m.sent_at,m.id)<(SELECT sent_at,id FROM crm_direct_emails WHERE id=$3))
          ORDER BY m.sent_at DESC,m.id DESC LIMIT 51`,[FRANCHISING_MAILBOX,recipient,cursor]);
        const messages=result.rows.slice(0,50);
        res.json({messages,next:result.rows.length>50 ? messages[messages.length-1].id.slice(5) : null});
        return;
      }
      res.json(await listSentEmails(kind, recipient, cursor));
    }),
  );
  app.get(
    path + "/sent-message",
    auth,
    guarded(async (req, res) => {
      if (typeof req.query.id==="string" && req.query.id.startsWith("mail:")) {
        const result=await pool.query(`SELECT coalesce(nullif(body_text,''),regexp_replace(body_html,'<[^>]+>',' ','g')) AS body
          FROM crm_direct_emails WHERE id=$1 AND lower(from_email)=$2 AND direction='outbound' AND status NOT IN ('failed','draft','pending','scheduled','bounced')`,
          [keyField.parse(req.query.id.slice(5)),FRANCHISING_MAILBOX]);
        if (!result.rows.length) throw new InboxError(404,"This sent email is unavailable.");
        res.json(result.rows[0]);return;
      }
      res.json(await readSentEmail(z.string().uuid().parse(req.query.id)));
    }),
  );
  app.get(
    path + "/sent-summary",
    auth,
    guarded(async (_req, res) => {
      res.json(await sentCampaignSummary());
    }),
  );
  app.post(
    path + "/connection",
    auth,
    guarded(async (req, res) => {
      const { key } = z
        .object({ key: z.string().trim().min(12).max(4096) })
        .parse(req.body);
      await connectInstantly(key);
      res.json({ connected: true });
    }),
  );
  app.post(
    path + "/refresh",
    auth,
    guarded(async (_req, res) => {
      await refreshFeed();
      res.json(feedStatus);
    }),
  );
  app.get(
    path + "/conversation",
    auth,
    guarded(async (req, res) => {
      const key = keyField.parse(req.query.key);
      let conv = await readLead(key, req.session.adminId!);
      if (!conv)
        throw new InboxError(404, "This lead is no longer in the inbox.");
      let warning = null;
      if (
        conv.lead.email &&
        conv.anchors.some(
          (id) => id.startsWith("inst:") || id.startsWith("dir:inst:"),
        )
      ) {
        try {
          await hydrate(conv.lead.email);
          conv = (await readLead(key, req.session.adminId!)) || conv;
        } catch (err) {
          warning =
            err instanceof InboxError
              ? err.message
              : "Some Instantly history could not be loaded.";
        }
      }
      const campaigns: Record<string, string> = {};
      for (const id of new Set(
        conv.events.map((e) => e.campaign).filter(Boolean),
      ))
        campaigns[id] = await campaignName(id);
      const blocked = ["opt_out", "dnc"].includes(conv.lead.status);
      res.json({
        lead: conv.lead,
        events: conv.events,
        replyTicket: sharedLeadReplyTicket(req, conv),
        warning,
        campaigns,
        sender: FRANCHISING_MAILBOX,
        senderConfigured: Boolean(await getSharedMailboxPassword().catch(() => undefined)),
        blocked,
      });
    }),
  );
  app.post(
    path + "/find-phone",
    auth,
    guarded(async (req, res) => {
      const {key} = z.object({key:keyField}).strict().parse(req.body);
      const conv = await readLead(key, req.session.adminId!);
      if (!conv) throw new InboxError(404, "Lead not found.");
      if (["opt_out","dnc"].includes(conv.lead.status))
        throw new InboxError(403, "Phone search is disabled for this contact.");
      const identity = await lookupIdentity(conv.lead, conv.anchors);
      if (["opt_out","dnc"].includes(identity.status))
        throw new InboxError(403, "Phone search is disabled for this contact.");
      if (!emailField.safeParse(identity.email).success)
        throw new InboxError(400, "Add a valid email to identify this contact.");
      const searchKey = JSON.stringify([identity.key,identity.name]);
      let search = phoneSearches.get(searchKey);
      if (!search) {
        search = runPhoneSearch(identity, conv.events).finally(() => phoneSearches.delete(searchKey));
        phoneSearches.set(searchKey, search);
      }
      res.json(await search);
    }),
  );
  app.get(
    path + "/card",
    auth,
    guarded(async (req, res) => {
      const key = keyField.parse(req.query.key);
      const conv = await readLead(key);
      if (!conv) throw new InboxError(404, "Lead not found.");
      const ids = conv.anchors;
      const { email } = conv.lead;
      const profiles = await pool.query(
        `SELECT company_name company,profession role,country,linkedin_url linkedin,phone,investment_amount investment,NULL::text timeline,notes,created_at at,'CRM' origin,id FROM crm_clients
      WHERE ($1<>'' AND lower(trim(email))=$1) OR id IN (SELECT crm_client_id FROM phone_calls WHERE 'call:'||id=ANY($2::text[]))
      UNION ALL SELECT firm_name,job_title,country,linkedin_url,phone,NULL,NULL,notes,created_at,'Contact',id FROM contacts
      WHERE ($1<>'' AND lower(trim(email))=$1) OR 'contact:'||id=ANY($2::text[]) OR 'dir:contact:'||id=ANY($2::text[])
      UNION ALL SELECT NULL,NULL,country,NULL,phone,capital_range,timeline,NULL,created_at,'Website',id FROM leads WHERE 'web:'||id=ANY($2::text[])`,
        [email, ids],
      );
      const { rows: notes } = await pool.query(
        "SELECT id,body,created_at at,'Team note' origin FROM lead_inbox_notes WHERE event_id=ANY($1::text[]) ORDER BY created_at DESC,id",
        [ids],
      );
      for (const p of profiles.rows)
        if (p.notes?.trim())
          notes.push({
            id: p.origin + ":" + p.id,
            body: p.notes,
            at: p.at,
            origin: p.origin,
          });
      for (const p of conv.directoryProfiles) {
        if (p.note?.trim() && !notes.some((n) => n.body === p.note))
          notes.push({ id: p.id, body: p.note, origin: p.origin, at: p.at });
      }
      for (const e of conv.events)
        if (e.id.startsWith("entry:") && e.body.trim())
          notes.push({ id: e.id, body: e.body, at: e.at, origin: "Intake" });
      const campaigns = [];
      for (const id of new Set(
        conv.events.map((e) => e.campaign).filter(Boolean),
      ))
        campaigns.push(await campaignName(id));
      res.json({
        lead: conv.lead,
        role: conv.role,
        phoneResult: await recentPhones(await lookupIdentity(conv.lead, conv.anchors), 24 * 60),
        directoryOrigins: [
          ...new Set(conv.directoryProfiles.map((p) => p.origin)),
        ],
        firstSeen: conv.events[0].at,
        campaigns,
        details: [...profiles.rows, ...conv.directoryProfiles].map(
          ({
            company,
            address,
            role,
            country,
            linkedin,
            phone,
            investment,
            timeline,
          }) => ({
            company,
            address,
            role,
            country,
            linkedin,
            phone,
            investment,
            timeline,
          }),
        ),
        notes: notes.sort(
          (a, b) => new Date(b.at).getTime() - new Date(a.at).getTime(),
        ),
      });
    }),
  );
  app.post(
    path + "/lead-type",
    auth,
    guarded(async (req, res) => {
      const { key, leadType } = z
        .object({ key: keyField, leadType: z.enum(leadTypes) })
        .parse(req.body);
      const conv = await readLead(key);
      if (!conv) throw new InboxError(404, "Lead not found.");
      // Anchoring to an event keeps the tag when a phone-only lead gains an email.
      await pool.query(
        `INSERT INTO lead_inbox_types(event_id,lead_type) VALUES($1,$2)
         ON CONFLICT(event_id) DO UPDATE SET lead_type=excluded.lead_type,updated_at=clock_timestamp()`,
        [conv.editAnchor, leadType],
      );
      res.json({ leadType });
    }),
  );
  app.post(
    path + "/notes",
    auth,
    guarded(async (req, res) => {
      const { key, id, body } = z
        .object({
          key: keyField,
          id: z.string().uuid(),
          body: z.string().trim().min(1).max(8000),
        })
        .parse(req.body);
      const conv = await readLead(key);
      if (!conv) throw new InboxError(404, "Lead not found.");
      // Anchor the note to an event so linking a phone-only lead to an email keeps its notes.
      await pool.query(
        "INSERT INTO lead_inbox_notes(id,event_id,body) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING",
        [id, conv.editAnchor, body],
      );
      res.json({ saved: true });
    }),
  );
  app.post(
    path + "/lead",
    auth,
    guarded(async (req, res) => {
      const input = z
        .object({
          requestId: z.string().uuid().optional(),
          leadType: z.enum(leadTypes).default("unassigned"),
          name: z.string().trim().min(1).max(180),
          email: emailField.or(z.literal("")),
          phone: z.string().trim().max(40),
          source: z.enum(sources),
          note: z.string().trim().max(12000),
        })
        .parse(req.body);
      if (
        !input.email &&
        (!/^[+()\d .-]{7,40}$/.test(input.phone) ||
          input.phone.replace(/\D/g, "").length < 7)
      )
        throw new InboxError(400, "Enter an email or phone number.");
      const key = await createManualLead(
        input.requestId || randomUUID(),
        input,
      );
      res.status(201).json({ key });
    }),
  );
  app.post(
    path + "/address",
    auth,
    guarded(async (req, res) => {
      const { key, email } = z
        .object({ key: keyField, email: emailField })
        .parse(req.body);
      const conv = await readLead(key);
      if (!conv || conv.lead.email)
        throw new InboxError(409, "Refresh this lead before adding an email.");
      await pool.query(
        "INSERT INTO lead_inbox_addresses(identity,email) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [key, email],
      );
      const linked = (
        await pool.query(
          "SELECT email FROM lead_inbox_addresses WHERE identity=$1",
          [key],
        )
      ).rows[0];
      res.json({ key: "email:" + linked.email });
    }),
  );
  app.post(
    path + "/send",
    auth,
    parseMailBody,
    guarded(async (req, res) => {
      const input = mailSendSchema.parse(req.body);
      await deliverMail(input,req.session.adminId);
      res.json({sent:true});
    }),
  );
}
