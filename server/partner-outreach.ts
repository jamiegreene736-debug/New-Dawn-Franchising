import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { Deal } from "../shared/lead-pipeline";
import { partnerSteps } from "../shared/partner-templates";
import { contactRestriction, partnerStatus, type PartnerPlan } from "../shared/partner-outreach";
import { pool } from "./db";
import { InboxError } from "./lead-inbox-instantly";
import { invalidatePipeline, pipeline } from "./lead-pipeline";
import { deliverMail, mailSendSchema } from "./mail-compose";
import { draftIntroduction } from "./partner-introduction";

const track = z.enum(["attorney", "consultant"]);
const base = z
  .object({
    key: z.string().min(3).max(400),
    email: z.string().trim().email().max(254),
    revision: z.string().uuid(),
  })
  .strict();
const message = {
  subject: z
    .string()
    .trim()
    .min(1)
    .max(400)
    .regex(/^[^\r\n]+$/),
  text: z.string().trim().min(1).max(12000),
};
const request = z.discriminatedUnion("action", [
  base.extend({ action: z.literal("start"), revision: z.null(), track }),
  base.extend({ action: z.literal("switch"), track }),
  base.extend({ action: z.literal("reschedule"), dueAt: z.string().datetime() }),
  base.extend({ action: z.literal("save"), ...message }),
  base.extend({ action: z.literal("send"), confirmed: z.literal(true), ...message }),
  base.extend({ action: z.literal("draft") }),
  base.extend({ action: z.enum(["pause", "resume", "skip", "rebind", "verified"]) }),
]);

export async function partnerPlans() {
  const { rows } = await pool.query<{ lead_key: string; plan: PartnerPlan }>(
    "SELECT lead_key, plan FROM lead_partner_outreach",
  );
  return new Map(rows.map((row) => [row.lead_key, row.plan]));
}

// A corrected address can have a separate inbox thread. Honor both histories.
export function partnerDeal(deal: Deal, recipient?: Deal): Deal {
  if (!recipient || recipient.key === deal.key) return deal;
  return {
    ...deal,
    lastInboundAt: [recipient.lastInboundAt, deal.lastInboundAt].sort().filter(Boolean).pop(),
    reviewOnly: deal.reviewOnly || !!contactRestriction(recipient),
  };
}
function conflict(): never {
  throw new InboxError(
    409,
    "This lead or outreach step changed. Reopen it and review the current details.",
  );
}

async function store(key: string, revision: string | null, value: PartnerPlan) {
  const plan = { ...value, revision: randomUUID() };
  const result = revision
    ? await pool.query(
        "UPDATE lead_partner_outreach SET plan=$2 WHERE lead_key=$1 AND plan->>'revision'=$3",
        [key, plan, revision],
      )
    : await pool.query(
        "INSERT INTO lead_partner_outreach(lead_key,plan) VALUES($1,$2) ON CONFLICT DO NOTHING",
        [key, plan],
      );
  if (!result.rowCount) conflict();
  return plan;
}

function advance(
  plan: PartnerPlan,
  kind: PartnerPlan["history"][number]["kind"],
  admin: string,
  at: string,
): PartnerPlan {
  const history = [...plan.history, { kind, at, by: admin.split("@")[0], track: plan.track }];
  const gap = partnerSteps[history.length]?.delayDays ?? 0;
  return {
    ...plan,
    history,
    draft: undefined,
    sendingAt: undefined,
    dueAt: new Date(Date.parse(at) + gap * 86400000).toISOString(),
  };
}

// Reopening a lead while its draft is being written joins that request.
const drafting = new Map<string, Promise<PartnerPlan>>();

