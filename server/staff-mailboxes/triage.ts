import { z } from "zod";
import { pool } from "../db";
import type { MailMessage } from "../../shared/staff-mailboxes";
import { MailError, type MailAccess } from "./access";
import { readMailThread } from "./provider";

import { applyArchiveRules, incomingMessages, rememberRestore, withTriageLock } from "./archive-rules";

type Folder = "done"|"snoozed";
export const privateTriageSchema = `CREATE TABLE IF NOT EXISTS staff_mailbox_triage (
  owner_id text NOT NULL, account_id uuid NOT NULL, thread_id text NOT NULL,
  folder text NOT NULL CHECK(folder IN ('done','snoozed')), wake_at timestamptz,
  activity_at timestamptz, latest_ids text[] NOT NULL, summary jsonb NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(owner_id,account_id,thread_id)
)`;
export const changeFolderInput = z.object({
  threadId:z.string().min(1).max(4096).refine(x=>x!==".." && x!== "." && !/[\x00-\x1f]/.test(x)),
  folder:z.enum(["inbox","done","snoozed"]),
  latestMessageId:z.string().min(1).max(4096).optional(),
  forAccount:z.string().email().optional(),
  wakeAt:z.string().datetime({offset:true}).optional(),
}).refine(x=>x.folder!=="snoozed" || (x.wakeAt && Date.parse(x.wakeAt)>Date.now()),"Choose a future time.");

function mediaFreeSummary(m:MailMessage) {
  return {...m,body:"",bcc:"",references:undefined,attachments:[]};
}
export async function changeFolder(owner:string,account:string,access:MailAccess,input:z.infer<typeof changeFolderInput>) {
  if (input.forAccount && input.forAccount.toLowerCase() !== owner.toLowerCase()) throw new MailError(403,"The signed-in account has changed.");
  const messages = input.folder !== "inbox" || input.latestMessageId ? await readMailThread(access,input.threadId) : [];
  if (input.latestMessageId && messages.at(-1)?.id !== input.latestMessageId) throw new MailError(409,"This conversation changed while you were offline.");
  if(input.folder==="inbox"){
    await withTriageLock(owner, account, async client => {
      await rememberRestore(client, owner, account, input.threadId);
      await client.query("DELETE FROM staff_mailbox_triage WHERE owner_id=$1 AND account_id=$2 AND thread_id=$3", [owner, account, input.threadId]);
    });
    return;
  }
  const latest=messages.at(-1);
  if(!latest)throw new MailError(404,"Conversation unavailable");
  const activity=Math.max(...messages.map(m=>Date.parse(m.date)||0));
  await withTriageLock(owner, account, client => client.query(`INSERT INTO staff_mailbox_triage(owner_id,account_id,thread_id,folder,wake_at,activity_at,latest_ids,summary)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8::jsonb) ON CONFLICT(owner_id,account_id,thread_id) DO UPDATE SET folder=excluded.folder,
    wake_at=excluded.wake_at,activity_at=excluded.activity_at,latest_ids=excluded.latest_ids,summary=excluded.summary,changed_at=now()`,
    [owner,account,input.threadId,input.folder,input.folder==="snoozed"?input.wakeAt:null,new Date(activity),messages.filter(m=>(Date.parse(m.date)||0)===activity).map(m=>m.messageId || m.id),JSON.stringify(mediaFreeSummary(latest))]));
}

export async function folderMessages(owner:string,account:string,folder:Folder,query:string,offset:number) {
  const {rows}=await pool.query(`SELECT summary FROM staff_mailbox_triage WHERE owner_id=$1 AND account_id=$2 AND folder=$3
    AND (wake_at IS NULL OR wake_at>now()) AND strpos(lower(concat_ws(' ',summary->>'subject',summary->>'from',summary->>'to')),lower($4))>0
    ORDER BY changed_at DESC,thread_id OFFSET $5 LIMIT 51`,[owner,account,folder,query,offset]);
  return {messages:rows.slice(0,50).map(r=>r.summary as MailMessage),next:rows.length>50?String(offset+50):null};
}

export async function personalInboxPage(owner:string,account:string,email:string,page:MailMessage[],showDue:boolean) {
  const incoming = incomingMessages(page, email);
  if (incoming.length) await withTriageLock(owner, account, async client => {
    const wake = await applyArchiveRules(client, owner, account, incoming);
    if (!wake.length) return;
    await client.query(`DELETE FROM staff_mailbox_triage t USING jsonb_to_recordset($3::jsonb) AS m(thread text,at timestamptz,id text)
      WHERE t.owner_id=$1 AND t.account_id=$2 AND t.thread_id=m.thread AND (m.at>t.activity_at OR
      (m.at=t.activity_at AND NOT(m.id=ANY(t.latest_ids))))`,
      [owner,account,JSON.stringify(wake.map(m=>({thread:m.threadId,at:m.date,id:m.messageId||m.id})))]);
  });
  const hidden=await pool.query(`SELECT thread_id FROM staff_mailbox_triage WHERE owner_id=$1 AND account_id=$2
    AND (wake_at IS NULL OR wake_at>now()) AND thread_id=ANY($3)`,[owner,account,page.map(m=>m.threadId)]);
  const hiddenIds=new Set(hidden.rows.map(r=>r.thread_id));
  const visible=page.filter(m=>!hiddenIds.has(m.threadId));
  if(!showDue)return visible;
  const due=await pool.query(`SELECT summary FROM staff_mailbox_triage WHERE owner_id=$1 AND account_id=$2
    AND wake_at<=now() ORDER BY wake_at DESC LIMIT 50`,[owner,account]);
  const visibleThreads=new Set(visible.map(m=>m.threadId));
  return [...due.rows.map(r=>r.summary as MailMessage).filter(m=>!visibleThreads.has(m.threadId)),...visible];
}
