import { intakeResolutionRouter } from "./lead-intake-resolution";
import { teamEventFanoutEnabled } from "./team-rollout";
import { chatActivityRouter, readChatMessage, unreadMessage } from "./team-chat-activity";
import { chatMentions } from "../shared/team-chat-activity";
import { Router, type ErrorRequestHandler } from "express";
import { z } from "zod";
import type { TeamChatMessage, TeamChatRoom } from "../shared/team-chat";
import { LEAD_INTAKE_ROOM_ID } from "../shared/lead-intake";
import { intakeEnabled, readLeadIntake } from "./lead-intake";
import { pool } from "./db";
import { leadCollaborationRouter } from "./lead-collaboration";
import { sharedDraftRouter } from "./shared-drafts";
import { createChatEvents } from "./team-chat-events";

import { richMessageFields, teamChatToolsRouter } from "./team-chat-tools";
import { ChatError, teamRoomVisible, teamRoomAudience } from "./team-room-access";
import { createRestrictedRoom, memberList, roomMembershipRouter } from "./team-room-membership";

const id = z.number().int().positive().max(2147483647);
const pageQuery = z.object({
  parentId: z.coerce.number().pipe(id).optional(),
  before: z.coerce.number().pipe(id).optional(),
});
const channelInput = z.object({
  name: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{0,59}$/),
  description: z.string().trim().max(240).default(""),
  private: z.boolean().default(false),
  memberIds: memberList.default([]),
});
const messageInput = z.object({
  body: z.string().trim().min(1).max(8000),
  parentId: id.nullish(),
  clientId: z.string().uuid(),
});

