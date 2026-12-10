import { Router, type ErrorRequestHandler, type Request } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "./db";
import { listLeads, readLead, searchLeadMail } from "./lead-inbox-store";
import {
  MailError,
  getStaffMailboxAccess,
  staffMailboxOwner,
} from "./staff-mailboxes/access";
import { customLabelRoutes, customLabels } from "./inbox-custom-labels";
import { answerInbox, answerOptions } from "./inbox-answer-sources";
import { autoDraftRoutes, draftSettings } from "./inbox-auto-drafts";
import { listMail, readMailThread } from "./staff-mailboxes/provider";
import {
  brief,
  classify,
  draftMail,
  interpretSearch,
  type AiMessage,
} from "./inbox-ai-model";
import type { AiHit, AiTarget, AiGroupHit } from "../shared/inbox-assistant";
import type { AiPreferences } from "../shared/inbox-assistant";
import type { MailMessage } from "../shared/staff-mailboxes";

const target = z.union([
  z
    .object({ compose: z.literal(true), accountId: z.uuid().optional() })
    .strict(),
  z.object({ leadKey: z.string().min(3).max(400) }).strict(),
  z
    .object({ accountId: z.uuid(), threadId: z.string().min(1).max(1024) })
    .strict(),
]);
const tz = z
  .string()
  .max(80)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  })
  .default("UTC");
async function source(req: Request, location: AiTarget) {
  if ("compose" in location) {
    if (location.accountId)
      await getStaffMailboxAccess(staffMailboxOwner(req), location.accountId);
    return { blocked: false, messages: [] as AiMessage[] };
  }
  if ("leadKey" in location) {
    const thread = await readLead(location.leadKey, req.session.adminId!);
    if (!thread) throw new MailError(404, "Conversation not found.");
    return {
      blocked: ["dnc", "opt_out"].includes(thread.lead.status),
      messages: thread.events.map((event) => ({
        from: event.outgoing
          ? event.sender || "New Dawn team"
          : event.name || event.email || "Contact",
        date: new Date(event.at).toISOString(),
        subject: event.subject,
        body: event.body,
      })),
    };
  }
  const access = await getStaffMailboxAccess(
    staffMailboxOwner(req),
    location.accountId,
  );
  const messages = await readMailThread(access, location.threadId);
  if (!messages.length) throw new MailError(404, "Conversation not found.");
  return {
    blocked: false,
    messages: messages
      .map(
        ({ from, date, subject, body }): AiMessage => ({
          from,
          date,
          subject,
          body,
        }),
      )
      .sort((left, right) => Date.parse(left.date) - Date.parse(right.date)),
  };
}
function mailHit(m: MailMessage): AiHit {
  return {
    id: m.threadId,
    name: m.from,
    subject: m.subject,
    preview: m.body.slice(0, 240),
    date: m.date,
  };
}
function uniqueThreads(messages: MailMessage[]) {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (seen.has(message.threadId)) return false;
    seen.add(message.threadId);
    return true;
  });
}
async function categorize(
  owner: string,
  scope: string,
  hits: AiHit[],
): Promise<AiGroupHit[]> {
  if (!hits.length) return [];
  const custom = await customLabels(owner, scope);
  const fingerprint = (h: AiHit) =>
    createHash("sha256")
      .update(JSON.stringify([h.date, h.subject, h.preview, h.name, custom]))
      .digest("hex");
  const { rows } = await pool.query<{
    thread_id: string;
    fingerprint: string;
    category: AiGroupHit["category"];
  }>(
    "SELECT thread_id, fingerprint, category FROM staff_mail_ai_categories WHERE owner_id=$1 AND scope=$2 AND thread_id=ANY($3::text[])",
    [owner, scope, hits.map((h) => h.id)],
  );
  const cached = new Map(rows.map((row) => [row.thread_id, row]));
  const changed = hits.filter(
    (hit) => cached.get(hit.id)?.fingerprint !== fingerprint(hit),
  );
  const labels = await classify(changed, undefined, custom);
  if (labels.length) {
    await pool.query(
      `INSERT INTO staff_mail_ai_categories(owner_id,scope,thread_id,fingerprint,category)
      SELECT $1,$2,* FROM unnest($3::text[],$4::text[],$5::text[])
      ON CONFLICT(owner_id,scope,thread_id) DO UPDATE SET fingerprint=EXCLUDED.fingerprint, category=EXCLUDED.category`,
      [
        owner,
        scope,
        labels.map((l) => l.id),
        labels.map(fingerprint),
        labels.map((l) => l.category),
      ],
    );
  }
  const added = new Map(labels.map((h) => [h.id, h.category]));
  return hits.map((h) => ({
    ...h,
    category: added.get(h.id) ?? cached.get(h.id)!.category,
  }));
}

