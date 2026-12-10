import { pool } from "./db";
import { autoDraft } from "./inbox-auto-drafts";
import { getStaffMailboxAccess } from "./staff-mailboxes/access";
import { listMail, readMailThread } from "./staff-mailboxes/provider";

export async function scanAssistantMailbox(directory: ReadonlySet<string>) {
  const result = await pool.query<{
    owner_id: string;
    scope: string;
    scan_index: number;
  }>(
    `
    WITH due AS (SELECT owner_id,scope FROM staff_mail_ai_settings
      WHERE auto_drafts AND proactive AND owner_id=ANY($1::text[])
        AND (scan_at IS NULL OR scan_at<now()-interval '10 minutes')
      ORDER BY scan_at NULLS FIRST LIMIT 1 FOR UPDATE SKIP LOCKED)
    UPDATE staff_mail_ai_settings s SET scan_at=now(),scan_index=(s.scan_index+2)%12
    FROM due WHERE s.owner_id=due.owner_id AND s.scope=due.scope
    RETURNING s.owner_id,s.scope,s.scan_index`,
    [[...directory]],
  );
  const setting = result.rows[0];
  if (!setting) return;
  const access = await getStaffMailboxAccess(setting.owner_id, setting.scope);
  const seen = new Set<string>();
  for (const folder of ["inbox", "sent"] as const) {
    const since = new Date(Date.now() - 31 * 86400000),
      before = new Date(Date.now() - 2 * 86400000);
    const dateFilter =
      access.provider === "google"
        ? "after:" +
          Math.floor(since.getTime() / 1000) +
          " before:" +
          Math.ceil(before.getTime() / 1000)
        : "sent>=" +
          since.toISOString().slice(0, 10) +
          " sent<" +
          before.toISOString().slice(0, 10);
    const page = await listMail(access, {
      folder,
      ...(folder === "sent"
        ? { q: dateFilter, imapCriteria: { terms: [], since, before } }
        : {}),
    });
    const offset = (setting.scan_index + 10) % 12;
    for (const hit of [
      page.messages[0],
      ...page.messages.slice(offset, offset + 2),
    ]) {
      if (!hit || seen.has(hit.threadId)) continue;
      seen.add(hit.threadId);
      if (folder === "sent" && Date.parse(hit.date) > Date.now() - 3 * 86400000)
        continue;
      const thread = await readMailThread(access, hit.threadId);
      const source = thread.at(-1);
      if (source)
        await autoDraft(
          setting.owner_id,
          setting.scope,
          hit.threadId,
          access.email,
          thread,
          source.id,
          undefined,
          true,
        );
    }
  }
}

export function startAssistantDraftWorker(directory: ReadonlySet<string>) {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await scanAssistantMailbox(directory);
    } catch {
      console.warn(
        "Inbox assistant could not complete its scheduled mailbox scan.",
      );
    } finally {
      running = false;
    }
  }, 30000);
  timer.unref();
}
