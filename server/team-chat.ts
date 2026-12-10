import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import type { TeamChatMessage, TeamChatRoom } from "../shared/team-chat";
import { pool } from "./db";
import { leadCollaborationRouter } from "./lead-collaboration";
import { sharedDraftRouter } from "./shared-drafts";
import { createChatEvents } from "./team-chat-events";

const id = z.number().int().positive().max(2147483647);
const pageQuery = z.object({
  parentId: z.coerce.number().pipe(id).optional(),
  before: z.coerce.number().pipe(id).optional(),
});
const channelInput = z.object({
  name: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{0,59}$/),
  description: z.string().trim().max(240).default(""),
});
const messageInput = z.object({
  body: z.string().trim().min(1).max(8000),
  parentId: id.nullish(),
  clientId: z.string().uuid(),
});

const visibleRoom = "(r.kind = 'channel' OR $1 IN (r.member_a,r.member_b))";
const messageFields = `m.id, m.room_id AS "roomId", m.author_id AS "authorId", m.body,
  m.created_at AS "createdAt", m.parent_id AS "parentId",
  (SELECT count(*)::int FROM team_chat_messages child
   WHERE child.room_id=m.room_id AND child.parent_id=m.id) AS "replyCount"`;

function displayName(email: string): string {
  return email.split("@")[0].split(/[._+-]+/).filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}

function message(row: Omit<TeamChatMessage, "authorName" | "createdAt"> & { createdAt: Date }): TeamChatMessage {
  return { ...row, authorName: displayName(row.authorId), createdAt: row.createdAt.toISOString() };
}

async function listRooms(me: string, roomId?: string): Promise<TeamChatRoom[]> {
  const { rows } = await pool.query(`
    SELECT r.id, r.kind, r.name, r.description,
      CASE WHEN r.member_a=$1 THEN r.member_b ELSE r.member_a END AS peer,
      (SELECT max(id) FROM team_chat_messages WHERE room_id=r.id) AS "lastMessageId",
      (SELECT count(*)::int FROM team_chat_messages m WHERE m.room_id=r.id
        AND m.id>coalesce(seen.message_id,0) AND m.author_id<>$1) AS unread
    FROM team_chat_rooms r
    LEFT JOIN team_chat_reads seen ON seen.room_id=r.id AND seen.member_id=$1
    WHERE ${visibleRoom} AND ($2::uuid IS NULL OR r.id=$2)
    ORDER BY (r.name='general') DESC NULLS LAST, r.name, r.id`, [me, roomId || null]);
  return rows.map(({ peer, ...room }) => ({ ...room, name: peer ? displayName(peer) : room.name }));
}

class ChatError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export function createTeamChatRouter(primaryEmail: string, namedEmails: Iterable<string>): Router {
  const router = Router();
  const events = createChatEvents();
  const directory = new Set([primaryEmail, ...Array.from(namedEmails)]);
  const members = Array.from(directory, id => ({ id, name: displayName(id) }))
    .sort((a, b) => a.name.localeCompare(b.name));
  router.use((req, res, next) => {
    const sessionId = req.session?.adminId;
    const me = sessionId === "admin" ? primaryEmail : sessionId;
    if (!me || !directory.has(me)) return res.status(401).json({ message: "Admin login required" });
    res.locals.memberId = me;
    res.set("Cache-Control", "private, no-store");
    if (req.method === "POST" && !req.is("application/json")) {
      return res.status(415).json({ message: "Send a JSON request" });
    }
    next();
  });

  router.get("/", async (_req, res) => {
    const me = res.locals.memberId;
    res.json({ me, members, rooms: await listRooms(me) });
  });

  router.use("/shared-drafts", sharedDraftRouter(directory));
  router.use("/lead-discussion", leadCollaborationRouter(members, events.publish));

  router.get("/events", (req, res) => events.connect(req, res, res.locals.memberId));

  router.get("/search", async (req, res) => {
    const { q } = z.object({ q: z.string().trim().min(2).max(120) }).parse(req.query);
    const { rows } = await pool.query(
      `SELECT ${messageFields}, r.kind AS "roomKind", r.name AS "roomName",
         CASE WHEN r.member_a=$1 THEN r.member_b ELSE r.member_a END AS peer
       FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
       WHERE ${visibleRoom} AND strpos(lower(m.body),lower($2)) > 0
       ORDER BY m.id DESC LIMIT 30`, [res.locals.memberId, q]);
    const results = rows.map(({ peer, roomKind, roomName, ...row }) => ({
      ...message(row), roomKind, roomName: peer ? displayName(peer) : roomName,
    }));
    res.json({ results });
  });

  router.post("/channels", async (req, res) => {
    const { name, description } = channelInput.parse(req.body);
    const result = await pool.query(
      `INSERT INTO team_chat_rooms(kind,name,description) VALUES('channel',$1,$2)
       ON CONFLICT(name) DO NOTHING RETURNING id`, [name, description]);
    if (!result.rowCount) throw new ChatError(409, "A channel with that name already exists");
    events.publish(null);
    res.status(201).json((await listRooms(res.locals.memberId, result.rows[0].id))[0]);
  });

