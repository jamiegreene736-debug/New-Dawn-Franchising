import { Router } from "express";
import { z } from "zod";
import { pool } from "./db";
import {
  listSharedLeadWork,
  readLead,
  resolveSharedLeadAnchor,
} from "./lead-inbox-store";
import type { LeadTeamUpdate } from "../shared/lead-collaboration";
import type { TeamChatMember } from "../shared/team-chat";

class DiscussionError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
const leadKey = z
  .string()
  .max(400)
  .regex(/^(email:|tel:|record:).+/);
const change = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("comment"),
    key: leadKey,
    id: z.uuid(),
    body: z.string().trim().min(1).max(6000),
    mentions: z.array(z.string().max(320)).max(20).default([]),
  }),
  z.object({
    kind: z.literal("assignment"),
    key: leadKey,
    id: z.uuid(),
    owner: z.string().min(1).max(320).nullable(),
    expectedOwner: z.string().max(320).nullable(),
  }),
]);
const projection = "id,sequence,kind,author,body,owner,mentions,at";
async function sharedContext(key: string) {
  // No staff identity is passed: private reminders and personal mailbox threads are outside the shared CRM.
  const current = await readLead(key);
  if (current) return current;
  if (!key.startsWith("email:")) {
    const alias = await pool.query(
      "SELECT email FROM lead_inbox_addresses WHERE identity=$1",
      [key],
    );
    const linked = alias.rows[0]?.email;
    if (linked) {
      const result = await readLead("email:" + linked);
      if (result) return result;
    }
  }
  throw new DiscussionError(
    404,
    "This shared CRM conversation is unavailable.",
  );
}

function writtenMentions(body: string, members: TeamChatMember[]): string[] {
  const tokens =
    body
      .toLowerCase()
      .match(/(?:^|\s)@[a-z0-9_.+@-]+/g)
      ?.map((token) => token.trim().slice(1).replace(/[.]+$/, "")) ?? [];
  return tokens.flatMap((token) => {
    const matches = members.filter(
      (member) =>
        member.id.toLowerCase() === token ||
        member.id.split("@")[0].toLowerCase() === token,
    );
    return matches.length === 1 ? [matches[0].id] : [];
  });
}

