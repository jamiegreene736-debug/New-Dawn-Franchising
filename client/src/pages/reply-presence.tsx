import { useCallback, useEffect, useRef, useState } from "react";

type PresenceState = "view" | "reply" | "leave";

export function useReplyPresence(ticket: string | undefined, replying: boolean) {
  const activity = useRef<() => void>(() => {});
  const noteActivity = useCallback(() => activity.current(), []);
  const [response, setResponse] = useState<{ ticket: string; names: string[] } | null>(null);
  useEffect(() => {
    if (!ticket) return;
    const editor = crypto.randomUUID();
    let disposed = false;
    let announced = false;
    let inFlight = false;
    let lastInput = 0;
    let pending: Promise<void> = Promise.resolve();

    async function post(state: PresenceState) {
      const res = await fetch("/api/crm/reply-presence", {
        method: "POST", credentials: "same-origin", keepalive: state === "leave",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket, editor, state }),
        signal: AbortSignal.timeout(5000),
      });
      if (state === "leave" || disposed) return;
      if (!res.ok) throw new Error("Could not load reply activity");
      const data: { replying: string[] } = await res.json();
      if (!disposed) setResponse({ ticket: ticket!, names: data.replying });
    }

    function leave() {
      lastInput = 0;
      if (!announced) return;
      announced = false;
      // Order release after the in-flight heartbeat. An unreachable client also expires server-side.
      pending = pending.then(() => post("leave")).catch(() => {});
    }

    function poll() {
      if (disposed || inFlight) return;
      if (document.hidden) { leave(); return; }
      const active = replying && Date.now() - lastInput < 20_000;
      if (!active && announced) leave();
      if (active) announced = true;
      inFlight = true;
      pending = pending.then(() => post(active ? "reply" : "view"))
        .catch(() => { if (!disposed) setResponse(null); })
        .finally(() => { inFlight = false; });
    }

    activity.current = () => {
      if (!replying || document.hidden) return;
      lastInput = Date.now();
      if (!announced) poll();
    };
    const onVisibility = () => document.hidden ? leave() : poll();
    poll();
    const timer = window.setInterval(poll, 4000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", leave);
    return () => {
      disposed = true;
      activity.current = () => {};
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [ticket, replying]);

  const names = response?.ticket === ticket ? response?.names : undefined;
  const indicator = names?.length ? (
    <p role="status" className="reply-presence">
      {names.join(", ")} {names.length === 1 ? "is" : "are"} replying…
    </p>
  ) : null;
  return { indicator, noteActivity };
}
