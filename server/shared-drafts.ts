import { createHash } from "node:crypto";
import { Router, type ErrorRequestHandler } from "express";
import type { PoolClient } from "pg";
import { z } from "zod";
import { pool } from "./db";

const uuid = z.string().uuid();
const revision = z.object({ version: z.number().int().positive() }).strict();
const text = {
  subject: z
    .string()
    .max(998)
    .regex(/^[^\r\n]*$/),
  body: z.string().max(80000),
};
const editorIds = z.array(z.string().min(1).max(320)).max(100);
const create = z.object({ clientId: uuid, ...text, editorIds: editorIds.default([]) }).strict();
const save = revision.extend(text);
const editors = revision.extend({ editorIds });
const comment = z.object({ clientId: uuid, body: z.string().trim().min(1).max(4000) }).strict();
const visible = "removed_at IS NULL AND (owner_id=$1 OR editor_ids @> ARRAY[$1]::text[])";
const summaryFields =
  'id, owner_id AS "ownerId", editor_ids AS "editorIds", subject, version, updated_at AS "updatedAt"';
const commentFields = `COALESCE((
  SELECT jsonb_agg(jsonb_build_object('id', c.id, 'authorId', c.author_id, 'body', c.body, 'createdAt', c.created_at)
    ORDER BY c.created_at,c.id) FROM staff_shared_draft_comments c WHERE c.draft_id=d.id
), '[]'::jsonb) AS comments`;

class DraftError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
const missing = () => new DraftError(404, "Shared draft not found.");
const conflict = () => new DraftError(409, "This draft changed. Reload its latest version before saving.");

async function detail(db: Pick<PoolClient, "query">, me: string, id: string) {
  const { rows } = await db.query(
    `SELECT ${summaryFields},body,${commentFields}
    FROM staff_shared_drafts d WHERE id=$2 AND ${visible}`,
    [me, id],
  );
  if (!rows.length) throw missing();
  return rows[0];
}

async function transaction<T>(work: (db: PoolClient) => Promise<T>): Promise<T> {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const result = await work(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    throw error;
  } finally {
    db.release();
  }
}

export function sharedDraftRouter(directory: ReadonlySet<string>): Router {
  const router = Router();
  function permittedEditors(me: string, ids: string[]) {
    if (ids.some((id) => id === me || !directory.has(id)))
      throw new DraftError(400, "Choose teammates from the staff directory.");
    return [...new Set(ids)].sort();
  }

  router.get("/", async (_req, res) => {
    const { rows } = await pool.query(
      `SELECT ${summaryFields} FROM staff_shared_drafts
      WHERE ${visible} ORDER BY updated_at DESC,id`,
      [res.locals.memberId],
    );
    res.json({ drafts: rows });
  });
  router.post("/", async (req, res) => {
    const input = create.parse(req.body),
      me = res.locals.memberId;
    const invited = permittedEditors(me, input.editorIds);
    const hash = createHash("sha256")
      .update(JSON.stringify([input.subject, input.body, invited]))
      .digest("hex");
    const draft = await transaction(async (db) => {
      const inserted = await db.query(
        `INSERT INTO staff_shared_drafts(owner_id,client_id,creation_hash,editor_ids,subject,body)
        VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(owner_id,client_id) DO NOTHING RETURNING id`,
        [me, input.clientId, hash, invited, input.subject, input.body],
      );
      if (inserted.rowCount) return detail(db, me, inserted.rows[0].id);
      const {
        rows: [original],
      } = await db.query(
        "SELECT id,creation_hash,removed_at FROM staff_shared_drafts WHERE owner_id=$1 AND client_id=$2 FOR UPDATE",
        [me, input.clientId],
      );
      if (original.removed_at) throw missing();
      if (original.creation_hash !== hash)
        throw new DraftError(409, "This creation request already belongs to another draft.");
      return detail(db, me, original.id);
    });
    res.json({ draft });
  });
  router.get("/:id", async (req, res) => {
    res.json({ draft: await detail(pool, res.locals.memberId, uuid.parse(req.params.id)) });
  });
  router.post("/:id/:action", async (req, res) => {
    const id = uuid.parse(req.params.id),
      me = res.locals.memberId;
    const action = z.enum(["save", "editors", "comment", "remove"]).parse(req.params.action);
    const reply = await transaction(async (db) => {
      // Re-check membership while holding the lock so a pending edit cannot outlive revocation.
      const {
        rows: [previous],
      } = await db.query(
        `SELECT owner_id,version FROM staff_shared_drafts WHERE id=$2 AND ${visible} FOR UPDATE`,
        [me, id],
      );
      if (!previous) throw missing();
      if ((action === "editors" || action === "remove") && previous.owner_id !== me)
        throw new DraftError(403, "Only the draft owner can manage sharing.");
      if (action === "comment") {
        const input = comment.parse(req.body);
        const { rowCount } = await db.query(
          `INSERT INTO staff_shared_draft_comments(draft_id,author_id,client_id,body)
          VALUES($1,$2,$3,$4) ON CONFLICT(draft_id,author_id,client_id) DO NOTHING`,
          [id, me, input.clientId, input.body],
        );
        if (!rowCount) {
          const {
            rows: [original],
          } = await db.query(
            "SELECT body FROM staff_shared_draft_comments WHERE draft_id=$1 AND author_id=$2 AND client_id=$3",
            [id, me, input.clientId],
          );
          if (input.body !== original.body)
            throw new DraftError(409, "That comment request was already used.");
        } else {
          await db.query("UPDATE staff_shared_drafts SET updated_at=clock_timestamp() WHERE id=$1", [id]);
        }
      } else {
        if (revision.shape.version.parse(req.body?.version) !== previous.version) throw conflict();
        if (action === "remove") {
          revision.parse(req.body);
          await db.query("DELETE FROM staff_shared_draft_comments WHERE draft_id=$1", [id]);
          // Keep only the request identity so a delayed creation retry cannot republish a removed draft.
          await db.query(
            `UPDATE staff_shared_drafts SET editor_ids='{}',subject='',body='',creation_hash='',
            removed_at=clock_timestamp(),updated_at=clock_timestamp(),version=version+1 WHERE id=$1`,
            [id],
          );
          return { ok: true };
        }
        if (action === "editors") {
          const input = editors.parse(req.body);
          await db.query(
            "UPDATE staff_shared_drafts SET editor_ids=$2,updated_at=clock_timestamp(),version=version+1 WHERE id=$1",
            [id, permittedEditors(me, input.editorIds)],
          );
        } else {
          const input = save.parse(req.body);
          await db.query(
            "UPDATE staff_shared_drafts SET subject=$2,body=$3,updated_at=clock_timestamp(),version=version+1 WHERE id=$1",
            [id, input.subject, input.body],
          );
        }
      }
      return { draft: await detail(db, me, id) };
    });
    res.json(reply);
  });
  const errors: ErrorRequestHandler = (error, _req, res, next) => {
    if (error instanceof DraftError) return res.status(error.status).json({ message: error.message });
    if (error instanceof z.ZodError)
      return res.status(400).json({ message: "Invalid shared draft request." });
    next(error);
  };
  router.use(errors);
  return router;
}