export function leadCollaborationRouter(
  members: TeamChatMember[],
  publish: (audience: string[] | null) => void,
) {
  const router = Router();
  const ids = new Set(members.map((m) => m.id));
  router.get("/work", async (req, res) => {
    const { kind, before } = z
      .object({
        kind: z.enum(["assigned", "mentions"]),
        before: z.coerce.number().int().positive().optional(),
      })
      .parse(req.query);
    res.json(await listSharedLeadWork(res.locals.memberId, kind, before));
  });
  router.get("/resolve", async (req, res) => {
    const id = z.uuid().parse(req.query.id);
    const {
      rows: [update],
    } = await pool.query("SELECT event_id FROM lead_team_updates WHERE id=$1", [
      id,
    ]);
    const key = update && (await resolveSharedLeadAnchor(update.event_id));
    if (!key)
      throw new DiscussionError(
        404,
        "This shared CRM conversation is unavailable.",
      );
    res.json({ key });
  });
  router.get("/", async (req, res) => {
    const { key, before, focus } = z
      .object({
        key: leadKey,
        before: z.coerce.number().int().positive().optional(),
        focus: z.uuid().optional(),
      })
      .parse(req.query);
    const lead = await sharedContext(key);
    const [timeline, assignment, target] = await Promise.all([
      pool.query<LeadTeamUpdate>(
        `SELECT ${projection} FROM lead_team_updates WHERE event_id=ANY($1::text[]) AND ($2::int IS NULL OR sequence<$2) ORDER BY sequence DESC LIMIT 41`,
        [lead.anchors, before ?? null],
      ),
      pool.query(
        "SELECT owner FROM lead_team_updates WHERE event_id=ANY($1::text[]) AND kind='assignment' ORDER BY sequence DESC LIMIT 1",
        [lead.anchors],
      ),
      focus
        ? pool.query<LeadTeamUpdate>(
            `SELECT ${projection} FROM lead_team_updates WHERE id=$1 AND event_id=ANY($2::text[])`,
            [focus, lead.anchors],
          )
        : null,
    ]);
    const updates = timeline.rows.slice(0, 40);
    res.json({
      key: lead.lead.key,
      owner: assignment.rows[0]?.owner ?? null,
      members,
      highlight: target?.rows[0],
      updates: updates.slice().reverse(),
      before: timeline.rows.length > 40 ? updates.at(-1)!.sequence : null,
    });
  });
  router.post("/", async (req, res) => {
    const input = change.parse(req.body),
      author: string = res.locals.memberId;
    const owner = input.kind === "assignment" ? input.owner : null;
    const mentions =
      input.kind === "comment"
        ? [
            ...new Set([
              ...input.mentions,
              ...writtenMentions(input.body, members),
            ]),
          ].sort()
        : [];
    if ((owner && !ids.has(owner)) || mentions.some((id) => !ids.has(id)))
      throw new DiscussionError(
        400,
        "Choose a member of this staff workspace.",
      );
    const lead = await sharedContext(input.key);
    const body = input.kind === "comment" ? input.body : "";
    const label = (
      lead.lead.name ||
      lead.lead.email ||
      lead.lead.phone ||
      "CRM conversation"
    ).slice(0, 250);
    const conn = await pool.connect();
    const recipients = [...new Set(owner ? [owner] : mentions)].filter(
      (id) => id !== author,
    );
    try {
      await conn.query("BEGIN");
      await conn.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
        "lead-discussion:" + lead.lead.key,
      ]);
      const past = await conn.query(
        `SELECT ${projection},event_id FROM lead_team_updates WHERE id=$1`,
        [input.id],
      );
      if (past.rowCount) {
        const old = past.rows[0];
        if (
          !lead.anchors.includes(old.event_id) ||
          old.author !== author ||
          old.kind !== input.kind ||
          old.body !== body ||
          old.owner !== owner ||
          JSON.stringify(old.mentions) !== JSON.stringify(mentions)
        )
          throw new DiscussionError(
            409,
            "That request already belongs to another update.",
          );
        await conn.query("COMMIT");
        res.json({ id: old.id });
        return;
      }
      if (input.kind === "assignment") {
        const {
          rows: [prior],
        } = await conn.query(
          "SELECT owner FROM lead_team_updates WHERE event_id=ANY($1::text[]) AND kind='assignment' ORDER BY sequence DESC LIMIT 1",
          [lead.anchors],
        );
        if ((prior?.owner ?? null) !== input.expectedOwner)
          throw new DiscussionError(
            409,
            "Another teammate changed the owner. Review the current assignment and try again.",
          );
        if ((prior?.owner ?? null) === owner) {
          await conn.query("COMMIT");
          res.json({ unchanged: true });
          return;
        }
      }
      await conn.query(
        "INSERT INTO lead_team_updates(id,event_id,kind,author,body,owner,mentions,label) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
        [
          input.id,
          lead.editAnchor,
          input.kind,
          author,
          body,
          owner,
          mentions,
          label,
        ],
      );
      // The update and its private team notifications commit together. They include
      // a durable staff-only pointer; no message is delivered to the lead.
      for (const peer of recipients) {
        const pair = [author, peer].sort();
        const {
          rows: [room],
        } = await conn.query(
          `INSERT INTO team_chat_rooms(kind,member_a,member_b) VALUES('dm',$1,$2)
          ON CONFLICT(member_a,member_b) DO UPDATE SET member_a=excluded.member_a RETURNING id`,
          pair,
        );
        const title = label;
        const text =
          (input.kind === "assignment"
            ? "Assigned you the conversation with "
            : "Mentioned you in the discussion about ") +
          title +
          ".\n/crm/team?update=" +
          input.id;
        await conn.query(
          "INSERT INTO team_chat_messages(room_id,author_id,body,client_id) VALUES($1,$2,$3,$4)",
          [room.id, author, text, input.id],
        );
      }
      await conn.query("COMMIT");
    } catch (error) {
      await conn.query("ROLLBACK");
      throw error;
    } finally {
      conn.release();
    }
    publish([...new Set([author, ...recipients])]);
    res.status(201).json({ id: input.id });
  });
  router.use(((error, _req, res, next) => {
    if (error instanceof DiscussionError)
      return res.status(error.status).json({ message: error.message });
    next(error);
  }) as import("express").ErrorRequestHandler);
  return router;
}
