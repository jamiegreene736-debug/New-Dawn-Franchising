import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { MAX_MAIL_BYTES } from "../shared/mail-compose";
import { InboxError } from "./lead-inbox-instantly";

type StoredFile = { filename: string; contentType: string; content: Buffer };
export async function storeMailFiles(eventId: string, files: StoredFile[]) {
  if (!files.length) return;
  await prepareInbox();
  let remaining = MAX_MAIL_BYTES;
  const rows = files.slice(0, 64).map((file, number) => {
    const available = number < 8 && file.content.length <= remaining;
    if (available) remaining -= file.content.length;
    return {
      number,
      filename:
        file.filename.replace(/[\x00-\x1f\x7f/\\]/g, "_").slice(0, 180) ||
        "attachment",
      type: file.contentType,
      size: file.content.length,
      data: available ? file.content.toString("base64") : null,
    };
  });
  await pool.query(
    `INSERT INTO lead_mail_files(event_id,file_no,filename,content_type,size_bytes,bytes)
    SELECT $1,f.number,f.filename,f.type,f.size,decode(f.data,'base64') FROM jsonb_to_recordset($2) AS f(number int,filename text,type text,size int,data text)
    ON CONFLICT(event_id,file_no) DO NOTHING`,
    [eventId, JSON.stringify(rows)],
  );
}
export async function filesForForward(parentId: string, ids: number[]) {
  const { rows } = await pool.query<StoredFile>(
    `SELECT filename,content_type AS "contentType",bytes AS content
    FROM lead_mail_files WHERE event_id=$1 AND file_no=ANY($2::int[]) AND bytes IS NOT NULL ORDER BY file_no`,
    [parentId, ids],
  );
  if (rows.length !== ids.length)
    throw new InboxError(
      409,
      "An original attachment is no longer available. Review the forward.",
    );
  return rows;
}
