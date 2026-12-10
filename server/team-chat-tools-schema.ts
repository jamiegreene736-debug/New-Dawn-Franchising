export const chatToolsSchema = [
  `CREATE TABLE IF NOT EXISTS team_chat_reactions (
    room_id uuid NOT NULL, message_id integer NOT NULL, member_id text NOT NULL, emoji text NOT NULL,
    PRIMARY KEY(message_id,member_id,emoji),
    FOREIGN KEY(room_id,message_id) REFERENCES team_chat_messages(room_id,id) ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS team_chat_pins (
    room_id uuid NOT NULL, message_id integer PRIMARY KEY, member_id text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
    FOREIGN KEY(room_id,message_id) REFERENCES team_chat_messages(room_id,id) ON DELETE CASCADE)`,
  `CREATE INDEX IF NOT EXISTS team_chat_pins_room ON team_chat_pins(room_id,at DESC)`,
  `CREATE TABLE IF NOT EXISTS team_chat_files (
    room_id uuid NOT NULL, message_id integer PRIMARY KEY, name text NOT NULL, type text NOT NULL,
    data bytea NOT NULL CHECK(octet_length(data) BETWEEN 1 AND 2097152), digest text NOT NULL,
    FOREIGN KEY(room_id,message_id) REFERENCES team_chat_messages(room_id,id) ON DELETE CASCADE)`,
  `CREATE INDEX IF NOT EXISTS team_chat_files_room ON team_chat_files(room_id)`,
  `CREATE INDEX IF NOT EXISTS team_chat_body_fts ON team_chat_messages USING gin(to_tsvector('simple',body))`,
];
