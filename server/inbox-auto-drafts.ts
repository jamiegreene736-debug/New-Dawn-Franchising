import { createHash, randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import type { PoolClient } from "pg";
import { pool } from "./db";
import { learnVoice, personalizedFollowup, personalizedReply } from "./inbox-ai-model";
import { getStaffMailboxAccess, staffMailboxOwner } from "./staff-mailboxes/access";
import { encryptionKey, MailError, seal, unseal } from "./staff-mailboxes/crypto";
import { listMail, readMailThread } from "./staff-mailboxes/provider";
import type { AutoDraftResult, AutoDraftSettings } from "../shared/inbox-assistant";
import type { MailMessage } from "../shared/staff-mailboxes";

const target = z.object({ accountId: z.uuid(), threadId: z.string().min(1).max(4096) });
const version = z.string().regex(/^[a-f0-9]{64}$/);
const defaults: AutoDraftSettings = { enabled: false, writingStyle: "" };

export async function draftSettings(
  owner: string,
  account: string,
  db: Pick<PoolClient, "query"> = pool,
): Promise<AutoDraftSettings> {
  const { rows } = await db.query(
    'SELECT auto_drafts AS enabled,proactive,writing_style AS "writingStyle" FROM staff_mail_ai_settings WHERE owner_id=$1 AND scope=$2',
    [owner, account],
  );
  return rows[0] ?? defaults;
}

function canAnswer(messages: MailMessage[], sender: string, owner: string) {
  const last = messages.at(-1);
  if (
    !last ||
    !last.body.trim() ||
    last.trashed ||
    last.automated ||
    last.sentByMailbox ||
    messages.some((m) => m.isDraft || m.draftId)
  )
    return false;
  const from = (last.from.match(/<([^<>]+)>/)?.[1] || last.from).trim().toLowerCase();
  if (!from || [sender.toLowerCase(), owner.toLowerCase()].includes(from)) return false;
  if (
    /(?:^|[.+_-])(?:no[._-]?reply|do[._-]?not[._-]?reply|mailer[._-]?daemon|postmaster|notifications?|newsletter)(?:[.+_-]|@)/i.test(
      from,
    )
  )
    return false;
  return (
    !/^(?:automatic reply|out of (?:the )?office|delivery (?:status|failure)|undeliverable|calendar notification)\b/i.test(
      last.subject,
    ) &&
    !/(?:unsubscribe from (?:this|these) (?:list|emails|updates)|view (?:this email )?in (?:your )?browser)/i.test(
      last.body,
    )
  );
}

export function waitingForReply(messages: MailMessage[], sender: string, now = Date.now()) {
  const last = messages.at(-1);
  if (!last || last.automated || last.mailingList || !last.body.trim() || messages.some(m=>m.isDraft || m.draftId) || last.trashed) return false;
  const addr = (last.from.match(/<([^<>]+)>/)?.[1] || last.from).trim().toLowerCase();
  const recipients = last.to.toLowerCase().match(/[^\s<>,;]+@[^\s<>,;]+/g) ?? [];
  const age = now - Date.parse(last.date);
  return addr === sender.toLowerCase() && recipients.some(r=>r!==addr) && age >= 3 * 86400000 && age <= 30 * 86400000;
}

type CacheRow = { version: string; context_version: string; state: string; body: string | null; recent: boolean; due: boolean };
const current = "owner_id=$1 AND scope=$2 AND thread_id=$3";
export async function autoDraft(
  owner: string,
  account: string,
  thread: string,
  sender: string,
  messages: MailMessage[],
  requestedSource: string,
  expectedVersion?: string,
  background = false,
): Promise<AutoDraftResult> {
  const prefs = await draftSettings(owner, account);
  if (!prefs.enabled) throw new MailError(409, "Automatic drafts are off for this mailbox.");
  const last = messages.at(-1);
  if (background && !prefs.proactive) return {state:"none"};
  const followup = !!prefs.proactive && waitingForReply(messages, sender);
  if (!last || requestedSource !== last.id) return {state:"none"};
  if (!followup && !canAnswer(messages,sender,owner)) {
    if (background && Number.isFinite(Date.parse(last.date))) await pool.query(
      "DELETE FROM staff_mail_auto_drafts WHERE "+current+" AND state='ready' AND source_at<=$4",
      [owner,account,thread,last.date]);
    return {state:"none"};
  }
  const purpose = followup ? "Follow up" : "Reply";
  const contextVersion = createHash("sha256")
    .update(
      JSON.stringify([
        prefs.writingStyle, purpose,
        messages.slice(-8).map((m) => [m.id, m.from, m.subject, m.date, m.body.slice(0, 2400)]),
      ]),
    )
    .digest("hex");
  const keys = [owner, account, thread];
  const binding = (version: string) => JSON.stringify(["auto-reply-v1", ...keys, version]);
  const lease = randomUUID();
  // A refreshed suggestion must be reviewed even when the source conversation is unchanged.
  const fingerprint = createHash("sha256").update(contextVersion + lease).digest("hex");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,17))", [owner]);
    const currentPrefs = await draftSettings(owner, account, client);
    if (!currentPrefs.enabled || currentPrefs.writingStyle !== prefs.writingStyle || currentPrefs.proactive !== prefs.proactive)
      throw new MailError(409, "Your automatic draft settings changed. Reload the conversation.");
    const { rows } = await client.query<CacheRow>(
      "SELECT version,COALESCE(context_version, version) AS context_version,state,body,attempted_at>now()-interval '2 minutes' AS recent,attempted_at<=now()-interval '1 day' AS due FROM staff_mail_auto_drafts WHERE " +
        current,
      keys,
    );
    const cached = rows[0];
    if (expectedVersion && (cached?.version !== expectedVersion || cached.context_version !== contextVersion)) {
      await client.query("COMMIT");
      return { state: "none" };
    }
    const refreshDue = prefs.proactive && cached?.state === "ready" && cached.due;
    if (
      cached?.context_version === contextVersion && !refreshDue &&
      (["ready", "none", "dismissed"].includes(cached.state) || cached.recent)
    ) {
      await client.query("COMMIT");
      if (cached.state === "ready" && cached.body)
        return {
          state: "ready",
          sourceId: last.id,
          version: cached.version,
          text: unseal(cached.body, binding(cached.version)),
        };
      if (cached.state === "error")
        throw new MailError(503, "Automatic drafting is temporarily unavailable.");
      return { state: cached.state === "pending" ? "pending" : "none" };
    }
    if (expectedVersion) {
      await client.query("COMMIT");
      return { state: "none" };
    }
    encryptionKey();
    if (
      !process.env.ANTHROPIC_API_KEY &&
      !process.env.AI_INTEGRATIONS_OPENAI_API_KEY &&
      !process.env.OPENAI_API_KEY
    )
      throw new MailError(503, "AI is unavailable. Connect a model to enable automatic drafts.");
    const active = await client.query(
      "SELECT 1 FROM staff_mail_auto_drafts WHERE owner_id=$1 AND state='pending' AND attempted_at>now()-interval '2 minutes' LIMIT 1",
      [owner],
    );
    if (active.rowCount) {
      await client.query("COMMIT");
      return { state: "pending" };
    }
    const budget = await client.query(
      `INSERT INTO staff_mail_auto_draft_budget(owner_id,hour,attempts) VALUES($1,date_trunc('hour',now()),1)
      ON CONFLICT(owner_id) DO UPDATE SET hour=EXCLUDED.hour,attempts=CASE WHEN staff_mail_auto_draft_budget.hour=EXCLUDED.hour THEN staff_mail_auto_draft_budget.attempts+1 ELSE 1 END
      WHERE staff_mail_auto_draft_budget.hour<>EXCLUDED.hour OR staff_mail_auto_draft_budget.attempts<30 RETURNING attempts`,
      [owner],
    );
    if (!budget.rowCount) throw new MailError(429, "Your hourly automatic draft limit has been reached.");
    await client.query(
      `INSERT INTO staff_mail_auto_drafts(owner_id,scope,thread_id,version,state,lease,context_version) VALUES($1,$2,$3,$4,'pending',$5,$6)
      ON CONFLICT(owner_id,scope,thread_id) DO UPDATE SET version=EXCLUDED.version,context_version=EXCLUDED.context_version,state='pending',body=NULL,attempted_at=now(),lease=EXCLUDED.lease`,
      [...keys, fingerprint, lease, contextVersion],
    );
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
  try {
    const text = await (followup ? personalizedFollowup : personalizedReply)(messages, prefs.writingStyle);
    const result = await pool.query(
      "UPDATE staff_mail_auto_drafts SET state=$5,body=$6,subject=$7,purpose=$8,source_at=$9,lease=NULL WHERE " + current + " AND lease=$4",
      [...keys, lease, text ? "ready" : "none", text ? seal(text, binding(fingerprint)) : null,text ? seal(last.subject.slice(0,300) || "(No subject)",binding(fingerprint)+"-subject") : null,purpose,Number.isFinite(Date.parse(last.date))?last.date:null],
    );
    if (!result.rowCount || !text) return { state: "none" };
    return { state: "ready", sourceId: last.id, version: fingerprint, text };
  } catch (err) {
    await pool.query(
      "UPDATE staff_mail_auto_drafts SET state='error',body=NULL,lease=NULL WHERE " +
        current +
        " AND lease=$4",
      [...keys, lease],
    );
    throw err;
  }
}

