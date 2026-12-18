import { intakeExternalActionsEnabled,intakePausedMessage } from "./team-rollout";
import { createHash, randomUUID } from "node:crypto";
import type { Express, RequestHandler } from "express";
import { z } from "zod";
import { MAIL_UNDO_SECONDS, type OutboxItem } from "../shared/mail-outbox";
import { pool } from "./db";
import {
  getStaffMailboxAccess,
  MailError,
  type MailAccess,
} from "./staff-mailboxes/access";
import {
  checkPrivateRecipients,
  inspectPrivateDraft,
  deliverPrivateDraft,
  checkPrivateReminders,
  type PrivateDraft,
} from "./staff-mailboxes/outbox";
import {
  prepareInbox,
  outboxActivity,
  replyToOutbox,
} from "./lead-inbox-store";
import { InboxError } from "./lead-inbox-instantly";
import {
  deliverMail,
  mailSendSchema,
  parseMailBody,
  validateMailDelivery,
  type MailSendInput,
} from "./mail-compose";

export const scheduleFields = z.object({
  sendAt: z.string().datetime({ offset: true }).optional(),
  remindAt: z.string().datetime({ offset: true }).optional(),
});

const details = `id,recipient_key AS key,subject,recipients,state,send_at AS "sendAt",
  remind_at AS "remindAt",sent_at AS "sentAt",error,mailbox_id AS "mailboxId",mailbox_email AS "mailboxEmail",thread_id AS "threadId"`;

type Schedule = z.infer<typeof scheduleFields>;
type Envelope = {
  key: string;
  subject: string;
  recipients: string[];
  threadId?: string;
  version?: string;
};
type QueuedDraft = PrivateDraft & { requestId: string; trackReads?: boolean; expectedVersion?: string };

export function queueMail(
  owner: string,
  input: MailSendInput,
  options: Schedule,
) {
  return queue(owner, input, options, () => validateMailDelivery(input, owner), input.workSender);
}
export function queuePrivateDraft(
  owner: string,
  draft: QueuedDraft,
  options: Schedule,
  access: MailAccess,
) {
  return queue(
    owner,
    draft,
    options,
    async () => {
      const snapshot = await inspectPrivateDraft(access, draft);
      if (draft.expectedVersion && draft.expectedVersion !== snapshot.version)
        throw new MailError(409, "The draft changed. Review it before scheduling.");
      if (draft.trackReads && snapshot.recipients.length !== 1)
        throw new MailError(400, "Choose one recipient for read tracking.");
      await checkPrivateRecipients(snapshot.recipients);
      return { ...snapshot, key: "email:" + snapshot.recipients[0] };
    },
    access.email,
  );
}
async function queue(
  owner: string,
  input: MailSendInput | QueuedDraft,
  options: Schedule,
  validate: () => Promise<Envelope>,
  mailboxEmail?: string,
) {
  await prepareInbox();
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([input, options]))
    .digest("hex");
  const existing = async () => {
    const { rows } = await pool.query(
      `SELECT ${details},fingerprint FROM lead_mail_outbox WHERE id=$1 AND admin_id=$2`,
      [input.requestId, owner],
    );
    if (!rows.length) return null;
    const { fingerprint: original, ...item } = rows[0];
    if (original !== fingerprint)
      throw new InboxError(
        409,
        "This send request already contains a different email.",
      );
    return item;
  };
  const previous = await existing();
  if (previous) return previous;
  const requested = options.sendAt ? Date.parse(options.sendAt) : Date.now();
  if (options.sendAt && requested < Date.now() - 5000)
    throw new InboxError(400, "Choose a future delivery time.");
  const { key, subject, recipients, threadId, version } = await validate();
  const sendAt = new Date(
    Math.max(requested, Date.now() + MAIL_UNDO_SECONDS * 1000),
  );
  if (options.remindAt && Date.parse(options.remindAt) <= sendAt.getTime())
    throw new InboxError(400, "Choose a reminder time after the email sends.");
  const { rows } = await pool.query(
    `INSERT INTO lead_mail_outbox(id,admin_id,fingerprint,payload,recipient_key,recipients,subject,send_at,remind_at,
       mailbox_id,mailbox_owner,mailbox_email,thread_id,draft_id,draft_version,track_reads,automation_origin)
     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) ON CONFLICT DO NOTHING RETURNING ${details}`,
    [
      input.requestId,
      owner,
      fingerprint,
      "draftId" in input ? null : input,
      key,
      recipients,
      subject,
      sendAt,
      options.remindAt ?? null,
      "draftId" in input ? input.mailboxId : null,
      "draftId" in input ? input.mailboxOwner : null,
      mailboxEmail ?? null,
      threadId ?? null,
      "draftId" in input ? input.draftId : null,
      version ?? null,
      "draftId" in input && !!input.trackReads,
      "origin" in input ? input.origin ?? null : null,
    ],
  );
  const result = rows[0] ?? (await existing());
  if (!result)
    throw new InboxError(
      409,
      "This draft already has a send request. Check the outbox before scheduling again.",
    );
  return result;
}

