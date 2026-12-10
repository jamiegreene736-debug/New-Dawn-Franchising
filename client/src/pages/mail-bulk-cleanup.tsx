import {useState} from "react";
import type {MailMessage,StaffAccount} from "@shared/staff-mailboxes";
import {cleanupCandidates,type CleanupThread} from "@shared/mail-cleanup";
import {Dialog,DialogContent,DialogHeader,DialogTitle} from "@/components/ui/dialog";

type Task={thread:CleanupThread}|{sender:string};
export function MailBulkCleanup({account,messages,refresh}:{account:StaffAccount;messages:MailMessage[];refresh:()=>Promise<unknown>}) {
  const [open,setOpen]=useState(false);
  const [snapshot,setSnapshot]=useState<CleanupThread[]>([]);
  const [selected,setSelected]=useState<string[]>([]);
  const [rules,setRules]=useState(false);
  const [remaining,setRemaining]=useState<Task[]|null>(null);
  const [busy,setBusy]=useState(false),[notice,setNotice]=useState("");
  const chosen=snapshot.filter(m=>selected.includes(m.sender));
  const senders=[...new Set(snapshot.map(m=>m.sender))].sort();
  const begin=()=>{
    setSnapshot(cleanupCandidates(messages,account.email));
    setSelected([]);setRemaining(null);setRules(false);setNotice("");setOpen(true);
  };
  const run=async()=>{
    const tasks=remaining || [...chosen.map(thread=>({thread})),...(rules?selected.map(sender=>({sender})):[])];
    if(!tasks.length || busy)return;
    setBusy(true);setNotice("");
    const pending:Task[]=[];
    let firstError="";
    try{
      for(const task of tasks) {
        try{
          const isArchive="thread" in task;
          const action=isArchive?"/archive":"/archive-rules";
          const body=isArchive?{threadId:task.thread.threadId,expected:{latestId:task.thread.latestId,sender:task.thread.sender}}:{kind:"sender",value:task.sender};
          const response=await fetch("/api/crm/mailboxes/"+encodeURIComponent(account.id)+action,{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
          if(!response.ok)throw new Error((await response.json()).message || "Mailbox unavailable.");
        }catch(err){pending.push(task);firstError ||= (err as Error).message;}
      }
      setRemaining(pending);
      setNotice(pending.length?`${tasks.length-pending.length} of ${tasks.length} actions completed. ${firstError}`:"Cleanup complete.");
      await refresh();
    }finally{setBusy(false);}
  };
  const locked=busy || remaining!==null;
  return <><button type="button" onClick={begin}>Clean up senders</button><Dialog open={open} onOpenChange={value=>{if(!busy)setOpen(value);}}>
    <DialogContent className="max-h-[85vh] overflow-y-auto" aria-describedby={undefined}><DialogHeader><DialogTitle>Clean up inbox senders</DialogTitle></DialogHeader>
      <p>Select senders from this inbox page. Archiving moves their listed conversations out of {account.email}’s provider inbox for everyone using that mailbox.</p>
      {!senders.length && <p>No incoming conversations on this page.</p>}
      <fieldset disabled={locked}><legend>Senders</legend>{senders.map(sender=><label key={sender} className="flex items-center gap-2 py-1">
        <input type="checkbox" checked={selected.includes(sender)} onChange={e=>setSelected(e.target.checked?[...selected,sender]:selected.filter(s=>s!==sender))}/>{sender}
      </label>)}</fieldset>
      {!!chosen.length && <><details><summary>Preview {chosen.length} conversation{chosen.length===1?"":"s"}</summary><ul>{chosen.map(m=><li key={m.threadId}>{m.subject} · {m.sender}</li>)}</ul></details>
        <label className="flex items-center gap-2"><input type="checkbox" disabled={locked} checked={rules} onChange={e=>setRules(e.target.checked)}/>Move future mail from these senders to my personal Done folder</label></>}
      {notice && <p role="status">{notice}</p>}
      <div className="flex flex-wrap gap-3"><button disabled={busy} onClick={()=>setOpen(false)}>{remaining?.length===0?"Close":"Cancel"}</button>
        {(remaining===null || !!remaining.length) && <button disabled={busy || !chosen.length} onClick={()=>void run()}>{busy?"Applying…":remaining?"Retry unfinished actions":"Archive "+chosen.length+" conversation"+(chosen.length===1?"":"s")}</button>}</div>
    </DialogContent></Dialog></>;
}
