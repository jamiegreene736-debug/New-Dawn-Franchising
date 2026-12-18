import { createHash } from 'node:crypto';
import { pool } from './db';
import { prepareInbox, readLead } from './lead-inbox-store';
import { pipeline, freshPipeline } from './lead-pipeline';
import { InboxError, addressPattern, hydrate } from './lead-inbox-instantly';
import { freshLeadMail } from './lead-mail-reconcile';
import { FRANCHISING_MAILBOX } from './email-service';
import { followupText, warmFollowup } from '../shared/pipeline-followup';
import type { MailSendInput } from './mail-compose';
import type { Deal } from '../shared/lead-pipeline';
import type { InboxEvent, InboxLead } from '../shared/lead-inbox';
import { queueMail } from './mail-outbox';
import { intakeInterest } from './lead-intake-interest';

export async function followupSettings() {
  await prepareInbox();
  const {rows} = await pool.query<{ enabled: boolean; approved_by: string | null; checked_at: Date | null; hold_reason: string | null }>('SELECT enabled,approved_by,checked_at,hold_reason FROM pipeline_followup_settings WHERE id=1');
  return rows[0] ?? {enabled:false,approved_by:null,checked_at:null,hold_reason:null};
}
export async function setFollowups(enabled: boolean, owner: string) {
  await prepareInbox();
  await pool.query(`UPDATE pipeline_followup_settings SET enabled=$1,approved_by=CASE WHEN $1 THEN $2 ELSE NULL END,hold_reason=NULL WHERE id=1`,[enabled,owner]);
  // Pausing cancels work still awaiting handoff. It cannot undo delivered mail.
  if (!enabled) await pool.query(`UPDATE lead_mail_outbox SET state='cancelled',error='Warm follow-up automation paused.' WHERE automation_origin='pipeline-followup' AND state IN ('pending','checking')`);
}

// Deterministic UUID: one automatic message per recorded interest event, even if
// workers overlap, a process restarts, or the automatic message becomes last contact.
export function followupRequestId(key: string, interest: string) {
  const h = createHash('sha256').update(JSON.stringify(['pipeline-followup-v1',key,interest])).digest('hex');
  return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-8'+h.slice(17,20)+'-'+h.slice(20,32);
}

// Pure policy verification also runs in the simulated-send tests. Keep all
// checks on the exact source event and recipient, never the display label.
export function verifyWarmCandidate(input: MailSendInput, deal: Deal | undefined, conv: {lead:InboxLead;events:InboxEvent[]} | null, now=Date.now()) {
  const email=input.key.slice(6);
  const plan = deal && warmFollowup(deal,now);
  if (!plan?.eligible || plan.eventId!==input.parent || input.requestId!==followupRequestId(input.key,plan.interestId)) throw new InboxError(409,'Lead activity, stage or eligibility changed. Follow-up stopped.');
  if (input.origin!=='pipeline-followup' || input.text!==followupText || input.mode!=='reply' || input.to?.length!==1 || input.to[0]!==email || input.cc?.length || input.bcc?.length || input.attachments?.length || input.forwardFiles?.length || input.workSender || input.trackReads) throw new InboxError(409,'Follow-up does not match the approved template and recipient.');
  const parent = conv?.events.find(e=>e.id===input.parent);
  const interest = conv?.events.find(e=>e.id===plan.interestId && !e.outgoing && e.email===email);
  if (!interest || !['Email','Cold email'].includes(interest.source) || !intakeInterest(interest.body,interest.subject)) throw new InboxError(409,'An explicit human request could not be verified.');
  if (!conv || !parent?.outgoing || !['Email','Cold email'].includes(parent.source) || parent.email!==email || (!parent.id.startsWith('inst:') && parent.sender.toLowerCase()!==FRANCHISING_MAILBOX) || (parent.to?.length && (parent.to.length!==1 || parent.to[0].toLowerCase()!==email)) || parent.cc?.length || (!parent.id.startsWith('inst:') && !parent.messageId)) throw new InboxError(409,'Original single-recipient email could not be verified.');
  if (conv.events.some(e => !e.outgoing && Date.parse(e.at)>Date.parse(parent.at) && ['Email','Cold email','Text','Phone call','Website','LinkedIn','Referral','Other'].includes(e.source))) throw new InboxError(409,'A newer incoming message appeared; personal review required.');
  if (['dnc','opt_out','declined','automated'].includes(conv.lead.status)) throw new InboxError(409,'Lead is no longer eligible.');
}

