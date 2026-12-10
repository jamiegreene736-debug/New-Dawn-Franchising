import { intakeResolutionSchema } from "./lead-intake-resolution-schema";
import { chatToolsSchema } from "./team-chat-tools-schema";
import { teamChatActivitySchema } from "./team-chat-activity-schema";
import { LEAD_INTAKE_ROOM_ID } from "../shared/lead-intake";
import { sharedConversationSchema } from "./shared-conversations-schema";
import { sharedDraftSchema } from "./shared-draft-schema";

const collaborationSchema = [
  `CREATE TABLE IF NOT EXISTS lead_team_updates (
    id uuid PRIMARY KEY, sequence serial NOT NULL UNIQUE, event_id text NOT NULL, author text NOT NULL,
    kind text NOT NULL CHECK(kind IN ('comment','assignment')), body text NOT NULL, label text NOT NULL DEFAULT '',
    owner text, mentions text[] NOT NULL DEFAULT '{}', at timestamptz NOT NULL DEFAULT clock_timestamp()
  )`,
  `CREATE INDEX IF NOT EXISTS lead_team_conversation ON lead_team_updates(event_id,sequence DESC)`,
];

// Installed by the same idempotent startup guard as the other CRM tables.
export const teamChatSchema = [
  ...collaborationSchema,
  ...intakeResolutionSchema,
  ...sharedDraftSchema,
  ...sharedConversationSchema,
  `CREATE TABLE IF NOT EXISTS team_chat_rooms (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    kind text NOT NULL CHECK (kind IN ('channel','dm')),
    name text,
    description text NOT NULL DEFAULT '',
    member_a text,
    member_b text,
    CHECK (
      (kind = 'channel' AND name IS NOT NULL AND member_a IS NULL AND member_b IS NULL)
      OR (kind = 'dm' AND name IS NULL AND member_a IS NOT NULL AND member_b IS NOT NULL AND member_a <> member_b)
    ),
    UNIQUE(name), UNIQUE(member_a,member_b)
  )`,
  `ALTER TABLE team_chat_rooms ADD COLUMN IF NOT EXISTS access_mode text NOT NULL DEFAULT 'public'
    CHECK (access_mode IN ('public','private','group') AND (access_mode='public' OR kind='channel'))`,
  `ALTER TABLE team_chat_rooms ADD COLUMN IF NOT EXISTS display_name text`,
  `CREATE TABLE IF NOT EXISTS team_chat_room_members (
    room_id uuid NOT NULL REFERENCES team_chat_rooms(id) ON DELETE CASCADE,
    member_id text NOT NULL, role text NOT NULL CHECK (role IN ('owner','manager','member')),
    PRIMARY KEY(room_id,member_id)
  )`,
  `CREATE INDEX IF NOT EXISTS team_chat_member_rooms ON team_chat_room_members(member_id, room_id)`,
  `CREATE TABLE IF NOT EXISTS team_chat_messages (
    id serial PRIMARY KEY,
    room_id uuid NOT NULL REFERENCES team_chat_rooms(id),
    author_id text NOT NULL,
    body text NOT NULL CHECK (length(body) BETWEEN 1 AND 8000),
    parent_id integer,
    client_id uuid NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    UNIQUE(room_id,id),
    FOREIGN KEY(room_id,parent_id) REFERENCES team_chat_messages(room_id,id),
    UNIQUE(room_id,author_id,client_id)
  )`,
  `CREATE INDEX IF NOT EXISTS team_chat_timeline_idx ON team_chat_messages(room_id,parent_id,id DESC)`,
  `CREATE TABLE IF NOT EXISTS team_chat_reads (
    room_id uuid NOT NULL,
    member_id text NOT NULL,
    message_id integer NOT NULL,
    PRIMARY KEY(room_id,member_id),
    FOREIGN KEY(room_id,message_id) REFERENCES team_chat_messages(room_id,id)
  )`,
  `INSERT INTO team_chat_rooms(id,kind,name,description) VALUES('${LEAD_INTAKE_ROOM_ID}','channel','lead-intake','Incoming lead conversations and team handoffs.') ON CONFLICT DO NOTHING`,
  `INSERT INTO team_chat_rooms(kind,name,description) VALUES('channel','general','Team-wide conversations and announcements.') ON CONFLICT(name) DO NOTHING`,
  ...teamChatActivitySchema,
  ...chatToolsSchema,
];