  router.post("/dms", async (req, res) => {
    const { memberId } = z.object({ memberId: z.string().max(320) }).parse(req.body);
    const me = res.locals.memberId;
    if (!directory.has(memberId) || me === memberId) throw new ChatError(400, "Choose a teammate");
    const pair = [memberId, me].sort();
    const result = await pool.query(
      `INSERT INTO team_chat_rooms(kind,member_a,member_b) VALUES('dm',$1,$2)
       ON CONFLICT(member_a,member_b) DO UPDATE SET member_a=EXCLUDED.member_a RETURNING id`, pair);
    events.publish(pair);
    res.json((await listRooms(me, result.rows[0].id))[0]);
  });

  router.use("/rooms/:roomId", async (req, res, next) => {
    const roomId = z.string().uuid().parse(req.params.roomId);
    const result = await pool.query(`SELECT r.member_a,r.member_b FROM team_chat_rooms r WHERE r.id=$2 AND ${visibleRoom}`,
      [res.locals.memberId, roomId]);
    if (!result.rowCount) throw new ChatError(404, "Conversation not found");
    const room = result.rows[0];
    res.locals.audience = room.member_a ? [room.member_a, room.member_b] : null;
    next();
  });

  router.get("/rooms/:roomId/messages", async (req, res) => {
    const { parentId, before } = pageQuery.parse(req.query);
    const roomId = req.params.roomId;
    if (parentId) {
      const parent = await pool.query(
        "SELECT 1 FROM team_chat_messages WHERE room_id=$1 AND id=$2 AND parent_id IS NULL", [roomId, parentId]);
      if (!parent.rowCount) throw new ChatError(404, "Thread not found");
    }
    const { rows } = await pool.query(`SELECT ${messageFields} FROM team_chat_messages m
      WHERE room_id=$1 AND parent_id IS NOT DISTINCT FROM $2::int AND ($3::int IS NULL OR m.id<$3)
      ORDER BY m.id DESC LIMIT 51`, [roomId, parentId ?? null, before ?? null]);
    res.json({ messages: rows.slice(0, 50).reverse().map(message), hasMore: rows.length > 50 });
  });

  router.get("/rooms/:roomId/messages/:messageId", async (req, res) => {
    const messageId = z.coerce.number().pipe(id).parse(req.params.messageId);
    const { rows } = await pool.query(
      `SELECT ${messageFields} FROM team_chat_messages m WHERE m.room_id=$1 AND m.id=$2`,
      [req.params.roomId, messageId]);
    if (!rows.length) throw new ChatError(404, "Message not found");
    res.json(message(rows[0]));
  });

  router.post("/rooms/:roomId/messages", async (req, res) => {
    const { body, parentId, clientId } = messageInput.parse(req.body);
    const roomId = req.params.roomId;
    const me = res.locals.memberId;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      // Assign sequence IDs in room commit order, so advancing a read cursor never
      // skips another member's concurrent, still uncommitted message.
      await client.query("SELECT id FROM team_chat_rooms WHERE id=$1 FOR UPDATE", [roomId]);
      if (parentId) {
        const parent = await client.query(
          "SELECT 1 FROM team_chat_messages WHERE room_id=$1 AND id=$2 AND parent_id IS NULL", [roomId, parentId]);
        if (!parent.rowCount) throw new ChatError(404, "Thread not found");
      }
      const inserted = await client.query(
        `INSERT INTO team_chat_messages(room_id,author_id,body,parent_id,client_id)
         VALUES($1,$2,$3,$4,$5) ON CONFLICT(room_id,author_id,client_id) DO NOTHING`,
        [roomId, me, body, parentId ?? null, clientId]);
      const { rows } = await client.query(
        `SELECT ${messageFields} FROM team_chat_messages m WHERE room_id=$1 AND author_id=$2 AND client_id=$3`,
        [roomId, me, clientId]);
      const result = message(rows[0]);
      if (result.body !== body || result.parentId !== (parentId ?? null)) {
        throw new ChatError(409, "This message ID was already used for a different message");
      }
      await client.query("COMMIT");
      if (inserted.rowCount) events.publish(res.locals.audience);
      res.status(inserted.rowCount ? 201 : 200).json(result);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  });

  router.post("/rooms/:roomId/read", async (req, res) => {
    const { messageId } = z.object({ messageId: id }).parse(req.body);
    const result = await pool.query(
      `INSERT INTO team_chat_reads(room_id,member_id,message_id)
       SELECT room_id,$2,id FROM team_chat_messages WHERE room_id=$1 AND id=$3
       ON CONFLICT(room_id,member_id) DO UPDATE
       SET message_id=greatest(team_chat_reads.message_id,EXCLUDED.message_id)`,
      [req.params.roomId, res.locals.memberId, messageId]);
    if (!result.rowCount) throw new ChatError(404, "Message not found");
    events.publish([res.locals.memberId]);
    res.json({ ok: true });
  });

  const handleError: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof z.ZodError) return res.status(400).json({ message: "Invalid chat request" });
    if (err instanceof ChatError) return res.status(err.status).json({ message: err.message });
    console.error("[TeamChat] database operation failed", err instanceof Error ? err.name : "unknown error");
    res.status(500).json({ message: "Could not load or save this conversation" });
  };
  router.use(handleError);
  return router;
}
