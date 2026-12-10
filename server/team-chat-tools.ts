import express, { Router } from "express";
import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "./db";
import { ChatError, teamRoomVisible } from "./team-room-access";
import { prepareTeamFile } from "./team-file-scan";
import { maxTeamFileBytes, reactionOptions } from "../shared/team-chat-tools";

const messageId = z.coerce.number().int().positive().max(2147483647);

// This fragment is used in the timeline, thread, deep link and search queries.
export const richMessageFields = (member:string) => `EXISTS(SELECT 1 FROM team_chat_pins p WHERE p.message_id=m.id) AS pinned,
  (SELECT json_build_object('name',f.name,'size',octet_length(f.data)) FROM team_chat_files f WHERE f.message_id=m.id) AS file,
  coalesce((SELECT json_agg(json_build_object('emoji',emoji,'count',n,'mine',mine) ORDER BY emoji) FROM
    (SELECT emoji,count(*)::int AS n,bool_or(member_id=${member}) AS mine FROM team_chat_reactions
     WHERE message_id=m.id GROUP BY emoji) reaction), '[]'::json) AS reactions`;

const visibleTarget = `SELECT m.room_id,m.id FROM team_chat_messages m JOIN team_chat_rooms r ON r.id=m.room_id
  WHERE r.id=$1 AND m.id=$2 AND ${teamRoomVisible("r","$3")}`;

export function teamChatToolsRouter() {
  const router = Router({mergeParams:true});
  router.get<{roomId:string}>("/pins", async (req,res) => {
    const rows = await pool.query(`SELECT m.id,m.body,m.author_id AS author,p.at FROM team_chat_pins p
      JOIN team_chat_messages m ON m.id=p.message_id JOIN team_chat_rooms r ON r.id=m.room_id
      WHERE r.id=$1 AND ${teamRoomVisible("r","$2")} ORDER BY p.at DESC,m.id DESC LIMIT 100`,[req.params.roomId,res.locals.memberId]);
    res.json({pins:rows.rows});
  });
  router.post<{roomId:string; messageId:string}>("/messages/:messageId/markers", async (req,res) => {
    const data = z.discriminatedUnion("kind",[z.object({kind:z.literal("pin"),active:z.boolean()}),
      z.object({kind:z.literal("reaction"),emoji:z.enum(reactionOptions),active:z.boolean()})]).parse(req.body);
    const params = [req.params.roomId,messageId.parse(req.params.messageId),res.locals.memberId];
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT 1 FROM team_chat_rooms WHERE id=$1 FOR UPDATE",[req.params.roomId]);
      if (!(await client.query(visibleTarget,params)).rowCount) throw new ChatError(404,"Message not found");
      let result;
      if(data.kind==="pin") {
        if(data.active) {
          const count = await client.query("SELECT count(*)::int AS n FROM team_chat_pins WHERE room_id=$1 AND message_id<>$2",params.slice(0,2));
          if(count.rows[0].n>=100)throw new ChatError(409,"Unpin a message before adding another pin");
          result=await client.query("INSERT INTO team_chat_pins(room_id,message_id,member_id) VALUES($1,$2,$3) ON CONFLICT DO NOTHING",params);
        } else result=await client.query("DELETE FROM team_chat_pins WHERE room_id=$1 AND message_id=$2",params.slice(0,2));
      } else {
        const args=[...params,data.emoji];
        result = data.active ? await client.query("INSERT INTO team_chat_reactions(room_id,message_id,member_id,emoji) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",args)
          : await client.query("DELETE FROM team_chat_reactions WHERE room_id=$1 AND message_id=$2 AND member_id=$3 AND emoji=$4",args);
      }
      if(result.rowCount) await client.query("SELECT team_chat_emit($1,NULL)",[req.params.roomId]);
      await client.query("COMMIT");
      res.json({ok:true});
    } catch(error) {await client.query("ROLLBACK");throw error;} finally {client.release();}
  });
  router.get<{roomId:string; messageId:string}>("/files/:messageId",async (req,res) => {
    const {rows} = await pool.query(`WITH target AS (${visibleTarget}) SELECT f.name,f.type,f.data FROM target
      JOIN team_chat_files f ON f.message_id=target.id`,[req.params.roomId,messageId.parse(req.params.messageId),res.locals.memberId]);
    if(!rows.length) throw new ChatError(404,"File not found");
    const file=rows[0];
    res.attachment(file.name).set({"Content-Type":file.type,"X-Content-Type-Options":"nosniff","Content-Security-Policy":"sandbox; default-src 'none'"}).send(file.data);
  });
  const raw = express.raw({type:"application/octet-stream",limit:maxTeamFileBytes,inflate:false});
  router.post<{roomId:string}>("/files",(req,res,next) => raw(req,res,err => {
    if(err) return res.status(err.status===413 ? 413 : 400).json({message:"Choose a nonempty file up to 2 MB"});
    next();
  }),async (req,res) => {
    if(!req.is("application/octet-stream") || !Buffer.isBuffer(req.body)) throw new ChatError(415,"Send a binary file");
    const room = req.params.roomId, me = res.locals.memberId;
    const {name,clientId,parentId}=z.object({name:z.string().min(1).max(160),clientId:z.string().uuid(),parentId:messageId.optional()}).parse(req.query);
    const file=await prepareTeamFile(name,req.body);
    const digest=createHash("sha256").update(req.body).digest("hex");
    const client=await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT 1 FROM team_chat_rooms WHERE id=$1 FOR UPDATE",[room]);
      const visible=await client.query(`SELECT 1 FROM team_chat_rooms r WHERE r.id=$1 AND ${teamRoomVisible("r","$2")}`,[room,me]);
      if(!visible.rowCount) throw new ChatError(404,"Conversation not found");
      const prior=await client.query(`SELECT m.id,m.parent_id,f.name,f.digest FROM team_chat_messages m
        LEFT JOIN team_chat_files f ON f.message_id=m.id WHERE m.room_id=$1 AND m.author_id=$2 AND m.client_id=$3`,[room,me,clientId]);
      let id=prior.rows[0]?.id;
      if (id) {
        const old=prior.rows[0];
        if(old.digest!==digest || old.name!==file.name || old.parent_id!==(parentId ?? null))throw new ChatError(409,"This message ID was already used");
      } else {
        if(parentId && !(await client.query("SELECT id FROM team_chat_messages WHERE room_id=$1 AND id=$2 AND parent_id IS NULL",[room,parentId])).rowCount)
          throw new ChatError(404,"Thread not found");
        const used=await client.query("SELECT coalesce(sum(octet_length(data)),0)::bigint AS size FROM team_chat_files WHERE room_id=$1",[room]);
        if(Number(used.rows[0].size)+file.data.length>64*1024*1024)throw new ChatError(409,"The conversation file limit has been reached");
        const insert=await client.query("INSERT INTO team_chat_messages(room_id,author_id,body,parent_id,client_id) VALUES($1,$2,$3,$4,$5) RETURNING id",
          [room,me,"Shared file: "+file.name,parentId ?? null,clientId]);
        id=insert.rows[0].id;
        await client.query("INSERT INTO team_chat_files(room_id,message_id,name,type,data,digest) VALUES($1,$2,$3,$4,$5,$6)",[room,id,file.name,file.type,file.data,digest]);
      }
      await client.query("COMMIT");
      res.status(prior.rowCount ? 200 : 201).json({id});
    } catch(error){await client.query("ROLLBACK");throw error;} finally {client.release();}
  });
  return router;
}
