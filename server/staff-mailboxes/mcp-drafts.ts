import { createHash } from "node:crypto";
import { z } from "zod";
import { pool } from "../db";
import { getStaffMailboxAccess } from "./access";
import type { MailGrant } from "./mcp-grants";
import { saveMailDraft } from "./provider";

const recipients = z.array(z.string().email().max(254)).max(20);
export const mcpDraftInput = z.object({
  requestKey: z.uuid(),
  to: recipients.min(1),
  cc: recipients.default([]),
  bcc: recipients.default([]),
  subject: z.string().min(1).max(300).regex(/^[^\r\n]+$/),
  body: z.string().min(1).max(4000),
}).strict();
export type McpDraftInput = z.infer<typeof mcpDraftInput>;

export class DraftRequestError extends Error {}

// Reserve before the provider write. A lost provider response can leave an uncertain
// draft; replaying its key must never create a second provider draft.
export async function createGrantedDraft(hash: string, grant: MailGrant, input: McpDraftInput) {
  const { requestKey, ...draft } = input;
  const contentHash = createHash("sha256").update(JSON.stringify(draft)).digest("hex");
  const access = await getStaffMailboxAccess(grant.owner_id, grant.account_id);
  if (access.transport === "imap") throw new DraftRequestError("Draft access requires a linked OAuth mailbox.");
  const keys = [grant.account_id, requestKey];
  const reserved = await pool.query(
    `INSERT INTO staff_mail_mcp_draft_requests(account_id,request_key,content_hash)
     SELECT account_id,$2,$3 FROM staff_mail_mcp_grants
     WHERE account_id=$1 AND token_hash=$4 AND owner_id=$5 AND allow_drafts AND expires_at>now()
     ON CONFLICT DO NOTHING`, [...keys, contentHash, hash, grant.owner_id],
  );
  if (!reserved.rowCount) {
    const { rows } = await pool.query(
      `SELECT r.content_hash,r.draft_id FROM staff_mail_mcp_draft_requests r
       JOIN staff_mail_mcp_grants g ON r.account_id=g.account_id
       WHERE r.account_id=$1 AND r.request_key=$2 AND g.token_hash=$3 AND g.allow_drafts AND g.expires_at>now()`,
      [...keys, hash],
    );
    if (!rows.length) throw new DraftRequestError("Draft access is unavailable.");
    if (rows[0].content_hash !== contentHash)
      throw new DraftRequestError("This request key belongs to a different draft.");
    if (rows[0].draft_id) return rows[0].draft_id as string;
    throw new DraftRequestError("The previous request is pending or its result is uncertain. Check Drafts before creating another.");
  }
  const id = await saveMailDraft(access, draft);
  if (!id) throw new DraftRequestError("The provider did not confirm the draft. Check Drafts.");
  await pool.query(
    "UPDATE staff_mail_mcp_draft_requests SET draft_id=$3 WHERE account_id=$1 AND request_key=$2 AND content_hash=$4",
    [...keys, id, contentHash],
  );
  return id;
}
