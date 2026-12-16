import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useLocation, useSearch } from "wouter";
import {
  ArrowLeft,
  ArrowUpRight,
  MessageSquare,
  PenLine,
  Phone,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import type { StaffText, TextHistory, TextList } from "@shared/workspace-texts";
import "./text-workspace.css";

async function texts<T>(path: string, data?: unknown): Promise<T> {
  const res = await fetch("/api/crm/texts" + path, {
    credentials: "same-origin",
    method: data ? "POST" : "GET",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const payload = await res.json();
  if (!res.ok) throw new Error(payload?.message || "Couldn’t load texts.");
  return payload;
}
const stamp = (at: string) =>
  new Date(at).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join("")
    .toUpperCase();
export const normalizePhone = (value: string) => {
  if (!/^[+\d().\s-]+$/.test(value)) return "";
  const digits = value.replace(/\D/g, "");
  const normalized =
    !value.trim().startsWith("+") && digits.length === 10
      ? "1" + digits
      : digits;
  return /^[1-9]\d{10,14}$/.test(normalized) ? "+" + normalized : "";
};
export function TextComposer({
  intake,
  inline = false,
  userId,
  line,
  phone,
  disabled,
  onSent,
}: {
  userId: string;
  line: string;
  phone: string;
  intake: boolean;
  inline?: boolean;
  disabled: boolean;
  onSent: () => void;
}) {
  const key = "ndw-sms:" + JSON.stringify(intake ? [userId, line, phone, "lead-intake"] : [userId, line, phone]);
  const [draft, setDraft] = useState<{ body: string; id: string }>(() => {
    try {
      const item = JSON.parse(sessionStorage.getItem(key) || "null");
      if (item && typeof item.body === "string" && typeof item.id === "string")
        return item;
    } catch {}
    return { body: "", id: crypto.randomUUID() };
  });
  const pending = useRef(false);
  const send = useMutation({
    mutationFn: () => texts("/send", { ...draft, phone, origin:intake ? "lead-intake" : undefined }),
    onSuccess: () => {
      try {
        sessionStorage.removeItem(key);
      } catch {}
      setDraft({ body: "", id: crypto.randomUUID() });
      onSent();
    },
    onSettled: () => {
      pending.current = false;
    },
  });
  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (disabled || pending.current || !draft.body.trim()) return;
    pending.current = true;
    send.mutate();
  };
  return (
    <form className="st-compose" onSubmit={submit}>
      {send.isError && (
        <div role="alert" className="st-warning">
          {send.error.message}
        </div>
      )}
      <small>{inline ? "Text back via QUO" : "External SMS"} from {line} to {phone}</small>
      <textarea
        aria-label="Text message"
        placeholder={inline ? "Write a text reply…" : "Write a text…"}
        maxLength={1600}
        rows={2}
        readOnly={send.isPending}
        disabled={disabled}
        value={draft.body}
        onChange={(e) => {
          const next = { body: e.target.value, id: crypto.randomUUID() };
          setDraft(next);
          try {
            sessionStorage.setItem(key, JSON.stringify(next));
          } catch {}
          if (send.isError) send.reset();
        }}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            (e.metaKey || e.ctrlKey) &&
            !e.nativeEvent.isComposing
          ) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <footer>
        <small>{send.isSuccess && !draft.body ? "Accepted by QUO" : `SMS · ${draft.body.length}/1600`}</small>
        <button
          type="submit"
          className="st-primary"
          disabled={disabled || send.isPending || !draft.body.trim()}
        >
          <Send size={14} />
          {send.isPending ? "Sending…" : "Send text"}
        </button>
      </footer>
    </form>
  );
}

function Thread({
  intake,
  userId,
  phone,
  name,
  lead,
  line,
  onBack,
}: {
  userId: string;
  phone: string;
  name: string;
  lead: string | null;
  intake: boolean;
  line: string | null;
  onBack: () => void;
}) {
  const client = useQueryClient();
  const key = ["staff-texts", userId, "thread", phone] as const;
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      texts<TextHistory>("/thread?phone=" + encodeURIComponent(phone)),
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    staleTime: 2000,
  });
  const [older, setOlder] = useState<string | null | undefined>();
  const history = useMutation({
    mutationFn: (cursor: string) =>
      texts<TextHistory>("/thread?" + new URLSearchParams({ phone, cursor })),
    onSuccess: (data) => {
      if (!data.warning) setOlder(data.cursor);
      client.setQueryData<TextHistory>(key, (previous) => ({
        ...data,
        cursor: previous?.cursor ?? data.cursor,
      }));
    },
  });
  const rows = query.data?.messages ?? [];
  const latestIncoming = rows.filter((m) => !m.outgoing).at(-1)?.id;
  const acknowledged = useRef("");
  const [atEnd, setAtEnd] = useState(true);
  const feed = useRef<HTMLDivElement>(null),
    nearBottom = useRef(true);
  useLayoutEffect(() => {
    if (nearBottom.current && feed.current)
      feed.current.scrollTop = feed.current.scrollHeight;
  }, [rows.at(-1)?.id]);
  useEffect(() => {
    const mark = () => {
      if (
        !atEnd ||
        !latestIncoming ||
        acknowledged.current === latestIncoming ||
        document.visibilityState !== "visible" ||
        !document.hasFocus()
      )
        return;
      acknowledged.current = latestIncoming;
      void texts("/read", { phone, id: latestIncoming })
        .then(() =>
          client.invalidateQueries({
            queryKey: ["staff-texts", userId, "list"],
          }),
        )
        .catch(() => {
          acknowledged.current = "";
        });
    };
    mark();
    window.addEventListener("focus", mark);
    document.addEventListener("visibilitychange", mark);
    return () => {
      window.removeEventListener("focus", mark);
      document.removeEventListener("visibilitychange", mark);
    };
  }, [phone, latestIncoming, userId, client, query.dataUpdatedAt, atEnd]);
  const cursor = older === undefined ? query.data?.cursor : older;
  return (
    <section className="st-thread">
      <header className="st-head">
        <button
          className="st-back st-icon"
          onClick={onBack}
          aria-label="Back to texts"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="st-avatar">
          {name ? initials(name) : <Phone size={18} />}
        </div>
        <div>
          <h2>{name || phone}</h2>
          <small>{name ? phone : "Text conversation"}</small>
        </div>
        {lead && (
          <Link
            className="st-lead"
            href={"/crm?lead=" + encodeURIComponent(lead)}
          >
            Open lead <ArrowUpRight size={13} />
          </Link>
        )}
      </header>
      {query.isPending && (
        <p className="st-note" role="status">
          Loading texts…
        </p>
      )}
      {query.isError && (
        <div className="st-warning" role="alert">
          {query.error.message}{" "}
          <button onClick={() => void query.refetch()}>Retry</button>
        </div>
      )}
      {query.data?.warning && (
        <div className="st-warning" role="status">
          {query.data.warning}
        </div>
      )}
      <div
        className="st-transcript"
        ref={feed}
        onScroll={(e) => {
          const el = e.currentTarget;
          nearBottom.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 70;
          setAtEnd(nearBottom.current);
        }}
      >
        {cursor && (
          <button
            className="st-more"
            disabled={history.isPending}
            onClick={() => history.mutate(cursor)}
          >
            Load earlier texts
          </button>
        )}
        {history.isError && (
          <div className="st-warning" role="alert">
            {history.error.message}
          </div>
        )}
        {query.data && !rows.length && (
          <div className="st-empty">
            <MessageSquare />
            <h3>No texts yet</h3>
            <p>Your conversation with {name || phone} will appear here.</p>
          </div>
        )}
        {rows.map((m: StaffText) => (
          <div
            key={m.id}
            className={"st-message" + (m.outgoing ? " st-outgoing" : "")}
          >
            <p>{m.body}</p>
            <small>
              {stamp(m.at)}
              {m.outgoing && " · " + m.status}
            </small>
          </div>
        ))}
      </div>
      {query.data?.blocked && (
        <div className="st-warning">{query.data.blocked}</div>
      )}
      {line && (
        <TextComposer intake={intake}
          userId={userId}
          line={line}
          phone={phone}
          disabled={!query.data || !!query.data.blocked || !!query.data.warning}
          onSent={() => {
            nearBottom.current = true;
            void client.invalidateQueries({
              queryKey: ["staff-texts", userId],
            });
          }}
        />
      )}
    </section>
  );
}