export function autoDraftRoutes() {
  const r = Router();
  r.get("/reply-settings", async (req, res) => {
    const { accountId } = target.pick({ accountId: true }).parse(req.query);
    const owner = staffMailboxOwner(req);
    await getStaffMailboxAccess(owner, accountId);
    res.json(await draftSettings(owner, accountId));
  });
  r.post("/reply-settings", async (req, res) => {
    const { accountId, enabled, proactive, writingStyle } = z
      .object({ accountId: z.uuid(), enabled: z.boolean(), proactive:z.boolean().default(false), writingStyle: z.string().trim().max(500) })
      .parse(req.body);
    const owner = staffMailboxOwner(req);
    await getStaffMailboxAccess(owner, accountId);
    const c = await pool.connect();
    try {
      await c.query("BEGIN");
      await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1,17))", [owner]);
      const updated = await c.query(
        `INSERT INTO staff_mail_ai_settings(owner_id,scope,auto_drafts,writing_style,proactive) VALUES($1,$2,$3,$4,$5) ON CONFLICT(owner_id,scope) DO UPDATE SET auto_drafts=EXCLUDED.auto_drafts,writing_style=EXCLUDED.writing_style,proactive=EXCLUDED.proactive WHERE (staff_mail_ai_settings.auto_drafts,staff_mail_ai_settings.writing_style,staff_mail_ai_settings.proactive) IS DISTINCT FROM (EXCLUDED.auto_drafts,EXCLUDED.writing_style,EXCLUDED.proactive)`,
        [owner, accountId, enabled, writingStyle, enabled && proactive],
      );
      if (updated.rowCount)
        await c.query("DELETE FROM staff_mail_auto_drafts WHERE owner_id=$1 AND scope=$2", [
          owner,
          accountId,
        ]);
      await c.query("COMMIT");
    } catch (err) {
      await c.query("ROLLBACK");
      throw err;
    } finally {
      c.release();
    }
    res.json({ enabled, writingStyle, proactive:enabled && proactive });
  });
  r.get("/suggestions", async (req,res)=>{
    const {accountId} = target.pick({accountId:true}).parse(req.query);
    const owner = staffMailboxOwner(req);
    await getStaffMailboxAccess(owner, accountId);
    if (!(await draftSettings(owner,accountId)).proactive) return res.json({items:[]});
    const {rows} = await pool.query(
      "SELECT thread_id,version,subject,purpose FROM staff_mail_auto_drafts WHERE owner_id=$1 AND scope=$2 AND state='ready' AND subject IS NOT NULL AND attempted_at>now()-interval '30 days' ORDER BY attempted_at DESC LIMIT 20",[owner,accountId]);
    res.json({items:rows.map(r=>({threadId:r.thread_id,purpose:r.purpose,
      subject:unseal(r.subject,JSON.stringify(["auto-reply-v1",owner,accountId,r.thread_id,r.version])+"-subject")}))});
  });
  r.post("/learn-style", async (req,res)=>{
    const {accountId} = target.pick({accountId:true}).parse(req.body);
    const owner = staffMailboxOwner(req), access = await getStaffMailboxAccess(owner,accountId);
    if(access.email.toLowerCase()!==owner) throw new MailError(409,"Learn your style from a personal mailbox matching your staff email.");
    const page = await listMail(access,{folder:"sent"});
    const sample:string[]=[];
    for(const hit of page.messages.slice(0,8)){
      const m=(await readMailThread(access,hit.threadId)).find(m=>m.id===hit.id);
      const author=m && (m.from.match(/<([^<>]+)>/)?.[1] || m.from).trim().toLowerCase();
      if(m && author===owner && !m.isDraft && !m.draftId && !m.automated && !m.mailingList && m.body.trim()) sample.push(m.body);
      if(sample.length>=5) break;
    }
    if(!sample.length) throw new MailError(422,"No personal sent messages were available to learn from.");
    res.json({style:await learnVoice(sample)});
  });
  r.post("/auto-draft", async (req, res) => {
    const { accountId, threadId, sourceId, expectedVersion } = target
      .extend({ sourceId: z.string().min(1).max(4096), expectedVersion: version.optional() })
      .parse(req.body);
    const owner = staffMailboxOwner(req),
      access = await getStaffMailboxAccess(owner, accountId);
    if (!(await draftSettings(owner, accountId)).enabled)
      throw new MailError(409, "Automatic drafts are off for this mailbox.");
    const messages = await readMailThread(access, threadId);
    res.json(await autoDraft(owner, accountId, threadId, access.email, messages, sourceId, expectedVersion));
  });
  r.post("/auto-draft/dismiss", async (req, res) => {
    const { accountId, threadId, expectedVersion } = target
      .extend({ expectedVersion: version })
      .parse(req.body);
    const owner = staffMailboxOwner(req);
    await getStaffMailboxAccess(owner, accountId);
    await pool.query(
      "UPDATE staff_mail_auto_drafts SET state='dismissed',body=NULL,lease=NULL WHERE " +
        current +
        " AND version=$4",
      [owner, accountId, threadId, expectedVersion],
    );
    res.json({ state: "none" });
  });
  return r;
}
