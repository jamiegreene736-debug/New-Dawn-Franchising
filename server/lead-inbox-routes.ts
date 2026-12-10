import { createHash, randomUUID } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { z } from "zod";
import { pool } from "./db";
import {
  FRANCHISING_MAILBOX,
  SIGNATURE_SENTINEL,
  getSenderPassword,
  getSenderProfile,
  sendEmailFromSender,
} from "./email-service";

import {
  sources,
  inboxFolders,
  contactRoles,
  leadStatuses,
  leadTypes,
  leadSorts,
  type InboxEvent,
} from "../shared/lead-inbox";
import {
  createManualLead,
  listLeads,
  listDirectory,
  readDirectoryActivity,
  prepareInbox,
  readLead,
  saveEvent,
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
  replyInstantly,
} from "./lead-inbox-instantly";

const mailboxConfigured = () => {
  const profile = getSenderProfile(FRANCHISING_MAILBOX);
  return Boolean(profile && getSenderPassword(profile));
};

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
  await saveEvent({
    id: "sms:" + id,
    source: "Text",
    name: "",
    email: "",
    phone: m.from,
    at: m.createdAt,
    subject: "Text message",
    body: m.text || "Media message",
    outgoing: false,
    sender: "",
    thread: "",
    campaign: "",
    messageId: id,
  });
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n/g, "<br>");
function replySubject(title: string) {
  return /^re:/i.test(title) ? title : "Re: " + title;
}

async function ensureClient(
  email: string,
  name: string,
  phone: string,
  source: string,
) {
  const conn = await pool.connect();
  try {
    await conn.query("BEGIN");
    await conn.query("SELECT pg_advisory_xact_lock(hashtext($1))", [email]);
    let client = (
      await conn.query(
        "SELECT id FROM crm_clients WHERE lower(trim(email))=$1 ORDER BY created_at,id LIMIT 1",
        [email],
      )
    ).rows[0];
    if (!client)
      client = (
        await conn.query(
          "INSERT INTO crm_clients(full_name,email,phone,lead_source) VALUES($1,$2,$3,$4) RETURNING id",
          [name || email, email, phone || null, source],
        )
      ).rows[0];
    await conn.query("COMMIT");
    return client.id as string;
  } catch (err) {
    await conn.query("ROLLBACK");
    throw err;
  } finally {
    conn.release();
  }
}

