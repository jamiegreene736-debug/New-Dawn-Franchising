import type { Request, Response } from "express";

// One publisher per mounted router. Other web instances and reconnecting clients
// reconcile via the normal workspace queries. No message content enters the stream.
export function createChatEvents() {
  const subscribers = new Map<string, Set<() => void>>();

  function connect(req: Request, res: Response, member: string) {
    const tabs = subscribers.get(member) ?? new Set<() => void>();
    if (tabs.size >= 12) return res.status(429).json({ message: "Too many open chat connections" });
    const sessionId = req.session.adminId;
    res.set({
      "Content-Type": "text/event-stream",
      "Cache-Control": "private, no-store, no-transform",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    res.write("retry: 6000\n\n");
    let checking = false;
    const send = () => {
      if (checking || res.destroyed || res.writableEnded) return;
      checking = true;
      // Re-check the actual session before delivering activity. Logging out in
      // another tab must also revoke an already-open stream.
      req.sessionStore.get(req.sessionID, (err, session) => {
        checking = false;
        if (res.destroyed || res.writableEnded) return;
        if (err || !session || session.adminId !== sessionId) return res.end();
        if (!res.write("event: changed\ndata: {}\n\n")) res.end();
      });
    };
    tabs.add(send);
    subscribers.set(member, tabs);
    const heartbeat = setInterval(() => {
      if (!res.write(": keepalive\n\n")) res.end();
    }, 25000);
    // Bound idle connection lifetime and let EventSource reconnect with a fresh session.
    const expires = setTimeout(() => res.end(), 5 * 60 * 1000);
    res.on("close", () => {
      clearInterval(heartbeat);
      clearTimeout(expires);
      tabs.delete(send);
      if (!tabs.size) subscribers.delete(member);
    });
  }

  function publish(audience: string[] | null) {
    if (audience) {
      for (const member of audience) subscribers.get(member)?.forEach(send => send());
    } else {
      for (const tabs of Array.from(subscribers.values())) tabs.forEach(send => send());
    }
  }
  return { connect, publish };
}
