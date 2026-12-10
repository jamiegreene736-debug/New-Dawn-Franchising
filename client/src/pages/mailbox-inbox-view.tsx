import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Mail } from "lucide-react";
import type { MailMessage } from "@shared/staff-mailboxes";

export function MailHeader({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => setHost(document.getElementById("workspace-mail-tools")), []);
  const header = <div className="sm-mail-header">{children}</div>;
  return host ? createPortal(header, host) : header;
}

// On wide screens the context column spans the full window, beside both the toolbar and list.
export function MailContextColumn({ children }: { children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => {
    const media = matchMedia("(min-width: 1080px)");
    const update = () => setHost(media.matches ? document.getElementById("workspace-mail-context") : null);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return host ? createPortal(children, host) : children;
}

export function MailMenu({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function close(event: PointerEvent) {
      if (event.target instanceof Node && ref.current?.open && !ref.current.contains(event.target))
        ref.current.open = false;
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  return <details className="sm-mail-menu" ref={ref} onKeyDown={e => {
    if (e.key === "Escape" && ref.current?.open && !(e.target as Element).closest("dialog,[role=dialog]")) {
      ref.current.open = false;
      ref.current.querySelector("summary")?.focus();
      e.stopPropagation();
    }
  }}>
    <summary aria-label={label} title={label}>{icon}</summary>
    <div className="sm-menu-content">{children}</div>
  </details>;
}

export function senderParts(raw: string) {
  const match = /^(.*?)\s*<([^>]+)>/.exec(raw);
  return {
    name: match?.[1].replace(/^"(.*)"$/, "$1").trim() || match?.[2] || raw,
    address: match?.[2] || raw,
  };
}

export function InboxContact({ message, messages, outgoing, open }: {
  message: MailMessage; messages: MailMessage[]; outgoing: boolean; open: (m: MailMessage) => void;
}) {
  const who = (m: MailMessage) => senderParts(outgoing ? m.to : m.from);
  const person = who(message);
  const displayName = (outgoing ? message.toName : message.fromName) || person.name;
  const related = messages.filter(m => who(m).address.toLowerCase() === person.address.toLowerCase());
  return <aside className="sm-contact" aria-label="Contact details">
    <h2>{displayName}</h2>
    {displayName !== person.address && <p>{person.address}</p>}
    <h3><Mail size={15} /> Mail</h3>
    {related.slice(0,6).map(m =>
      <button key={m.id} onClick={() => open(m)} title={m.subject}>{m.subject || "(No subject)"}</button>
    )}
  </aside>;
}

export function listDate(value: string) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return "";
  return date.toDateString() === new Date().toDateString()
    ? date.toLocaleTimeString(undefined, {hour:"numeric", minute:"2-digit"})
    : date.toLocaleDateString(undefined, {month:"short", day:"numeric"});
}

export function mailDateGroup(value: string, today: Date) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toDateString() === today.toDateString()) return "";
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  if (date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth()) return "Earlier this month";
  return date.toLocaleDateString(undefined, { month: "long", ...(date.getFullYear() !== today.getFullYear() && { year: "numeric" }) });
}