const visibleRoom = teamRoomVisible("r", "$1");
const roomKind = "CASE WHEN r.access_mode='group' THEN 'dm' ELSE r.kind END";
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
    SELECT r.id, ${roomKind} AS kind, coalesce(r.display_name,r.name) AS name, r.description,
      CASE WHEN r.kind='dm' THEN 'pair' ELSE r.access_mode END AS "accessMode",
      CASE WHEN r.member_a=$1 THEN r.member_b ELSE r.member_a END AS peer,
      (SELECT max(id) FROM team_chat_messages WHERE room_id=r.id) AS "lastMessageId",
      ${teamRoomAudience("r")} AS "participantIds",
      coalesce(pref.muted,false) AS muted,
      (SELECT count(*)::int FROM team_chat_messages m
         LEFT JOIN team_chat_thread_state thread ON thread.root_id=m.parent_id AND thread.member_id=$1
         WHERE m.room_id=r.id AND m.author_id<>$1 AND ${unreadMessage}
           AND (m.parent_id IS NULL OR thread.following OR $1=ANY(m.mentions) OR r.kind='dm' OR r.access_mode='group')) AS unread
    FROM team_chat_rooms r
    LEFT JOIN team_chat_preferences pref ON pref.room_id=r.id AND pref.member_id=$1
    LEFT JOIN team_chat_reads seen ON seen.room_id=r.id AND seen.member_id=$1
    WHERE ${visibleRoom} AND ($2::uuid IS NULL OR r.id=$2)
    ORDER BY (r.name='general') DESC NULLS LAST, r.name, r.id`, [me, roomId || null]);
  return rows.map(({ peer, ...room }) => ({ ...room, name: peer ? displayName(peer) : room.name }));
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
    const fileUpload = /^\/rooms\/[a-f0-9-]{36}\/files\/?$/i.test(req.path) && req.is("application/octet-stream");
    if (req.method === "POST" && !fileUpload && !req.is("application/json")) {
      return res.status(415).json({ message: "Send a JSON request" });
    }
    next();
  });

  router.get("/", async (_req, res) => {
    const me = res.locals.memberId;
    res.json({ me, members, liveUpdates:teamEventFanoutEnabled(), rooms: (await listRooms(me)).filter(room => intakeEnabled() || room.id !== LEAD_INTAKE_ROOM_ID) });
  });

  router.use(chatActivityRouter());
  router.use("/shared-drafts", sharedDraftRouter(directory));
  router.use("/lead-discussion", leadCollaborationRouter(members, events.publish));

  router.get("/events", (req, res) => events.connect(req, res, res.locals.memberId));

  router.get("/search", async (req, res) => {
    const date = z.string().date().optional();
    const { q,room,author,from,to } = z.object({q:z.string().trim().min(2).max(120),room:z.string().uuid().optional(),
      author:z.string().max(320).optional(),from:date,to:date}).parse(req.query);
    if (from && to && from>to) throw new ChatError(400,"Choose an end date on or after the start date");
    const { rows } = await pool.query(
      `SELECT ${messageFields}, ${richMessageFields("$1")}, ${roomKind} AS "roomKind", coalesce(r.display_name,r.name) AS "roomName",
         CASE WHEN r.member_a=$1 THEN r.member_b ELSE r.member_a END AS peer
       FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
       WHERE ${visibleRoom} AND ($3::uuid IS NULL OR r.id=$3) AND ($4::text IS NULL OR m.author_id=$4)
         AND ($5::date IS NULL OR m.created_at >= ($5::date::timestamp AT TIME ZONE 'UTC'))
         AND ($6::date IS NULL OR m.created_at < (($6::date+1)::timestamp AT TIME ZONE 'UTC'))
         AND (to_tsvector('simple',m.body) @@ websearch_to_tsquery('simple',$2) OR strpos(lower(m.body),lower($2))>0)
       ORDER BY ts_rank(to_tsvector('simple',m.body),websearch_to_tsquery('simple',$2)) DESC,m.id DESC LIMIT 30`,
      [res.locals.memberId,q,room ?? null,author ?? null,from ?? null,to ?? null]);
    const results = rows.map(({ peer, roomKind, roomName, ...row }) => ({
      ...message(row), roomKind, roomName: peer ? displayName(peer) : roomName,
    }));
    res.json({ results });
  });

  router.post("/channels", async (req, res) => {
    const { name, description, private: restricted, memberIds } = channelInput.parse(req.body);
    if (name === "lead-intake") throw new ChatError(409, "That channel name is reserved for lead intake");
    if (restricted) {
      const room = await createRestrictedRoom("private", name, description, res.locals.memberId, memberIds, directory);
      events.publish(room.members);
      return res.status(201).json((await listRooms(res.locals.memberId, room.id))[0]);
    }
    if (memberIds.length) throw new ChatError(400, "Public channels include the whole workspace");
    const result = await pool.query(
      `INSERT INTO team_chat_rooms(kind,name,description) VALUES('channel',$1,$2)
       ON CONFLICT(name) DO NOTHING RETURNING id`, [name, description]);
    if (!result.rowCount) throw new ChatError(409, "A channel with that name already exists");
    events.publish(null);
    res.status(201).json((await listRooms(res.locals.memberId, result.rows[0].id))[0]);
  });

  router.post("/dms", async (req, res) => {
    const data = z.union([z.object({memberIds: memberList.min(1), name:z.string().trim().max(80).optional()}),
      z.object({memberId:z.string().max(320)})]).parse(req.body);
    const me = res.locals.memberId;
    const peers = Array.from(new Set("memberIds" in data ? data.memberIds : [data.memberId]));
    if (peers.includes(me)) throw new ChatError(400, "Choose other teammates");
    if (peers.length > 1) {
      const title = ("name" in data && data.name) || "Group conversation";
      const room = await createRestrictedRoom("group", title, "", me, peers, directory);
      events.publish(room.members);
      return res.status(201).json((await listRooms(me, room.id))[0]);
    }
    const memberId = peers[0];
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
    const result = await pool.query(`SELECT 1 FROM team_chat_rooms r WHERE r.id=$2 AND ${visibleRoom}`,
      [res.locals.memberId, roomId]);
    if (!result.rowCount) throw new ChatError(404, "Conversation not found");
    next();
  });

  router.use("/rooms/:roomId", teamChatToolsRouter());
  router.use("/rooms/:roomId/members", roomMembershipRouter(members, events.publish));

  router.get("/rooms/:roomId/intake", readLeadIntake);
  router.use("/rooms/:roomId/intake/status", intakeResolutionRouter());

  router.get("/rooms/:roomId/messages", async (req, res) => {
    const { parentId, before } = pageQuery.parse(req.query);
    const roomId = req.params.roomId;
    if (parentId) {
      const parent = await pool.query(
        `SELECT 1 FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
         WHERE m.room_id=$1 AND m.id=$2 AND m.parent_id IS NULL AND ${teamRoomVisible("r","$3")}`, [roomId, parentId, res.locals.memberId]);
      if (!parent.rowCount) throw new ChatError(404, "Thread not found");
    }
    const { rows } = await pool.query(`SELECT ${messageFields}, ${richMessageFields("$4")} FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
      WHERE ${teamRoomVisible("r","$4")} AND m.room_id=$1 AND m.parent_id IS NOT DISTINCT FROM $2::int AND ($3::int IS NULL OR m.id<$3)
      ORDER BY m.id DESC LIMIT 51`, [roomId, parentId ?? null, before ?? null, res.locals.memberId]);
    res.json({ messages: rows.slice(0, 50).reverse().map(message), hasMore: rows.length > 50 });
  });

  router.get("/rooms/:roomId/messages/:messageId", async (req, res) => {
    const messageId = z.coerce.number().pipe(id).parse(req.params.messageId);
    const { rows } = await pool.query(
      `SELECT ${messageFields}, ${richMessageFields("$3")} FROM team_chat_messages m JOIN team_chat_rooms r ON m.room_id=r.id
       WHERE m.room_id=$1 AND m.id=$2 AND ${teamRoomVisible("r","$3")}`,
      [req.params.roomId, messageId, res.locals.memberId]);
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
      const access = await client.query(`SELECT ${teamRoomAudience("r")} AS audience FROM team_chat_rooms r
        WHERE r.id=$2 AND ${visibleRoom}`, [me, roomId]);
      if (!access.rowCount) throw new ChatError(404, "Conversation not found");
      if (parentId) {
        const parent = await client.query(
          "SELECT 1 FROM team_chat_messages WHERE room_id=$1 AND id=$2 AND parent_id IS NULL", [roomId, parentId]);
        if (!parent.rowCount) throw new ChatError(404, "Thread not found");
      }
      const inserted = await client.query(
        `INSERT INTO team_chat_messages(room_id,author_id,body,parent_id,client_id,mentions)
         VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(room_id,author_id,client_id) DO NOTHING`,
        [roomId, me, body, parentId ?? null, clientId, chatMentions(body, access.rows[0].audience ?? directory)]);
      const { rows } = await client.query(
        `SELECT ${messageFields}, ${richMessageFields("$2")} FROM team_chat_messages m WHERE room_id=$1 AND author_id=$2 AND client_id=$3`,
        [roomId, me, clientId]);
      const result = message(rows[0]);
      if (rows[0].file || result.body !== body || result.parentId !== (parentId ?? null)) {
        throw new ChatError(409, "This message ID was already used for a different message");
      }
      await client.query("COMMIT");
      if (inserted.rowCount) events.publish(access.rows[0].audience);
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
    await readChatMessage(res.locals.memberId, req.params.roomId, messageId);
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
