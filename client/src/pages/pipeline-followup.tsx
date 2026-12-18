import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlarmClock } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { followupText, warmFollowup } from '@shared/pipeline-followup';
import type { Deal } from '@shared/lead-pipeline';

type FollowupAction = {key:string;state:string;sendAt:string;sentAt:string|null;error:string|null};
type FollowupStatus = {enabled:boolean;actions:FollowupAction[]; holds?:{key:string;reason:string}[]; checkedAt?:string; holdReason?:string};
export function useFollowups() {
  return useQuery<FollowupStatus>({queryKey:['pipeline-followups'],queryFn:async()=> (await apiRequest('GET','/api/crm/inbox/pipeline-followups')).json(),refetchInterval:30000,retry:false});
}
export function FollowupSettings({status,unavailable}:{status?:FollowupStatus; unavailable?:boolean}) {
  const [open,setOpen]=useState(false);
  const qc=useQueryClient();
  const toggle=useMutation({mutationFn:async(enabled:boolean)=>apiRequest('POST','/api/crm/inbox/pipeline-followups',{enabled}),onSuccess:()=>{setOpen(false);void qc.invalidateQueries({queryKey:['pipeline-followups']});}});
  return <div className="nd-followup-settings">
    <AlarmClock size={16} aria-hidden />
    <strong>Warm lead follow-ups</strong>
    <span>{!status?(unavailable?'Settings unavailable':'Checking settings…'):status.enabled?'Automatic check-ins enabled':'Automatic check-ins off'}</span>
    {status?.enabled && status.holdReason && <small role="status">{status.holdReason}</small>}
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="nd-followup-button" disabled={!status}>Manage</DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogTitle>Automatic warm lead check-ins</DialogTitle>
        <DialogDescription>One email after 72 hours with no new contact, only for current Interested leads who explicitly requested information or a conversation and already received an email from us in the last 30 days.</DialogDescription>
        <p className="text-sm">The CRM verifies the prior conversation and email address again before sending. It skips closed, booked, opted-out and uncertain leads. Up to 20 attempts per day. It never restarts cold campaigns or automatically answers an unanswered FDD request.</p>
        <div className="rounded-xl border bg-slate-50 p-3 text-sm whitespace-pre-wrap">{followupText}</div>
        <p className="text-sm">Enabling this allows the exact message above to be sent automatically to eligible existing and future leads in the original email thread. Disable it at any time to stop pending check-ins.</p>
        {toggle.isError && <p role="alert">Settings could not be saved. Try again.</p>}
        <button className="nd-primary" disabled={!status||toggle.isPending} onClick={()=>toggle.mutate(!status?.enabled)}>{toggle.isPending?'Saving…':status?.enabled?'Pause automatic check-ins':'Enable automatic check-ins'}</button>
      </DialogContent>
    </Dialog>
  </div>;
}
export function FollowupIndicator({deal,status}:{deal:Deal;status?:FollowupStatus}) {
  const action=status?.actions?.find(a=>a.key===deal.key);
  const needs=deal.risks?.includes('Unanswered for 24h+');
  const plan=warmFollowup(deal);
  if (needs) return <div className="nd-risk"><strong>Needs a personal reply</strong><br/>An incoming message is overdue. <a className="underline" href={'/crm?'+new URLSearchParams({view:'inbox',lead:deal.key})}>Open conversation</a></div>;
  if (action) return <div className="nd-followup-note"><strong>Automatic check-in · {action.state==='sent'?'Sent':action.state==='unconfirmed'?'Delivery unconfirmed':action.state==='pending'?'Scheduled':action.state}</strong>{action.error&&<small>{action.error}</small>}{action.state==='sent'&&action.sentAt&&<small>{new Date(action.sentAt).toLocaleString()}</small>}</div>;
  if (!plan) return null;
  const hold=status?.enabled&&status.holds?.find(h=>h.key===deal.key);
  return <div className="nd-followup-note"><strong>{hold?'Check-in held':plan.eligible?'Check-in due':'Next check-in'}</strong>{hold&&<small>{hold.reason}</small>}<small>{new Date(plan.dueAt).toLocaleString()} · {!status?.enabled?'Automatic sending off':'Subject to conversation and delivery checks'}</small></div>;
}
