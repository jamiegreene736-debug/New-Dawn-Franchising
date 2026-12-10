import { Router } from "express";
import type { PoolClient } from "pg";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { RoomRole, TeamChatMember } from "../shared/team-chat";
import { pool } from "./db";
import { ChatError, teamRoomVisible } from "./team-room-access";

const memberId = z.string().min(1).max(320);
export const memberList = z.array(memberId).max(100);

async function transaction<T>(run: (db: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const value = await run(client);
    await client.query("COMMIT");
    return value;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally { client.release(); }
}

export async function createRestrictedRoom(mode: "private" | "group", title: string, description: string,
  me: string, peers: string[], directory: Set<string>) {
  const members = Array.from(new Set([me, ...peers]));
  if (members.some(id => !directory.has(id))) throw new ChatError(400, "Choose teammates in this workspace");
  if (mode === "group" && members.length < 3) throw new ChatError(400, "Choose at least two teammates");
  const id = randomUUID();
  await transaction(async db => {
    // Physical names keep old channel constraints intact and allow unrelated private rooms to use the same title.
    await db.query(`INSERT INTO team_chat_rooms(id,kind,access_mode,name,display_name,description)
      VALUES($1,'channel',$2,$3,$4,$5)`, [id, mode, mode + ":" + id, title, description]);
    await db.query(`INSERT INTO team_chat_room_members(room_id,member_id,role)
      SELECT $1,peer,CASE WHEN peer=$2 THEN 'owner' ELSE 'member' END FROM unnest($3::text[]) AS peer`,
      [id, me, members]);
  });
  return { id, members };
}

export function roomMembershipRouter(directory: TeamChatMember[], publish: (members: string[]) => void) {
  const router = Router({ mergeParams: true });
  const names = new Map(directory.map(m => [m.id, m.name]));
  router.get<{roomId:string}>("/", async (req, res) => {
    const result = await pool.query<{member_id:string; role:RoomRole}>(`
      SELECT rm.member_id,rm.role FROM team_chat_rooms r JOIN team_chat_room_members rm ON rm.room_id=r.id
      WHERE r.id=$1 AND ${teamRoomVisible("r","$2")} ORDER BY rm.member_id`, [req.params.roomId, res.locals.memberId]);
    if (!result.rowCount) throw new ChatError(404, "Member settings unavailable");
    res.json({members: result.rows.map(m => ({id:m.member_id, name:names.get(m.member_id) ?? m.member_id, role:m.role}))});
  });

  router.post<{roomId:string}>("/", async (req, res) => {
    const { memberId: target, action } = z.object({memberId, action:z.enum(["invite","remove","promote","demote","transfer"])}).parse(req.body);
    const me = res.locals.memberId as string;
    const room = req.params.roomId;
    const audience = await transaction(async db => {
      // All membership mutations and message sends serialize on this room. Read ACLs after obtaining the lock.
      await db.query("SELECT 1 FROM team_chat_rooms WHERE id=$1 FOR UPDATE", [room]);
      const { rows } = await db.query<{member_id:string; role:RoomRole}>(
        "SELECT member_id,role FROM team_chat_room_members WHERE room_id=$1", [room]);
      const roles = new Map(rows.map(m => [m.member_id,m.role]));
      const role = roles.get(me), targetRole = roles.get(target);
      if (!role) throw new ChatError(404, "Conversation not found");
      if (action === "remove" && target === me) {
        if (role === "owner") throw new ChatError(409, "Transfer ownership before leaving this conversation");
      } else if (role === "member") throw new ChatError(403, "A conversation manager is required");
      if (action === "invite") {
        if (!names.has(target)) throw new ChatError(400, "Choose a teammate in this workspace");
        await db.query("INSERT INTO team_chat_room_members(room_id,member_id,role) VALUES($1,$2,'member') ON CONFLICT DO NOTHING", [room,target]);
      } else {
        if (!targetRole) throw new ChatError(404, "Member not found");
        if (targetRole === "owner") throw new ChatError(409, "Transfer ownership before changing the owner's role");
        if (action === "remove") {
          if (target !== me && targetRole === "manager" && role !== "owner") throw new ChatError(403, "Only the owner can remove managers");
          await db.query("DELETE FROM team_chat_room_members WHERE room_id=$1 AND member_id=$2", [room,target]);
        } else {
          if (role !== "owner") throw new ChatError(403, "Only the owner can change roles");
          if (action === "transfer") {
            if (!names.has(target)) throw new ChatError(400, "Choose an active teammate");
            await db.query("UPDATE team_chat_room_members SET role='manager' WHERE room_id=$1 AND member_id=$2", [room,me]);
          }
          const newRole = action === "transfer" ? "owner" : action === "promote" ? "manager" : "member";
          await db.query("UPDATE team_chat_room_members SET role=$3 WHERE room_id=$1 AND member_id=$2", [room,target,newRole]);
        }
      }
      return Array.from(new Set([...roles.keys(),target]));
    });
    publish(audience);
    res.json({ok:true});
  });
  return router;
}