type Delivery = {
  validate: typeof validateMailDelivery;
  send: typeof deliverMail;
};

// A claim can be retried only until the provider handoff. After that boundary,
// losing confirmation requires human review because delivery may have succeeded.
export async function processOutbox(
  delivery: Delivery = { validate: validateMailDelivery, send: deliverMail },
) {
  await prepareInbox();
  await pool.query(`UPDATE lead_mail_outbox SET state='unconfirmed',error='Check the sending mailbox to confirm delivery.'
    WHERE state='sending' AND started_at<now()-interval '10 minutes'`);
  const claim = randomUUID();
  const { rows } = await pool.query<{
    id: string;
    owner: string;
    trackReads: boolean;
    payload: MailSendInput;
    retired: boolean;
    key: string;
    attempts: number;
    privateDraft: PrivateDraft | null;
    version: string | null;
    thread: string | null;
  }>(
    `WITH candidate AS (
      SELECT id FROM lead_mail_outbox WHERE (state='pending' AND send_at<=now())
        OR (state='checking' AND claimed_at<now()-interval '5 minutes')
      ORDER BY send_at,id LIMIT 1 FOR UPDATE SKIP LOCKED
    ) UPDATE lead_mail_outbox o SET state='checking',claim=$1,claimed_at=now(),attempts=attempts+1
      FROM candidate c WHERE o.id=c.id RETURNING o.id,o.admin_id AS owner,o.track_reads AS "trackReads",o.payload,o.recipient_key AS key,o.attempts,
      (o.automation_origin='pipeline-followup' OR o.payload->>'origin'='pipeline-followup') AS retired,
      CASE WHEN o.mailbox_id IS NOT NULL THEN json_build_object('mailboxId',o.mailbox_id,'mailboxOwner',o.mailbox_owner,'draftId',o.draft_id) END AS "privateDraft",
      o.draft_version AS version,o.thread_id AS thread`,
    [claim],
  );
  if (!rows.length) return false;
  const job = rows[0];
  // A previous deployment may have queued a check-in after the startup cleanup.
  // Never treat a persisted payload as a new, staff-authored message.
  if (job.retired) {
    await pool.query(
      `UPDATE lead_mail_outbox SET state='cancelled',payload=NULL,remind_at=NULL,error=NULL
        WHERE id=$1 AND claim=$2 AND state='checking'`,
      [job.id, claim],
    );
    return true;
  }
  let privateAccess: MailAccess | undefined;
  let pixel: string | undefined;
  try {
    if (job.privateDraft) {
      privateAccess = await getStaffMailboxAccess(
        job.privateDraft.mailboxOwner,
        job.privateDraft.mailboxId,
      );
      const snapshot = await inspectPrivateDraft(
        privateAccess,
        job.privateDraft,
      );
      if (snapshot.version !== job.version)
        throw new MailError(
          409,
          "The draft changed. Cancel this send and schedule the revised draft.",
        );
      await checkPrivateRecipients(snapshot.recipients);
      if (job.trackReads) {
        if (snapshot.recipients.length !== 1)
          throw new MailError(400, "Choose one recipient for read tracking.");
        const { prepareReadPixel } = await import("./mail-read-status");
        pixel = await prepareReadPixel(job.owner, job.id);
      }
    } else {
      const current = await delivery.validate(job.payload, job.owner);
      if (current.key !== job.key)
        throw new InboxError(
          409,
          "The recipient changed. Review the conversation before sending.",
        );
    }
  } catch (err) {
    const known = err instanceof InboxError || err instanceof MailError;
    const retry =
      (!known || err.status >= 500 || err.status === 429) && job.attempts < 3;
    await pool.query(
      `UPDATE lead_mail_outbox SET state=$3,error=$4,send_at=CASE WHEN $3='pending' THEN now()+interval '30 seconds' ELSE send_at END
       WHERE id=$1 AND claim=$2 AND state='checking'`,
      [
        job.id,
        claim,
        retry ? "pending" : "failed",
        known ? err.message : "Delivery checks are temporarily unavailable.",
      ],
    );
    return true;
  }
  if (job.payload?.origin === "lead-intake" && !intakeExternalActionsEnabled()) {
    await pool.query("UPDATE lead_mail_outbox SET state='failed',error=$3 WHERE id=$1 AND claim=$2 AND state='checking'", [job.id,claim,intakePausedMessage]);
    return true;
  }
  const started = await pool.query(
    "UPDATE lead_mail_outbox SET state='sending',started_at=now(),error=NULL WHERE id=$1 AND claim=$2 AND state='checking'",
    [job.id, claim],
  );
  if (!started.rowCount) return true;
  try {
    let threadId = job.thread;
    if (job.privateDraft && privateAccess) {
      if (pixel) {
        const { sendTrackedPrivateDraft } =
          await import("./staff-mailboxes/tracked-send");
        const { bindReadReceipt } = await import("./mail-read-status");
        const sent = await sendTrackedPrivateDraft(
          privateAccess,
          job.privateDraft.draftId,
          pixel,
          threadId!,
          job.version!,
        );
        threadId = sent.threadId;
        await bindReadReceipt(
          job.owner,
          job.id,
          job.privateDraft.mailboxId,
          sent.messageKey,
        );
      } else {
        threadId = await deliverPrivateDraft(
          privateAccess,
          job.privateDraft.draftId,
          threadId!,
        );
      }
    } else {
      await delivery.send(job.payload, job.owner);
    }
    await pool.query(
      "UPDATE lead_mail_outbox SET state='sent',sent_at=now(),payload=NULL,error=NULL,thread_id=$3 WHERE id=$1 AND claim=$2",
      [job.id, claim, threadId],
    );
  } catch {
    await pool.query(
      `UPDATE lead_mail_outbox SET state='unconfirmed',
         error='Delivery could not be confirmed. Check the sending mailbox before sending again.'
       WHERE id=$1 AND claim=$2`,
      [job.id, claim],
    );
  }
  return true;
}

