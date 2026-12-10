import { z } from "zod";
import type { AiHit, InboxAnswer } from "../shared/inbox-assistant";
import type { MailAccess } from "./staff-mailboxes/access";
import { attachmentBytes, readMailThread } from "./staff-mailboxes/provider";
import { readLead } from "./lead-inbox-store";
import { readAgenda } from "./workspace-calendar";
import { pool } from "./db";
import { synthesize, type SourceText } from "./inbox-answer";
import type { SearchCriteria } from "./inbox-ai-model";

export const answerOptions = z.object({
  calendar: z.boolean().default(false),
  attachments: z.boolean().default(false),
  team: z.boolean().default(false),
  publicQuery: z.string().trim().max(180).default(""),
});
type Options = z.infer<typeof answerOptions>;
type Input = {
  question: string;
  criteria: SearchCriteria;
  hits: AiHit[];
  owner: string;
  adminId: string;
  access?: MailAccess;
  options: Options;
  canSearchTeam: boolean;
  signal?: AbortSignal;
};
export function calendarWindow(
  criteria: Pick<SearchCriteria, "before" | "after">,
) {
  const day = 86400000;
  const until = criteria.before && Date.parse(criteria.before);
  const from = criteria.after
    ? Date.parse(criteria.after)
    : until
      ? until - 31 * day
      : Date.now() - day;
  const end = Math.min(until || from + 31 * day, from + 32 * day);
  return {
    start: new Date(from).toISOString(),
    end: new Date(end).toISOString(),
  };
}
async function calendarSources(input: Input): Promise<SourceText[]> {
  const { start, end } = calendarWindow(input.criteria);
  if (start >= end) return [];
  const events =
    input.access && input.access.transport !== "imap"
      ? await readAgenda(input.access, start, end)
      : (
          await pool.query<{
            title: string;
            start: string;
            end: string;
            location: string;
          }>(
            "SELECT title,starts_at AS start,ends_at AS end,location FROM staff_calendar_events WHERE owner_id=$1 AND starts_at<$3 AND ends_at>$2 ORDER BY starts_at LIMIT 250",
            [input.owner, start, end],
          )
        ).rows;
  const ranked = events
    .map((event) => {
      const body = [event.title, event.start, event.end, event.location]
        .filter(Boolean)
        .join(" · ");
      return {
        kind: "Calendar" as const,
        title: event.title,
        body,
        score: input.criteria.terms.filter((term) =>
          body.toLowerCase().includes(term.toLowerCase()),
        ).length,
      };
    })
    .sort((a, b) => b.score - a.score);
  return ranked.slice(0, 12).map(({ score: _score, ...entry }) => entry);
}
async function mailSources(
  input: Input,
  hit: AiHit,
  notices: Set<string>,
): Promise<SourceText[]> {
  const base = {
    kind: "Mail" as const,
    title: hit.subject || hit.name,
    threadId: hit.id,
  };
  const excerpt = (body: string, limit: number) => {
    const lower = body.toLowerCase();
    const index =
      input.criteria.terms
        .map((term) => lower.indexOf(term.toLowerCase()))
        .filter((i) => i >= 0)
        .sort((a, b) => a - b)[0] ?? 0;
    const start = Math.max(0, index - Math.floor(limit / 4));
    return body.slice(start, start + limit);
  };
  const matches = (body: string) =>
    input.criteria.terms.reduce(
      (count, term) =>
        count + Number(body.toLowerCase().includes(term.toLowerCase())),
      0,
    );
  let bodies: string[] = [];
  const attachments: SourceText[] = [];
  try {
    if (input.access) {
      const messages = await readMailThread(input.access, hit.id);
      bodies = messages.map((m) =>
        [m.date, m.from, m.subject, m.body].join("\n"),
      );
      if (input.options.attachments) {
        const files = messages
          .flatMap((m) =>
            m.attachments.map((file) => ({ message: m.id, file })),
          )
          .filter(
            ({ file }) =>
              /\.(txt|csv|md|tsv)$/i.test(file.name) &&
              file.size > 0 &&
              file.size <= 64000,
          )
          .slice(-2);
        for (const { message, file } of files) {
          try {
            const bytes = await attachmentBytes(input.access, message, file.id);
            if (bytes.length > 64000 || bytes.includes(0)) continue;
            const body = new TextDecoder("utf-8", { fatal: true }).decode(
              bytes,
            );
            attachments.push({
              kind: "Attachment",
              threadId: hit.id,
              title: file.name,
              body: excerpt(body, 3000),
            });
          } catch {
            notices.add("Some text attachments could not be read.");
          }
        }
      }
    } else {
      const thread = await readLead(hit.id, input.adminId);
      bodies =
        thread?.events.map((m) => [m.at, m.subject, m.body].join("\n")) ?? [];
    }
  } catch {
    notices.add(
      "Some conversations could only be searched using their previews.",
    );
  }
  bodies.reverse().sort((a, b) => matches(b) - matches(a));
  return [
    {
      ...base,
      body: bodies.length
        ? bodies
            .slice(0, 3)
            .map((body) => excerpt(body, 950))
            .join("\n")
        : hit.preview,
    },
    ...attachments,
  ];
}
async function webSources(query: string): Promise<SourceText[]> {
  if (!process.env.BRAVE_SEARCH_API_KEY)
    throw new Error("Public search unavailable");
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.search = new URLSearchParams({
    q: query,
    count: "5",
    text_decorations: "false",
  }).toString();
  const result = await fetch(url, {
    headers: { "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY },
    redirect: "error",
    signal: AbortSignal.timeout(7000),
  });
  if (!result.ok) throw new Error("Public search unavailable");
  const data = z
    .object({
      web: z
        .object({
          results: z.array(
            z.object({
              title: z.string(),
              description: z.string(),
              url: z.string(),
            }),
          ),
        })
        .optional(),
    })
    .parse(await result.json());
  return (data.web?.results || [])
    .filter((item) => /^https:\/\//i.test(item.url))
    .slice(0, 5)
    .map((item) => ({
      kind: "Public web",
      title: item.title,
      url: item.url,
      body: item.description,
    }));
}
export function rankMailEvidence(hits: AiHit[], terms: string[]) {
  const normalized = [...new Set(terms.map(term => term.trim().toLowerCase()).filter(Boolean))];
  if (!normalized.length) return hits;
  const score = (hit: AiHit) => {
    const heading = (hit.name + " " + hit.subject).toLowerCase();
    const preview = hit.preview.toLowerCase();
    return normalized.reduce((n, term) => n + (heading.includes(term) ? 3 : 0) + (preview.includes(term) ? 1 : 0), 0);
  };
  return hits.map(hit => ({ hit, score: score(hit) })).sort((a, b) => b.score - a.score).map(x => x.hit);
}

export async function answerInbox(input: Input): Promise<InboxAnswer> {
  const notices = new Set<string>();
  const entries: SourceText[] = [];
  const ranked = rankMailEvidence(input.hits, input.criteria.terms);
  const fullThreads = ranked.slice(0, 6);
  for (const hit of fullThreads) {
    input.signal?.throwIfAborted();
    entries.push(...(await mailSources(input, hit, notices)));
  }
  // Use provider previews already returned by search for additional candidates.
  // IMAP can omit previews. Never present an empty envelope as body evidence.
  const previews = ranked.slice(fullThreads.length).filter(hit => hit.preview.trim()).slice(0, 12);
  for (const hit of previews) entries.push({
    kind: "Mail", title: hit.subject || hit.name, threadId: hit.id, body: hit.preview.slice(0, 240),
  });
  if (ranked.length > fullThreads.length)
    notices.add(`The answer considered ${fullThreads.length} conversations in detail and ${previews.length} additional previews out of ${ranked.length} matching conversations.`);
  input.signal?.throwIfAborted();
  if (input.options.calendar) {
    try {
      entries.push(...(await calendarSources(input)));
    } catch {
      notices.add("Calendar evidence was unavailable.");
    }
  }
  if (input.options.team && input.canSearchTeam) {
    try {
      entries.push(...(await teamSources(input.criteria.terms)));
    } catch {
      notices.add("Team channel evidence was unavailable.");
    }
  }
  if (input.options.publicQuery) {
    try {
      entries.push(...(await webSources(input.options.publicQuery)));
    } catch {
      notices.add("Public web search was unavailable.");
    }
  }
  input.signal?.throwIfAborted();
  try {
    return {
      claims: await synthesize(input.question, entries),
      notices: [...notices],
    };
  } catch {
    return {
      claims: [],
      notices: [...notices, "The assistant could not generate a cited answer."],
    };
  }
}
async function teamSources(terms: string[]): Promise<SourceText[]> {
  if (!terms.length) return [];
  const { rows } = await pool.query<{ title: string; body: string }>(
    `SELECT '#' || r.name AS title, left(m.body,3000) AS body
     FROM team_chat_rooms r JOIN team_chat_messages m ON m.room_id=r.id
     WHERE r.kind='channel' AND r.access_mode='public'
       AND EXISTS(SELECT 1 FROM unnest($1::text[]) term WHERE strpos(lower(m.body),lower(term))>0)
     ORDER BY m.id DESC LIMIT 8`,
    [terms],
  );
  return rows.map((row) => ({ kind: "Team channel", ...row }));
}
