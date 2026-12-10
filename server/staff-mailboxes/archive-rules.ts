import { Router } from "express";
import addressparser from "nodemailer/lib/addressparser";
import type { PoolClient } from "pg";
import { z } from "zod";
import { pool } from "../db";
import { MailError } from "./crypto";
import type { MailMessage } from "../../shared/staff-mailboxes";

export const archiveRuleSchema = [
  `CREATE TABLE IF NOT EXISTS staff_mail_archive_rules (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_id text NOT NULL, account_id uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('sender','domain')), value text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(owner_id,account_id,kind,value)
  )`,
  `CREATE TABLE IF NOT EXISTS staff_mail_rule_activity (
    owner_id text NOT NULL, account_id uuid NOT NULL, thread_id text NOT NULL,
    activity_at timestamptz NOT NULL, matched boolean NOT NULL, PRIMARY KEY(owner_id,account_id,thread_id)
  )`,
];

const kind = z.enum(["sender", "domain"]);
const ruleInput = z.object({ kind, value: z.string().trim().min(1).max(320) }).strict();
type Rule = { id: string; kind: z.infer<typeof kind>; value: string; created_at: Date };
const validEmail = z.string().email().max(320);
const validDomain = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

function senderAddress(header: string): string {
  const entries = addressparser(header);
  if (entries.length !== 1 || !("address" in entries[0])) return "";
  const address = entries[0].address?.toLowerCase() || "";
  return validEmail.safeParse(address).success ? address : "";
}

// Serialize a mailbox owner's page processing with manual restores and rule edits.
// All provider requests happen outside the transaction.
export async function withTriageLock<T>(owner: string, account: string, run: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtextextended($1,0))", [JSON.stringify([owner, account])]);
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function listRules(client: Pick<PoolClient, "query">, owner: string, account: string) {
  const { rows } = await client.query<Rule>(
    "SELECT id,kind,value,created_at FROM staff_mail_archive_rules WHERE owner_id=$1 AND account_id=$2 ORDER BY created_at,id",
    [owner, account],
  );
  return rows;
}

export function archiveRuleRouter() {
  const router = Router({ mergeParams: true });
  router.get<{account: string}>("/", async (req, res) => {
    res.json({ rules: await listRules(pool, res.locals.owner, req.params.account) });
  });
  router.post<{account: string}>("/", async (req, res) => {
    const {kind, value: raw} = ruleInput.parse(req.body);
    const value = raw.toLowerCase();
    if (kind === "sender" ? !validEmail.safeParse(value).success : !validDomain.test(value)) {
      throw new MailError(400, kind === "sender" ? "Enter a complete sender email address." : "Enter an exact email domain, such as example.com.");
    }
    const owner = res.locals.owner, account = req.params.account;
    await withTriageLock(owner, account, async (client) => {
      await client.query(`INSERT INTO staff_mail_archive_rules(owner_id,account_id,kind,value)
        VALUES ($1,$2,$3,$4) ON CONFLICT(owner_id,account_id,kind,value) DO NOTHING`, [owner, account, kind, value]);
    });
    res.json({ ok: true });
  });
  router.post<{account: string; id: string}>("/:id/remove", async (req, res) => {
    const id = z.string().uuid().parse(req.params.id);
    const owner = res.locals.owner, account = req.params.account;
    await withTriageLock(owner, account, async (client) => {
      await client.query("DELETE FROM staff_mail_archive_rules WHERE id=$1 AND owner_id=$2 AND account_id=$3", [id, owner, account]);
      await client.query(`DELETE FROM staff_mail_rule_activity WHERE owner_id=$1 AND account_id=$2 AND NOT EXISTS
        (SELECT 1 FROM staff_mail_archive_rules WHERE owner_id=$1 AND account_id=$2)`, [owner, account]);
    });
    res.json({ ok: true });
  });
  return router;
}