export function registerLeadInbox(app: Express, auth: RequestHandler) {
  const path = "/api/crm/inbox";
  const timer = setInterval(() => {
    void refreshFeed();
    void refreshDirectory();
  }, 15000);
  timer.unref();
  app.get(
    path,
    auth,
    guarded(async (req, res) => {
      const { q, source, status, leadType, sort, at, key, name, folder } = z
        .object({
          q: z.string().max(200).default(""),
          source: z.union([z.enum(sources), z.literal("")]).default(""),
          status: z.union([z.enum(leadStatuses), z.literal("")]).default(""),
          leadType: z.union([z.enum(leadTypes), z.literal("")]).default(""),
          sort: z.enum(leadSorts).default("newest"),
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
      );
      res.json({ ...list, status: feedStatus });
    }),
  );
  app.post(
    path + "/triage",
    auth,
    guarded(async (req, res) => {
      const { key, folder, snoozedUntil, latestInboundId } = z
        .object({
          key: keyField,
          folder: z.enum(inboxFolders),
          snoozedUntil: z.string().datetime({ offset: true }).optional(),
          latestInboundId: z.string().min(1).max(500).optional(),
        })
        .parse(req.body);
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
      const { key, id } = z
        .object({ key: keyField, id: z.string().min(1).max(400) })
        .parse(req.query);
      const record = await readDirectoryActivity(key, id);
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
          kind: z.enum(["sent", "manual"]).default("sent"),
          recipient: emailField.or(z.literal("")).default(""),
          cursor: z.string().min(1).max(500).optional(),
        })
        .parse(req.query);
      res.json(await listSentEmails(kind, recipient, cursor));
    }),
  );
  app.get(
    path + "/sent-message",
    auth,
    guarded(async (req, res) => {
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
        warning,
        campaigns,
        sender: FRANCHISING_MAILBOX,
        senderConfigured: mailboxConfigured(),
        blocked,
      });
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
    guarded(async (req, res) => {
      const input = z
        .object({
          key: keyField,
          parent: z.string().max(300).nullable(),
          subject: z
            .string()
            .trim()
            .min(1)
            .max(400)
            .regex(/^[^\r\n]+$/),
          text: z.string().trim().min(1).max(50000),
          hasTemplateSignature: z.boolean().optional(),
          requestId: z.string().uuid(),
        })
        .parse(req.body);
      const conv = await readLead(input.key);
      if (!conv || !addressPattern.test(conv.lead.email))
        throw new InboxError(400, "Add the lead’s email first.");
      const { email, name, phone, source } = conv.lead;
      const parent = input.parent
        ? conv.events.find((e) => e.id === input.parent)
        : undefined;
      if (input.parent && !parent)
        throw new InboxError(
          409,
          "Reload the conversation to select the original message.",
        );
      if (["opt_out", "dnc"].includes(conv.lead.status))
        throw new InboxError(409, "Email is disabled for this contact.");
      if (
        parent &&
        !parent.id.startsWith("inst:") &&
        !parent.id.startsWith("mail:") &&
        !(parent.id.startsWith("activity:") && parent.source === "Email")
      ) {
        throw new InboxError(400, "Select an email to reply to.");
      }
      const instant = parent?.id.startsWith("inst:");
      if (!instant && !mailboxConfigured())
        throw new InboxError(
          503,
          "Connect the franchising mailbox before sending.",
        );
      const subject = parent ? replySubject(parent.subject) : input.subject;
      const content = [input.key, input.parent, subject, input.text];
      if (input.hasTemplateSignature && !instant)
        content.push("template-signature");
      const fingerprint = createHash("sha256")
        .update(JSON.stringify(content))
        .digest("hex");
      const claimed = await pool.query(
        "INSERT INTO lead_inbox_dispatch(id,fingerprint) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id",
        [input.requestId, fingerprint],
      );
      if (!claimed.rowCount) {
        const { rows } = await pool.query(
          "SELECT state,fingerprint FROM lead_inbox_dispatch WHERE id=$1",
          [input.requestId],
        );
        if (rows[0]?.state === "sent" && rows[0].fingerprint === fingerprint) {
          res.json({ sent: true });
          return;
        }
        throw new InboxError(
          409,
          "This send is pending or its delivery is unconfirmed. Check the thread before trying again.",
        );
      }
      // The template already includes the editable sign-off. Keep the mailer's normal footer.
      const paragraph =
        input.hasTemplateSignature && !instant
          ? `<p ${SIGNATURE_SENTINEL}>`
          : "<p>";
      const html = paragraph + escapeHtml(input.text) + "</p>";
      const now = new Date().toISOString();
      if (instant && parent) {
        const result = await replyInstantly(parent, subject, html, input.text);
        if (result?.id) {
          const event: InboxEvent = {
            ...parent,
            id: "inst:" + result.id,
            subject,
            body: input.text,
            at: result?.timestamp_email || now,
            outgoing: true,
            messageId: result?.message_id || "",
          };
          await saveEvent(event);
        }
      } else {
        const client = await ensureClient(email, name, phone, source);
        const messageId = "<" + input.requestId + "@newdawnfranchising.com>";
        const ref =
          parent?.messageId && /^<[^<>\s]+>$/.test(parent.messageId)
            ? parent.messageId
            : undefined;
        const result = await sendEmailFromSender(
          FRANCHISING_MAILBOX,
          email,
          subject,
          html,
          undefined,
          undefined,
          { messageId, inReplyTo: ref },
        );
        if (!result.success)
          throw new InboxError(
            502,
            "The mailbox did not confirm delivery. Check Sent before retrying.",
          );
        await pool.query(
          `INSERT INTO crm_direct_emails(client_id,from_email,from_name,to_email,subject,body_html,body_text,message_id)
        VALUES($1,$2,$2,$3,$4,$5,$6,$7)`,
          [
            client,
            FRANCHISING_MAILBOX,
            email,
            subject,
            html,
            input.text,
            result.messageId || messageId,
          ],
        );
      }
      await pool.query(
        "UPDATE lead_inbox_dispatch SET state='sent' WHERE id=$1",
        [input.requestId],
      );
      res.json({ sent: true });
    }),
  );
}