export async function changePartnerPlan(
  body: unknown,
  admin: string,
  deliver = deliverMail,
  compose = draftIntroduction,
): Promise<PartnerPlan> {
  const input = request.parse(body);
  const { key, email, revision } = input;
  if (!admin) throw new InboxError(401, "Sign in to manage outreach.");
  if (input.action === "send" || input.action === "resume") invalidatePipeline();
  const all = await pipeline();
  const lead = all.find((row) => row.deal.key === key)?.deal;
  if (!lead || lead.email !== email) conflict();
  const deal = partnerDeal(
    lead,
    all.find((row) => row.deal.key === "email:" + email.toLowerCase())?.deal,
  );
  const restriction = contactRestriction(deal);
  if (restriction) throw new InboxError(409, restriction);
  const now = new Date().toISOString();
  if (input.action === "start") {
    return store(key, null, {
      revision: "",
      track: input.track,
      email,
      history: [],
      dueAt: now,
      reviewedAt: now,
      paused: false,
    });
  }
  const { rows } = await pool.query<{ plan: PartnerPlan }>(
    "SELECT lead_key, plan FROM lead_partner_outreach WHERE lead_key=$1",
    [key],
  );
  const plan = rows[0]?.plan;
  if (!plan || plan.revision !== revision) conflict();
  const status = partnerStatus(deal, plan);
  if (status === "complete") conflict();
  if (status === "sending") {
    // A lost response must never cause a resend. Staff check Sent before recording it.
    if (!plan.sendingAt || Date.now() - Date.parse(plan.sendingAt) < 300000) conflict();
    if (input.action === "verified")
      return store(key, revision, advance(plan, "verified", admin, plan.sendingAt));
    if (input.action === "skip")
      return store(key, revision, advance(plan, "skipped", admin, now));
    conflict();
  }
  if (input.action === "rebind" && status === "changed")
    return store(key, revision, { ...plan, email, paused: true, draft: undefined });
  if (plan.email !== email) conflict();
  if (input.action === "resume" && (status === "paused" || status === "reply"))
    return store(key, revision, {
      ...plan,
      paused: false,
      reviewedAt: now,
      // An unedited AI reply answers the previous message, so write a new one.
      draft: status === "reply" && plan.draft?.ai ? undefined : plan.draft,
    });
  if (status !== "due" && status !== "upcoming") conflict();

  switch (input.action) {
    case "pause":
      return store(key, revision, { ...plan, paused: true });
    case "save":
      return store(key, revision, { ...plan, draft: { subject: input.subject, text: input.text } });
    case "draft": {
      // Only step 1 answers the lead. This saves text for review and never sends it.
      if (plan.history.length) conflict();
      const pending =
        drafting.get(plan.revision) ??
        compose(deal, plan.track)
          .then((draft) => store(key, revision, { ...plan, draft }))
          .finally(() => drafting.delete(plan.revision));
      drafting.set(plan.revision, pending);
      return pending;
    }
    case "switch":
      return store(key, revision, { ...plan, track: input.track, draft: undefined });
    case "reschedule":
      return store(key, revision, { ...plan, dueAt: input.dueAt });
    case "skip":
      return store(key, revision, advance(plan, "skipped", admin, now));
    case "send": {
      // Only this explicit, single-step action can send. No scheduled job or AI draft sends.
      const mail = mailSendSchema.parse({
        mode: "new",
        parent: null,
        key: "email:" + email.toLowerCase(),
        to: [email],
        subject: input.subject,
        text: input.text,
        hasTemplateSignature: true,
        requestId: randomUUID(),
      });
      // Claim before SMTP, without holding a DB connection across network I/O.
      const claimed = await store(key, revision, {
        ...plan,
        sendingAt: now,
        draft: { subject: input.subject, text: input.text },
      });
      try {
        await deliver(mail, admin);
      } catch (error) {
        // The mailer persists a dispatch before attempting delivery. Only release
        // the step when validation failed before any delivery could have happened.
        const dispatch = await pool.query("SELECT state FROM lead_inbox_dispatch WHERE id=$1", [
          mail.requestId,
        ]);
        if (!dispatch.rows.length)
          await store(key, claimed.revision, { ...claimed, sendingAt: undefined });
        throw error;
      } finally {
        invalidatePipeline();
      }
      return store(key, claimed.revision, advance(claimed, "sent", admin, now));
    }
    default:
      conflict();
  }
}
