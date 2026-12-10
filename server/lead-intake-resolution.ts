import { Router } from "express";
import { z } from "zod";
import type { PoolClient } from "pg";
import { LEAD_INTAKE_ROOM_ID } from "../shared/lead-intake";
import { pool } from "./db";
import { intakeEnabled, prepareIntake } from "./lead-intake";
import { intakeCandidates } from "./lead-intake-context";
import { ChatError, teamRoomVisible } from "./team-room-access";

const eventId=z.string().min(1).max(450);
const change=z.object({
  anchor:eventId, latestSignal:eventId, expectedId:z.uuid().nullable(), resolved:z.boolean(), id:z.uuid(),
});
async function context(db:PoolClient, anchor:string, member:string) {
  const result=await db.query(intakeCandidates()+`
    , target AS (SELECT key FROM candidates WHERE id=$2 LIMIT 1)
    SELECT t.key,ARRAY(SELECT c.id FROM candidates c WHERE c.key=t.key) AS signals,
      (SELECT c.id FROM candidates c WHERE c.key=t.key ORDER BY c.at DESC,c.id DESC LIMIT 1) AS latest,
      (SELECT owner FROM lead_team_updates u WHERE u.kind='assignment' AND
        (u.event_id='directory:'||t.key OR EXISTS(SELECT 1 FROM timeline e WHERE e.key=t.key AND e.id=u.event_id))
        ORDER BY u.sequence DESC LIMIT 1) AS owner
    FROM target t WHERE EXISTS(SELECT 1 FROM team_chat_rooms r WHERE r.id=$3 AND ${teamRoomVisible("r","$4")})`,
    [process.env.QUO_PHONE_NUMBER_ID ?? "",anchor,LEAD_INTAKE_ROOM_ID,member]);
  if(!result.rowCount)throw new ChatError(404,"Lead handoff not found");
  return result.rows[0] as {key:string;signals:string[];latest:string;owner:string|null};
}

export function intakeResolutionRouter() {
  const router=Router({mergeParams:true});
  router.use<{roomId:string}>(async (req,_res,next)=>{
    if(!intakeEnabled() || req.params.roomId!==LEAD_INTAKE_ROOM_ID)throw new ChatError(404,"Lead intake is unavailable in this conversation");
    await prepareIntake();
    next();
  });
  router.get("/",async (req,res)=>{
    const {anchor,before}=z.object({anchor:eventId,before:z.string().regex(/^[1-9]\d{0,17}$/).optional()}).parse(req.query);
    const db=await pool.connect();
    try {
      const lead=await context(db,anchor,res.locals.memberId);
      const history=await db.query(`SELECT id,sequence,actor,at,resolved FROM lead_intake_transitions
        WHERE anchor=ANY($1::text[]) AND ($2::bigint IS NULL OR sequence<$2)
        AND EXISTS(SELECT 1 FROM team_chat_rooms r WHERE r.id=$3 AND ${teamRoomVisible("r","$4")})
        ORDER BY sequence DESC LIMIT 26`,[lead.signals,before ?? null,LEAD_INTAKE_ROOM_ID,res.locals.memberId]);
      const items=history.rows.slice(0,25);
      res.json({items,next:history.rows.length>25 ? items.at(-1)!.sequence : null});
    } finally {db.release();}
  });
  router.post("/",async (req,res)=>{
    const input=change.parse(req.body), actor=res.locals.memberId;
    const db=await pool.connect();
    try {
      await db.query("BEGIN");
      // Membership changes and shared CRM assignments use these same locks.
      await db.query("SELECT id FROM team_chat_rooms WHERE id=$1 FOR UPDATE",[LEAD_INTAKE_ROOM_ID]);
      const first=await context(db,input.anchor,actor);
      await db.query("SELECT pg_advisory_xact_lock(hashtext($1))",["lead-discussion:"+first.key]);
      const lead=await context(db,input.anchor,actor);
      if(lead.key!==first.key)throw new ChatError(409,"The CRM identity changed. Refresh this handoff.");
      const previous=await db.query("SELECT * FROM lead_intake_transitions WHERE id=$1",[input.id]);
      if(previous.rowCount) {
        const old=previous.rows[0];
        if(old.anchor!==input.anchor || old.actor!==actor || old.resolved!==input.resolved || old.expected_id!==input.expectedId || old.signal_id!==input.latestSignal)
          throw new ChatError(409,"That request already belongs to another status change");
        await db.query("COMMIT");res.json({id:old.id});return;
      }
      if(lead.owner!==actor)throw new ChatError(403,"Only the current owner can change handoff status");
      const status=await db.query("SELECT id,resolved FROM lead_intake_transitions WHERE anchor=ANY($1::text[]) ORDER BY sequence DESC LIMIT 1",[lead.signals]);
      const latest=status.rows[0];
      if((latest?.id ?? null)!==input.expectedId || lead.latest!==input.latestSignal)
        throw new ChatError(409,"This handoff changed. Review the latest activity and try again.");
      if((latest?.resolved ?? false)===input.resolved)throw new ChatError(409,"This handoff already has that status");
      await db.query(`INSERT INTO lead_intake_transitions(id,anchor,actor,resolved,expected_id,signal_id) VALUES($1,$2,$3,$4,$5,$6)`,
        [input.id,input.anchor,actor,input.resolved,input.expectedId,input.latestSignal]);
      await db.query("SELECT team_chat_emit($1,NULL)",[LEAD_INTAKE_ROOM_ID]);
      await db.query("COMMIT");res.status(201).json({id:input.id});
    } catch(error) {await db.query("ROLLBACK");throw error;} finally {db.release();}
  });
  return router;
}
