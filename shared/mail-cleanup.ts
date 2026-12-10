import type {MailMessage} from "./staff-mailboxes";

export type CleanupThread = {threadId:string;latestId:string;sender:string;subject:string};
export function cleanupAddress(from:string) {
  const address=(from.match(/<([^<>]+)>\s*$/)?.[1] || from).trim().toLowerCase();
  return /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(address)?address:"";
}

export function cleanupCandidates(messages:MailMessage[],mailbox:string):CleanupThread[] {
  const latest=new Map<string,MailMessage>();
  for(const message of messages) {
    const current=latest.get(message.threadId);
    if(!current || Date.parse(message.date)>Date.parse(current.date))latest.set(message.threadId,message);
  }
  return [...latest.values()].flatMap(message=>{
    const sender=cleanupAddress(message.from);
    return !sender || sender===mailbox.toLowerCase() || message.trashed || message.isDraft || message.draftId || message.sentByMailbox?[]:
      [{threadId:message.threadId,latestId:message.id,sender,subject:message.subject || "(No subject)"}];
  });
}

export function cleanupStillMatches(latest:MailMessage|undefined, expected:{latestId:string;sender:string}) {
  return !!latest && !latest.trashed && !latest.isDraft && !latest.draftId && !latest.sentByMailbox &&
    latest.id===expected.latestId && cleanupAddress(latest.from)===expected.sender;
}
