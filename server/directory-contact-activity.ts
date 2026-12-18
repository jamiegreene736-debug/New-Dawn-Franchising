// targets contains the current directory page (or the one contact whose link was opened).
// A profile timestamp alone does not identify an email, text, or call.
export const contactActivity = `, activity(key,id,at,channel,subject,body,sender,recipient,is_html) AS (
 SELECT t.key,t.id,t.at,CASE WHEN t.source='Cold email' THEN 'Email' ELSE t.source END,t.subject,t.body,t.sender,
   CASE WHEN t.source IN ('Phone call','Text') THEN t.phone ELSE coalesce(nullif(t.address,''),t.phone) END,false FROM timeline t JOIN targets USING(key)
 WHERE t.outgoing AND t.at IS NOT NULL AND t.id NOT LIKE 'dir:%' AND t.id NOT LIKE 'entry:%'
 UNION ALL SELECT p.key,'campaign:'||e.id,e.at,'Email',e.subject,e.body,e.sender,e.email,false
   FROM targets p JOIN directory_campaign_emails e ON p.key LIKE 'email:%' AND e.email=substr(p.key,7)
 UNION ALL SELECT p.key,'drip:'||d.id,d.sent_at,CASE d.channel WHEN 'sms' THEN 'Text' WHEN 'call' THEN 'Phone call' ELSE initcap(d.channel) END,
   d.subject,d.rendered_body_html,d.from_address,d.recipient_email,true FROM targets p JOIN drip_sends d ON p.key='email:'||lower(trim(d.recipient_email))
   WHERE d.sent_at IS NOT NULL AND d.status IN ('sent','delivered','opened','clicked','replied') AND d.channel IN ('email','sms','call','linkedin','whatsapp')
 UNION ALL SELECT t.key,'agent:'||m.id,m.sent_at,CASE m.channel WHEN 'sms' THEN 'Text' ELSE initcap(m.channel) END,m.subject,m.body,'',t.address,false
   FROM targets JOIN timeline t USING(key) JOIN agent_messages m ON t.id='dir:agent:'||m.lead_id
   WHERE m.sent_at IS NOT NULL AND m.status IN ('sent','delivered','opened','clicked','replied')
 UNION ALL SELECT t.key,'outreach:'||e.id,e.executed_at,CASE e.channel WHEN 'sms' THEN 'Text' ELSE initcap(e.channel) END,
   e.touch_name,coalesce(e.metadata->>'body',e.notes),'',t.address,false FROM targets JOIN timeline t USING(key) JOIN outreach_sequence_events e ON t.id='dir:outreach:'||e.lead_id
   WHERE e.executed_at IS NOT NULL AND e.status IN ('sent','delivered','opened','clicked','replied')
 UNION ALL SELECT t.key,'partner:'||e.id,e.executed_at,CASE e.channel WHEN 'sms' THEN 'Text' ELSE initcap(e.channel) END,
   e.touch_name,coalesce(e.metadata->>'body',e.notes),'',t.address,false FROM targets JOIN timeline t USING(key) JOIN partner_sequence_events e ON t.id='dir:partner:'||e.lead_id
   WHERE e.executed_at IS NOT NULL AND e.status IN ('sent','delivered','opened','clicked','replied')
 UNION ALL SELECT t.key,'logged:'||a.id,a.created_at,'Email',a.metadata->>'subject',coalesce(a.metadata->>'body',a.metadata->>'message'),a.metadata->>'from',t.address,false
   FROM targets JOIN timeline t USING(key) JOIN contact_activities a ON t.id='dir:contact:'||a.contact_id WHERE a.activity_type='email_sent'
 UNION ALL SELECT p.key,'attempt:'||a.id,a.attempted_at,'Phone call',concat_ws(' · ','Phone call',a.outcome),a.notes,'',q.phone,false
   FROM targets p JOIN call_queue q ON p.key=CASE WHEN coalesce(trim(q.email),'')<>'' THEN 'email:'||lower(trim(q.email)) ELSE 'tel:'||regexp_replace(regexp_replace(q.phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1') END
   JOIN call_queue_attempts a ON a.queue_id=q.id WHERE a.outcome IN ('connected','booked','no_answer','left_voicemail','voicemail','not_interested','callback','dnc','wrong_number')
)`;
