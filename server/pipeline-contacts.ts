import { contactActivity } from "./directory-contact-activity";
import { directoryProfiles, inferredRole } from "./lead-directory-profiles";

// Limit the directory to existing pipeline identities. Importing a contact, taking
// a note, moving stages and opening an email are not communication timestamps.
export const pipelineContacts = `, targets AS (SELECT key FROM facts)
${contactActivity}, touches AS (
  SELECT key,id,at,channel,true AS outgoing,
    left(coalesce(nullif(trim(CASE WHEN is_html THEN regexp_replace(body,'<[^>]*>',' ','g') ELSE body END),''),subject,''),360) preview
  FROM activity WHERE at<=now() AND id NOT LIKE 'gmail:ack:%'
  UNION ALL
  SELECT t.key,t.id,t.at,CASE WHEN t.source='Cold email' THEN 'Email' ELSE t.source END,false,
    left(coalesce(nullif(trim(t.body),''),t.subject,''),360)
  FROM timeline t LEFT JOIN lead_inbox_signals sg ON sg.id=t.id
  WHERE NOT t.outgoing AND t.at<=now() AND t.id NOT LIKE 'dir:%' AND t.id NOT LIKE 'profile:%'
    AND t.id NOT LIKE 'entry:%' AND t.id NOT LIKE 'gmail:ack:%'
    AND sg.signal IS DISTINCT FROM 'automated'
    AND t.source IN ('Email','Cold email','Text','Website','Phone call','LinkedIn')
), last_touch AS (
  SELECT DISTINCT ON (key) key,json_build_object('id',id,'at',at,'channel',channel,'outgoing',outgoing,
    'preview',preview) AS "lastContact" FROM touches ORDER BY key,at DESC,id
), ${directoryProfiles}, professional AS (
  SELECT key,(array_agg(trim(p.title) ORDER BY p.at DESC NULLS LAST,p.id)
    FILTER (WHERE trim(p.title)<>'' AND length(p.title)<=90))[1] AS title,
    string_agg(DISTINCT replace(p.evidence,'_',' '),' ') AS evidence,
    bool_or(p.blocked) AS suppressed,bool_or(p.origin='Instantly') AS instantly,
    (array_agg(trim(p.name) ORDER BY p.at DESC NULLS LAST,p.id)
      FILTER (WHERE p.origin='Instantly' AND trim(p.name)<>''
        AND lower(trim(p.name)) NOT IN ('newsletter subscriber',lower(trim(p.email)))))[1] AS "instantlyName"
  FROM targets JOIN all_profiles p ON targets.key=CASE
    WHEN coalesce(trim(p.email),'')<>'' THEN 'email:'||lower(trim(p.email))
    WHEN coalesce(p.phone,'')<>'' THEN 'tel:'||regexp_replace(regexp_replace(p.phone,'[^0-9]','','g'),'^1([0-9]{10})$','\\1')
    ELSE 'record:'||p.id END
  GROUP BY key
), roles AS (
  SELECT key,coalesce(
    CASE
      WHEN evidence ~* '\\mimmigration (attorney|lawyer)\\M' THEN 'Immigration attorney'
      WHEN evidence ~* '\\mimmigration consultant\\M' THEN 'Immigration consultant'
      WHEN evidence ~* '\\me[- ]?2 consultant\\M' THEN 'E-2 consultant'
      WHEN evidence ~* '\\mbusiness migration agent\\M' THEN 'Business migration agent'
      WHEN evidence ~* '\\mrelocation consultant\\M' THEN 'Relocation consultant'
      WHEN evidence ~* '\\minternational tax advisor\\M' THEN 'International tax advisor'
    END,replace(title,'_',' '),nullif(${inferredRole},'Unclassified')) AS profession,
    suppressed,instantly,"instantlyName" FROM professional
), labels AS (
  SELECT DISTINCT ON (t.key) t.key,n.anchor,n.name,n.role,n.contact_email,n.contact_phone FROM lead_pipeline_labels n JOIN timeline t ON t.id=n.anchor
  ORDER BY t.key,n.changed_at DESC,n.anchor
), role_anchors AS (
  SELECT key,id FROM timeline UNION ALL SELECT key,'directory:'||key FROM targets
), saved_roles AS (
  SELECT DISTINCT ON (t.key) t.key,r.role FROM directory_contact_roles r JOIN role_anchors t ON r.event_id=t.id
  ORDER BY t.key,r.updated_at DESC,r.event_id
), saved_types AS (
  SELECT DISTINCT ON (t.key) t.key,CASE a.lead_type WHEN 'broker' THEN 'Broker' WHEN 'direct_client' THEN 'Direct client' END kind
  FROM lead_inbox_types a JOIN role_anchors t ON a.event_id=t.id
  ORDER BY t.key,a.updated_at DESC,a.event_id
)`;

// Some form submissions contain an entire sales pitch in the name field.
// Preserve the original submission for inspection, never forward it as a lookup name.
export function usableName(value: string | null | undefined) {
  const name = value?.trim() || "";
  return name.length > 90 ||
    name.split(/\s+/).length > 10 ||
    /https?:\/\/|[?!]\s|[\r\n]/i.test(name)
    ? ""
    : name;
}
