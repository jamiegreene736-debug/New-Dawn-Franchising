import { createHash } from "node:crypto";
import { pool } from "./db";
import { prepareInbox } from "./lead-inbox-store";
import { configuredImapAccounts } from "./staff-mailboxes/imap-access";
import { getStaffMailboxAccess } from "./staff-mailboxes/access";
import { listMail, providerRequest } from "./staff-mailboxes/provider";
import { TextProvider } from "./workspace-text-provider";

export const alertKinds = ["mail", "text", "dm"] as const;
export type AlertKind = (typeof alertKinds)[number];
export type Signal = { kind: AlertKind; stamp: number; id: string };
export type Snapshot = Record<string, Signal>;
const stamp = (
  kind: AlertKind,
  id: string,
  at: Date | string | number,
): Signal => ({
  kind,
  id: createHash("sha256").update(id).digest("hex"),
  stamp: new Date(at).getTime(),
});

const cached = new Map<string, { until: number; result: Promise<Snapshot> }>();
function recent(key: string, collect: () => Promise<Snapshot>) {
  const now = Date.now();
  const found = cached.get(key);
  if (found && found.until > now) return found.result;
  for (const [k, v] of cached) if (v.until < now) cached.delete(k);
  const result = collect().catch(() => ({}));
  cached.set(key, { result, until: now + 45000 });
  return result;
}
export async function notificationSnapshot(
  ownerEmail: string,
  kinds: AlertKind[],
): Promise<Snapshot> {
  const pending: Promise<Snapshot>[] = [];
  if (kinds.includes("dm"))
    pending.push(
      recent("dm:" + ownerEmail, async (): Promise<Snapshot> => {
        const { rows } = await pool.query(
          `SELECT m.id,m.created_at FROM team_chat_messages m
      JOIN team_chat_rooms r ON r.id=m.room_id
      LEFT JOIN team_chat_reads seen ON seen.room_id=r.id AND seen.member_id=$1
      WHERE r.kind='dm' AND $1 IN (r.member_a,r.member_b) AND m.author_id<>$1 AND m.id>coalesce(seen.message_id,0)
      ORDER BY m.id DESC LIMIT 1`,
          [ownerEmail],
        );
        return rows.length
          ? { dm: stamp("dm", String(rows[0].id), rows[0].created_at) }
          : {};
      }),
    );
  if (kinds.includes("text"))
    pending.push(
      recent("text", async (): Promise<Snapshot> => {
        const provider = new TextProvider(
          process.env.QUO_PHONE_NUMBER_ID || "",
          process.env.QUO_API_KEY || "",
        );
        const [db, quo] = await Promise.allSettled([
          pool.query(
            `SELECT id,at FROM (
        SELECT id,at FROM staff_text_messages WHERE NOT outgoing AND line=$1 UNION ALL
        SELECT id,at FROM lead_inbox_events WHERE source='Text' AND NOT outgoing
      ) t ORDER BY at DESC,id DESC LIMIT 1`,
            [provider.lineId],
          ),
          provider.configured
            ? provider.messages()
            : Promise.resolve({ messages: [] }),
        ]);
        const local = db.status === "fulfilled" ? db.value.rows[0] : null;
        const remote =
          quo.status === "fulfilled"
            ? quo.value.messages
                .filter((m) => !m.outgoing)
                .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0]
            : null;
        const newest =
          remote &&
          (!local || Date.parse(remote.at) >= new Date(local.at).getTime())
            ? remote
            : local;
        return newest
          ? { text: stamp("text", newest.id.replace(/^sms:/, ""), newest.at) }
          : {};
      }),
    );
  if (kinds.includes("mail")) {
    pending.push(
      recent("crm", async (): Promise<Snapshot> => {
        await prepareInbox();
        const { rows } = await pool.query(`SELECT id,at FROM (
        SELECT id,at FROM lead_inbox_events WHERE source IN ('Email','Cold email') AND NOT outgoing
        UNION ALL SELECT id::text,sent_at FROM crm_direct_emails WHERE direction='inbound'
        UNION ALL SELECT id::text,created_at FROM contact_activities WHERE activity_type='email_received'
      ) e ORDER BY at DESC NULLS LAST,id DESC LIMIT 1`);
        return rows.length
          ? { crm: stamp("mail", rows[0].id, rows[0].at) }
          : {};
      }),
    );
    pending.push(
      recent("private:" + ownerEmail, async (): Promise<Snapshot> => {
        const { rows } = await pool.query(
          "SELECT id FROM staff_mailboxes WHERE owner_id=$1",
          [ownerEmail],
        );
        const accounts = [...rows, ...configuredImapAccounts(ownerEmail)];
        const results = await Promise.allSettled(
          accounts.map(async ({ id }) => {
            const access = await getStaffMailboxAccess(ownerEmail, id);
            let message: { id: string; date: string | number } | undefined;
            if (access.transport === "imap") {
              message = (await listMail(access, { folder: "inbox" }))
                .messages[0];
            } else if (access.provider === "google") {
              const page = await providerRequest(
                access,
                "/messages?labelIds=INBOX&maxResults=1",
              );
              const first = page.messages?.[0]?.id;
              if (first) {
                const m = await providerRequest(
                  access,
                  "/messages/" +
                    encodeURIComponent(first) +
                    "?format=minimal&fields=id,internalDate",
                );
                message = { id: m.id, date: Number(m.internalDate) };
              }
            } else {
              const page = await providerRequest(
                access,
                "/mailFolders/inbox/messages?$top=1&$orderby=receivedDateTime%20desc&$select=id,receivedDateTime",
              );
              if (page.value?.length)
                message = {
                  id: page.value[0].id,
                  date: page.value[0].receivedDateTime,
                };
            }
            return message
              ? { ["mail:" + id]: stamp("mail", message.id, message.date) }
              : {};
          }),
        );
        return Object.assign(
          {},
          ...results.flatMap((r) =>
            r.status === "fulfilled" ? [r.value] : [],
          ),
        );
      }),
    );
  }
  return Object.assign({}, ...(await Promise.all(pending)));
}

export function newAlertKinds(
  before: Snapshot,
  now: Snapshot,
  enabledAt: Date,
): AlertKind[] {
  const changed = Object.entries(now).filter(
    ([key, event]) =>
      Number.isFinite(event.stamp) &&
      event.stamp >= enabledAt.getTime() &&
      event.id !== before[key]?.id &&
      (!before[key] || event.stamp >= before[key].stamp),
  );
  return [...new Set(changed.map(([, event]) => event.kind))];
}