async function preferences(
  owner: string,
  scope: string,
): Promise<AiPreferences> {
  const { rows } = await pool.query<AiPreferences>(
    'SELECT auto_labels AS "autoLabels",auto_replies AS "autoReplies" FROM staff_mail_ai_settings WHERE owner_id=$1 AND scope=$2',
    [owner, scope],
  );
  return rows[0] ?? { autoLabels: false, autoReplies: false };
}
async function settingOwner(req: Request, accountId?: string) {
  const owner = staffMailboxOwner(req);
  if (accountId) await getStaffMailboxAccess(owner, accountId);
  return owner;
}

export function inboxAssistantRouter(teamDirectory: ReadonlySet<string> = new Set()) {
  const router = Router();
  router.use((_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  router.use(autoDraftRoutes());
  router.use(customLabelRoutes());
  router.get("/sources", (req, res) => {
    res.json({ publicWeb: !!process.env.BRAVE_SEARCH_API_KEY, team: teamDirectory.has(staffMailboxOwner(req)) });
  });
  router.get("/preferences", async (req, res) => {
    const { accountId } = z
      .object({ accountId: z.uuid().optional() })
      .parse(req.query);
    res.json(
      await preferences(await settingOwner(req, accountId), accountId ?? "crm"),
    );
  });
  router.post("/preferences", async (req, res) => {
    const { accountId, setting, enabled } = z
      .object({
        accountId: z.uuid().optional(),
        setting: z.enum(["autoLabels", "autoReplies"]),
        enabled: z.boolean(),
      })
      .parse(req.body);
    const owner = await settingOwner(req, accountId);
    const column = setting === "autoLabels" ? "auto_labels" : "auto_replies";
    const { rows } = await pool.query(
      `INSERT INTO staff_mail_ai_settings(owner_id,scope,${column}) VALUES($1,$2,$3)
      ON CONFLICT(owner_id,scope) DO UPDATE SET ${column}=EXCLUDED.${column}
      RETURNING auto_labels AS "autoLabels",auto_replies AS "autoReplies"`,
      [owner, accountId ?? "crm", enabled],
    );
    res.json(rows[0]);
  });
  router.post("/brief", async (req, res) => {
    const data = z
      .object({ target, automatic: z.boolean().optional() })
      .parse(req.body);
    if (
      data.automatic &&
      !(
        await preferences(
          staffMailboxOwner(req),
          "accountId" in data.target ? (data.target.accountId ?? "crm") : "crm",
        )
      ).autoReplies
    )
      throw new MailError(409, "Automatic reply suggestions are off.");
    const thread = await source(req, data.target);
    if (!thread.messages.length)
      throw new MailError(400, "There are no messages to summarize.");
    res.json(await brief(thread.messages, thread.blocked));
  });
  router.post("/draft", async (req, res) => {
    const data = z
      .object({
        target,
        mode: z.enum(["rewrite", "follow-up", "compose", "continue"]),
        draft: z.string().max(15000).default(""),
        instruction: z.string().max(1500).default(""),
      })
      .parse(req.body);
    if (["rewrite","continue"].includes(data.mode) && !data.draft.trim())
      throw new MailError(400, "Write a draft before rewriting it.");
    const thread = await source(req, data.target);
    if (
      !thread.messages.length &&
      (data.mode === "follow-up" ||
        (!data.draft.trim() && !data.instruction.trim()))
    )
      throw new MailError(
        400,
        "Describe what you want to write or provide a draft.",
      );
    if (thread.blocked)
      throw new MailError(409, "This contact is marked do not contact.");
    const style = "accountId" in data.target && data.target.accountId
      ? (await draftSettings(staffMailboxOwner(req),data.target.accountId)).writingStyle : "";
    res.json(await draftMail(data.mode,thread.messages,data.draft,data.instruction,undefined,style));
  });
  router.post("/search", async (req, res) => {
    const pending = new AbortController();
    res.once("close", () => pending.abort());
    const { query, accountId, timezone, answer } = z
      .object({
        query: z.string().trim().min(2).max(500),
        accountId: z.uuid().optional(),
        timezone: tz,
        answer: answerOptions.optional(),
      })
      .parse(req.body);
    const access = accountId
      ? await getStaffMailboxAccess(staffMailboxOwner(req), accountId)
      : undefined;
    const criteria = await interpretSearch(query, timezone, !!access);
    const respond = async (hits: AiHit[], more = false) => {
      if (pending.signal.aborted) return;
      const owner = staffMailboxOwner(req);
      res.json({ hits, criteria, more, ...(answer ? { answer: await answerInbox({
        question: query, criteria, hits, access, adminId: req.session.adminId!,
        options: answer, owner, signal: pending.signal, canSearchTeam: teamDirectory.has(owner),
      }) } : {}) });
    };
    if (!access) {
      await respond(await searchLeadMail(req.session.adminId!, criteria, timezone));
      return;
    }
    // Search message content at the provider. Its list response only contains a
    // snippet, which may not include the matching phrase from the full body.
    const providerTerms = [...criteria.terms];
    const imapCriteria: { terms: string[]; since?: Date; before?: Date } = {
      terms: criteria.terms,
    };
    for (const [date, lower] of [
      [criteria.after, true],
      [criteria.before, false],
    ] as const) {
      if (!date) continue;
      const instant = new Date(date + "T00:00:00Z");
      // The final check uses the staff member's timezone. Widen the coarse
      // provider-side range around midnight so it cannot exclude local matches.
      instant.setUTCDate(instant.getUTCDate() + (lower ? -1 : 1));
      imapCriteria[lower ? "since" : "before"] = instant;
      providerTerms.push(
        access.provider === "google"
          ? (lower ? "after:" : "before:") +
              Math.floor(instant.getTime() / 1000)
          : (lower ? "received>=" : "received<") +
              instant.toISOString().slice(0, 10),
      );
    }
    const hits = new Map<string, MailMessage>();
    let cursor: string | undefined;
    for (let page = 0; page < 5; page++) {
      if (pending.signal.aborted) return;
      const result = await listMail(access, {
        folder: "all",
        q: providerTerms.join(" "),
        ...(access.transport === "imap" ? { imapCriteria } : {}),
        cursor,
      });
      for (const message of result.messages) {
        const localDate = new Date(message.date).toLocaleDateString("en-CA", { timeZone: timezone });
        if ((!criteria.after || localDate >= criteria.after) && (!criteria.before || localDate < criteria.before) &&
            !hits.has(message.threadId)) hits.set(message.threadId, message);
      }
      cursor = result.next ?? undefined;
      if (!cursor || hits.size >= 40) break;
    }
    await respond([...hits.values()].slice(0, 40).map(mailHit), !!cursor || hits.size > 40);
  });
  router.post("/organize", async (req, res) => {
    const { accountId, automatic } = z
      .object({
        accountId: z.uuid().optional(),
        automatic: z.boolean().optional(),
      })
      .parse(req.body);
    const owner = staffMailboxOwner(req);
    if (automatic && !(await preferences(owner, accountId ?? "crm")).autoLabels)
      throw new MailError(409, "Automatic labels are off.");
    let hits: AiHit[];
    if (accountId) {
      const access = await getStaffMailboxAccess(owner, accountId);
      const result = await listMail(access, { folder: "inbox" });
      hits = uniqueThreads(result.messages).map(mailHit);
    } else {
      const result = await listLeads(
        "",
        "",
        undefined,
        "",
        "newest",
        "",
        req.session.adminId!,
      );
      hits = result.leads.map((l) => ({
        id: l.key,
        name: l.name || l.email || l.phone,
        subject: l.subject,
        preview: l.preview,
        date: l.at,
      }));
    }
    res.json({
      hits: await categorize(owner, accountId ?? "crm", hits.slice(0, 30)),
    });
  });
  const errors: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof MailError) {
      res.status(error.status).json({ message: error.message });
      return;
    }
    if (
      error instanceof z.ZodError &&
      error.issues.some(
        (issue) =>
          issue.path[0] === "target" ||
          [
            "answer", "labels", "setting", "writingStyle", "sourceId", "threadId", "expectedVersion",
            "enabled",
            "automatic",
            "mode",
            "draft",
            "instruction",
            "timezone",
            "query",
            "accountId",
          ].includes(String(issue.path[0])),
      )
    ) {
      res.status(400).json({ message: "Check your request and try again." });
      return;
    }
    const configured =
      process.env.ANTHROPIC_API_KEY ||
      process.env.AI_INTEGRATIONS_OPENAI_API_KEY ||
      process.env.OPENAI_API_KEY;
    res.status(503).json({
      message: configured
        ? "The inbox assistant couldn't complete that request. Try again."
        : "AI is unavailable. Configure the server’s Anthropic or OpenAI connection to use the inbox assistant.",
    });
  };
  router.use(errors);
  return router;
}