export async function rememberRestore(client: PoolClient, owner: string, account: string, thread: string) {
  await client.query(`INSERT INTO staff_mail_rule_activity AS h(owner_id,account_id,thread_id,activity_at,matched)
    SELECT $1,$2,$3,clock_timestamp(),false WHERE EXISTS
    (SELECT 1 FROM staff_mail_archive_rules WHERE owner_id=$1 AND account_id=$2)
    ON CONFLICT(owner_id,account_id,thread_id) DO UPDATE SET
    activity_at=greatest(h.activity_at,excluded.activity_at), matched=false`, [owner, account, thread]);
}

export function incomingMessages(page: MailMessage[], accountEmail: string) {
  return page.filter(m => !m.draftId && !m.isDraft && senderAddress(m.from) !== accountEmail.toLowerCase()
    && Number.isFinite(Date.parse(m.date)));
}

// Return messages which may wake a previously triaged thread. Rule-driven actions
// operate only on our private triage table and never call mailbox providers.
export async function applyArchiveRules(client: PoolClient, owner: string, account: string, incoming: MailMessage[]) {
  const rules = await listRules(client, owner, account);
  if (!rules.length) return incoming;
  const earliest = rules[0].created_at.getTime();
  const ordinary: MailMessage[] = [];
  const newest = new Map<string, { message: MailMessage; at: number; matched: boolean }>();
  for (const message of incoming) {
    const at = Date.parse(message.date);
    if (at <= earliest) {
      ordinary.push(message);
      continue;
    }
    const address = senderAddress(message.from);
    const domain = address.slice(address.lastIndexOf("@") + 1);
    const matched = !!address && rules.some(rule => at > rule.created_at.getTime() &&
      (rule.kind === "sender" ? address : domain) === rule.value);
    const previous = newest.get(message.threadId);
    // Prefer showing a conversation when senders disagree at identical provider timestamps.
    if (!previous || at > previous.at || (at === previous.at && !matched && previous.matched)) {
      newest.set(message.threadId, { message, at, matched });
    }
  }
  if (!newest.size) return ordinary;
  const activity = [...newest.values()].map(({message, matched}) => ({
    thread: message.threadId, at: message.date, matched, id: message.messageId || message.id,
    summary: { ...message, body: "", bcc: "", references: undefined, attachments: [] },
  }));
  const { rows } = await client.query<{thread_id: string}>(`
    WITH page AS (SELECT * FROM jsonb_to_recordset($3::jsonb) AS p(thread text,at timestamptz,matched boolean,id text,summary jsonb)),
    fresh AS (
      INSERT INTO staff_mail_rule_activity AS h(owner_id,account_id,thread_id,activity_at,matched)
      SELECT $1,$2,thread,at,matched FROM page
      ON CONFLICT(owner_id,account_id,thread_id) DO UPDATE SET activity_at=excluded.activity_at,matched=excluded.matched
      WHERE excluded.activity_at>h.activity_at OR (excluded.activity_at=h.activity_at AND h.matched AND NOT excluded.matched)
      RETURNING thread_id,matched
    ), saved AS (
      INSERT INTO staff_mailbox_triage AS t(owner_id,account_id,thread_id,folder,activity_at,latest_ids,summary)
      SELECT $1,$2,p.thread,'done',p.at,ARRAY[p.id],p.summary FROM page p JOIN fresh f ON f.thread_id=p.thread WHERE f.matched
      ON CONFLICT(owner_id,account_id,thread_id) DO UPDATE SET activity_at=excluded.activity_at,
        latest_ids=excluded.latest_ids,summary=excluded.summary,changed_at=now()
      WHERE t.folder='done' AND excluded.activity_at>=t.activity_at
    )
    SELECT thread_id FROM fresh WHERE NOT matched`, [owner, account, JSON.stringify(activity)]);
  return ordinary.concat(rows.map(({thread_id}) => newest.get(thread_id)!.message));
}
