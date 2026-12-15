import type { Pool } from "pg";

// Only shared mailbox mail belongs on the shared lead timeline. Keep the
// original participant's identity even when a copied partner replies.
export async function importManualReply(db: Pick<Pool, "query">, mail: {
  mailbox: string; from: string; name: string; messageId: string; at: Date;
  subject: string; body: string; to: string[]; cc: string[]; replyTo: string[];
  references: string[];
}) {
  if (!mail.to.includes(mail.mailbox) && !mail.cc.includes(mail.mailbox)) return;
  const { rows } = await db.query(`
    WITH target AS (
      SELECT e.email FROM lead_inbox_events e
      WHERE e.id LIKE 'entry:%' AND e.email<>'' AND (
        e.email=$1 OR (e.email=ANY($2::text[]) AND EXISTS (
          SELECT 1 FROM lead_inbox_events parent
          WHERE parent.email=e.email AND parent.sender=$3 AND parent.message_id=ANY($4::text[])
            AND parent.id LIKE 'gmail:%'
        ))
      ) ORDER BY (e.email=$1) DESC,e.at DESC LIMIT 1
    ), inserted AS (
      INSERT INTO lead_inbox_events(id,source,name,email,at,subject,body,sender,message_id)
      SELECT 'gmail:'||md5($5),'Email',$6,email,$7,$8,$9,$3,$5 FROM target
      WHERE NOT EXISTS (SELECT FROM lead_inbox_events WHERE message_id=$5)
        AND NOT EXISTS (SELECT FROM crm_direct_emails WHERE message_id=$5)
      ON CONFLICT(id) DO NOTHING RETURNING id
    )
    INSERT INTO lead_mail_envelopes(event_id,recipients,cc,reply_to)
    SELECT id,$10,$11,$12 FROM inserted RETURNING event_id
  `, [mail.from, [...mail.to,...mail.cc], mail.mailbox, mail.references, mail.messageId,
    mail.name, mail.at, mail.subject, mail.body, mail.to, mail.cc,
    mail.replyTo.length ? mail.replyTo : [mail.from]]);
  return rows[0]?.event_id as string | undefined;
}
