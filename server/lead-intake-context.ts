import { directoryTimeline } from "./lead-inbox-store";

// Only interested, inbound Instantly replies and inbound texts from the configured
// Quo line can identify a handoff. The raw event survives later CRM identity links.
export const intakeCandidates = () => directoryTimeline(false) + `
  , candidates AS (
    SELECT t.key,t.id,t.at,t.body,t.subject,'Instantly' source,nullif(e.intake_phone,'') phone
    FROM timeline t JOIN lead_inbox_events e ON e.id=t.id
    WHERE e.id LIKE 'inst:%' AND NOT e.outgoing AND e.intake_interest
    UNION ALL
    SELECT t.key,t.id,t.at,t.body,t.subject,'Quo',null FROM staff_text_messages m
    JOIN timeline t ON t.id='sms:'||m.id AND t.source='Text'
    WHERE m.line=$1 AND NOT m.outgoing
  )`;

