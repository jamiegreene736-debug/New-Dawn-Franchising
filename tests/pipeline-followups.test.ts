import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Deal } from '../shared/lead-pipeline';
import { warmFollowup, followupText } from '../shared/pipeline-followup';
import { followupRequestId } from '../server/pipeline-followups';
const now = Date.parse('2026-12-18T12:00:00Z');
const ago = (hours:number) => new Date(now-hours*3600000).toISOString();
const email='warm@example.test';
const interest={id:'mail:request',source:'Email',receivedAt:ago(96),preview:'Please send more information.'};
const last={id:'mail:sent',at:ago(72),channel:'Email',outgoing:true,preview:'Here are the details.'};
const lead:Deal={key:'email:'+email,email,name:'Warm lead',company:'',country:'',phone:'',at:ago(72),firstAt:ago(96),stage:'interested',automatic:'interested',manual:false,reason:'Requested details',interestMessage:interest,lastContact:last};
test('a warm check-in becomes due 72 hours after the real outbound email',()=>{
  assert.deepEqual(warmFollowup(lead,now),{eventId:last.id,interestId:interest.id,dueAt:new Date(now).toISOString(),eligible:true});
  assert.equal(warmFollowup({...lead,lastContact:{...last,at:ago(71)}},now)?.eligible,false);
  assert.equal(warmFollowup({...lead,lastContact:{...last,id:'gmail:verified'}},now)?.eligible,true);
  assert.match(followupText,/previous conversation/);
});
test('suppression, closed and booked stages, uncertain identity, passive flags, new contact and old interest stop check-ins',()=>{
  for(const change of [
    {stage:'closed'}, {automatic:'closed'}, {stage:'not_interested'}, {stage:'call_scheduled'}, {suppressed:true},{reviewOnly:true},
    {meetings:[{kind:'Calendar invitation'}]}, {inboxEmail:'other@example.test'}, {email:'other@example.test'},
    {interestMessage:undefined}, {interestMessage:{...interest,id:'web:unverified'}}, {interestMessage:{...interest,receivedAt:ago(31*24)}},
    {lastContact:{...last,at:ago(-1)}},{lastContact:{...last,id:'campaign:unverified'}},{lastContact:{...last,id:'gmail:ack:automatic'}},
    {lastContact:{...last,outgoing:false}},{lastContact:{...last,channel:'Text'}},{lastContact:{...last,at:ago(100)}},
  ]) assert.equal(warmFollowup({...lead,...change} as Deal,now),null,JSON.stringify(change));
});
test('one persistent ID per lead and interest event across retries and changes to outbound activity',()=>{
 const id=followupRequestId(lead.key,interest.id);
 assert.match(id,/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
 assert.equal(followupRequestId(lead.key,interest.id),id);
 assert.notEqual(followupRequestId(lead.key,'mail:new-interest'),id);
 assert.notEqual(followupRequestId('email:other@example.test',interest.id),id);
});

test('exact source messages and addressed identity are verified before the outbox can dispatch', async()=>{
 const {verifyWarmCandidate}=await import('../server/pipeline-followups');
 const event={id:interest.id,email,source:'Email',outgoing:false,at:interest.receivedAt,body:'Please send more information.',subject:'Request'};
 const sent={id:last.id,email,source:'Email',outgoing:true,at:last.at,body:'Here are the details.',subject:'Request',sender:'franchising@newdawnfranchising.com',messageId:'<source@example.test>',to:[email]};
 const conv={lead:{status:'waiting'},events:[event,sent]} as any;
 const input={key:lead.key,origin:'pipeline-followup',parent:last.id,requestId:followupRequestId(lead.key,interest.id),to:[email],mode:'reply',subject:'Following up',text:followupText} as any;
 assert.doesNotThrow(()=>verifyWarmCandidate(input,lead,conv,now));
 for(const change of [{parent:'mail:wrong'},{to:['another@example.test']},{cc:['another@example.test']},{text:'Changed message'},{requestId:'wrong'}]) assert.throws(()=>verifyWarmCandidate({...input,...change},lead,conv,now));
 assert.throws(()=>verifyWarmCandidate(input,{...lead,lastContact:{...last,outgoing:false}},conv,now));
 assert.throws(()=>verifyWarmCandidate(input,lead,{...conv,events:[{...event,body:'unsubscribe me'},sent]},now));
 assert.throws(()=>verifyWarmCandidate(input,lead,{...conv,events:[event,{...sent,sender:'other@newdawnfranchising.com'}]},now));
 assert.throws(()=>verifyWarmCandidate(input,lead,{...conv,lead:{status:'dnc'}},now));
 assert.throws(()=>verifyWarmCandidate(input,lead,{...conv,events:[event,sent,{...event,id:'mail:newer',at:ago(1)}]},now));
});
