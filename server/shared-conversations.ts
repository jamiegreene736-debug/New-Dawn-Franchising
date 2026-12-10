import { Router, type RequestHandler } from "express";
import { prepareInbox } from "./lead-inbox-store";
import { pool } from "./db";
import { getStaffMailboxAccess, MailError } from "./staff-mailboxes/access";
import { readMailThread } from "./staff-mailboxes/provider";
import type { MailMessage } from "../shared/staff-mailboxes";

const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;
const visible = "(owner_id=$1 OR $1=ANY(viewers))";

export function shareableMail(messages: MailMessage[]) {
  return messages
    .filter((m) => !m.isDraft && !m.draftId && !m.trashed)
    .map((m) => ({
      subject: m.subject,
      from: m.from,
      to: m.to,
      cc: m.cc,
      date: m.date,
      body: m.body,
    }));
}
async function readMessages(owner: string, account: string, thread: string) {
  return readMailThread(await getStaffMailboxAccess(owner, account), thread);
}
export function sharedConversations(
  primary: string,
  staff: Iterable<string>,
  read = readMessages,
) {
  const router = Router();
  primary = primary.trim().toLowerCase();
  const members = new Set(
    [primary, ...Array.from(staff, (s) => s.trim().toLowerCase())].filter(
      Boolean,
    ),
  );
  router.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const id = req.session?.adminId;
    const me = id === "admin" ? primary : id?.trim().toLowerCase();
    if (!me || !members.has(me)) {
      res.sendStatus(401);
      return;
    }
    res.locals.me = me;
    next();
  });
  function handle(fn: RequestHandler): RequestHandler {
    return (req, res, next) => {
      if (req.params.id && !uuid.test(String(req.params.id))) {
        res.sendStatus(404);
        return;
      }
      Promise.resolve(fn(req, res, next)).catch((error) => {
        if (error instanceof MailError)
          res.status(error.status).json({ message: error.message });
        else next(error);
      });
    };
  }
  function viewers(input: unknown, owner: string): string[] {
    if (
      !Array.isArray(input) ||
      input.some(
        (id) => typeof id !== "string" || !members.has(id) || id === owner,
      )
    )
      throw new MailError(400, "Choose staff from the directory.");
    return Array.from(new Set<string>(input)).sort();
  }
  router.get(
    "/",
    handle(async (_req, res) => {
      const me = res.locals.me;
      const { rows } = await pool.query(
        `SELECT id,subject,owner_id AS owner,viewers,version FROM staff_shared_conversations
      WHERE ${visible} AND owner_id=ANY($2::text[]) ORDER BY updated_at DESC,id`,
        [me, Array.from(members)],
      );
      res.json({
        me,
        directory: Array.from(members)
          .filter((s) => s !== me)
          .sort(),
        conversations: rows,
      });
    }),
  );
  router.post(
    "/",
    handle(async (req, res) => {
      const me = res.locals.me,
        { accountId, threadId } = req.body;
      if (
        !uuid.test(accountId) ||
        typeof threadId !== "string" ||
        !threadId.trim() ||
        threadId.length > 2048
      )
        throw new MailError(400, "Select a mailbox conversation.");
      const people = viewers(req.body.viewers, me);
      if (!people.length)
        throw new MailError(400, "Choose at least one teammate.");
      const messages = shareableMail(await read(me, accountId, threadId));
      if (!messages.length) throw new MailError(404, "No shareable messages.");
      const { rows } = await pool.query(
        `INSERT INTO staff_shared_conversations(owner_id,account_id,thread_id,viewers,subject)
      VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner_id,account_id,thread_id) DO NOTHING RETURNING id`,
        [
          me,
          accountId,
          threadId,
          people,
          messages.at(-1)!.subject.slice(0, 1000),
        ],
      );
      if (rows.length) {
        res.status(201).json(rows[0]);
        return;
      }
      const existing = await pool.query(
        "SELECT id FROM staff_shared_conversations WHERE owner_id=$1 AND account_id=$2 AND thread_id=$3",
        [me, accountId, threadId],
      );
      res.status(200).json({ id: existing.rows[0]?.id, existing: true });
    }),
  );
  router.get(
    "/:id",
    handle(async (req, res) => {
      const me = res.locals.me,
        id = req.params.id;
      const readGrant = () =>
        pool.query(
          `SELECT * FROM staff_shared_conversations WHERE ${visible} AND id=$2`,
          [me, id],
        );
      const grant = (await readGrant()).rows[0];
      if (!grant || !members.has(grant.owner_id))
        throw new MailError(404, "Conversation unavailable.");
      const messages = shareableMail(
        await read(grant.owner_id, grant.account_id, grant.thread_id),
      );
      const notes = await pool.query(
        `SELECT id,author,body,created_at AS at FROM staff_conversation_notes WHERE conversation_id=$1 ORDER BY created_at,id`,
        [id],
      );
      await prepareInbox();
      const activity = await pool.query(
        `SELECT o.subject,o.state,o.send_at AS "sendAt",r.last_open AS "lastOpen"
      FROM lead_mail_outbox o LEFT JOIN lead_mail_receipts r ON r.request_id=o.id AND r.owner_id=o.admin_id
      WHERE o.mailbox_owner=$1 AND o.mailbox_id=$2 AND o.thread_id=$3 AND
      (o.state='pending' OR (o.state='sent' AND r.last_open IS NOT NULL))
      ORDER BY coalesce(r.last_open,o.send_at) DESC LIMIT 35`,
        [grant.owner_id, grant.account_id, grant.thread_id],
      );
      const current = (await readGrant()).rows[0];
      if (!current) throw new MailError(404, "Conversation unavailable.");
      res.json({
        id,
        owner: current.owner_id,
        subject: current.subject,
        version: current.version,
        viewers: current.viewers,
        messages,
        activity: activity.rows,
        notes: notes.rows,
      });
    }),
  );
  router.patch(
    "/:id",
    handle(async (req, res) => {
      const me = res.locals.me,
        people = viewers(req.body.viewers, me);
      if (!Number.isSafeInteger(req.body.version))
        throw new MailError(400, "Supply the current version.");
      const changed = await pool.query(
        `UPDATE staff_shared_conversations SET viewers=$3,version=version+1,updated_at=now()
      WHERE owner_id=$1 AND id=$2 AND version=$4 RETURNING version`,
        [me, req.params.id, people, req.body.version],
      );
      if (!changed.rowCount)
        throw new MailError(409, "Sharing changed. Refresh and try again.");
      res.json(changed.rows[0]);
    }),
  );
  router.post(
    "/:id/notes",
    handle(async (req, res) => {
      const me = res.locals.me,
        { body, clientId } = req.body;
      if (
        !uuid.test(clientId) ||
        typeof body !== "string" ||
        !body.trim() ||
        body.length > 8000
      )
        throw new MailError(400, "Enter a note up to 8,000 characters.");
      const result = await pool.query(
        `WITH allowed AS (SELECT id FROM staff_shared_conversations WHERE ${visible} AND id=$2 AND owner_id=ANY($5::text[]) FOR SHARE)
      INSERT INTO staff_conversation_notes(id,conversation_id,author,body) SELECT $3,id,$1,$4 FROM allowed
      ON CONFLICT(id) DO UPDATE SET body=excluded.body WHERE staff_conversation_notes.conversation_id=excluded.conversation_id
      AND staff_conversation_notes.author=excluded.author AND staff_conversation_notes.body=excluded.body RETURNING id`,
        [me, req.params.id, clientId, body.trim(), Array.from(members)],
      );
      if (!result.rowCount)
        throw new MailError(404, "Conversation or note unavailable.");
      res.json(result.rows[0]);
    }),
  );
  return router;
}
