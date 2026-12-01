import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Globe2,
  Inbox,
  Linkedin,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  Settings2,
  Sunrise,
  Users,
  X,
} from "lucide-react";
import {
  sources,
  type Source,
  type InboxLead,
  type InboxEvent,
  type Conversation,
} from "@shared/lead-inbox";
import "./lead-inbox.css";

const icons = {
  "Cold email": Send,
  Email: Mail,
  "Phone call": Phone,
  Text: MessageSquare,
  Website: Globe2,
  LinkedIn: Linkedin,
  Referral: Users,
  Other: BriefcaseBusiness,
};
const base = "/api/crm/inbox";
type Feed = {
  leads: InboxLead[];
  more: boolean;
  status: {
    lastSync: string | null;
    warning: string | null;
    backfilling: boolean;
  };
};
async function api<T>(url: string, data?: unknown): Promise<T> {
  const r = await fetch(url, {
    credentials: "same-origin",
    method: data ? "POST" : "GET",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  if (r.status === 401) {
    window.location.assign("/login");
    throw new Error("Sign in to view the inbox.");
  }
  const json = await r.json();
  if (!r.ok) throw new Error(json.message || "The request failed.");
  return json;
}
function stamp(value: string, full = false) {
  const d = new Date(value);
  return full
    ? d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : d.toLocaleDateString() === new Date().toLocaleDateString()
      ? d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })
      : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function Badge({ source }: { source: Source }) {
  const Icon = icons[source];
  return (
    <span className="li-badge">
      <Icon size={13} />
      {source}
    </span>
  );
}
function ContactForm({
  close,
  done,
}: {
  close: () => void;
  done: (key: string) => void;
}) {
  const [error, setError] = useState("");
  const add = useMutation({
    mutationFn: (values: Record<string, FormDataEntryValue>) =>
      api<{ key: string }>(base + "/lead", values),
    onSuccess: (r) => done(r.key),
    onError: (e) => setError(e.message),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    add.mutate(Object.fromEntries(new FormData(e.currentTarget)));
  }
  return (
    <dialog
      open
      className="li-modal"
      aria-labelledby="add-title"
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <form onSubmit={submit}>
        <header>
          <h2 id="add-title">Add a lead</h2>
          <button type="button" aria-label="Close" onClick={close}>
            <X size={18} />
          </button>
        </header>
        <label>
          Name
          <input name="name" autoFocus required maxLength={180} />
        </label>
        <label>
          Source
          <select name="source" defaultValue="LinkedIn">
            {sources.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Email
          <input name="email" type="email" />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" />
        </label>
        <label>
          Inquiry
          <textarea name="note" rows={3} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="li-primary" disabled={add.isPending}>
          Add lead
        </button>
      </form>
    </dialog>
  );
}
const canReply = (e: InboxEvent) =>
  e.id.startsWith("inst:") ||
  e.id.startsWith("mail:") ||
  (e.id.startsWith("activity:") && e.source === "Email");
function Reader({
  conv,
  goBack,
  changed,
  onLink,
}: {
  conv: Conversation;
  goBack: () => void;
  changed: () => void;
  onLink: (id: string) => void;
}) {
  const { lead, events } = conv;
  const history = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (history.current)
      history.current.scrollTop = history.current.scrollHeight;
  }, [lead.key, events.length]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [body, setBody] = useState("");
  const [subject, setSubject] = useState("Your New Dawn Franchising inquiry");
  const [id, setId] = useState(() => crypto.randomUUID());
  const [notice, setNotice] = useState("");
  const [addr, setAddr] = useState("");
  const lastEmail = [...events].reverse().find(canReply);
  const parent = events.find((e) => e.id === chosen) || lastEmail;
  // Pin the reply target when writing begins, even if a background refresh brings in another thread.
  const startDraft = (value: string) => {
    if (!body && parent) setChosen(parent.id);
    setBody(value);
    setNotice("");
  };
  const send = useMutation({
    mutationFn: () =>
      api(base + "/send", {
        key: lead.key,
        parent: parent?.id || null,
        subject: parent?.subject || subject,
        text: body,
        requestId: id,
      }),
    onSuccess: () => {
      setBody("");
      setId(crypto.randomUUID());
      setNotice("Email sent.");
      changed();
    },
  });
  const link = useMutation({
    mutationFn: () =>
      api<{ key: string }>(base + "/address", { key: lead.key, email: addr }),
    onSuccess: (r) => onLink(r.key),
  });
  function target(e: InboxEvent) {
    setChosen(e.id);
    setNotice("");
    document.getElementById("inbox-reply")?.focus();
  }
  return (
    <>
      <header className="li-reader-head">
        <button className="li-back" onClick={goBack} aria-label="Back to leads">
          <ArrowLeft />
        </button>
        <div>
          <h2>{lead.name || lead.email || lead.phone || "Website visitor"}</h2>
          <div className="li-meta">
            {[lead.email, lead.phone].filter(Boolean).join(" · ")}
          </div>
        </div>
        <Badge source={lead.source} />
      </header>
      {conv.warning && (
        <div className="li-alert" role="status">
          {conv.warning}
        </div>
      )}
      <div className="li-history" ref={history} key={lead.key}>
        {events.map((m, i) => {
          const Icon = icons[m.source];
          return (
            <article key={m.id} className="li-message">
              <div className="li-message-head">
                <span className={m.outgoing ? "li-avatar li-out" : "li-avatar"}>
                  {m.outgoing ? <Send size={15} /> : <Icon size={15} />}
                </span>
                <div>
                  <strong>
                    {m.outgoing
                      ? m.sender || "New Dawn"
                      : m.name || m.email || m.phone || "Website visitor"}
                  </strong>
                  <div className="li-meta">
                    {[
                      m.outgoing ? "Sent" : m.source,
                      m.campaign ? conv.campaigns[m.campaign] : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                </div>
                <time>{stamp(m.at, true)}</time>
              </div>
              <details open={i === events.length - 1 || events.length < 5}>
                <summary>{m.subject || m.source}</summary>
                <div className="li-body">{m.body || "No message text."}</div>
              </details>
              {canReply(m) && lead.email && !conv.blocked && (
                <button
                  className="li-reply-link"
                  disabled={send.isPending}
                  onClick={() => target(m)}
                >
                  <Reply size={14} /> Reply to this email
                </button>
              )}
            </article>
          );
        })}
      </div>
      <div className="li-compose">
        {conv.blocked ? (
          <p>This lead is on the do-not-contact list.</p>
        ) : !lead.email ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              link.mutate();
            }}
          >
            <label>
              Add an email to contact this lead
              <input
                type="email"
                required
                value={addr}
                onChange={(e) => setAddr(e.target.value)}
              />
            </label>
            <button className="li-primary" disabled={link.isPending}>
              Save email
            </button>
            {link.error && <p role="alert">{link.error.message}</p>}
          </form>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!send.isPending) send.mutate();
            }}
          >
            <div className="li-composetitle">
              <Reply size={17} />
              <b>{parent ? "Reply" : "New email"}</b>
              <span>to {lead.email}</span>
            </div>
            <div className="li-meta">
              From{" "}
              {parent?.id.startsWith("inst:") ? parent.sender : conv.sender}
            </div>
            {parent ? (
              <div className="li-re">{parent.subject}</div>
            ) : (
              <label>
                Subject
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </label>
            )}
            <textarea
              id="inbox-reply"
              aria-label="Email message"
              placeholder="Write your email…"
              value={body}
              disabled={send.isPending}
              onChange={(e) => startDraft(e.target.value)}
              required
              maxLength={50000}
            />
            <div className="li-sendrow">
              <span role="status">{send.error?.message || notice}</span>
              <button
                className="li-primary"
                disabled={send.isPending || !body.trim()}
              >
                <Send size={15} />
                {send.isPending ? "Sending…" : "Send email"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

export default function LeadInbox() {
  const qc = useQueryClient();
  const [source, setSource] = useState<Source | "">(() =>
    new URLSearchParams(location.search).get("source") === "website"
      ? "Website"
      : "",
  );
  const [connecting, setConnecting] = useState(false);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState("");
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);
  const feed = useInfiniteQuery({
    queryKey: ["lead-inbox", source, q],
    initialPageParam: null as { at: string; key: string } | null,
    queryFn: ({ pageParam }) =>
      api<Feed>(base + "?" + new URLSearchParams({ source, q, ...pageParam })),
    refetchInterval: 30000,
    getNextPageParam: (page) => {
      const last = page.leads.at(-1);
      return page.more && last
        ? { at: new Date(last.at).toISOString(), key: last.key }
        : undefined;
    },
  });
  const leads = Array.from(
    new Map(
      feed.data?.pages.flatMap((p) => p.leads).map((l) => [l.key, l]),
    ).values(),
  );
  const conv = useQuery({
    queryKey: ["lead-conversation", selected],
    enabled: !!selected,
    queryFn: () =>
      api<Conversation>(
        base + "/conversation?" + new URLSearchParams({ key: selected }),
      ),
    refetchInterval: 45000,
    retry: false,
  });
  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ["lead-inbox"] });
    void qc.invalidateQueries({ queryKey: ["lead-conversation"] });
  };
  const connect = useMutation({
    mutationFn: (key: string) => api(base + "/connection", { key }),
    onSuccess: () => {
      setConnecting(false);
      refresh();
    },
  });
  const sync = useMutation({
    mutationFn: () => api(base + "/refresh", {}),
    onSuccess: refresh,
  });
  const status = feed.data?.pages[0]?.status;
  function open(key: string) {
    setSelected(key);
    setAdding(false);
    refresh();
  }
  function filter(s: Source | "") {
    setSource(s);
    setSelected("");
  }
  return (
    <main className={"li-app " + (selected ? "li-selected" : "")}>
      <aside className="li-side">
        <div className="li-brand">
          <span>
            <Sunrise size={21} />
          </span>
          <div>
            New Dawn<small>Franchising</small>
          </div>
        </div>
        <button className="li-add" onClick={() => setAdding(true)}>
          <Plus size={16} />
          Add lead
        </button>
        <nav aria-label="Lead sources">
          <button
            className={!source ? "active" : ""}
            onClick={() => filter("")}
          >
            <Inbox />
            All leads
          </button>
          <h3>Sources</h3>
          {sources.map((s) => {
            const Icon = icons[s];
            return (
              <button
                className={source === s ? "active" : ""}
                onClick={() => filter(s)}
                key={s}
              >
                <Icon />
                {s}
              </button>
            );
          })}
        </nav>
        <a href="/crm/tools?tab=clients">
          <Settings2 size={16} />
          CRM tools
        </a>
      </aside>
      <section className="li-list">
        <header>
          <div className="li-kicker">New Dawn Franchising</div>
          <div className="li-heading">
            <h1>{source || "Lead inbox"}</h1>
            <button
              aria-label="Refresh inbox"
              title="Refresh inbox"
              disabled={sync.isPending}
              onClick={() => sync.mutate()}
            >
              <RefreshCw size={17} />
            </button>
          </div>
          <div className="li-search">
            <Search size={16} />
            <input
              aria-label="Search leads"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads"
            />
          </div>
          <div className="li-mobile-tools">
            <select
              aria-label="Filter source"
              value={source}
              onChange={(e) => filter(e.target.value as Source | "")}
            >
              <option value="">All sources</option>
              {sources.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button onClick={() => setAdding(true)}>
              <Plus size={15} />
              Add lead
            </button>
          </div>
        </header>
        {status?.warning && (
          <div className="li-alert" role="status">
            {status.warning}{" "}
            <button
              className="li-reply-link"
              onClick={() => setConnecting(true)}
            >
              Connect Instantly
            </button>
          </div>
        )}
        <div className="li-rows">
          {feed.isPending ? (
            <p className="li-pad">Loading leads…</p>
          ) : feed.error ? (
            <p role="alert" className="li-pad">
              {feed.error.message}
            </p>
          ) : leads.length === 0 ? (
            <p className="li-pad">
              {q
                ? "No leads match your search."
                : "No incoming leads for this source yet."}
            </p>
          ) : (
            leads.map((l) => (
              <button
                key={l.key}
                className={"li-row " + (selected === l.key ? "chosen" : "")}
                onClick={() => setSelected(l.key)}
              >
                <span className="li-rowtop">
                  <b>{l.name || l.email || l.phone || "Website visitor"}</b>
                  <time>{stamp(l.at)}</time>
                </span>
                <span className="li-subject">{l.subject}</span>
                <span className="li-preview">
                  {l.outgoing ? "You · " : ""}
                  {l.preview}
                </span>
                <Badge source={l.source} />
              </button>
            ))
          )}
          {feed.hasNextPage && (
            <button
              className="li-more"
              disabled={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
            >
              Load more <ChevronDown size={15} />
            </button>
          )}
        </div>
        <footer>
          {status?.lastSync ? (
            <>
              <Check size={13} />
              Instantly synced {stamp(status.lastSync)}
              {status.backfilling ? " · Loading history" : ""}
            </>
          ) : status?.warning ? (
            "Instantly needs attention"
          ) : (
            "Checking Instantly…"
          )}
        </footer>
      </section>
      <section className="li-reader" aria-label="Conversation">
        {!selected ? (
          <div className="li-empty">
            <span>
              <Mail size={29} />
            </span>
            <h2>Select a conversation</h2>
            <p>Open a lead to see its source, read the thread, and reply.</p>
          </div>
        ) : conv.data ? (
          <Reader
            key={selected}
            conv={conv.data}
            changed={refresh}
            onLink={open}
            goBack={() => setSelected("")}
          />
        ) : (
          <div className="li-pad">
            <button onClick={() => setSelected("")}>Back to leads</button>
            <p>{conv.error?.message || "Loading conversation…"}</p>
          </div>
        )}
      </section>
      {connecting && (
        <div className="li-overlay">
          <dialog open className="li-modal" aria-labelledby="connect-title">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                connect.mutate(
                  String(new FormData(e.currentTarget).get("key")),
                );
              }}
            >
              <header>
                <h2 id="connect-title">Connect Instantly</h2>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setConnecting(false)}
                >
                  <X size={18} />
                </button>
              </header>
              <p>
                Use a v2 key from New Dawn Franchising with workspace and
                campaign read access and permission to read and reply to emails.
              </p>
              <label>
                Instantly API key
                <input
                  autoFocus
                  type="password"
                  name="key"
                  autoComplete="off"
                  required
                />
              </label>
              {connect.error && <p role="alert">{connect.error.message}</p>}
              <button className="li-primary" disabled={connect.isPending}>
                {connect.isPending ? "Verifying…" : "Connect workspace"}
              </button>
            </form>
          </dialog>
        </div>
      )}
      {adding && (
        <div className="li-overlay">
          <ContactForm close={() => setAdding(false)} done={open} />
        </div>
      )}
    </main>
  );
}