export function registerMailOutbox(
  app: Express,
  auth: RequestHandler,
  guard: (handler: RequestHandler) => RequestHandler,
) {
  const path = "/api/crm/inbox/outbox";
  app.post(
    path,
    auth,
    parseMailBody,
    guard(async (req, res) => {
      const result = await queueMail(
        req.session.adminId!,
        mailSendSchema.parse(req.body),
        scheduleFields.parse(req.body),
      );
      res.status(202).json(result);
    }),
  );
  app.get(
    path,
    auth,
    guard(async (req, res) => {
      const offset = z.coerce
        .number()
        .int()
        .min(0)
        .default(0)
        .parse(req.query.offset);
      const view = z
        .enum(["scheduled", "attention", "reminders", "history", "all"])
        .default("all")
        .parse(req.query.view);
      const where = {
        scheduled: "state IN ('pending','checking','sending')",
        attention: "state IN ('failed','unconfirmed')",
        reminders:
          "remind_at IS NOT NULL AND state IN ('pending','checking','sending','sent')",
        history: "state IN ('sent','cancelled')",
        all: "true",
      }[view];
      await prepareInbox();
      const { rows } = await pool.query<OutboxItem>(
        `WITH ${outboxActivity}, page AS (
         SELECT * FROM lead_mail_outbox WHERE admin_id=$1 AND ${where}
         ORDER BY CASE WHEN state IN ('pending','checking','sending') THEN 0 WHEN state IN ('failed','unconfirmed') THEN 1 ELSE 2 END,
           CASE WHEN state IN ('pending','checking','sending') THEN send_at END ASC,created_at DESC,id LIMIT 51 OFFSET $2
       ) SELECT ${details},CASE WHEN mailbox_id IS NOT NULL THEN reminder_replied WHEN remind_at IS NOT NULL AND state='sent' THEN ${replyToOutbox} ELSE false END AS "reminderReplied"
       FROM page o
       ORDER BY CASE WHEN state IN ('pending','checking','sending') THEN 0 WHEN state IN ('failed','unconfirmed') THEN 1 ELSE 2 END,
         CASE WHEN state IN ('pending','checking','sending') THEN send_at END ASC,created_at DESC,id`,
        [req.session.adminId, offset],
      );
      res.json({ items: rows.slice(0, 50), more: rows.length > 50 });
    }),
  );
  app.post(
    path + "/:id/reschedule",
    auth,
    guard(async (req, res) => {
      const id = z.string().uuid().parse(req.params.id);
      const sendAt = z
        .string()
        .datetime({ offset: true })
        .parse(req.body?.sendAt);
      if (Date.parse(sendAt) < Date.now() + MAIL_UNDO_SECONDS * 1000) {
        throw new InboxError(400, "Choose a later delivery time.");
      }
      await prepareInbox();
      const result = await pool.query(
        `UPDATE lead_mail_outbox SET state='pending',claim=NULL,claimed_at=NULL,error=NULL,attempts=0,
        remind_at=CASE WHEN remind_at IS NOT NULL THEN $3::timestamptz+greatest(interval '1 minute',remind_at-send_at) END,
        send_at=$3 WHERE id=$1 AND admin_id=$2 AND state IN ('pending','checking') RETURNING ${details}`,
        [id, req.session.adminId, sendAt],
      );
      if (!result.rowCount)
        throw new InboxError(
          409,
          "This email has already left the schedule. Refresh the outbox.",
        );
      res.json(result.rows[0]);
    }),
  );
  for (const action of ["cancel", "remove-reminder", "retry"] as const) {
    app.post(
      path + "/:id/" + action,
      auth,
      guard(async (req, res) => {
        const id = z.string().uuid().parse(req.params.id);
        await prepareInbox();
        const change = {
          cancel:
            "SET state='cancelled',payload=NULL,remind_at=NULL,error=NULL WHERE state IN ('pending','checking','failed','cancelled')",
          "remove-reminder": "SET remind_at=NULL WHERE true",
          retry: `SET state='pending',attempts=0,error=NULL,send_at=now()+interval '10 seconds',
          remind_at=CASE WHEN remind_at IS NOT NULL THEN now()+interval '10 seconds'+greatest(interval '1 minute',remind_at-send_at) END
          WHERE state='failed'`,
        }[action];
        const result = await pool.query(
          `UPDATE lead_mail_outbox ${change} AND id=$1 AND admin_id=$2`,
          [id, req.session.adminId],
        );
        if (!result.rowCount)
          throw new InboxError(
            409,
            "This email is unavailable for that action. Refresh the outbox.",
          );
        res.json({ ok: true });
      }),
    );
  }

  let working = false;
  const timer = setInterval(async () => {
    if (working) return;
    working = true;
    try {
      for (let i = 0; i < 10; i++) {
        if (!(await processOutbox())) break;
      }
    } catch (err) {
      console.error(
        "[Mail outbox] Worker could not advance the queue",
        err instanceof Error ? err.name : "",
      );
    } finally {
      working = false;
    }
  }, 3000);
  timer.unref();
  let checkingReminders = false;
  const reminderTimer = setInterval(async () => {
    if (checkingReminders) return;
    checkingReminders = true;
    try {
      await prepareInbox();
      for (let i = 0; i < 12; i++) {
        if (!(await checkPrivateReminders())) break;
      }
    } catch (err) {
      console.error(
        "[Mail outbox] Reminder checks unavailable",
        err instanceof Error ? err.name : "",
      );
    } finally {
      checkingReminders = false;
    }
  }, 10000);
  reminderTimer.unref();
}
