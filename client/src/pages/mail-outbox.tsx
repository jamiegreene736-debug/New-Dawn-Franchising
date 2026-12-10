import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlarmClock,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCheck,
  Info,
  Mail,
  Send,
} from "lucide-react";
import { Link } from "wouter";
import type { OutboxItem, OutboxState } from "@shared/mail-outbox";
import { OfflineSendQueue } from "./offline-send";
import "./mail-outbox.css";

const base = "/api/crm/inbox/outbox";
const views = [
  {
    id: "scheduled",
    name: "Scheduled",
    icon: CalendarClock,
    empty: "No emails waiting to send.",
  },
  {
    id: "reminders",
    name: "Follow-ups",
    icon: AlarmClock,
    empty: "No follow-up reminders.",
  },
  {
    id: "attention",
    name: "Needs attention",
    icon: Info,
    empty: "No deliveries need review.",
  },
  {
    id: "history",
    name: "History",
    icon: CheckCheck,
    empty: "No delivery history yet.",
  },
] as const;
const states: Record<OutboxState, string> = {
  pending: "Queued",
  checking: "Checking",
  sending: "Sending",
  sent: "Sent",
  cancelled: "Cancelled",
  failed: "Failed checks",
  unconfirmed: "Confirm delivery",
};
const time = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
async function request<T>(
  url: string,
  method = "GET",
  body?: Record<string, string>,
): Promise<T> {
  const r = await fetch(url, {
    credentials: "include",
    method,
    ...(body && {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  });
  const data = await r.json();
  if (!r.ok)
    throw new Error(
      data.message || "The outbox could not complete this request.",
    );
  return data;
}

export default function MailOutbox({email}: {email:string}) {
  const [view, setView] = useState<(typeof views)[number]["id"]>("scheduled");
  const [offset, setOffset] = useState(0);
  const [notice, setNotice] = useState("");
  const [rescheduling, setRescheduling] = useState("");
  const [newTime, setNewTime] = useState("");
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: [base, view, offset],
    queryFn: () =>
      request<{ items: OutboxItem[]; more: boolean }>(
        base + "?view=" + view + "&offset=" + offset,
      ),
    refetchInterval: 5000,
    staleTime: 0,
  });
  const action = useMutation({
    mutationFn: ({
      id,
      op,
      sendAt,
    }: {
      id: string;
      op: "retry" | "remove-reminder" | "cancel" | "reschedule";
      sendAt?: string;
    }) =>
      request(
        base + "/" + encodeURIComponent(id) + "/" + op,
        "POST",
        sendAt ? { sendAt } : undefined,
      ),
    onSuccess: (_result, { op }) => {
      setRescheduling("");
      setNotice(
        op === "reschedule"
          ? "Delivery time updated."
          : op === "cancel"
            ? "Send cancelled."
            : op === "retry"
              ? "Email queued for delivery."
              : "Reminder removed.",
      );
      void qc.invalidateQueries({ queryKey: [base] });
      void qc.invalidateQueries({
        predicate: (q) =>
          q.queryKey[0] === "lead-inbox" ||
          q.queryKey[0] === "lead-conversation",
      });
    },
    onError: (err) => {
      setNotice(err.message);
      void query.refetch();
    },
  });
  const tab = views.find((option) => option.id === view)!;
  return (
    <main className="mo-page">
      <header className="mo-heading">
        <div className="mo-icon">
          <Send size={19} />
        </div>
        <h1>Outbox</h1>
      </header>
      <OfflineSendQueue email={email} />
      <nav className="mo-tabs" aria-label="Outbox views">
        {views.map(({ id, name, icon: Icon }) => (
          <button
            key={id}
            aria-current={view === id ? "page" : undefined}
            onClick={() => {
              setView(id);
              setOffset(0);
              setNotice("");
              setRescheduling("");
            }}
          >
            <Icon size={15} />
            {name}
          </button>
        ))}
      </nav>
      {notice && (
        <div className="mo-notice" role="status">
          {notice}
        </div>
      )}
      {query.isPending ? (
        <p className="mo-empty" role="status">
          Loading outbox…
        </p>
      ) : query.isError ? (
        <div className="mo-empty" role="alert">
          {query.error.message}
          <button onClick={() => query.refetch()}>Try again</button>
        </div>
      ) : !query.data.items.length ? (
        <div className="mo-empty">
          <tab.icon size={28} />
          <p>{tab.empty}</p>
        </div>
      ) : (
        <ul className="mo-list">
          {query.data.items.map((item) => (
            <li key={item.id}>
              <span className="mo-row-icon">
                <Mail size={17} />
              </span>
              <div className="mo-message">
                <Link
                  href={
                    item.mailboxId
                      ? "/crm/mailboxes?" +
                        new URLSearchParams({
                          account: item.mailboxId,
                          ...(item.threadId ? { thread: item.threadId } : {}),
                        })
                      : "/crm?lead=" + encodeURIComponent(item.key)
                  }
                >
                  {item.subject || "(No subject)"}
                </Link>
                {item.mailboxEmail && <small>From {item.mailboxEmail}</small>}
                <small title={item.recipients.join(", ")}>
                  {item.recipients.join(", ")}
                </small>
                {item.remindAt && (
                  <small className="mo-reminder">
                    <AlarmClock size={13} />
                    {item.reminderReplied
                      ? "Reply received"
                      : "Follow up " +
                        time(item.remindAt) +
                        " if there’s no reply"}
                  </small>
                )}
                {item.error && <small className="mo-error">{item.error}</small>}
              </div>
              <div className="mo-status">
                <span data-state={item.state}>{states[item.state]}</span>
                <time>{time(item.sentAt ?? item.sendAt)}</time>
              </div>
              <div className="mo-actions">
                {(item.state === "pending" || item.state === "checking") &&
                  rescheduling !== item.id && (
                    <button
                      onClick={() => {
                        const when = new Date(item.sendAt);
                        setNewTime(
                          new Date(
                            when.getTime() - when.getTimezoneOffset() * 60000,
                          )
                            .toISOString()
                            .slice(0, 16),
                        );
                        setRescheduling(item.id);
                      }}
                    >
                      Reschedule
                    </button>
                  )}
                {rescheduling === item.id &&
                  (item.state === "pending" || item.state === "checking") && (
                    <form
                      className="mo-reschedule"
                      onSubmit={(event) => {
                        event.preventDefault();
                        action.mutate({
                          id: item.id,
                          op: "reschedule",
                          sendAt: new Date(newTime).toISOString(),
                        });
                      }}
                    >
                      <input
                        aria-label="New delivery time"
                        type="datetime-local"
                        required
                        value={newTime}
                        onChange={(e) => setNewTime(e.target.value)}
                      />
                      <button disabled={action.isPending}>Save</button>
                      <button type="button" onClick={() => setRescheduling("")}>
                        Close
                      </button>
                    </form>
                  )}
                {(item.state === "pending" ||
                  item.state === "checking" ||
                  item.state === "failed") && (
                  <button
                    disabled={action.isPending}
                    onClick={() => action.mutate({ id: item.id, op: "cancel" })}
                  >
                    Cancel send
                  </button>
                )}
                {item.state === "failed" && (
                  <button
                    disabled={action.isPending}
                    onClick={() => action.mutate({ id: item.id, op: "retry" })}
                  >
                    Retry
                  </button>
                )}
                {view === "reminders" && !item.reminderReplied && (
                  <button
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({ id: item.id, op: "remove-reminder" })
                    }
                  >
                    Remove reminder
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {(offset > 0 || query.data?.more) && (
        <nav className="mo-pages" aria-label="Outbox pages">
          <button
            disabled={!offset}
            onClick={() => setOffset(Math.max(0, offset - 50))}
          >
            <ArrowLeft size={14} /> Previous
          </button>
          <button
            disabled={!query.data?.more}
            onClick={() => setOffset(offset + 50)}
          >
            Next <ArrowRight size={14} />
          </button>
        </nav>
      )}
    </main>
  );
}
