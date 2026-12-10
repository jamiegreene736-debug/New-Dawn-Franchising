import { Link, useSearch } from "wouter";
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
  Clock3,
  CheckCheck,
  MessagesSquare,
  Undo2,
  Linkedin,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Reply,
  Search,
  Send,
  SlidersHorizontal,
  SquarePen,
  Keyboard,
  PanelRightOpen,
  Users,
  X,
} from "lucide-react";
import {
  sources,
  contactRoles,
  type DirectoryContact,
  type DirectoryPage,
  type ContactRole,
  leadStatuses,
  statusLabels,
  leadTypes,
  leadTypeLabels,
  type LeadType,
  type LeadStatus,
  type LeadSort,
  type InboxFolder as Folder,
  type InboxFolderCounts,
  type InboxListLead,
  type LeadCard,
  type SentPage,
  type Source,
  type InboxLead,
  type InboxEvent,
  type Conversation,
} from "@shared/lead-inbox";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { leadEmailTemplates, templateBody } from "./lead-email-templates";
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
type TriageChange = {
  key: string;
  folder: Folder;
  snoozedUntil?: string;
  latestInboundId?: string;
};
type Feed = {
  leads: InboxListLead[];
  counts: InboxFolderCounts;
  more: boolean;
  next: { at: string; key: string; name: string } | null;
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
    window.location.assign("/login?portal=staff");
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
function StatusBadge({ lead }: { lead: InboxLead }) {
  const { status, name } = lead;
  let label = statusLabels[status];
  if (status === "waiting" && name && !name.includes("@")) {
    // Display names can also arrive in "Last, First" order from the mailbox.
    const givenName = (name.split(",")[1] || name).trim().split(/\s+/)[0];
    if (/^[\p{L}][\p{L}\p{M}’'-]*$/u.test(givenName)) {
      label = `Awaiting ${givenName}’s reply`;
    }
  }
  return (
    <span className="li-status" data-status={status}>
      {label}
    </span>
  );
}
function ContactCard({
  lead,
  close,
  compose,
}: {
  lead: InboxLead | DirectoryContact;
  close: () => void;
  compose: () => void;
}) {
  const composing = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [id, setId] = useState(() => crypto.randomUUID());
  const queryKey = ["lead-card", lead.key];
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  const card = useQuery({
    queryKey,
    queryFn: () =>
      api<LeadCard>(base + "/card?" + new URLSearchParams({ key: lead.key })),
    staleTime: 0,
  });
  const save = useMutation({
    mutationFn: () =>
      api(base + "/notes", { key: lead.key, id, body: note.trim() }),
    onSuccess: () => {
      setNote("");
      setId(crypto.randomUUID());
      void qc.invalidateQueries({ queryKey });
    },
  });
  const tag = useMutation({
    mutationFn: (leadType: LeadType) =>
      api<{ leadType: LeadType }>(base + "/lead-type", {
        key: lead.key,
        leadType,
      }),
    onSuccess: ({ leadType }) => {
      qc.setQueryData<LeadCard>(
        queryKey,
        (old) => old && { ...old, lead: { ...old.lead, leadType } },
      );
      void qc.invalidateQueries({ queryKey: ["lead-inbox"] });
      void qc.invalidateQueries({ queryKey: ["lead-conversation", lead.key] });
    },
  });
  const setRole = useMutation({
    mutationFn: (role: ContactRole) =>
      api<{ role: ContactRole }>(base + "/contact-role", {
        key: lead.key,
        role,
      }),
    onSuccess: ({ role }) => {
      qc.setQueryData<LeadCard>(queryKey, (old) => old && { ...old, role });
      void qc.invalidateQueries({ queryKey: ["contact-directory"] });
    },
  });
  const c = card.data;
  const person = c?.lead || lead;
  const rawName = person.name?.trim();
  const name =
    rawName && rawName !== person.email && rawName !== person.phone
      ? rawName
      : "NA";
  const info = (key: "company" | "address") =>
    [...new Set(c?.details.map((d) => d[key]?.trim()).filter(Boolean))].join(
      " · ",
    );
  const core = [
    ["Company", info("company") || ("company" in lead && lead.company) || "NA"],
    ["Email", person.email?.trim() || "NA"],
    [
      "Telephone",
      person.phone?.trim() ||
        c?.details.find((d) => d.phone?.trim())?.phone ||
        "NA",
    ],
    ["Address", info("address") || "NA"],
  ];
  const fields: [string, string | undefined][] = [
    ["Source", "origins" in lead ? lead.origins.join(" · ") : lead.source],
    ["Campaign", c?.campaigns.join(", ")],
    ["First seen", c ? stamp(c.firstSeen, true) : undefined],
    ["Latest activity", "at" in person ? stamp(person.at, true) : undefined],
  ];
  for (const [label, k] of [
    ["Job title", "role"],
    ["Country", "country"],
    ["LinkedIn", "linkedin"],
    ["Investment", "investment"],
    ["Timeline", "timeline"],
  ] as const) {
    const values = [
      ...new Set(c?.details.map((p) => p[k]).filter(Boolean)),
    ].join(" · ");
    if (values) fields.push([label, values]);
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="li-card"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          if (!composing.current) opener?.focus();
        }}
      >
        <DialogDescription className="sr-only">Contact card</DialogDescription>
        <DialogTitle ref={heading} tabIndex={-1}>
          {name}
        </DialogTitle>
        <dl className="li-contact-core">
          {core.map(([key, value]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <h3>Notes</h3>
        {card.isLoading ? (
          <p>Loading contact details…</p>
        ) : card.error ? (
          <p role="alert">{card.error.message}</p>
        ) : !c?.notes.length ? (
          <p>NA</p>
        ) : (
          <ol>
            {c.notes.map((n) => (
              <li key={n.id}>
                <small>
                  {n.origin} · {stamp(n.at, true)}
                </small>
                <p>{n.body}</p>
              </li>
            ))}
          </ol>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (note.trim() && !save.isPending) save.mutate();
          }}
        >
          <label htmlFor="li-note">Add a team note</label>
          <textarea
            id="li-note"
            rows={3}
            disabled={save.isPending}
            value={note}
            maxLength={8000}
            onChange={(e) => setNote(e.target.value)}
            required
          />
          <div>
            <span role="status">
              {save.error?.message ||
                (save.isSuccess && !note ? "Note saved." : "")}
            </span>
            <button
              className="li-primary"
              disabled={!note.trim() || save.isPending}
            >
              {save.isPending ? "Saving…" : "Save note"}
            </button>
          </div>
        </form>
        {!("origins" in lead) && (
          <a
            className="li-directory-link"
            href={
              "/crm?" +
              new URLSearchParams({
                view: "contacts",
                q: person.email || person.phone || person.name,
              })
            }
          >
            View in Contacts
          </a>
        )}
        {"status" in person && <StatusBadge lead={person} />}
        {person.email &&
          "status" in person &&
          !["dnc", "opt_out"].includes(person.status) && (
            <button
              className="li-primary"
              onClick={() => {
                composing.current = true;
                compose();
              }}
            >
              <Mail size={15} /> Email lead
            </button>
          )}
        <label className="li-card-type">
          Lead type
          <select
            disabled={!c || tag.isPending}
            value={
              tag.isPending ? tag.variables : c?.lead.leadType || "unassigned"
            }
            onChange={(e) => tag.mutate(e.target.value as LeadType)}
          >
            {leadTypes.map((t) => (
              <option key={t} value={t}>
                {leadTypeLabels[t]}
              </option>
            ))}
          </select>
        </label>
        <span className="li-type-feedback" role="status">
          {tag.error?.message ||
            (tag.isPending
              ? "Saving…"
              : tag.isSuccess
                ? "Lead type saved."
                : "")}
        </span>
        <label className="li-card-type">
          Role
          <select
            disabled={!c || setRole.isPending}
            value={
              setRole.isPending ? setRole.variables : c?.role || "Unclassified"
            }
            onChange={(e) => setRole.mutate(e.target.value as ContactRole)}
          >
            {contactRoles.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        </label>
        {setRole.error && <p role="alert">{setRole.error.message}</p>}
        <dl>
          {fields
            .filter(([, v]) => v)
            .map(([label, v]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{v}</dd>
              </div>
            ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
function ContactForm({
  kind = "lead",
  close,
  source,
  leadType,
  done,
}: {
  close: () => void;
  source: Source | "";
  leadType: LeadType | "";
  kind?: "contact" | "lead";
  done: (key: string) => void;
}) {
  const qc = useQueryClient();
  const [requestId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState("");
  const add = useMutation({
    mutationFn: (values: Record<string, FormDataEntryValue>) =>
      api<{ key: string }>(base + "/lead", { ...values, requestId }),
    onSuccess: ({ key }) => {
      for (const queryKey of [
        ["contact-directory"],
        ["lead-inbox"],
        ["lead-card", key],
        ["lead-conversation", key],
      ]) {
        void qc.invalidateQueries({ queryKey });
      }
      done(key);
    },
    onError: (e) => setError(e.message),
  });
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (add.isPending) return;
    const values = Object.fromEntries(new FormData(e.currentTarget));
    if (!String(values.email).trim() && !String(values.phone).trim()) {
      setError("Enter an email or phone number so you can reach this person.");
      e.currentTarget
        .querySelector<HTMLInputElement>('[name="email"]')
        ?.focus();
      return;
    }
    setError("");
    add.mutate(values);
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
          <h2 id="add-title">New {kind}</h2>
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
          <select name="source" defaultValue={source} required>
            <option value="" disabled>
              Choose a source
            </option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s === "Other" ? "Manual entry" : s}
              </option>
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
          Lead type
          <select name="leadType" defaultValue={leadType || "unassigned"}>
            {leadTypes.map((t) => (
              <option key={t} value={t}>
                {leadTypeLabels[t]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Notes (optional)
          <textarea name="note" rows={3} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="li-primary" disabled={add.isPending}>
          {add.isPending ? "Saving…" : "Save " + kind}
        </button>
      </form>
    </dialog>
  );
}
const canReply = (e: InboxEvent) =>
  e.id.startsWith("inst:") ||
  e.id.startsWith("mail:") ||
  (e.id.startsWith("activity:") && e.source === "Email");
type MailDraft = {
  chosen: string | null;
  body: string;
  subject: string;
  templateLabel: string;
  id: string;
};
const fallbackDrafts = new Map<string, MailDraft>();
function readDraft(key: string): MailDraft | undefined {
  if (fallbackDrafts.has(key)) return fallbackDrafts.get(key);
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      value &&
      typeof value.body === "string" &&
      typeof value.subject === "string" &&
      typeof value.id === "string" &&
      typeof value.templateLabel === "string" &&
      (value.chosen === null || typeof value.chosen === "string")
    )
      return value;
  } catch {
    /* Browser storage may be unavailable. */
  }
}
function writeDraft(key: string, value?: MailDraft) {
  if (value) fallbackDrafts.set(key, value);
  else fallbackDrafts.delete(key);
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {
    /* Retain the in-memory copy when tab storage is full or unavailable. */
  }
}
const defaultSubject = "Your New Dawn Franchising inquiry";
function senderName(lead: InboxLead) {
  return lead.name || lead.email || lead.phone || "Website visitor";
}
function initials(name: string) {
  const words = name
    .split("@")[0]
    .trim()
    .split(/[.\s_-]+/)
    .filter(Boolean);
  return (
    [words[0]?.[0], words.length > 1 ? words[words.length - 1][0] : ""]
      .join("")
      .toUpperCase() || "?"
  );
}
function avatarColor(name: string) {
  const shades = ["lilac", "mint", "sand", "rose", "sky", "sage"];
  return shades[
    Array.from(name).reduce(
      (total, letter) => total + letter.charCodeAt(0),
      0,
    ) % shades.length
  ];
}
function Reader({
  conv,
  changed,
  onLink,
  showCard,
  composeRequest,
  replyRequest,
  userId,
}: {
  conv: Conversation;
  changed: () => void;
  onLink: (id: string) => void;
  showCard: (lead: InboxLead) => void;
  composeRequest: number;
  replyRequest: number;
  userId: string;
}) {
  const { lead, events } = conv;
  const history = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (history.current)
      history.current.scrollTop = history.current.scrollHeight;
  }, [lead.key, events.length]);
  const draftKey = "new-dawn:mail-draft:" + JSON.stringify([userId, lead.key]);
  const [saved] = useState(() => readDraft(draftKey));
  const [expanded, setExpanded] = useState(!!saved?.body);
  const [chosen, setChosen] = useState<string | null>(saved?.chosen ?? null);
  const [body, setBody] = useState(saved?.body ?? "");
  const [subject, setSubject] = useState(saved?.subject ?? defaultSubject);
  const [templateLabel, setTemplateLabel] = useState(
    saved?.templateLabel ?? "",
  );
  const [id, setId] = useState(() => saved?.id ?? crypto.randomUUID());
  useEffect(() => {
    if (body || subject !== defaultSubject || templateLabel) {
      writeDraft(draftKey, { chosen, body, subject, templateLabel, id });
    } else {
      writeDraft(draftKey);
    }
  }, [draftKey, chosen, body, subject, templateLabel, id]);
  const [notice, setNotice] = useState("");
  const [addr, setAddr] = useState("");
  const parent = events.find((event) => event.id === chosen);
  const instantlyReply = parent?.id.startsWith("inst:");
  const senderUnavailable = !instantlyReply && conv.senderConfigured === false;
  const messageInput = useRef<HTMLTextAreaElement>(null);
  const latestReply = [...events]
    .reverse()
    .find((event) => !event.outgoing && canReply(event));
  const requested = useRef({ compose: 0, reply: 0 });
  const focusComposer = () => {
    setExpanded(true);
    requestAnimationFrame(() => messageInput.current?.focus());
  };
  useEffect(() => {
    if (
      composeRequest > requested.current.compose ||
      replyRequest > requested.current.reply
    ) {
      setChosen(
        composeRequest > requested.current.compose
          ? null
          : (latestReply?.id ?? null),
      );
      setNotice("");
      focusComposer();
    }
    requested.current = { compose: composeRequest, reply: replyRequest };
  }, [composeRequest, replyRequest, latestReply?.id]);
  const send = useMutation({
    mutationFn: () =>
      api(base + "/send", {
        key: lead.key,
        parent: parent?.id || null,
        subject: parent?.subject || subject,
        text: body,
        hasTemplateSignature: !!templateLabel,
        requestId: id,
      }),
    onSuccess: () => {
      writeDraft(draftKey);
      setBody("");
      setId(crypto.randomUUID());
      setNotice("Email sent.");
      setExpanded(false);
      setTemplateLabel("");
      setSubject(defaultSubject);
      setChosen(null);
      changed();
    },
  });
  const link = useMutation({
    mutationFn: () =>
      api<{ key: string }>(base + "/address", { key: lead.key, email: addr }),
    onSuccess: (r) => onLink(r.key),
  });
  function applyTemplate(label: string) {
    const next = leadEmailTemplates.find((t) => t.label === label);
    const previous = leadEmailTemplates.find((t) => t.label === templateLabel);
    const editedBody =
      body.trim() &&
      (!previous || body !== templateBody(previous.message, lead.name));
    const editedSubject =
      !parent && subject !== (previous?.subject ?? defaultSubject);
    if (
      (editedBody || editedSubject) &&
      !window.confirm(
        next
          ? "Replace your draft with the selected template?"
          : "Clear your draft and start a new message?",
      )
    )
      return;
    setTemplateLabel(label);
    setBody(next ? templateBody(next.message, lead.name) : "");
    if (!parent) setSubject(next?.subject ?? defaultSubject);
    setNotice("");
    messageInput.current?.focus();
  }
  function target(e: InboxEvent) {
    setChosen(e.id);
    setNotice("");
    focusComposer();
  }
  return (
    <>
      <header className="li-reader-head" data-status={lead.status}>
        <div className="li-reader-title">
          <div className="li-reader-kicker">
            <Mail size={13} /> Conversation
          </div>
          <h2>{lead.subject || senderName(lead)}</h2>
          <button className="li-person-link" onClick={() => showCard(lead)}>
            {senderName(lead)} <PanelRightOpen size={13} />
          </button>
        </div>
        <div className="li-tags">
          <StatusBadge lead={lead} />
          <Badge source={lead.source} />
        </div>
      </header>
      {conv.warning && (
        <div className="li-alert" role="status">
          {conv.warning}
        </div>
      )}
      <div className="li-history" ref={history} key={lead.key}>
        {events.map((m, i) => {
          return (
            <article key={m.id} className="li-message">
              <div className="li-message-head">
                <span
                  aria-hidden="true"
                  data-tone={avatarColor(
                    m.outgoing ? m.sender || "New Dawn" : senderName(lead),
                  )}
                  className="li-avatar"
                >
                  {initials(
                    m.outgoing ? m.sender || "New Dawn" : senderName(lead),
                  )}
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
                  <Reply size={14} />{" "}
                  {m.id.startsWith("inst:")
                    ? "Reply via Instantly"
                    : "Reply to this email"}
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
        ) : !expanded ? (
          <div className="li-reply-bar">
            <span role="status">
              {notice || (body ? "Draft saved for this session" : "")}
            </span>
            {(latestReply || parent) && (
              <button
                className="li-reply-link"
                onClick={() => {
                  setChosen(null);
                  focusComposer();
                }}
              >
                <SquarePen size={15} /> New email
              </button>
            )}
            <button
              className="li-primary"
              onClick={() =>
                latestReply && !body ? target(latestReply) : focusComposer()
              }
            >
              <Reply size={15} />{" "}
              {body ? "Resume draft" : latestReply ? "Reply" : "Compose"}{" "}
              <kbd>R</kbd>
            </button>
          </div>
        ) : (
          <form
            onKeyDown={(e) => {
              if (
                (e.metaKey || e.ctrlKey) &&
                e.key === "Enter" &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                e.currentTarget.requestSubmit();
              }
            }}
            onSubmit={(e) => {
              e.preventDefault();
              if (body.trim() && !send.isPending && !senderUnavailable)
                send.mutate();
            }}
          >
            <div className="li-composetitle">
              <Reply size={17} />
              <b>{parent ? "Reply" : "New email"}</b>
              <span>to {lead.email}</span>
              <button
                className="li-collapse"
                type="button"
                aria-label="Minimize composer"
                onClick={() => setExpanded(false)}
              >
                <ChevronDown size={16} />
              </button>
              {parent && (
                <button
                  type="button"
                  className="li-reply-link"
                  disabled={send.isPending}
                  onClick={() => {
                    setChosen(null);
                    setNotice("");
                    messageInput.current?.focus();
                  }}
                >
                  New email
                </button>
              )}
            </div>
            <div className="li-meta">
              From {parent && instantlyReply ? parent.sender : conv.sender}
            </div>
            <label className="li-template">
              Email template
              <select
                value={templateLabel}
                disabled={send.isPending}
                onChange={(e) => applyTemplate(e.target.value)}
              >
                <option value="">Write your own</option>
                {leadEmailTemplates.map((t) => (
                  <option key={t.label}>{t.label}</option>
                ))}
              </select>
            </label>
            {senderUnavailable && (
              <p role="status">
                Connect the franchising mailbox before sending.
              </p>
            )}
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
              ref={messageInput}
              id="inbox-reply"
              aria-label="Email message"
              placeholder="Write your email…"
              value={body}
              disabled={send.isPending}
              onChange={(e) => {
                setBody(e.target.value);
                setNotice("");
              }}
              required
              maxLength={50000}
            />
            <div className="li-sendrow">
              <span role="status">{send.error?.message || notice}</span>
              <button
                className="li-primary"
                disabled={send.isPending || senderUnavailable || !body.trim()}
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

function SnoozeDialog({
  close,
  snooze,
}: {
  close: () => void;
  snooze: (until: Date) => void;
}) {
  const [custom, setCustom] = useState("");
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  const nextWeek = new Date(now);
  nextWeek.setDate(nextWeek.getDate() + ((8 - nextWeek.getDay()) % 7 || 7));
  nextWeek.setHours(9, 0, 0, 0);
  const choices: Array<[string, Date]> = [
    ["In two hours", new Date(now.getTime() + 2 * 60 * 60 * 1000)],
    ["Tomorrow morning", tomorrow],
    ...(nextWeek.getTime() === tomorrow.getTime()
      ? []
      : [["Next Monday", nextWeek] as [string, Date]]),
  ];
  const customTime = new Date(custom);
  const valid = customTime.getTime() > now.getTime();
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="li-snooze-dialog">
        <DialogTitle>Snooze conversation</DialogTitle>
        <DialogDescription>
          Bring this conversation back to your inbox at a time you choose.
        </DialogDescription>
        <div className="li-snooze-options">
          {choices.map(([label, date]) => (
            <button key={label} onClick={() => snooze(date)}>
              <span>{label}</span>
              <small>{stamp(date.toISOString(), true)}</small>
            </button>
          ))}
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (valid) snooze(customTime);
          }}
        >
          <label htmlFor="li-custom-time">Custom date and time</label>
          <input
            id="li-custom-time"
            type="datetime-local"
            required
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
          />
          <button className="li-primary" disabled={!valid}>
            Snooze
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function IncomingLeads({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [source, setSource] = useState<Source | "">(() =>
    new URLSearchParams(location.search).get("source") === "website"
      ? "Website"
      : "",
  );
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "">("");
  const [typeFilter, setTypeFilter] = useState<LeadType | "">("");
  const [sort, setSort] = useState<LeadSort>("newest");
  const [profile, setProfile] = useState<InboxLead | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [folder, setFolder] = useState<Folder>("inbox");
  const [snoozing, setSnoozing] = useState(false);
  const [triageNotice, setTriageNotice] = useState("");
  const params = new URLSearchParams(useSearch());
  const linkedLead = params.get("lead") || params.get("contact") || "";
  const searchInput = useRef<HTMLInputElement>(null);
  const [replyRequest, setReplyRequest] = useState(0);
  const didChoose = useRef(false);
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState(linkedLead);
  const selectedUrl = useRef(linkedLead);
  useEffect(() => {
    if (selectedUrl.current === linkedLead) return;
    selectedUrl.current = linkedLead;
    setSelected(linkedLead);
    didChoose.current = !!linkedLead;
    setComposeRequest(0);
    setReplyRequest(0);
  }, [linkedLead]);
  const [composeRequest, setComposeRequest] = useState(0);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 250);
    return () => clearTimeout(t);
  }, [search]);
  const feed = useInfiniteQuery({
    queryKey: ["lead-inbox", folder, source, q, statusFilter, typeFilter, sort],
    initialPageParam: null as { at: string; key: string; name: string } | null,
    queryFn: ({ pageParam }) =>
      api<Feed>(
        base +
          "?" +
          new URLSearchParams({
            folder,
            source,
            q,
            status: statusFilter,
            leadType: typeFilter,
            sort,
            ...pageParam,
          }),
      ),
    refetchInterval: 30000,
    getNextPageParam: (page) => page.next ?? undefined,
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
  const currentRow = leads.find((row) => row.key === selected);
  const selectedFolder = currentRow
    ? folder
    : (conv.data?.lead.folder ?? folder);
  const triage = useMutation({
    mutationFn: (change: TriageChange) => api(base + "/triage", change),
    onSuccess: (_, change) => {
      setTriageNotice(
        change.folder === "done"
          ? "Marked done."
          : change.folder === "inbox"
            ? "Moved to inbox."
            : "Conversation snoozed.",
      );
      if (selected === change.key) {
        const index = leads.findIndex((lead) => lead.key === change.key);
        const next = index < 0 ? null : (leads[index + 1] ?? leads[index - 1]);
        choose(next?.key ?? "");
      }
      refresh();
    },
    onError: (err) => {
      setTriageNotice(err.message);
      refresh();
    },
  });
  function move(destination: Folder, until?: Date) {
    if (
      !selected ||
      !conv.data ||
      conv.data.lead.latestInboundId === null ||
      triage.isPending
    )
      return;
    setSnoozing(false);
    setTriageNotice("");
    triage.mutate({
      key: selected,
      folder: destination,
      latestInboundId:
        currentRow?.latestInboundId ??
        conv.data.lead.latestInboundId ??
        undefined,
      snoozedUntil: until?.toISOString(),
    });
  }
  const status = feed.data?.pages[0]?.status;
  function open(key: string) {
    choose(key);
    setAdding(false);
    refresh();
  }
  function filter(s: Source | "") {
    setSource(s);
    choose("");
  }
  const firstKey = leads[0]?.key;
  useEffect(() => {
    if (
      !didChoose.current &&
      firstKey &&
      !selected &&
      window.matchMedia("(min-width: 960px)").matches
    ) {
      choose(firstKey, false);
    }
  }, [firstKey, selected]);
  function choose(key: string, updateUrl = true) {
    didChoose.current = true;
    setSnoozing(false);
    setComposeRequest(0);
    setReplyRequest(0);
    setSelected(key);
    if (!updateUrl) return;
    selectedUrl.current = key;
    const url = new URL(window.location.href);
    url.searchParams.delete("contact");
    if (key) url.searchParams.set("lead", key);
    else url.searchParams.delete("lead");
    history.replaceState(history.state, "", url);
  }
  function navigate(delta: number) {
    if (!leads.length) return;
    const at = leads.findIndex((lead) => lead.key === selected);
    const next =
      leads[Math.max(0, Math.min(leads.length - 1, at < 0 ? 0 : at + delta))];
    choose(next.key);
    requestAnimationFrame(() =>
      document
        .querySelector(".li-row.chosen")
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey ||
        document.querySelector('[role="dialog"], dialog[open]') ||
        (event.target instanceof Element &&
          event.target.closest(
            'input, textarea, select, [contenteditable="true"]',
          ))
      )
        return;
      switch (event.key) {
        case "j":
          navigate(1);
          break;
        case "k":
          navigate(-1);
          break;
        case "/":
          searchInput.current?.focus();
          break;
        case "e":
          if (
            !selected ||
            !conv.data ||
            conv.data.lead.latestInboundId === null ||
            triage.isPending ||
            event.repeat
          )
            return;
          move(selectedFolder === "inbox" ? "done" : "inbox");
          break;
        case "z":
          if (
            !selected ||
            !conv.data ||
            conv.data.lead.latestInboundId === null ||
            triage.isPending
          )
            return;
          setSnoozing(true);
          break;
        case "r":
          if (!selected || !conv.data?.lead.email || conv.data.blocked) return;
          setReplyRequest(performance.now());
          break;
        case "?":
          setShortcutsOpen(true);
          break;
        case "Escape":
          choose("");
          break;
        default:
          return;
      }
      event.preventDefault();
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });
  const activeFilterCount =
    Number(!!source) +
    Number(!!statusFilter) +
    Number(!!typeFilter) +
    Number(sort !== "newest");
  return (
    <main className={"li-app " + (selected ? "li-selected" : "")}>
      <section className="li-list" aria-label="Lead inbox">
        <header>
          <div className="li-heading">
            <h1>Inbox</h1>
            <button
              className="li-primary li-new-lead"
              onClick={() => setAdding(true)}
            >
              <Plus size={15} /> New lead
            </button>
            <button
              aria-label="Refresh inbox"
              title="Refresh inbox"
              disabled={sync.isPending}
              onClick={() => sync.mutate()}
            >
              <RefreshCw size={15} />
            </button>
          </div>
          <div className="li-search-line">
            <div className="li-search">
              <Search size={15} />
              <input
                ref={searchInput}
                aria-label="Search leads"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations"
              />
              <kbd>/</kbd>
            </div>
            <button
              className={
                "li-filter-trigger" + (activeFilterCount ? " active" : "")
              }
              aria-label="Filter conversations"
              aria-expanded={filtersOpen}
              aria-controls="li-filter-panel"
              title="Filter conversations"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={16} />
              {activeFilterCount > 0 && activeFilterCount}
            </button>
          </div>
          {filtersOpen && (
            <div id="li-filter-panel" className="li-filters">
              <label>
                Source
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
              </label>
              <label>
                Status
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as LeadStatus | "");
                    choose("");
                  }}
                >
                  <option value="">All statuses</option>
                  {leadStatuses.map((v) => (
                    <option key={v} value={v}>
                      {statusLabels[v]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sort by
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as LeadSort)}
                >
                  <option value="newest">Newest activity</option>
                  <option value="oldest">Oldest activity</option>
                  <option value="name">Name A–Z</option>
                </select>
              </label>
              <label className="li-type-filter">
                Lead type
                <select
                  value={typeFilter}
                  onChange={(e) => {
                    setTypeFilter(e.target.value as LeadType | "");
                    choose("");
                  }}
                >
                  <option value="">All lead types</option>
                  {leadTypes.map((t) => (
                    <option key={t} value={t}>
                      {leadTypeLabels[t]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="li-splits" aria-label="Inbox views">
            {(
              [
                ["inbox", "Inbox"],
                ["snoozed", "Snoozed"],
                ["done", "Done"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={folder === value}
                onClick={() => {
                  if (folder === value) return;
                  choose("");
                  didChoose.current = false;
                  setFolder(value);
                  setTriageNotice("");
                }}
              >
                {label}
                {feed.data?.pages[0]?.counts && (
                  <small>
                    {feed.data.pages[0].counts[value].toLocaleString()}
                  </small>
                )}
              </button>
            ))}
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
          {sync.error && (
            <div className="li-alert" role="alert">
              {sync.error.message}
            </div>
          )}
          {feed.isPending ? (
            <p className="li-pad">Loading leads…</p>
          ) : feed.error ? (
            <p role="alert" className="li-pad">
              {feed.error.message}
            </p>
          ) : leads.length === 0 ? (
            <p className="li-pad">
              {q || statusFilter || typeFilter
                ? "No leads match these filters."
                : folder === "done"
                  ? "No completed conversations."
                  : folder === "snoozed"
                    ? "No snoozed conversations."
                    : "Your inbox is clear."}
            </p>
          ) : (
            leads.map((l) => (
              <div
                key={l.key}
                data-status={l.status}
                className={"li-row " + (selected === l.key ? "chosen" : "")}
              >
                <span
                  className="li-list-avatar"
                  aria-hidden="true"
                  data-tone={avatarColor(senderName(l))}
                >
                  {initials(senderName(l))}
                </span>
                <span className="li-rowtop">
                  <button
                    className="li-name"
                    aria-label={
                      "Open contact card for " +
                      (l.name || l.email || l.phone || "Website visitor")
                    }
                    onClick={() => setProfile(l)}
                  >
                    {l.name || l.email || l.phone || "Website visitor"}
                  </button>
                  <time dateTime={l.at} title={stamp(l.at, true)}>
                    {stamp(l.at)}
                  </time>
                </span>
                <button
                  className="li-open-thread"
                  aria-label={
                    "Open conversation with " +
                    (l.name || l.email || l.phone || "Website visitor")
                  }
                  aria-current={selected === l.key ? "true" : undefined}
                  onClick={() => choose(l.key)}
                >
                  <span className="li-subject">
                    {l.subject || "Conversation"}
                  </span>
                </button>
                <span className="li-preview">
                  {l.outgoing ? "You · " : ""}
                  {l.preview}
                </span>
                <span className="li-tags">
                  <StatusBadge lead={l} />
                  <Badge source={l.source} />
                  {folder === "snoozed" && l.snoozedUntil && (
                    <span className="li-badge">
                      <Clock3 size={12} />
                      {stamp(l.snoozedUntil, true)}
                    </span>
                  )}
                  {l.leadType && l.leadType !== "unassigned" && (
                    <span className="li-badge">
                      {leadTypeLabels[l.leadType]}
                    </span>
                  )}
                </span>
              </div>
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
          <button
            className="li-key-button"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
            onClick={() => setShortcutsOpen(true)}
          >
            <Keyboard size={16} />
          </button>
        </footer>
      </section>
      <section className="li-reader" aria-label="Conversation">
        {selected && conv.data && (
          <div className="li-reader-actions">
            <button
              className="li-back"
              onClick={() => choose("")}
              aria-label="Back to leads"
            >
              <ArrowLeft size={16} />
            </button>
            {conv.data.lead.latestInboundId !== null && (
              <>
                <button
                  onClick={() =>
                    move(selectedFolder === "inbox" ? "done" : "inbox")
                  }
                  disabled={triage.isPending}
                  title={
                    selectedFolder === "inbox"
                      ? "Mark done (E)"
                      : "Move to inbox (E)"
                  }
                >
                  {selectedFolder === "inbox" ? (
                    <CheckCheck size={16} />
                  ) : (
                    <Undo2 size={16} />
                  )}
                  {selectedFolder === "inbox" ? "Done" : "Move to inbox"}
                </button>
                <button
                  title="Snooze (Z)"
                  disabled={triage.isPending}
                  onClick={() => setSnoozing(true)}
                >
                  <Clock3 size={15} /> Snooze
                </button>
              </>
            )}
            <Link
              className="li-discuss"
              href={
                "/crm/team?" +
                new URLSearchParams({
                  lead: selected,
                  name: senderName(conv.data.lead),
                })
              }
            >
              <MessagesSquare size={16} /> Discuss with team
            </Link>
          </div>
        )}
        {!selected ? (
          <div className="li-empty">
            <span>
              <Mail size={29} />
            </span>
            <h2>Select a conversation</h2>
            <p>Pick a lead to read the thread and reply.</p>
            <div className="li-empty-keys">
              <kbd>J</kbd>
              <kbd>K</kbd> Navigate conversations
            </div>
          </div>
        ) : conv.data ? (
          <Reader
            key={selected}
            conv={conv.data}
            composeRequest={composeRequest}
            replyRequest={replyRequest}
            userId={userId}
            changed={refresh}
            onLink={open}
            showCard={setProfile}
          />
        ) : (
          <div className="li-pad">
            <button onClick={() => setSelected("")}>Back to leads</button>
            <p>{conv.error?.message || "Loading conversation…"}</p>
          </div>
        )}
      </section>
      {triageNotice && (
        <div className="li-feedback">
          <span role="status">{triageNotice}</span>
          <button
            aria-label="Dismiss status"
            onClick={() => setTriageNotice("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {snoozing && (
        <SnoozeDialog
          close={() => setSnoozing(false)}
          snooze={(date) => move("snoozed", date)}
        />
      )}
      {shortcutsOpen && (
        <Dialog open onOpenChange={setShortcutsOpen}>
          <DialogContent className="li-shortcuts">
            <DialogTitle>Inbox shortcuts</DialogTitle>
            <DialogDescription className="sr-only">
              Keyboard commands for the lead inbox
            </DialogDescription>
            <dl>
              {[
                ["Next conversation", "J"],
                ["Previous conversation", "K"],
                ["Search conversations", "/"],
                ["Reply", "R"],
                ["Mark done or move to inbox", "E"],
                ["Snooze", "Z"],
                ["Back to inbox list", "Esc"],
                ["Send from the composer", "⌘ / Ctrl + Enter"],
              ].map(([name, key]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>
                    <kbd>{key}</kbd>
                  </dd>
                </div>
              ))}
            </dl>
          </DialogContent>
        </Dialog>
      )}
      {profile && (
        <ContactCard
          key={profile.key}
          lead={profile}
          compose={() => {
            open(profile.key);
            setComposeRequest(performance.now());
            setProfile(null);
          }}
          close={() => setProfile(null)}
        />
      )}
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
          <ContactForm
            source={source}
            leadType={typeFilter}
            close={() => setAdding(false)}
            done={(key) => {
              setSearch("");
              setQ("");
              setStatusFilter("");
              setTypeFilter("");
              setSource("");
              setSort("newest");
              open(key);
            }}
          />
        </div>
      )}
    </main>
  );
}

type SentMessage = SentPage["messages"][number];
function SentMessageDialog({
  message,
  close,
  opener,
}: {
  message: SentMessage;
  close: () => void;
  opener: HTMLButtonElement | null;
}) {
  const detail = useQuery({
    queryKey: ["sent-message", message.id],
    queryFn: () =>
      api<{ body: string }>(
        base + "/sent-message?" + new URLSearchParams({ id: message.id }),
      ),
    retry: false,
    staleTime: 300000,
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        className="li-card li-sent-dialog"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          opener?.focus();
        }}
      >
        <DialogTitle>{message.subject}</DialogTitle>
        <DialogDescription>Sent {stamp(message.at, true)}</DialogDescription>
        <dl>
          <div>
            <dt>From</dt>
            <dd>{message.sender}</dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>{message.recipient}</dd>
          </div>
          {message.campaign && (
            <div>
              <dt>Campaign</dt>
              <dd>{message.campaign}</dd>
            </div>
          )}
        </dl>
        {detail.isPending ? (
          <p role="status">Loading message…</p>
        ) : detail.isError ? (
          <div role="alert">
            {detail.error.message}{" "}
            <button onClick={() => void detail.refetch()}>Retry</button>
          </div>
        ) : (
          <div className="li-sent-body">
            {detail.data.body ||
              "Instantly returned no message text for this email."}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
function SentEmails() {
  const [selected, setSelected] = useState<SentMessage | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [kind, setKind] = useState("sent");
  const [input, setInput] = useState("");
  const [recipient, setRecipient] = useState("");
  const summary = useQuery({
    queryKey: ["instantly-sent-summary"],
    queryFn: () => api<{ sent: number }>(base + "/sent-summary"),
    staleTime: 60000,
    retry: false,
  });
  const sent = useInfiniteQuery({
    queryKey: ["instantly-sent", kind, recipient],
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      api<SentPage>(
        base +
          "/sent?" +
          new URLSearchParams({
            kind,
            recipient,
            ...(pageParam ? { cursor: pageParam } : {}),
          }),
      ),
    getNextPageParam: (page) => page.next || undefined,
    staleTime: 30000,
    retry: false,
  });
  const messages = Array.from(
    new Map(
      sent.data?.pages.flatMap((p) => p.messages).map((m) => [m.id, m]),
    ).values(),
  );
  return (
    <main className="li-sent">
      <header>
        <h1>Sent emails</h1>
        <button
          aria-label="Refresh sent emails"
          disabled={sent.isFetching}
          onClick={() => {
            void sent.refetch();
            void summary.refetch();
          }}
        >
          <RefreshCw size={17} />
        </button>
      </header>
      <p className="li-sent-total">
        {summary.data ? (
          <>
            <strong>{summary.data.sent.toLocaleString()}</strong> campaign
            emails sent in the last 7 days
          </>
        ) : summary.isError ? (
          "7-day campaign total unavailable."
        ) : (
          "Loading 7-day campaign total…"
        )}
      </p>
      <div className="li-sent-tools">
        <label>
          Show
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="sent">Campaign emails</option>
            <option value="manual">Manual emails</option>
          </select>
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRecipient(input.trim().toLowerCase());
          }}
        >
          <label>
            Recipient email
            <input
              type="email"
              placeholder="name@company.com"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (!e.target.value) setRecipient("");
              }}
            />
          </label>
          <button>Search</button>
        </form>
      </div>
      {sent.isPending ? <p role="status">Loading sent emails…</p> : null}
      {sent.isError ? (
        <p role="alert">
          {sent.error.message}{" "}
          <button onClick={() => void sent.refetch()}>Retry</button>
        </p>
      ) : null}
      {messages.length > 0 && (
        <div className="li-sent-table">
          <table>
            <thead>
              <tr>
                <th>Recipient</th>
                <th>Subject</th>
                <th>Campaign</th>
                <th>Sent</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr
                  key={m.id}
                  onClick={(e) => {
                    opener.current = e.currentTarget.querySelector("button");
                    setSelected(m);
                  }}
                >
                  <td>
                    {m.name && m.name !== m.recipient && (
                      <strong>{m.name}</strong>
                    )}
                    {m.recipient}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="li-sent-subject"
                      aria-haspopup="dialog"
                    >
                      {m.subject}
                    </button>
                    <small>From {m.sender}</small>
                  </td>
                  <td>{m.campaign || "—"}</td>
                  <td>{stamp(m.at, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {sent.isSuccess && !messages.length && !sent.hasNextPage && (
        <p>No sent emails match this view.</p>
      )}
      {selected && (
        <SentMessageDialog
          key={selected.id}
          message={selected}
          opener={opener.current}
          close={() => setSelected(null)}
        />
      )}
      {sent.hasNextPage && (
        <button
          className="li-sent-more"
          disabled={sent.isFetchingNextPage}
          onClick={() => void sent.fetchNextPage()}
        >
          {sent.isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
    </main>
  );
}
type ActivityLink = { key: string; id: string };
function ContactActivityDialog({
  activity,
  close,
}: {
  activity: ActivityLink;
  close: () => void;
}) {
  const detail = useQuery({
    queryKey: ["directory-activity", activity.key, activity.id],
    queryFn: () =>
      api<{
        channel: string;
        at: string;
        subject: string | null;
        body: string;
        sender: string | null;
        recipient: string | null;
      }>(base + "/contact-activity?" + new URLSearchParams(activity)),
    retry: false,
  });
  const record = detail.data;
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="li-card li-sent-dialog">
        <DialogTitle>
          {record?.subject || record?.channel || "Contact activity"}
        </DialogTitle>
        <DialogDescription>
          {record
            ? record.channel + " · " + stamp(record.at, true)
            : "Contact activity details"}
        </DialogDescription>
        {detail.isPending ? (
          <p role="status">Loading activity…</p>
        ) : detail.isError ? (
          <p role="alert">
            {detail.error.message}{" "}
            <button onClick={() => void detail.refetch()}>Retry</button>
          </p>
        ) : (
          <>
            <dl>
              {record?.sender && (
                <div>
                  <dt>From</dt>
                  <dd>{record.sender}</dd>
                </div>
              )}
              {record?.recipient && (
                <div>
                  <dt>To</dt>
                  <dd>{record.recipient}</dd>
                </div>
              )}
            </dl>
            <div className="li-sent-body">{record?.body || "NA"}</div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
function Contacts() {
  const [adding, setAdding] = useState(false);
  const [savedKey, setSavedKey] = useState("");
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get("q") || "",
  );
  const [q, setQ] = useState(search);
  const [role, setRole] = useState<string>(
    () =>
      contactRoles.find(
        (r) => r === new URLSearchParams(location.search).get("role"),
      ) || "",
  );
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState<DirectoryContact | null>(null);
  const [activity, setActivity] = useState<ActivityLink | null>(() => {
    const q = new URLSearchParams(location.search),
      key = q.get("contact"),
      id = q.get("activity");
    return key && id ? { key, id } : null;
  });
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 220);
    return () => clearTimeout(timer);
  }, [search]);
  const directory = useInfiniteQuery({
    queryKey: ["contact-directory", q, role, source],
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      api<DirectoryPage>(
        base +
          "/contacts?" +
          new URLSearchParams({ q, role, source, offset: String(pageParam) }),
      ),
    getNextPageParam: (page, pages) => {
      const loaded = pages.reduce((sum, p) => sum + p.contacts.length, 0);
      return page.contacts.length && loaded < page.total ? loaded : undefined;
    },
    refetchInterval: (query) =>
      query.state.data?.pages[0]?.syncMessage ? 15000 : 60000,
  });
  const first = directory.data?.pages[0];
  const rows = Array.from(
    new Map(
      directory.data?.pages
        .flatMap((page) => page.contacts)
        .map((c) => [c.key, c]),
    ).values(),
  );
  return (
    <main className="li-sent">
      <header>
        <h1>Contacts</h1>
        <button
          className="li-primary li-add-contact"
          onClick={() => setAdding(true)}
        >
          <Plus size={16} />
          Add contact
        </button>
      </header>
      <p className="li-sent-total" aria-live="polite">
        {first
          ? first.total.toLocaleString() +
            " " +
            (first.total === 1 ? "contact" : "contacts")
          : directory.isPending
            ? "Loading contacts…"
            : ""}
      </p>
      <div className="li-sent-tools">
        <label>
          Search
          <input
            type="search"
            maxLength={200}
            placeholder="Name, email or company"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          Role
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option>
            {contactRoles.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label>
          Source
          <select value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">All sources</option>
            <option>CRM</option>
            <option>Instantly</option>
          </select>
        </label>
      </div>
      {savedKey && (
        <p role="status" className="li-save-confirmation">
          Contact saved.{" "}
          <a href={"/crm?" + new URLSearchParams({ contact: savedKey })}>
            Open in Lead Inbox
          </a>
        </p>
      )}
      {adding && (
        <div className="li-overlay">
          <ContactForm
            kind="contact"
            source="Other"
            leadType=""
            close={() => setAdding(false)}
            done={(key) => {
              const lookup = key.slice(key.indexOf(":") + 1);
              setAdding(false);
              setSearch(lookup);
              setQ(lookup);
              setRole("");
              setSource("");
              setSavedKey(key);
            }}
          />
        </div>
      )}
      {first?.syncMessage && <p role="status">{first.syncMessage}</p>}
      {directory.error && (
        <p role="alert">
          {directory.error.message}{" "}
          <button onClick={() => void directory.refetch()}>Retry</button>
        </p>
      )}
      {first && !rows.length && <p>No contacts match these filters.</p>}
      {!!rows.length && (
        <div className="li-sent-table">
          <table>
            <thead>
              <tr>
                <th>Contact</th>
                <th>Company</th>
                <th>Role</th>
                <th>Source</th>
                <th>Last contacted</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.key} onClick={() => setSelected(c)}>
                  <td>
                    <button className="li-sent-subject" aria-haspopup="dialog">
                      {c.name || c.email || c.phone || "Unnamed contact"}
                    </button>
                    {c.name && <small>{c.email || c.phone}</small>}
                  </td>
                  <td>{c.company || "NA"}</td>
                  <td>{c.role}</td>
                  <td>{c.origins.join(" · ")}</td>
                  <td>
                    {c.lastContact ? (
                      <a
                        className="li-last-contact"
                        href={
                          "/crm?" +
                          new URLSearchParams({
                            view: "contacts",
                            role,
                            contact: c.key,
                            activity: c.lastContact.id,
                          })
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (
                            !e.metaKey &&
                            !e.ctrlKey &&
                            !e.shiftKey &&
                            !e.altKey
                          ) {
                            e.preventDefault();
                            setActivity({ key: c.key, id: c.lastContact!.id });
                          }
                        }}
                      >
                        <time dateTime={c.lastContact.at}>
                          {stamp(c.lastContact.at, true)}
                        </time>
                        <small>{c.lastContact.channel}</small>
                      </a>
                    ) : (
                      "NA"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {directory.hasNextPage && (
        <button
          className="li-sent-more"
          disabled={directory.isFetchingNextPage}
          onClick={() => void directory.fetchNextPage()}
        >
          Load more
        </button>
      )}
      {activity && (
        <ContactActivityDialog
          activity={activity}
          close={() => {
            setActivity(null);
            const url = new URL(location.href);
            if (url.searchParams.has("activity")) {
              url.searchParams.delete("activity");
              url.searchParams.delete("contact");
              history.replaceState(null, "", url);
            }
          }}
        />
      )}
      {selected && (
        <ContactCard
          key={selected.key}
          lead={selected}
          close={() => setSelected(null)}
          compose={() =>
            location.assign(
              "/crm?" + new URLSearchParams({ contact: selected.key }),
            )
          }
        />
      )}
    </main>
  );
}
export default function LeadInbox({
  view,
  userId,
}: {
  view?: "inbox" | "sent" | "contacts";
  userId: string;
}) {
  const active = view ?? new URLSearchParams(location.search).get("view");
  return (
    <div className="li-workspace">
      {active === "sent" ? (
        <SentEmails />
      ) : active === "contacts" ? (
        <Contacts />
      ) : (
        <IncomingLeads key={userId} userId={userId} />
      )}
    </div>
  );
}
