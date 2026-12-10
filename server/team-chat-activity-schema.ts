// The event log and the message that generated it commit in the same transaction.
// The counter row serializes allocation in commit order across PostgreSQL sessions.
export const teamChatActivitySchema = [
  `ALTER TABLE team_chat_messages ADD COLUMN IF NOT EXISTS mentions text[] NOT NULL DEFAULT '{}'`,
  `CREATE TABLE IF NOT EXISTS team_chat_thread_state (
    room_id uuid NOT NULL, root_id int NOT NULL, member_id text NOT NULL,
    following boolean, read_id int NOT NULL DEFAULT 0,
    PRIMARY KEY(room_id,root_id,member_id),
    FOREIGN KEY(room_id,root_id) REFERENCES team_chat_messages(room_id,id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS team_chat_preferences (
    room_id uuid NOT NULL REFERENCES team_chat_rooms(id) ON DELETE CASCADE, member_id text NOT NULL,
    muted boolean NOT NULL, PRIMARY KEY(room_id,member_id)
  )`,
  `CREATE TABLE IF NOT EXISTS team_chat_activity (
    room_id uuid NOT NULL, message_id int NOT NULL, member_id text NOT NULL,
    reason text NOT NULL CHECK(reason IN ('mention','thread','dm')),
    PRIMARY KEY(member_id,message_id),
    FOREIGN KEY(room_id,message_id) REFERENCES team_chat_messages(room_id,id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS team_chat_migrations (name text PRIMARY KEY)`,
  `DO $$ BEGIN
    INSERT INTO team_chat_migrations VALUES('thread-cursors-v1') ON CONFLICT DO NOTHING;
    IF FOUND THEN
      INSERT INTO team_chat_thread_state(room_id,root_id,member_id,following)
        SELECT DISTINCT room_id,coalesce(parent_id,id),author_id,true FROM team_chat_messages
        ON CONFLICT DO NOTHING;
      INSERT INTO team_chat_thread_state(room_id,root_id,member_id,read_id)
        SELECT m.room_id,m.parent_id,seen.member_id,max(m.id) FROM team_chat_reads seen
        JOIN team_chat_messages m ON m.room_id=seen.room_id AND m.id<=seen.message_id AND m.parent_id IS NOT NULL
        GROUP BY m.room_id,m.parent_id,seen.member_id
        ON CONFLICT(room_id,root_id,member_id) DO UPDATE SET read_id=greatest(team_chat_thread_state.read_id,EXCLUDED.read_id);
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
        SELECT r.id,m.id,peer,'dm' FROM team_chat_rooms r JOIN team_chat_messages m ON m.room_id=r.id
        CROSS JOIN LATERAL unnest(ARRAY[r.member_a,r.member_b]) peer WHERE r.kind='dm' AND peer<>m.author_id
        ON CONFLICT DO NOTHING;
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
        SELECT m.room_id,m.id,s.member_id,'thread' FROM team_chat_messages m JOIN team_chat_thread_state s
        ON s.root_id=m.parent_id WHERE s.following AND m.author_id<>s.member_id ON CONFLICT DO NOTHING;
    END IF;
  END $$`,
  `CREATE TABLE IF NOT EXISTS team_chat_event_counter (singleton boolean PRIMARY KEY CHECK(singleton), version bigint NOT NULL)`,
  `INSERT INTO team_chat_event_counter VALUES(true,0) ON CONFLICT DO NOTHING`,
  `CREATE TABLE IF NOT EXISTS team_chat_events (
    version bigint PRIMARY KEY, room_id uuid, member_id text, at timestamptz NOT NULL DEFAULT clock_timestamp()
  )`,
  `CREATE TABLE IF NOT EXISTS team_chat_event_pending (id bigserial PRIMARY KEY,room_id uuid,member_id text)`,
  `CREATE OR REPLACE FUNCTION team_chat_emit(room uuid, member text) RETURNS void LANGUAGE sql AS $$
    INSERT INTO team_chat_event_pending(room_id,member_id) VALUES(room,member)
  $$`,
  // Allocate a replay version at commit, after all message/member locks are taken.
  // A transaction touching multiple rooms cannot hold the counter while waiting on a room.
  `CREATE OR REPLACE FUNCTION team_chat_commit_event() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE next_version bigint;
    BEGIN
      UPDATE team_chat_event_counter SET version=version+1 WHERE singleton RETURNING version INTO next_version;
      INSERT INTO team_chat_events(version,room_id,member_id) VALUES(next_version,NEW.room_id,NEW.member_id);
      DELETE FROM team_chat_event_pending WHERE id=NEW.id;
      IF next_version % 4096 = 0 THEN DELETE FROM team_chat_events WHERE version < next_version-4096 AND at < now()-interval '14 days'; END IF;
      RETURN NULL;
    END
  $$`,
  `DO $$ BEGIN
    IF NOT EXISTS(SELECT 1 FROM pg_trigger WHERE tgrelid='team_chat_event_pending'::regclass AND tgname='team_chat_commit_trigger') THEN
      CREATE CONSTRAINT TRIGGER team_chat_commit_trigger AFTER INSERT ON team_chat_event_pending
        DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION team_chat_commit_event();
    END IF;
  END $$`,
  `CREATE OR REPLACE FUNCTION team_chat_posted() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      -- A participant follows the thread unless they explicitly unfollowed.
      INSERT INTO team_chat_thread_state(room_id,root_id,member_id,following)
      VALUES(NEW.room_id,coalesce(NEW.parent_id,NEW.id),NEW.author_id,true)
      ON CONFLICT(room_id,root_id,member_id) DO UPDATE SET following=true
        WHERE team_chat_thread_state.following IS NULL;
      IF NEW.parent_id IS NOT NULL THEN
        INSERT INTO team_chat_thread_state(room_id,root_id,member_id,following)
        SELECT NEW.room_id,NEW.parent_id,author_id,true FROM team_chat_messages WHERE id=NEW.parent_id
        ON CONFLICT(room_id,root_id,member_id) DO UPDATE SET following=true WHERE team_chat_thread_state.following IS NULL;
      END IF;
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
      SELECT NEW.room_id,NEW.id,member,'mention' FROM unnest(NEW.mentions) member WHERE member<>NEW.author_id
      ON CONFLICT DO NOTHING;
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
      SELECT r.id,NEW.id,peer,'dm' FROM team_chat_rooms r CROSS JOIN LATERAL unnest(ARRAY[r.member_a,r.member_b]) peer
      WHERE r.id=NEW.room_id AND r.kind='dm' AND peer<>NEW.author_id
      ON CONFLICT DO NOTHING;
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
      SELECT NEW.room_id,NEW.id,rm.member_id,'dm' FROM team_chat_room_members rm JOIN team_chat_rooms r ON rm.room_id=r.id
      WHERE rm.room_id=NEW.room_id AND r.access_mode='group' AND rm.member_id<>NEW.author_id
      ON CONFLICT DO NOTHING;
      INSERT INTO team_chat_activity(room_id,message_id,member_id,reason)
      SELECT NEW.room_id,NEW.id,member_id,'thread' FROM team_chat_thread_state
      WHERE room_id=NEW.room_id AND root_id=NEW.parent_id AND following AND member_id<>NEW.author_id
      ON CONFLICT DO NOTHING;
      PERFORM team_chat_emit(NEW.room_id,NULL);
      RETURN NEW;
    END
  $$`,
  `CREATE OR REPLACE FUNCTION team_chat_changed() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      IF TG_TABLE_NAME='team_chat_rooms' THEN
        IF TG_OP='UPDATE' AND OLD IS NOT DISTINCT FROM NEW THEN RETURN NEW; END IF;
        IF TG_OP='UPDATE' AND OLD.access_mode='public' AND OLD.kind='channel' AND NEW.access_mode<>'public'
          THEN PERFORM team_chat_emit(NULL,NULL);
          ELSE PERFORM team_chat_emit(NEW.id,NULL);
        END IF;
      ELSIF TG_TABLE_NAME='team_chat_room_members' THEN
        -- A removed member must refresh their room list, without a room payload.
        IF TG_OP='DELETE' THEN PERFORM team_chat_emit(NULL,OLD.member_id); RETURN OLD; END IF;
        PERFORM team_chat_emit(NULL,NEW.member_id);
      ELSE
        IF TG_OP='UPDATE' AND OLD IS NOT DISTINCT FROM NEW THEN RETURN NEW; END IF;
        PERFORM team_chat_emit(NEW.room_id,NEW.member_id);
      END IF;
      RETURN NEW;
    END
  $$`,
  `CREATE OR REPLACE FUNCTION team_chat_lead_update() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      PERFORM team_chat_emit(NULL,NEW.author);
      RETURN NEW;
    END
  $$`,
  ...[
    ["lead_team_updates","AFTER INSERT","team_chat_lead_update"],
    ["team_chat_messages","AFTER INSERT","team_chat_posted"],
    ["team_chat_rooms","AFTER INSERT OR UPDATE","team_chat_changed"],
    ["team_chat_room_members","AFTER INSERT OR UPDATE OR DELETE","team_chat_changed"],
    ["team_chat_thread_state","AFTER INSERT OR UPDATE","team_chat_changed"],
    ["team_chat_reads","AFTER INSERT OR UPDATE","team_chat_changed"],
    ["team_chat_preferences","AFTER INSERT OR UPDATE","team_chat_changed"],
  ].map(([table,when,fn]) => `CREATE OR REPLACE TRIGGER team_chat_event_trigger ${when} ON ${table} FOR EACH ROW EXECUTE FUNCTION ${fn}()`),
];
