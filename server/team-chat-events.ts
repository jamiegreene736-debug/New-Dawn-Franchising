import { teamEventFanoutEnabled } from "./team-rollout";
import type { SessionData } from "express-session";
import type { Request, Response } from "express";
import { pool } from "./db";
import { teamRoomVisible } from "./team-room-access";

const validCursor = /^(?:0|[1-9]\d{0,17})$/;

export function createChatEvents() {
  const subscribers = new Map<string, Set<() => void>>();

  async function connect(req: Request, res: Response, member: string) {
    if (!teamEventFanoutEnabled()) {
      res.set({"Content-Type":"text/event-stream","Cache-Control":"private, no-store","X-Accel-Buffering":"no"});
      res.end("retry: 30000\nevent: paused\ndata: {}\n\n");
      return;
    }
    const sessionId = req.session.adminId;
    const supplied = req.get("last-event-id");
    const initial = await pool.query("SELECT version FROM team_chat_event_counter WHERE singleton");
    let cursor = supplied && validCursor.test(supplied) ? supplied : String(initial.rows[0].version);
    if (res.destroyed) return;
    const tabs = subscribers.get(member) ?? new Set<() => void>();
    if (tabs.size >= 12) return res.status(429).json({ message: "Too many open chat connections" });
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    // Establish an SSE cursor even if the connection drops before the first event.
    res.write(`retry: 2000\nid: ${cursor}\nevent: ready\ndata: {}\n\n`);
    let checking = false;
    let pending = false;
    const send = async () => {
      if (res.destroyed || res.writableEnded) return;
      if (checking) { pending = true; return; }
      checking = true;
      try {
        const session = await new Promise<SessionData | null | undefined>((resolve, reject) =>
          req.sessionStore.get(req.sessionID, (err, value) => err ? reject(err) : resolve(value)));
        if (!session || session.adminId !== sessionId) { res.end(); return; }
        const {rows} = await pool.query(`
          SELECT c.version, (
            $2::bigint>c.version OR $2::bigint<coalesce((SELECT min(version)-1 FROM team_chat_events),0) OR
            EXISTS(SELECT 1 FROM team_chat_events e LEFT JOIN team_chat_rooms r ON r.id=e.room_id
              WHERE e.version>$2 AND (e.member_id IS NULL OR e.member_id=$1)
                AND (e.room_id IS NULL OR (r.id IS NOT NULL AND ${teamRoomVisible("r","$1")})))
          ) AS changed FROM team_chat_event_counter c WHERE singleton`, [member,cursor]);
        if (res.destroyed || res.writableEnded) return;
        cursor = String(rows[0].version);
        if (rows[0].changed && !res.write(`id: ${cursor}\nevent: changed\ndata: {}\n\n`)) res.end();
      } catch {
        res.end();
      } finally {
        checking = false;
        if (pending) { pending = false; void send(); }
      }
    };
    tabs.add(send);
    subscribers.set(member, tabs);
    const replay = setInterval(send, 2000);
    const heartbeat = setInterval(() => { if (!res.write(": keepalive\n\n")) res.end(); }, 25000);
    const expires = setTimeout(() => res.end(), 5 * 60 * 1000);
    res.on("close", () => {
      clearInterval(replay);
      clearInterval(heartbeat);
      clearTimeout(expires);
      tabs.delete(send);
      if (!tabs.size) subscribers.delete(member);
    });
    void send();
  }

  // Local writes can wake readers early. Every replica also reconciles from SQL.
  function publish(audience: string[] | null) {
    if (audience) {
      for (const member of audience) subscribers.get(member)?.forEach(send => send());
    } else {
      for (const tabs of Array.from(subscribers.values())) tabs.forEach(send => send());
    }
  }
  return { connect, publish };
}
