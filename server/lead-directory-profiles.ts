// Keep directory membership separate from the inbound conversation feed.
export const directoryProfiles = `all_profiles(id,name,email,phone,company,title,evidence,origin,blocked,at,note,address) AS (
 SELECT 'dir:client:'||id, full_name,email,phone,company_name,profession,concat_ws(' ',profession,array_to_string(tags,' ')), 'CRM',lower(status) IN ('unsubscribed','bounced','opted_out','dnc'),created_at,notes,address FROM crm_clients
 UNION ALL SELECT 'dir:contact:'||id,concat_ws(' ',first_name,last_name),email,phone,firm_name,job_title,concat_ws(' ',job_title,persona_type,array_to_string(tags,' ')),'CRM',lower(status) IN ('unsubscribed','bounced','opted_out','dnc'),created_at,notes,NULL FROM contacts
 UNION ALL SELECT 'dir:prospect:'||id,name,email,phone,company,category,category,'CRM',false,created_at,notes,address FROM prospects
 UNION ALL SELECT 'dir:broker:'||id,full_name,email,phone,company,'Broker','Broker','CRM',false,created_at,'',NULL FROM brokers
 UNION ALL SELECT 'dir:agent:'||id,concat_ws(' ',first_name,last_name),email,phone,company,title,concat_ws(' ',title,array_to_string(tags,' ')),'CRM',dnc,created_at,notes,NULL FROM agent_leads
 UNION ALL SELECT 'dir:partner:'||id,full_name,email,phone,company,title,concat_ws(' ',title,audience_type,array_to_string(tags,' ')),'CRM',opted_out,created_at,notes,mailing_address FROM partner_leads
 UNION ALL SELECT 'dir:outreach:'||id,full_name,email,phone,company,title,concat_ws(' ',title,category,array_to_string(tags,' ')),'CRM',opted_out,created_at,notes,mailing_address FROM outreach_leads
 UNION ALL SELECT 'dir:inst:'||id,name,email,phone,company,title,title,'Instantly',blocked,created_at,'',address FROM directory_instantly_leads
 UNION ALL SELECT 'dir:inst:alert:'||a.email,a.name,a.email,'',a.company,'','','Instantly',false,a.received_at,'',NULL
 FROM instantly_interest_alerts a WHERE NOT EXISTS (SELECT 1 FROM directory_instantly_leads d WHERE d.email=a.email)
)`;
export const inferredRole = `CASE
 WHEN evidence ~* '\\m(attorneys?|lawyers?|solicitors?|barristers?|abogad[oa]s?|avocats?|legal counsel)\\M' THEN 'Attorney'
 WHEN evidence ~* '\\m(realtor|real estate agent|real estate broker)\\M' THEN 'Real estate agent'
 WHEN evidence ~* '\\mbroker\\M' THEN 'Broker'
 WHEN evidence ~* '\\m(financial advis[eo]r|wealth manag(er|ement))\\M' THEN 'Financial advisor'
 WHEN evidence ~* '\\m(consultant|consulting|business advisor)\\M' THEN 'Consultant'
 WHEN evidence ~* '\\minvestor\\M' THEN 'Investor'
 ELSE 'Unclassified' END`;
