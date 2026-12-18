import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Deal } from '../shared/lead-pipeline';
import { followupReminder } from '../shared/pipeline-followup';
const now = Date.parse('2026-12-18T12:00:00Z');
const ago = (hours:number) => new Date(now-hours*3600000).toISOString();
const email='warm@example.test';
const interest={id:'mail:request',source:'Email',receivedAt:ago(96),preview:'Please send more information.'};
const last={id:'mail:sent',at:ago(72),channel:'Email',outgoing:true,preview:'Here are the details.'};
const lead:Deal={key:'email:'+email,email,name:'Warm lead',company:'',country:'',phone:'',at:ago(72),firstAt:ago(96),stage:'interested',automatic:'interested',manual:false,reason:'Requested details',interestMessage:interest,lastContact:last};
test('a staff reminder becomes due 72 hours after the real outbound email',()=>{
  assert.deepEqual(followupReminder(lead,now),{dueAt:new Date(now).toISOString(),due:true});
  assert.equal(followupReminder({...lead,lastContact:{...last,at:ago(71)}},now)?.due,false);
  assert.equal(followupReminder({...lead,lastContact:{...last,id:'gmail:verified'}},now)?.due,true);
});
test('suppression, closed and booked stages, uncertain identity, passive flags, new contact and old interest hide reminders',()=>{
  for(const change of [
    {stage:'closed'}, {automatic:'closed'}, {stage:'not_interested'}, {stage:'call_scheduled'}, {suppressed:true},{reviewOnly:true},
    {meetings:[{kind:'Calendar invitation'}]}, {inboxEmail:'other@example.test'}, {email:'other@example.test'},
    {interestMessage:undefined}, {interestMessage:{...interest,id:'web:unverified'}}, {interestMessage:{...interest,receivedAt:ago(31*24)}},
    {lastContact:{...last,at:ago(-1)}},{lastContact:{...last,id:'campaign:unverified'}},{lastContact:{...last,id:'gmail:ack:automatic'}},
    {lastContact:{...last,outgoing:false}},{lastContact:{...last,channel:'Text'}},{lastContact:{...last,at:ago(100)}},
  ]) assert.equal(followupReminder({...lead,...change} as Deal,now),null,JSON.stringify(change));
});