export async function validatePipelineFollowup(input: MailSendInput, owner?: string) {
  const settings = await followupSettings();
  if (!settings.enabled || !owner || owner!==settings.approved_by) throw new InboxError(409,'Warm follow-up automation is paused or approval changed.');
  // Refresh the actual provider history before dispatch. Fail closed while a
  // mailbox or Instantly is out of date. Preserve the retired outreach switch.
  if (!freshLeadMail(FRANCHISING_MAILBOX)) throw new InboxError(503,'Shared email reconciliation is not current.');
  const email = input.key.slice(6);
  if (!addressPattern.test(email)) throw new InboxError(409,'Invalid follow-up identity.');
  await hydrate(email,true);
  const row = (await freshPipeline()).find(r=>r.deal.key===input.key);
  const conv = await readLead(input.key);
  verifyWarmCandidate(input,row?.deal,conv);
  // No concurrent manually scheduled email or uncertain earlier send to this lead.
  const {rows} = await pool.query(`SELECT 1 FROM lead_mail_outbox WHERE recipient_key=$1 AND id<>$2 AND (state IN ('pending','checking','sending','unconfirmed') OR (automation_origin='pipeline-followup' AND state='sent' AND sent_at>$3)) LIMIT 1`,[input.key,input.requestId,row!.deal.interestMessage?.receivedAt ?? row!.deal.previousMessage!.receivedAt]);
  if (rows.length) throw new InboxError(409,'Another send is pending or already handled this interest.');
}

export async function scheduleWarmFollowups() {
  const settings = await followupSettings();
  if (!settings.enabled || !settings.approved_by) return;
  // Keep the separate, explicit warm-lead rule very modest. One candidate each
  // minute and no more than twenty attempts in a rolling day across replicas.
  const connection = await pool.connect();
  try {
    const locked = (await connection.query('SELECT pg_try_advisory_lock(71283052) AS locked')).rows[0]?.locked;
    if (!locked) return;
    try {
      await connection.query('UPDATE pipeline_followup_settings SET checked_at=now(),hold_reason=NULL WHERE id=1');
      const count = (await connection.query(`SELECT count(*)::int AS n FROM lead_mail_outbox WHERE automation_origin='pipeline-followup' AND created_at>now()-interval '24 hours'`)).rows[0].n;
      if(count>=20) return;
      for (const {deal} of await pipeline()) {
        const plan = warmFollowup(deal);
        if (!plan?.eligible) continue;
        const requestId = followupRequestId(deal.key,plan.interestId);
        if ((await connection.query('SELECT 1 FROM lead_mail_outbox WHERE id=$1',[requestId])).rowCount) continue;
        const input: MailSendInput = {key:deal.key,parent:plan.eventId,origin:'pipeline-followup',mode:'reply',to:[deal.email],subject:'Following up',text:followupText,requestId};
        try {
          await queueMail(settings.approved_by,input,{sendAt:new Date(Date.now()+60000).toISOString()});
          await connection.query('DELETE FROM pipeline_followup_holds WHERE recipient_key=$1',[deal.key]);
          break;
        } catch(err) {
          const reason=err instanceof InboxError ? err.message : 'Follow-up checks failed; retrying after the next scan.';
          await connection.query(`INSERT INTO pipeline_followup_holds(recipient_key,request_id,reason) VALUES($1,$2,$3) ON CONFLICT(recipient_key) DO UPDATE SET request_id=excluded.request_id,reason=excluded.reason,checked_at=now()`,[deal.key,requestId,reason]);
          if (!(err instanceof InboxError) || err.status>=500) {
            await connection.query('UPDATE pipeline_followup_settings SET hold_reason=$1 WHERE id=1',[reason]);
            break;
          }
        }
      }
    } finally { await connection.query('SELECT pg_advisory_unlock(71283052)'); }
  } finally { connection.release(); }
}
export function startWarmFollowups() {
  let running = false;
  const timer=setInterval(async()=>{
    if (running) return;
    running=true;
    try { await scheduleWarmFollowups(); }
    catch { console.warn('[pipeline-followup] preparation held; verify mailbox sync and queue'); }
    finally { running=false; }
  },60000);
  timer.unref();
}
