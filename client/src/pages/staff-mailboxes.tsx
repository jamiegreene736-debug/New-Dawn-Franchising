import { useContext, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Inbox,
  Mail,
  Paperclip,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
} from "lucide-react";
import type {
  MailCompose,
  MailFolder,
  MailMessage,
  MailProvider,
  StaffAccount,
} from "@shared/staff-mailboxes";
import { InboxAssistant, InboxAiSearch } from "./inbox-assistant";
import { SnippetPicker } from "./mail-personalization";
import { MailCommandsContext } from "./mail-commands";
import {
  mailboxThreadKey,
  rememberMailboxThread,
  storedMailboxEditor,
  storeMailboxEditor,
} from "@/lib/offline-mail";
import "./staff-mailboxes.css";

const prefix = "/api/crm/mailboxes";
type LocalFolder = MailFolder | "done" | "snoozed";
const folders: [LocalFolder, string][] = [
  ["inbox", "Inbox"],
  ["snoozed", "Snoozed"],
  ["done", "Done"],
  ["sent", "Sent"],
  ["drafts", "Drafts"],
  ["all", "All mail"],
];
const providers: MailProvider[] = ["google", "microsoft"];
const name = (p: MailProvider) => (p === "google" ? "Gmail" : "Outlook");
const enc = encodeURIComponent;
type Accounts = { accounts: StaffAccount[]; configured: Record<MailProvider, boolean> };
async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(prefix + path, {
    credentials: "same-origin",
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || "Mailbox unavailable");
  return data;
}
const errorText = (err: unknown) => (err instanceof Error ? err.message : "Mailbox unavailable");
const addresses = (s: string) =>
  s
    .split(/[,;]/)
    .map((v) => (v.match(/<([^>]+)>/)?.[1] || v).trim())
    .filter(Boolean);
const formatDate = (value: string) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
type Editor = {
  to: string;
  cc: string;
  bcc: string;
  subject: string;
  body: string;
  replyId?: string;
  forwardId?: string;
  draftId?: string;
};
const empty = (): Editor => ({ to: "", cc: "", bcc: "", subject: "", body: "" });

export default function StaffMailboxes({ userId }: { userId: string }) {
  const cache = useQueryClient();
  const [id, setId] = useState(() => new URLSearchParams(location.search).get("account") || "");
  const [manage, setManage] = useState(() => new URLSearchParams(location.search).has("manage"));
  const accounts = useQuery({ queryKey: ["staff-mailboxes", userId], queryFn: () => call<Accounts>("") });
  const choices = accounts.data?.accounts ?? [];
  const selected = choices.find((a) => a.id === id)
    ?? choices.find((a) => a.email.toLowerCase() === userId.toLowerCase())
    ?? choices[0];
  const authorize = useMutation({
    mutationFn: (provider: MailProvider) => call<{ url: string }>("/connect", { provider }),
    onSuccess: (data) => window.location.assign(data.url),
  });
  const disconnect = useMutation({
    mutationFn: (id: string) => call("/" + id + "/disconnect", {}),
    onSuccess: () => {
      cache.removeQueries({ queryKey: ["personal-mail", userId] });
      void accounts.refetch();
      setId("");
    },
  });
  const result = new URLSearchParams(location.search).get("connection");
  return (
    <section className="sm-box" aria-label="Personal mailboxes">
      <header className="sm-head">
        <div>
          <h1>Mailboxes</h1>
          <span>{selected?.shared ? "Shared franchising mailbox" : "Your work email"}</span>
        </div>
        {selected && (
          <>
            <select aria-label="Select mailbox" value={selected.id} onChange={(e) => setId(e.target.value)}>
              {accounts.data?.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.email}
                </option>
              ))}
            </select>
            <button onClick={() => setManage(!manage)}>{manage ? "Back to mail" : "Manage accounts"}</button>
          </>
        )}
      </header>
      {result && (
        <p role="status" className="sm-notice">
          {
            (
              {
                connected: "Mailbox connected.",
                failed: "Connection failed. Check provider permissions and try again.",
                expired: "This connection request expired. Connect again.",
                cancelled: "Connection cancelled.",
              } as Record<string, string>
            )[result]
          }
        </p>
      )}
      {accounts.isPending && <p role="status">Loading mailboxes…</p>}
      {accounts.isError && (
        <p role="alert">
          {errorText(accounts.error)} <button onClick={() => accounts.refetch()}>Retry</button>
        </p>
      )}
      {accounts.data && (!selected || manage) && (
        <section className="sm-connect">
          <Mail size={28} />
          <h2>Connect a work mailbox</h2>
          <p>
            Connect your account to read and send mail, manage drafts, and view and edit calendar events in
            New Dawn.
          </p>
          {providers.map((p) => (
            <div className="sm-account-row" key={p}>
              <div>
                <strong>{name(p)}</strong>
                <small>
                  {accounts.data.configured[p]
                    ? "Authorize your account with " + name(p)
                    : "Administrator setup required"}
                </small>
              </div>
              <button
                disabled={!accounts.data.configured[p] || authorize.isPending}
                onClick={() => authorize.mutate(p)}
              >
                <Plus size={15} />
                Connect
              </button>
            </div>
          ))}
          {(authorize.isError || disconnect.isError) && (
            <p role="alert">{errorText(authorize.error || disconnect.error)}</p>
          )}
          {accounts.data.accounts.map((a) => (
            <div className="sm-account-row" key={a.id}>
              <div>
                <strong>{a.email}</strong>
                <small>{name(a.provider)}</small>
              </div>
              {a.transport === "imap" ? (
                <small>{a.shared ? "Shared staff mailbox" : "Configured staff mailbox"}</small>
              ) : (
                <button
                  disabled={disconnect.isPending}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Disconnect " +
                          a.email +
                          " from New Dawn? Your provider mailbox will remain available.",
                      )
                    )
                      disconnect.mutate(a.id);
                  }}
                >
                  Disconnect
                </button>
              )}
            </div>
          ))}
        </section>
      )}
      {selected && !manage && <Mailbox key={selected.id} account={selected} userId={userId} />}
    </section>
  );
}

