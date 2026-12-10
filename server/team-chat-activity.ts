import { Router } from "express";
import { z } from "zod";
import { pool } from "./db";
import { ChatError, teamRoomVisible } from "./team-room-access";

const id = z.number().int().positive().max(2147483647);
export const unreadMessage = `m.id > CASE WHEN m.parent_id IS NULL THEN coalesce(seen.message_id,0)
  ELSE coalesce(thread.read_id,0) END`;

export const activityFrom = `FROM team_chat_activity a JOIN team_chat_messages m ON m.id=a.message_id
  JOIN team_chat_rooms r ON r.id=m.room_id
  LEFT JOIN team_chat_reads seen ON seen.room_id=r.id AND seen.member_id=$1
  LEFT JOIN team_chat_thread_state thread ON thread.room_id=r.id AND thread.root_id=m.parent_id AND thread.member_id=$1
  LEFT JOIN team_chat_preferences pref ON pref.room_id=r.id AND pref.member_id=$1`;
export const activityVisible = `a.member_id=$1 AND ${teamRoomVisible("r","$1")} AND NOT coalesce(pref.muted,false)
  AND (a.reason<>'thread' OR thread.following)`;

export function chatActivityRouter() {
  const router = Router();
  router.get("/activity", async (req,res) => {
    const {before} = z.object({ before: z.coerce.number().pipe(id).optional() }).parse(req.query);
    const result = await pool.query(`
      SELECT r.id AS "roomId",coalesce(r.display_name,r.name,
        CASE WHEN r.member_a=$1 THEN r.member_b ELSE r.member_a END) AS "roomName",
        m.id AS "messageId",m.author_id AS author,m.body,m.created_at AS at,a.reason,(${unreadMessage}) AS unread
      ${activityFrom} WHERE ${activityVisible} AND ($2::int IS NULL OR m.id<$2)
      ORDER BY m.id DESC LIMIT 51`, [res.locals.memberId,before ?? null]);
    res.json({items:result.rows.slice(0,50),hasMore:result.rows.length>50});
  });
  router.post("/rooms/:roomId/preferences", async (req,res) => {
    const {muted} = z.object({ muted:z.boolean() }).parse(req.body);
    const result = await pool.query(`INSERT INTO team_chat_preferences(room_id,member_id,muted)
      SELECT r.id,$1,$3 FROM team_chat_rooms r WHERE r.id=$2 AND ${teamRoomVisible("r","$1")}
      ON CONFLICT(room_id,member_id) DO UPDATE SET muted=EXCLUDED.muted`,
      [res.locals.memberId,z.string().uuid().parse(req.params.roomId),muted]);
    if (!result.rowCount) throw new ChatError(404,"Conversation not found");
    res.json({muted});
  });
  const root = `FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
    WHERE r.id=$2 AND m.id=$3 AND m.parent_id IS NULL AND ${teamRoomVisible("r","$1")}`;
  const threadPath = "/rooms/:roomId/threads/:rootId/follow";
  const params = (member:string,room:unknown,rootId:unknown) => [member,z.string().uuid().parse(room),z.coerce.number().pipe(id).parse(rootId)];
  router.get(threadPath, async (req,res) => {
    const result = await pool.query(`SELECT EXISTS(SELECT 1 FROM team_chat_thread_state s
      WHERE s.root_id=m.id AND s.member_id=$1 AND s.following) AS following ${root}`,
      params(res.locals.memberId,req.params.roomId,req.params.rootId));
    if (!result.rowCount) throw new ChatError(404,"Thread not found");
    res.json(result.rows[0]);
  });
  router.post(threadPath, async (req,res) => {
    const {following} = z.object({following:z.boolean()}).parse(req.body);
    const result = await pool.query(`INSERT INTO team_chat_thread_state(room_id,root_id,member_id,following)
      SELECT m.room_id,m.id,$1,$4 ${root} ON CONFLICT(room_id,root_id,member_id)
      DO UPDATE SET following=EXCLUDED.following`, [...params(res.locals.memberId,req.params.roomId,req.params.rootId),following]);
    if (!result.rowCount) throw new ChatError(404,"Thread not found");
    res.json({following});
  });
  return router;
}

// The message itself determines which cursor can advance. A reply cannot mark
// its parent timeline or any other thread read, including on older API clients.
export async function readChatMessage(member:string, room:string, messageId:number) {
  const result = await pool.query(`WITH target AS (
    SELECT m.* FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
    WHERE m.room_id=$1 AND m.id=$3 AND ${teamRoomVisible("r","$2")}),
    timeline AS (INSERT INTO team_chat_reads(room_id,member_id,message_id)
      SELECT room_id,$2,id FROM target WHERE parent_id IS NULL
      ON CONFLICT(room_id,member_id) DO UPDATE SET message_id=greatest(team_chat_reads.message_id,EXCLUDED.message_id)),
    replies AS (INSERT INTO team_chat_thread_state(room_id,root_id,member_id,read_id)
      SELECT room_id,parent_id,$2,id FROM target WHERE parent_id IS NOT NULL
      ON CONFLICT(room_id,root_id,member_id) DO UPDATE SET read_id=greatest(team_chat_thread_state.read_id,EXCLUDED.read_id))
    SELECT id FROM target`,[room,member,messageId]);
  if (!result.rowCount) throw new ChatError(404,"Message not found");
}