export default function TextWorkspace({ userId }: { userId: string }) {
  const search = useSearch(),
    [, navigate] = useLocation(),
    client = useQueryClient();
  const params = new URLSearchParams(search),
    rawPhone = params.get("phone") || "",
    phone = normalizePhone(rawPhone);
  const composing = params.get("compose") === "1";
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [recipient, setRecipient] = useState("");
  const [remoteCursor, setRemoteCursor] = useState<string | null | undefined>();
  const list = useInfiniteQuery({
    queryKey: ["staff-texts", userId, "list", filter],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      texts<TextList>(
        "?" + new URLSearchParams({ q: filter, offset: String(pageParam) }),
      ),
    getNextPageParam: (last, pages) =>
      last.more ? pages.length * 40 : undefined,
    refetchInterval: 16000,
    staleTime: 3000,
    refetchOnWindowFocus: true,
  });
  const syncOlder = useMutation({
    mutationFn: (cursor: string) =>
      texts<TextList>("?" + new URLSearchParams({ q: filter, cursor })),
    onSuccess: (data) => {
      if (!data.warning) setRemoteCursor(data.providerCursor);
      void client.invalidateQueries({
        queryKey: ["staff-texts", userId, "list"],
      });
    },
  });
  useEffect(() => {
    const timer = window.setTimeout(() => setFilter(query.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [query]);
  const first = list.data?.pages[0],
    rows = list.data?.pages.flatMap((p) => p.conversations) ?? [];
  const unique = Array.from(new Map(rows.map((c) => [c.phone, c])).values());
  const next =
    remoteCursor === undefined ? first?.providerCursor : remoteCursor;
  const open = (number: string) =>
    navigate("/crm/texts?phone=" + encodeURIComponent(number));
  return (
    <section
      className={"st-shell" + (rawPhone || composing ? " st-detail" : "")}
      aria-label="Staff texts"
    >
      <aside className="st-list">
        <header className="st-head">
          <div>
            <h1>Texts</h1>
            <small>{first?.line || "Quo business line"}</small>
          </div>
          <button
            className="st-icon"
            aria-label="New text"
            title="New text"
            disabled={!first?.line}
            onClick={() => {
              setRecipient("");
              navigate("/crm/texts?compose=1");
            }}
          >
            <PenLine size={17} />
          </button>
        </header>
        <label className="st-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search texts"
            placeholder="Search texts"
          />
        </label>
        {list.isPending && <p className="st-note">Loading texts…</p>}
        {list.isError && (
          <div className="st-warning" role="alert">
            {list.error.message}{" "}
            <button onClick={() => void list.refetch()}>Retry</button>
          </div>
        )}
        {first?.warning && (
          <div className="st-warning">
            {first.warning}{" "}
            <button
              aria-label="Refresh texts"
              onClick={() => void list.refetch()}
            >
              <RefreshCw size={13} />
            </button>
          </div>
        )}
        <div className="st-list-scroll">
          {unique.map((c) => (
            <button
              type="button"
              key={c.phone}
              className={"st-row" + (c.phone === phone ? " selected" : "")}
              aria-current={c.phone === phone ? "page" : undefined}
              onClick={() => open(c.phone)}
            >
              <span className="st-avatar">
                {c.name ? initials(c.name) : <MessageSquare size={15} />}
              </span>
              <span className="st-copy">
                <strong>{c.name || c.phone}</strong>
                <small>
                  {c.outgoing ? "You: " : ""}
                  {c.preview}
                </small>
              </span>
              {c.unread > 0 && <b>{c.unread}</b>}
            </button>
          ))}
          {first?.configured && !unique.length && (
            <p className="st-note">
              {filter ? "No matching texts." : "No conversations yet."}
            </p>
          )}
          {list.hasNextPage ? (
            <button
              className="st-more"
              disabled={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              More conversations
            </button>
          ) : (
            next && (
              <button
                className="st-more"
                disabled={syncOlder.isPending}
                onClick={() => syncOlder.mutate(next)}
              >
                Load older history from Quo
              </button>
            )
          )}
          {syncOlder.data?.warning && (
            <div role="status" className="st-warning">
              {syncOlder.data.warning}
            </div>
          )}
          {syncOlder.isError && (
            <div className="st-warning">{syncOlder.error.message}</div>
          )}
        </div>
      </aside>
      {first?.configured && phone && !composing ? (
        <Thread
          intake={params.get("origin")==="lead-intake"}
          key={userId + phone + (params.get("origin") ?? "")}
          userId={userId}
          phone={phone}
          name={
            unique.find((c) => c.phone === phone)?.name ||
            params.get("name") ||
            ""
          }
          lead={params.get("lead")}
          line={first.line}
          onBack={() => navigate("/crm/texts")}
        />
      ) : (
        <div className="st-welcome">
          <button
            className="st-back st-icon"
            aria-label="Back to texts"
            onClick={() => navigate("/crm/texts")}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="st-empty">
            <div className="st-mark">
              {composing ? <PenLine /> : <MessageSquare />}
            </div>
            <h2>
              {composing
                ? "New text"
                : rawPhone && !phone
                  ? "Invalid phone number"
                  : first?.configured === false
                    ? "Quo is disconnected"
                    : "Text conversations"}
            </h2>
            {composing && first?.configured ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (normalizePhone(recipient))
                    open(normalizePhone(recipient));
                }}
              >
                <label>
                  Phone number
                  <input
                    type="tel"
                    autoFocus
                    aria-label="Phone number"
                    placeholder="+1 (555) 123-4567"
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className="st-primary"
                  disabled={!normalizePhone(recipient)}
                >
                  Open conversation
                </button>
              </form>
            ) : (
              <p>
                {rawPhone && !phone
                  ? "Choose a contact with a valid phone number."
                  : first?.configured === false
                    ? "An administrator can connect the business line with the Quo API key and phone number ID."
                    : "Select a conversation or start a new text."}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