function Mailbox({ account, userId }: { account: StaffAccount; userId: string }) {
  const cache = useQueryClient();
  const base = "/" + enc(account.id);
  const commands = useContext(MailCommandsContext);
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const key = ["personal-mail", userId, account.id];
  const [folder, setFolder] = useState<LocalFolder>("inbox"),
    [term, setTerm] = useState(""),
    [search, setSearch] = useState("");
  const [native, setNative] = useState("");
  const extra = useQuery({
    queryKey: [...key, "folders"],
    queryFn: () => call<{ folders: { id: string; name: string }[] }>(base + "/folders"),
  });
  const [pages, setPages] = useState<string[]>([""]),
    cursor = pages[pages.length - 1];
  const [selection, select] = useState<{ threadId: string; id?: string; draftId?: string } | null>(() => {
    const params = new URLSearchParams(location.search);
    const thread = params.get("thread");
    return params.get("account") === account.id && thread ? { threadId: thread } : null;
  });
  const [editor, edit] = useState<Editor | null>(null),
    [notice, setNotice] = useState("");
  const [sendAt, schedule] = useState(""),
    [remindAt, remind] = useState(""),
    [trackReads, track] = useState(false);
  const [undo, setUndo] = useState<{ id: string; sendAt: string } | null>(null);
  const [requestId, setRequest] = useState(() => crypto.randomUUID());
  const [followups, showFollowups] = useState(false);
  const due = useQuery({
    queryKey: [...key, "followups"],
    queryFn: () =>
      call<{ items: { id: string; subject: string; threadId: string; remindAt: string }[] }>(
        base + "/follow-ups",
      ),
    refetchInterval: 60000,
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch("/api/crm/inbox/outbox/" + enc(id) + "/cancel", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error((await response.json()).message || "Undo window closed");
    },
    onSuccess: () => {
      setUndo(null);
      setNotice("Send cancelled. Your draft is in " + name(account.provider) + ".");
      void refresh();
    },
  });
  const [upload, setUpload] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useQuery({
    queryKey: [...key, "list", folder, native, search, cursor],
    queryFn: () =>
      call<{ messages: MailMessage[]; next: string | null }>(
        base +
          "/messages?" +
          new URLSearchParams({
            folder,
            q: search,
            ...(native ? { nativeFolder: native } : {}),
            ...(cursor ? { cursor } : {}),
          }),
      ),
    refetchInterval: 60000,
  });
  const thread = useQuery({
    queryKey: [...key, "thread", selection?.threadId],
    enabled: !!selection,
    queryFn: () => call<{ messages: MailMessage[] }>(base + "/threads/" + enc(selection!.threadId)),
  });
  const draftKey = mailboxThreadKey(account.id, selection?.threadId || "new");
  useEffect(() => {
    if (thread.data && selection)
      rememberMailboxThread(
        userId,
        account,
        selection.threadId,
        thread.data.messages,
        folder === "done" || folder === "snoozed" ? folder : "inbox",
      );
  }, [userId, account.id, selection?.threadId, thread.data, folder]);
  useEffect(() => {
    if (editor) storeMailboxEditor(userId, draftKey, editor);
  }, [userId, draftKey, editor]);
  const refresh = () => cache.invalidateQueries({ queryKey: key });
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [snoozeTime, setSnoozeTime] = useState("");
  const triage = useMutation({
    mutationFn: async (destination: "inbox" | "done" | "snoozed" | "archive") => {
      if (!selection) return;
      if (destination === "archive") await call(base + "/archive", { threadId: selection.threadId });
      else
        await call(base + "/triage", {
          threadId: selection.threadId,
          folder: destination,
          wakeAt: destination === "snoozed" ? new Date(snoozeTime).toISOString() : undefined,
        });
    },
    onSuccess: (_, dest) => {
      setNotice(
        dest === "archive"
          ? "Archived in mailbox."
          : dest === "done"
            ? "Marked done."
            : dest === "inbox"
              ? "Moved to inbox."
              : "Conversation snoozed.",
      );
      setSnoozeOpen(false);
      select(null);
      void refresh();
    },
  });
  const mark = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      call(base + "/read", { messageId: id, read }),
    onSuccess: () => void refresh(),
  });
  const filing = useMutation({
    mutationFn: ({ id, folder }: { id: string; folder: string }) => call(base + "/file", { id, folder }),
    onSuccess: () => {
      setNotice(account.provider === "google" ? "Label applied." : "Message moved.");
      void refresh();
    },
  });
  const action = useMutation({
    mutationFn: async (send: boolean) => {
      if (!editor) return;
      const payload: MailCompose = {
        ...editor,
        to: addresses(editor.to),
        cc: addresses(editor.cc),
        bcc: addresses(editor.bcc),
      };
      if (send && !payload.to.length && !payload.cc.length && !payload.bcc.length)
        throw new Error("Enter a recipient before sending.");
      const { id } = await call<{ id: string }>(base + "/drafts", payload);
      edit((e) => (e ? { ...e, draftId: id } : e));
      if (upload) {
        const response = await fetch(
          prefix + base + "/drafts/" + enc(id) + "/attachment?" + new URLSearchParams({ name: upload.name }),
          {
            method: "PUT",
            headers: { "Content-Type": "application/octet-stream" },
            credentials: "same-origin",
            body: upload,
          },
        );
        if (!response.ok) throw new Error((await response.json()).message || "Could not attach file");
        setUpload(null);
      }
      if (send) {
        const receipt = await call<{ id: string; sendAt: string }>(base + "/drafts/" + enc(id) + "/send", {
          requestId,
          ...(sendAt ? { sendAt: new Date(sendAt).toISOString() } : {}),
          ...(remindAt ? { remindAt: new Date(remindAt).toISOString() } : {}),
          trackReads: trackReads && payload.to.length + payload.cc.length + payload.bcc.length === 1,
        });
        setUndo(receipt);
      }
      return send;
    },
    onSuccess: (sent) => {
      storeMailboxEditor(userId, draftKey, null);
      edit(null);
      setNotice(sent ? "Message queued in Outbox." : "Draft saved to " + name(account.provider) + ".");
      void refresh();
    },
  });
  const openEditor = (value: Editor) => {
    if (editor && !window.confirm("Discard your unsaved changes?")) return;
    if (!value.to && !value.subject && !value.body && !value.replyId && !value.draftId) select(null);
    action.reset();
    schedule("");
    remind("");
    track(false);
    setRequest(crypto.randomUUID());
    setNotice("");
    setUpload(null);
    edit(value);
  };
  const open = (m: MailMessage) => {
    if (m.threadId !== selection?.threadId) edit(null);
    const url = new URL(window.location.href);
    url.searchParams.set("account", account.id);
    url.searchParams.set("thread", m.threadId);
    history.replaceState(history.state, "", url);
    select(m);
    setNotice("");
    if (m.unread && !m.draftId) mark.mutate({ id: m.id, read: true });
  };
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.closest("input,textarea,select,[contenteditable=true],[role=dialog]") ||
        editor
      )
        return;
      if (selection && !e.repeat && !triage.isPending) {
        if (e.key === "e") {
          e.preventDefault();
          triage.mutate(folder === "done" ? "inbox" : "done");
        }
        if (e.key === "z") {
          e.preventDefault();
          setSnoozeOpen(true);
        }
      }
      if (e.key === "/") {
        e.preventDefault();
        input.current?.focus();
      }
      if (e.key === "c") {
        e.preventDefault();
        openEditor(empty());
      }
      if (e.key === "j" || e.key === "k") {
        const rows = list.data?.messages || [];
        if (rows.length) {
          e.preventDefault();
          const index = rows.findIndex((m) => m.id === selection?.id);
          open(rows[Math.max(0, Math.min(rows.length - 1, index + (e.key === "j" ? 1 : -1)))]);
        }
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [list.data, selection, editor, folder, triage.isPending]);
  const reply = (m: MailMessage, mode: "reply" | "all" | "forward" | "draft") => {
    const forwarded = mode === "forward",
      draft = mode === "draft";
    const sender = addresses(m.from).map((s) => s.toLowerCase());
    const outgoing = sender.includes(account.email.toLowerCase());
    const to = outgoing ? m.to : m.replyTo || m.from;
    const cc =
      mode === "all"
        ? [...new Set([...addresses(m.to), ...addresses(m.cc)])]
            .filter(
              (s) =>
                !new Set([account.email, ...addresses(to)].map((s) => s.toLowerCase())).has(s.toLowerCase()),
            )
            .join(", ")
        : "";
    openEditor({
      to: draft ? m.to : forwarded ? "" : addresses(to).join(", "),
      cc: draft ? m.cc : cc,
      bcc: draft ? m.bcc : "",
      subject: draft
        ? m.subject
        : (forwarded ? /^fw[d]?:/i : /^re:/i).test(m.subject)
          ? m.subject
          : (forwarded ? "Fwd: " : "Re: ") + m.subject,
      body: draft
        ? m.body
        : forwarded
          ? "\n\n---------- Forwarded message ----------\nFrom: " +
            m.from +
            "\nTo: " +
            m.to +
            "\nDate: " +
            m.date +
            "\nSubject: " +
            m.subject +
            "\n\n" +
            m.body
          : "",
      draftId: draft ? selection?.draftId || m.draftId : undefined,
      replyId: !draft && !forwarded ? m.id : undefined,
      forwardId: forwarded ? m.id : undefined,
    });
  };
  const latest = thread.data?.messages.at(-1);
  const savedEditor = editor ? undefined : storedMailboxEditor<Editor>(userId, draftKey);
  useEffect(() => {
    if (!commands) return;
    commands.current = [
      { label: "Compose email", shortcut: "C", execute: () => openEditor(empty()) },
      { label: "Search mailbox", shortcut: "/", execute: () => input.current?.focus() },
      { label: "Refresh mailbox", execute: () => void refresh() },
      ...(latest && !editor
        ? [
            {
              label: folder === "done" ? "Move email to inbox" : "Mark email done",
              shortcut: "E",
              execute: () => triage.mutate(folder === "done" ? "inbox" : "done"),
            },
            {
              label: folder === "snoozed" ? "Unsnooze email" : "Snooze email",
              shortcut: "Z",
              execute: () => (folder === "snoozed" ? triage.mutate("inbox") : setSnoozeOpen(true)),
            },
            {
              label: "Archive in mailbox",
              execute: () => {
                if (
                  !account.shared ||
                  window.confirm("Archive this conversation in the shared mailbox for everyone?")
                )
                  triage.mutate("archive");
              },
            },
            { label: "Reply to email", shortcut: "R", execute: () => reply(latest, "reply") },
            { label: "Reply all", shortcut: "A", execute: () => reply(latest, "all") },
            { label: "Forward email", shortcut: "F", execute: () => reply(latest, "forward") },
            {
              label: latest.unread ? "Mark email read" : "Mark email unread",
              execute: () => mark.mutate({ id: latest.id, read: latest.unread }),
            },
          ]
        : []),
    ];
    return () => {
      commands.current = [];
    };
  });
  useEffect(() => {
    if (!latest || editor) return;
    const keydown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        document.querySelector('[role="dialog"]') ||
        (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]"))
      )
        return;
      const mode = ({ r: "reply", a: "all", f: "forward" } as const)[e.key as "r" | "a" | "f"];
      if (mode) {
        e.preventDefault();
        reply(latest, mode);
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  });
  return (
    <>
      <div className="sm-toolbar">
        <button className="sm-primary" onClick={() => openEditor(empty())}>
          <Pencil size={15} />
          Compose
        </button>
        {savedEditor?.body && (
          <button onClick={() => openEditor({ ...empty(), ...savedEditor })}>Resume local draft</button>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(term.trim());
            setPages([""]);
          }}
        >
          <Search size={15} />
          <input
            ref={input}
            placeholder="Search mail…"
            aria-label="Search mail"
            value={term}
            onChange={(e) => setTerm(e.target.value)}
          />
        </form>
        <button onClick={() => void refresh()} aria-label="Refresh mailbox">
          <RefreshCw size={15} />
        </button>
        <InboxAiSearch accountId={account.id} onOpen={(threadId: string) => select({ threadId })} />
      </div>
      <div className="sm-folders">
        {folders.map(([value, label]) => (
          <button
            key={value}
            aria-pressed={!native && folder === value}
            onClick={() => {
              setNative("");
              setFolder(value);
              setPages([""]);
              select(null);
            }}
          >
            {label}
          </button>
        ))}
        {!!extra.data?.folders.length && (
          <select
            aria-label="Browse provider folder or label"
            value={native}
            onChange={(e) => {
              setNative(e.target.value);
              setFolder("all");
              setPages([""]);
              select(null);
            }}
          >
            <option value="">{account.provider === "google" ? "Labels" : "More folders"}</option>
            {extra.data.folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        )}
      </div>
      {(notice || mark.error || filing.error) && (
        <p role="status" className="sm-notice">
          {mark.error || filing.error ? errorText(mark.error || filing.error) : notice}
        </p>
      )}
      {undo && (
        <div className="sm-undo" role="status">
          <span>Queued for {formatDate(undo.sendAt)}</span>
          <button disabled={cancel.isPending} onClick={() => cancel.mutate(undo.id)}>
            Undo send
          </button>
          <button onClick={() => setUndo(null)} aria-label="Dismiss undo">
            ×
          </button>
          {cancel.error && errorText(cancel.error)}
        </div>
      )}
      {!!due.data?.items?.length && (
        <div className="sm-followups">
          <button onClick={() => showFollowups(!followups)}>Follow-ups ({due.data.items.length})</button>
          {followups &&
            due.data.items.map((i) => (
              <button key={i.id} onClick={() => select({ threadId: i.threadId })}>
                {i.subject || "(No subject)"} · {formatDate(i.remindAt)}
              </button>
            ))}
        </div>
      )}
      <div className={"sm-split" + (selection || editor ? " sm-show-reader" : "")}>
        <div className="sm-list">
          {list.isPending && <p role="status">Loading messages…</p>}
          {list.error && (
            <p role="alert">
              {errorText(list.error)} <button onClick={() => list.refetch()}>Retry</button>
            </p>
          )}
          {list.data && !list.data.messages.length && (
            <div className="sm-blank">
              <Inbox />
              <h3>{search ? "No matching mail" : "No messages"}</h3>
            </div>
          )}
          {list.data?.messages.map((m) => (
            <button
              key={m.id}
              className={
                "sm-row" +
                (m.unread ? " is-unread" : "") +
                (selection?.threadId === m.threadId ? " is-active" : "")
              }
              onClick={() => open(m)}
            >
              <span>
                {folder === "sent" || folder === "drafts" ? m.to || "No recipient" : m.from || account.email}
              </span>
              <small>{formatDate(m.date)}</small>
              <strong>{m.subject || "(No subject)"}</strong>
              <em>{m.body}</em>
            </button>
          ))}
          {(pages.length > 1 || list.data?.next) && (
            <div className="sm-pagination">
              <button disabled={pages.length <= 1} onClick={() => setPages((p) => p.slice(0, -1))}>
                Previous
              </button>
              <button disabled={!list.data?.next} onClick={() => setPages((p) => [...p, list.data!.next!])}>
                Next <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
        <div className="sm-reader">
          {editor ? (
            <div className="sm-editor">
              <header>
                <h2>{editor.draftId ? "Edit draft" : "New message"}</h2>
                <button
                  disabled={action.isPending}
                  onClick={() => {
                    if (window.confirm("Discard unsaved changes?")) {
                      edit(null);
                      setUpload(null);
                    }
                  }}
                >
                  Close
                </button>
              </header>
              <p className="sm-from">From {account.email}</p>
              {(["to", "cc", "bcc", "subject"] as const).map((k) => (
                <label key={k}>
                  {k === "subject" ? "Subject" : k === "to" ? "To" : k === "cc" ? "Cc" : "Bcc"}
                  <input
                    disabled={action.isPending}
                    value={editor[k]}
                    onChange={(e) => edit({ ...editor, [k]: e.target.value })}
                  />
                </label>
              ))}
              <SnippetPicker
                userId={userId}
                contact={{
                  email: addresses(editor.to)[0],
                  name: editor.to.includes("<") ? editor.to.split("<")[0].trim().replace(/^"|"$/g, "") : "",
                }}
                onInsert={(value) => {
                  const start = bodyInput.current?.selectionStart ?? editor.body.length,
                    end = bodyInput.current?.selectionEnd ?? start;
                  edit({ ...editor, body: editor.body.slice(0, start) + value + editor.body.slice(end) });
                  requestAnimationFrame(() => {
                    bodyInput.current?.focus();
                    bodyInput.current?.setSelectionRange(start + value.length, start + value.length);
                  });
                }}
              />
              <textarea
                ref={bodyInput}
                aria-label="Message body"
                disabled={action.isPending}
                placeholder="Write your message…"
                value={editor.body}
                onChange={(e) => edit({ ...editor, body: e.target.value })}
              />
              <label className="sm-attach">
                <Paperclip size={14} />
                <span>{upload?.name || "Attach file (up to 3 MB)"}</span>
                <input
                  type="file"
                  disabled={action.isPending}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file && file.size <= 3 * 1024 * 1024) setUpload(file);
                    else if (file) setNotice("Choose a file up to 3 MB.");
                  }}
                />
              </label>
              <details className="sm-sendopts">
                <summary>Send options</summary>
                <label>
                  Send later{" "}
                  <input type="datetime-local" value={sendAt} onChange={(e) => schedule(e.target.value)} />
                </label>
                <label>
                  Remind if no reply{" "}
                  <input type="datetime-local" value={remindAt} onChange={(e) => remind(e.target.value)} />
                </label>
                {addresses([editor.to, editor.cc, editor.bcc].join(",")).length === 1 && (
                  <label>
                    <input type="checkbox" checked={trackReads} onChange={(e) => track(e.target.checked)} />
                    Track email opens (image loads may come from proxies)
                  </label>
                )}
              </details>
              <div className="sm-actions">
                <button
                  className="sm-primary"
                  disabled={action.isPending}
                  onClick={() => action.mutate(true)}
                >
                  <Send size={15} />
                  {sendAt ? "Schedule send" : "Send"}
                </button>
                <button disabled={action.isPending} onClick={() => action.mutate(false)}>
                  <FileText size={15} />
                  Save draft
                </button>
              </div>
              {action.error && <p role="alert">{errorText(action.error)}</p>}
              {
                <InboxAssistant
                  version={thread.data?.messages.at(-1)?.id}
                  target={
                    selection
                      ? { accountId: account.id, threadId: selection.threadId }
                      : { compose: true, accountId: account.id }
                  }
                  draft={editor.body}
                  allowDraft
                  onDraft={(body: string) => edit({ ...editor, body })}
                />
              }
            </div>
          ) : !selection ? (
            <div className="sm-blank">
              <Mail />
              <h3>Select a conversation</h3>
            </div>
          ) : (
            <>
              <button className="sm-back" onClick={() => select(null)}>
                <ArrowLeft size={15} />
                Message list
              </button>
              {thread.data && (
                <div className="sm-actions">
                  <button
                    disabled={triage.isPending}
                    onClick={() => triage.mutate(folder === "done" ? "inbox" : "done")}
                  >
                    {folder === "done" ? "Move to inbox" : "Done"}
                  </button>
                  {folder === "snoozed" ? (
                    <button disabled={triage.isPending} onClick={() => triage.mutate("inbox")}>
                      Unsnooze
                    </button>
                  ) : (
                    <button onClick={() => setSnoozeOpen((s) => !s)}>Snooze</button>
                  )}
                  <button
                    disabled={triage.isPending}
                    onClick={() => {
                      if (
                        !account.shared ||
                        window.confirm("Archive this conversation in the shared mailbox for everyone?")
                      )
                        triage.mutate("archive");
                    }}
                  >
                    Archive in mailbox
                  </button>
                </div>
              )}
              {snoozeOpen && (
                <form
                  className="sm-actions"
                  onSubmit={(e) => {
                    e.preventDefault();
                    triage.mutate("snoozed");
                  }}
                >
                  <label>
                    Return at{" "}
                    <input
                      autoFocus
                      type="datetime-local"
                      required
                      value={snoozeTime}
                      onChange={(e) => setSnoozeTime(e.target.value)}
                    />
                  </label>
                  <button disabled={triage.isPending || !(Date.parse(snoozeTime) > Date.now())}>
                    Snooze until then
                  </button>
                </form>
              )}
              {triage.error && <p role="alert">{errorText(triage.error)}</p>}
              {thread.isPending && <p role="status">Loading conversation…</p>}
              {thread.error && (
                <p role="alert">
                  {errorText(thread.error)} <button onClick={() => thread.refetch()}>Retry</button>
                </p>
              )}
              {thread.data && (
                <>
                  <h2>{thread.data.messages[0]?.subject || "(No subject)"}</h2>
                  {thread.data.messages.map((m) => (
                    <article key={m.id}>
                      <strong>{m.from}</strong>
                      <small>{formatDate(m.date)}</small>
                      <div className="sm-from">
                        To {m.to || "—"}
                        {m.cc && " · Cc " + m.cc}
                      </div>
                      {folder === "sent" && m.from.toLowerCase().includes(account.email.toLowerCase()) && (
                        <ReadStatus
                          accountId={account.id}
                          messageId={account.transport === "imap" ? m.messageId || m.id : m.id}
                        />
                      )}
                      <p className="sm-body">{m.body}</p>
                      {m.attachments.map((f) => (
                        <a
                          key={f.id}
                          href={
                            prefix +
                            base +
                            "/attachments/" +
                            enc(m.id) +
                            "/" +
                            enc(f.id) +
                            "?" +
                            new URLSearchParams({ name: f.name })
                          }
                        >
                          <Paperclip size={14} />
                          {f.name}
                        </a>
                      ))}
                      <div className="sm-actions">
                        {m.draftId || (selection.draftId && selection.id === m.id) ? (
                          <button onClick={() => reply(m, "draft")}>Edit draft</button>
                        ) : (
                          <>
                            <button onClick={() => reply(m, "reply")}>Reply</button>
                            <button onClick={() => reply(m, "all")}>Reply all</button>
                            <button onClick={() => reply(m, "forward")}>Forward</button>
                            <button onClick={() => mark.mutate({ id: m.id, read: m.unread })}>
                              Mark {m.unread ? "read" : "unread"}
                            </button>
                            {!!extra.data?.folders.length && (
                              <select
                                value=""
                                aria-label={account.provider === "google" ? "Apply label" : "Move message"}
                                onChange={(e) => filing.mutate({ id: m.id, folder: e.target.value })}
                              >
                                <option value="">
                                  {account.provider === "google" ? "Apply label…" : "Move to…"}
                                </option>
                                {extra.data.folders.map((f) => (
                                  <option key={f.id} value={f.id}>
                                    {f.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                  <InboxAssistant
                    version={thread.data?.messages.at(-1)?.id}
                    target={{ accountId: account.id, threadId: selection.threadId }}
                    draft=""
                    allowDraft
                    onDraft={(body: string) => {
                      const m = thread.data.messages[thread.data.messages.length - 1];
                      if (m) {
                        reply(m, "reply");
                        edit((current) => (current ? { ...current, body } : current));
                      }
                    }}
                  />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}

function ReadStatus({ accountId, messageId }: { accountId: string; messageId: string }) {
  const receipt = useQuery({
    queryKey: ["staff-receipt", accountId, messageId],
    queryFn: async () => {
      const response = await fetch(
        "/api/crm/inbox/read-status?" + new URLSearchParams({ source: accountId, messageKey: messageId }),
        { credentials: "same-origin" },
      );
      if (!response.ok) return null;
      return (await response.json()).receipt as { firstOpen: string | null; loads: number } | null;
    },
    staleTime: 60000,
  });
  return receipt.data ? (
    <p className="sm-from">
      {receipt.data.firstOpen
        ? "Email image loaded " + formatDate(receipt.data.firstOpen) + " (may include proxy loads)"
        : "Open tracking enabled · no image loads"}
    </p>
  ) : null;
}
