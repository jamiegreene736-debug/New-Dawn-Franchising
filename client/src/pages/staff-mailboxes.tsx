import { takeMailtoLaunch } from "@/lib/mailto-launch";
import { useSearch } from "wouter";
import {useIsMobile} from "@/hooks/use-mobile";
import { MailHeader, MailMenu, InboxContact, MailContextColumn, listDate, mailDateGroup, senderParts } from "./mailbox-inbox-view";
import { useMailTouchGestures } from "./mail-touch-gestures";
import { MailDayPanel } from "./mail-day-panel";
import {applyInstantIntro, introPeople, type AppliedIntro} from "@shared/instant-intro";
import {InstantIntroSettings, useIntroTemplate} from "./instant-intro-settings";
import {MailFormatTools} from "./mail-format-tools";
import {editableDraft,rebaseFormat,type FormatSpan} from "@shared/mail-compose-format";
import {FormattedMail} from "./formatted-mail";
import { SalesCrmPanel } from "./sales-crm-panel";
import {instantCommands, MailboxSplits, MessageShortcuts, quoteExcerpt, quoteSelection} from "./mailbox-shortcuts";
import type {ProviderSplit} from "@shared/provider-splits";
import { Fragment, useContext, useEffect, useId, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowLeft,
  Check,
  Clock3,
  Forward,
  Reply,
  ReplyAll,
  CalendarDays,
  MoreHorizontal,
  ChevronRight,
  FileText,
  Inbox,
  Mail,
  Paperclip,
  Share2,
  X,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
} from "lucide-react";
import { eventDraftFromMail } from "@shared/workspace-calendar";
import type {
  MailCompose,
  MailFolder,
  MailMessage,
  MailProvider,
  StaffAccount,
} from "@shared/staff-mailboxes";
import { RecentOpens, SharedConversationButton } from "./shared-conversations";
import { useReplyPresence } from "./reply-presence";
import { MailMcpAccess } from "./mail-mcp-access";
import { AutoReplyDraft } from "./auto-reply-draft";
import { InboxAssistant, InboxAiSearch } from "./inbox-assistant";
import { ComposeAvailability } from "./compose-availability";
import { SnippetPicker } from "./mail-personalization";
import { MailCommandsContext } from "./mail-commands";
import { SendTimeSuggestion } from "./send-time-suggestion";
import { SharedDraftDialog, type SharedView } from "./shared-drafts";
import { MailBulkCleanup } from "./mail-bulk-cleanup";
import { MailArchiveRules } from "./mail-archive-rules";
import {
  mailboxThreadKey,
  rememberMailboxThread,
  offlineMail,
  rememberMailboxList,
  storedMailboxEditor,
  storeMailboxEditor,
} from "@/lib/offline-mail";
import { prefetchMailboxPage } from "@/lib/offline-prefetch";
import {enableExtendedOffline, extendedOfflineEnabled, forgetExtendedOffline, saveOfflineFile, fileKey, maxCachedFile} from "@/lib/offline-vault";
import "./staff-mailboxes.css";
import "./mail-composer.css";
import "./mail-reader.css";

const prefix = "/api/crm/mailboxes";
type LocalFolder = MailFolder | "done" | "snoozed";
const folders: [LocalFolder, string][] = [
  ["inbox", "Inbox"],
  ["starred", "Starred"],
  ["snoozed", "Snoozed"],
  ["done", "Done"],
  ["sent", "Sent"],
  ["drafts", "Drafts"],
  ["all", "All mail"],
  ["trash", "Trash"],
];
const providers: MailProvider[] = ["google", "microsoft"];
const name = (p: MailProvider) => (p === "google" ? "Gmail" : "Outlook");
const enc = encodeURIComponent;
type PasswordTarget = "personal" | "shared";
type PasswordOptions = { available: boolean; personalEmail: string; sharedEmail: string };
type Accounts = {
  accounts: StaffAccount[];
  configured: Record<MailProvider, boolean>;
  appPassword?: PasswordOptions;
};
class MailboxRequestError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
  }
}
async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(prefix + path, {
    credentials: "same-origin",
    cache: "no-store",
    method: body === undefined ? "GET" : "POST",
    headers: body === undefined ? {} : { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new MailboxRequestError(data.message || "Mailbox unavailable", data.code);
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
  instantIntro?: AppliedIntro;
  expectedVersion?:string; preserveBody?:boolean;
  format?:FormatSpan[];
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
  const [repair, setRepair] = useState<PasswordTarget | null>(() => {
    const target = new URLSearchParams(location.search).get("repair");
    return target === "personal" || target === "shared" ? target : null;
  });
  const [connectionMessage, setConnectionMessage] = useState("");
  const accounts = useQuery({ queryKey: ["staff-mailboxes", userId], queryFn: () => call<Accounts>("") });
  useEffect(() => {
    if (accounts.data) rememberMailboxList(userId, accounts.data.accounts);
  }, [userId, accounts.data]);
  const choices = accounts.data?.accounts ?? [];
  const externalDraft = new URLSearchParams(useSearch()).has("launch");
  const available = externalDraft ? choices.filter(account => !account.shared) : choices;
  const selected =
    available.find((a) => a.id === id) ??
    available.find((a) => a.email.toLowerCase() === userId.toLowerCase()) ??
    available[0];
  useEffect(() => {
    if (externalDraft && selected && id !== selected.id) setId(selected.id);
  }, [externalDraft, selected, id]);
  const personalEmail = accounts.data?.appPassword?.personalEmail || userId;
  const needsPersonalGmail = !choices.some(
    (account) => account.provider === "google" && account.email.toLowerCase() === personalEmail.toLowerCase(),
  );
  const authorize = useMutation({
    mutationFn: (request: { provider: MailProvider; target?: "personal" }) =>
      call<{ url: string }>("/connect", request),
    onSuccess: (data) => window.location.assign(data.url),
  });
  const disconnect = useMutation({
    mutationFn: (account: StaffAccount) =>
      call<{ ok: boolean; environmentFallback?: boolean }>("/" + enc(account.id) + "/disconnect", {}),
    onSuccess: (result, account) => {
      if (account.transport === "imap") {
        setConnectionMessage(
          "Removed the saved app password for " +
            account.email +
            "." +
            (result.environmentFallback ? " The workspace-configured connection is still available." : ""),
        );
        setRepair(null);
      }
      cache.removeQueries({ queryKey: ["personal-mail", userId] });
      void accounts.refetch();
      setId("");
    },
  });
  const result = new URLSearchParams(location.search).get("connection");
  const accountControls = <>
        <RecentOpens userId={userId} />
        <SharedConversationButton userId={userId} />
        {selected && (
          <>
            <select aria-label="Select mailbox" value={selected.id} onChange={(e) => setId(e.target.value)}>
              {accounts.data?.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.email}
                  {choices.some((other) => other.email === a.email && other.id !== a.id)
                    ? a.transport === "imap"
                      ? " (app password)"
                      : " (provider sign-in)"
                    : ""}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                setRepair(null);
                setManage(!manage);
              }}
            >
              {manage ? "Back to mail" : "Manage accounts"}
            </button>
          </>
        )}
  </>;
  return (
    <section className="sm-box" aria-label="Personal mailboxes">
      {(!selected || manage) && <MailHeader>
        <h1>Mailboxes</h1>
        <div className="sm-header-actions"><MailMenu label="Mailbox options" icon={<MoreHorizontal size={19} />}>{accountControls}</MailMenu></div>
      </MailHeader>}
      {result && (
        <p role="status" className="sm-notice">
          {
            (
              {
                connected: "Mailbox connected.",
                failed: "Connection failed. Check provider permissions and try again.",
                expired: "This connection request expired. Connect again.",
                "wrong-account": "Google returned a different mailbox. Choose " + personalEmail + " and try again.",
                cancelled: "Connection cancelled.",
              } as Record<string, string>
            )[result]
          }
        </p>
      )}
      {connectionMessage && (
        <p role="status" className="sm-notice">
          {connectionMessage}
        </p>
      )}
      {accounts.isPending && <p role="status">Loading mailboxes…</p>}
      {accounts.isError && (
        <p role="alert">
          {errorText(accounts.error)} <button onClick={() => accounts.refetch()}>Retry</button>
        </p>
      )}
      {accounts.data && needsPersonalGmail && !repair && (
        <section className="sm-notice sm-personal-connect" aria-label="Connect your work email">
          <div>
            <strong>Connect your work email</strong>
            <p>{personalEmail}</p>
          </div>
          {accounts.data.configured.google ? (
            <button
              type="button"
              className="sm-primary"
              disabled={authorize.isPending}
              onClick={() => authorize.mutate({ provider: "google", target: "personal" })}
            >
              Connect with Google
            </button>
          ) : accounts.data.appPassword?.available ? (
            <button
              type="button"
              onClick={() => {
                setRepair(personalEmail === accounts.data?.appPassword?.sharedEmail ? "shared" : "personal");
                setManage(true);
              }}
            >
              Connect with a Google app password
            </button>
          ) : (
            <p>Ask your administrator to enable Google sign-in for mailboxes.</p>
          )}
        </section>
      )}
      {authorize.isError && <p role="alert" className="sm-notice">{errorText(authorize.error)}</p>}
      {accounts.data && !selected && externalDraft &&
        <p className="sm-notice" role="status">Connect your personal mailbox, then open the email link again to draft your message.</p>}
      {accounts.data && !selected && new URLSearchParams(location.search).has("sharedDraft") &&
        <p className="sm-notice" role="status">Connect a mailbox to copy this shared draft into your private composer.</p>}
      {accounts.data && (!selected || manage) && (
        <section className="sm-connect">
          <Mail size={28} />
          <h2>Manage accounts</h2>
          {accounts.data.appPassword && (
            <GmailConnections
              options={accounts.data.appPassword}
              accounts={choices}
              active={repair}
              onActive={setRepair}
              removing={disconnect.isPending}
              onRemove={(account) => disconnect.mutate(account)}
              onConnected={async (account) => {
                await accounts.refetch();
                await cache.invalidateQueries({ queryKey: ["personal-mail", userId, account.id] });
                const url = new URL(location.href);
                url.searchParams.set("account", account.id);
                for (const param of ["manage", "repair", "connection", "thread"])
                  url.searchParams.delete(param);
                history.replaceState(history.state, "", url);
                setId(account.id);
                setRepair(null);
                setManage(false);
                setConnectionMessage("Google verified inbox and sending access for " + account.email + ".");
              }}
            />
          )}
          <h3>Provider sign-in</h3>
          <p>Sign in with your provider to connect email and calendar.</p>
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
                onClick={() => authorize.mutate({ provider: p })}
              >
                <Plus size={15} />
                Connect
              </button>
            </div>
          ))}
          {disconnect.isError && (
            <p role="alert">{errorText(disconnect.error)}</p>
          )}
          {accounts.data.accounts
            .filter((a) => !accounts.data?.appPassword || a.transport !== "imap")
            .map((a) => (
              <div className="sm-account-row" key={a.id}>
                <div>
                  <strong>{a.email}</strong>
                  <small>{name(a.provider)}</small>
                  {a.transport !== "imap" && <MailMcpAccess owner={userId} accountId={a.id} email={a.email}/>}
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
                        disconnect.mutate(a);
                    }}
                  >
                    Disconnect
                  </button>
                )}
              </div>
            ))}
        </section>
      )}
      {selected && !manage && (
        <Mailbox
          key={selected.id}
          account={selected}
          accountControls={accountControls}
          userId={userId}
          onRepair={
            accounts.data?.appPassword?.available && selected.transport === "imap"
              ? () => {
                  setConnectionMessage("");
                  setRepair(selected.shared ? "shared" : "personal");
                  setManage(true);
                }
              : undefined
          }
        />
      )}
    </section>
  );
}

function GmailConnections({
  options,
  accounts,
  active,
  onActive,
  onConnected,
  removing,
  onRemove,
}: {
  removing: boolean;
  onRemove: (account: StaffAccount) => void;
  options: PasswordOptions;
  accounts: StaffAccount[];
  active: PasswordTarget | null;
  onActive: (target: PasswordTarget | null) => void;
  onConnected: (account: StaffAccount) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const triggers = useRef<Partial<Record<PasswordTarget, HTMLButtonElement | null>>>({});
  const formId = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmRemoval, setConfirmRemoval] = useState(false);
  const [check, setCheck] = useState<{ target: PasswordTarget; pending: boolean; message: string } | null>(
    null,
  );
  useEffect(() => {
    if (active) input.current?.focus();
  }, [active]);
  return (
    <section className="sm-gmail" aria-label="Gmail app passwords">
      <h3>Gmail app passwords</h3>
      <p>Connect a Gmail inbox to read and send email from the portal.</p>
      {!options.available && <p>Ask your administrator to enable app password connections.</p>}
      {(["personal", "shared"] as const).map((target) => {
        const email = target === "shared" ? options.sharedEmail : options.personalEmail;
        if (!email || (target === "personal" && email === options.sharedEmail)) return null;
        const existing = accounts.find(
          (a) =>
            a.provider === "google" &&
            a.transport === "imap" &&
            a.email.toLowerCase() === email.toLowerCase(),
        );
        const open = active === target && options.available;
        const label = target === "shared" ? "Shared franchising mailbox" : "Your Gmail mailbox";
        return (
          <section className="sm-gmail-account" key={target} aria-label={label}>
            <div className="sm-account-row">
              <div>
                <strong>{label}</strong>
                <small>{email}</small>
              </div>
              <div className="sm-account-controls">
                {existing?.transport === "imap" && (
                  <button
                    type="button"
                    disabled={!!check?.pending || busy || removing}
                    onClick={async () => {
                      setCheck({ target, pending: true, message: "Checking inbox access…" });
                      try {
                        await call("/" + enc(existing.id) + "/folders");
                        setCheck({
                          target,
                          pending: false,
                          message: "Google confirmed inbox access for " + email + ".",
                        });
                      } catch (cause) {
                        setCheck({ target, pending: false, message: errorText(cause) });
                        if (
                          options.available &&
                          cause instanceof MailboxRequestError &&
                          cause.code === "gmail_credentials_rejected"
                        ) {
                          setError("");
                          onActive(target);
                        }
                      }
                    }}
                  >
                    Check inbox access
                  </button>
                )}
                <button
                  ref={(button) => {
                    triggers.current[target] = button;
                  }}
                  type="button"
                  aria-expanded={open}
                  aria-controls={open ? formId : undefined}
                  disabled={!options.available || busy || !!check?.pending || removing}
                  onClick={() => {
                    setError("");
                    setCheck(null);
                    setConfirmRemoval(false);
                    onActive(open ? null : target);
                  }}
                >
                  {existing ? "Update app password" : "Connect Gmail"}
                </button>
                {target === "personal" && existing?.credentialSource === "managed" && !existing.shared && (
                  <button
                    type="button"
                    disabled={busy || !!check?.pending || removing}
                    onClick={() => {
                      setCheck(null);
                      onActive(null);
                      setConfirmRemoval(true);
                    }}
                  >
                    Remove saved app password
                  </button>
                )}
              </div>
            </div>
            {target === "personal" && confirmRemoval && existing?.credentialSource === "managed" && !existing.shared && (
              <section className="sm-password-form" aria-label="Confirm password removal">
                <p>Remove the saved app password for <strong>{email}</strong>? {existing.environmentFallback
                  ? "The workspace-configured connection will still be available."
                  : "Email access through this app password will stop in New Dawn."}</p>
                <div className="sm-password-actions">
                  <button onClick={() => { setConfirmRemoval(false); onRemove(existing); }}>Confirm removal</button>
                  <button onClick={() => setConfirmRemoval(false)}>Cancel removal</button>
                </div>
              </section>
            )}
            {check?.target === target && (
              <p className="sm-check-result" role="status">
                {check.message}
              </p>
            )}
            {open && (
              <form
                id={formId}
                className="sm-password-form"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const field = input.current;
                  if (!field || busy) return;
                  const password = field.value.replace(/\s/g, "");
                  field.value = "";
                  if (!/^[a-zA-Z0-9]{16}$/.test(password)) {
                    setError("Enter the 16 characters from Google’s app password screen.");
                    field.focus();
                    return;
                  }
                  setError("");
                  setBusy(true);
                  try {
                    const result = await call<{ account: StaffAccount }>("/google-app-password", {
                      target,
                      appPassword: password,
                    });
                    await onConnected(result.account);
                  } catch (cause) {
                    setError(errorText(cause));
                    field.focus();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <p>
                  With 2-Step Verification enabled, sign in to Google as <strong>{email}</strong> and{" "}
                  <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">
                    create an app password
                  </a>{" "}
                  for New Dawn.
                </p>
                {target === "shared" && (
                  <p>This connection is used by everyone with staff access to the shared mailbox.</p>
                )}
                <label htmlFor={formId + "-password"}>Google app password</label>
                <input
                  key={target}
                  ref={input}
                  id={formId + "-password"}
                  type="password"
                  required
                  autoComplete="new-password"
                  autoCapitalize="none"
                  spellCheck={false}
                  readOnly={busy}
                  aria-describedby={formId + "-help"}
                />
                <small id={formId + "-help"}>
                  Paste the 16-character app password. New Dawn checks inbox and sending access before saving
                  it.
                </small>
                {error && <p role="alert">{error}</p>}
                <div className="sm-password-actions">
                  <button type="submit" className="sm-primary" disabled={busy}>
                    {busy ? "Verifying…" : "Verify and connect"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      onActive(null);
                      triggers.current[target]?.focus();
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>
        );
      })}
    </section>
  );
}

function Mailbox({
  accountControls,
  account,
  userId,
  onRepair,
}: {
  accountControls: React.ReactNode;
  account: StaffAccount;
  userId: string;
  onRepair?: () => void;
}) {
  const mobile = useIsMobile();
  const repairButton = (error: unknown) =>
    onRepair &&
    error instanceof MailboxRequestError &&
    error.code === "gmail_credentials_rejected" && <button onClick={onRepair}>Reconnect Gmail</button>;
  const cache = useQueryClient();
  const base = "/" + enc(account.id);
  const commands = useContext(MailCommandsContext);
  const introTemplate = useIntroTemplate(userId);
  const [introSettings, showIntroSettings] = useState(false);
  const bodyInput = useRef<HTMLTextAreaElement>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const ccInput = useRef<HTMLInputElement>(null);
  const bccInput = useRef<HTMLInputElement>(null);
  const [copyFields, setCopyFields] = useState({cc:false, bcc:false});
  function focusRecipient(field: "cc" | "bcc") {
    setCopyFields(current => ({...current, [field]:true}));
    requestAnimationFrame(() => (field === "cc" ? ccInput : bccInput).current?.focus());
  }

  const [sharedDraft, setSharedDraft] = useState<SharedView | null>(() => {
    const id = new URLSearchParams(location.search).get("sharedDraft");
    return id ? {kind:"draft",id} : null;
  });
  const closeSharedDraft = () => {
    setSharedDraft(null);
    const url = new URL(location.href);
    if (url.searchParams.has("sharedDraft")) {
      url.searchParams.delete("sharedDraft");
      history.replaceState(history.state, "", url);
    }
  };
  const key = ["personal-mail", userId, account.id];
  const routeSearch = useSearch();
  const handledRoute = useRef<string | null>(null);
  const [priority, setPriority] = useState<"important" | "other" | null>(null);
  const [dayOpen, setDayOpen] = useState(false);
  const [highlighted, setHighlighted] = useState("");
  const [folder, setFolder] = useState<LocalFolder>("inbox"),
    [term, setTerm] = useState(""),
    [search, setSearch] = useState("");
  const [activeSplit,setActiveSplit]=useState<ProviderSplit|null>(null);
  const [native, setNative] = useState("");
  const extra = useQuery({
    queryKey: [...key, "folders"],
    queryFn: () => call<{ folders: { id: string; name: string }[] }>(base + "/folders"),
  });
  const [pages, setPages] = useState<string[]>([""]),
    cursor = pages[pages.length - 1];
  const [selection, select] = useState<{
    threadId: string;
    id?: string;
    messageId?: string;
    draftId?: string;
  } | null>(() => {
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
  const [uploads, setUploads] = useState<File[]>([]);
  const [extended,setExtended]=useState(()=>extendedOfflineEnabled(userId));
  const [enablingOffline,setEnablingOffline]=useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useQuery({
    queryKey: [...key, "list", folder, native, search, cursor, activeSplit?.field, activeSplit?.unread, priority],
    queryFn: () =>
      call<{ messages: MailMessage[]; next: string | null }>(
        base +
          "/messages?" +
          new URLSearchParams({
            folder,
            q: search,
            ...(priority && {priority}),
            ...(activeSplit && {field:activeSplit.field}), ...(activeSplit?.unread && {unread:"true"}),
            ...(native ? { nativeFolder: native } : {}),
            ...(cursor ? { cursor } : {}),
          }),
      ),
    refetchInterval: 60000,
  });
  useEffect(()=>{
    if(extended && list.data && folder !== "trash" && folder !== "drafts")
      return prefetchMailboxPage({owner:userId, account, page:list.data, folder, search, nativeFolder:native, split:activeSplit, priority});
  },[extended,userId,account,list.data,folder,search,native,activeSplit,priority]);
  const thread = useQuery({
    queryKey: [...key, "thread", selection?.threadId],
    enabled: !!selection,
    queryFn: () => call<{ messages: MailMessage[]; replyTicket?: string }>(base + "/threads/" + enc(selection!.threadId)),
  });
  const presence = useReplyPresence(
    account.shared && selection ? thread.data?.replyTicket : undefined,
    Boolean(editor?.replyId),
  );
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
  }, [userId, account.id, selection?.threadId, thread.data, folder, extended]);
  useEffect(() => {
    if (editor) storeMailboxEditor(userId, draftKey, editor);
  }, [userId, draftKey, editor]);
  const refresh = () => cache.invalidateQueries({ queryKey: key });
  function setMailboxLocation(view: LocalFolder, thread?: string) {
    const url = new URL(window.location.href);
    url.searchParams.set("account", account.id);
    for (const key of ["folder", "thread", "compose", "launch"]) url.searchParams.delete(key);
    if (view !== "inbox") url.searchParams.set("folder", view);
    if (thread) url.searchParams.set("thread", thread);
    handledRoute.current = url.search.slice(1);
    history.replaceState(history.state, "", url);
  }
  const rows = list.data?.messages;
  const highlightedMessage = rows?.find(m => m.id === highlighted) ?? rows?.[0];
  const listElement = useRef<HTMLDivElement>(null);
  const focusHighlight = (id?: string) => {
    if (id) requestAnimationFrame(() => listElement.current?.querySelector<HTMLButtonElement>(
      '[data-row-id="' + CSS.escape(id) + '"]'
    )?.focus());
  };
  const returnToList = () => {
    select(null); setMailboxLocation(folder); focusHighlight(highlightedMessage?.id);
  };
  function changeFolder(next: LocalFolder) {
    setNative(""); setPriority(null); setActiveSplit(null);
    setSearch(""); setTerm(""); setPages([""]); setHighlighted("");
    setFolder(next); select(null); edit(null);
    setMailboxLocation(next);
  }
  const touchSurface = useMailTouchGestures({
    mode: editor ? "disabled" : selection ? "reader" : folder === "inbox" ? "inbox" : "list",
    onRefresh: refresh, onBack: returnToList, onSearch: () => input.current?.focus(),
    onMessageCommand: id => {
      const message = thread.data?.messages.find(m => m.id === id);
      if (message) select(message);
    },
  });
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  const [snoozeTime, setSnoozeTime] = useState("");
  const triage = useMutation({
    mutationFn: async (destination: "inbox" | "done" | "snoozed" | "archive") => {
      const threadId = selection?.threadId ?? highlightedMessage?.threadId;
      if (!threadId) throw new Error("Choose a conversation.");
      if (destination === "archive") await call(base + "/archive", { threadId });
      else
        await call(base + "/triage", {
          threadId,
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
      returnToList();
      void refresh();
    },
  });
  const mark = useMutation({
    mutationFn: ({ id, read }: { id: string; read: boolean }) =>
      call(base + "/read", { messageId: id, read }),
    onSuccess: () => void refresh(),
  });
  const messageAction = useMutation({
    mutationFn: ({
      message,
      action,
      value,
    }: {
      message: MailMessage;
      action: "star" | "trash";
      value: boolean;
    }) =>
      call(base + "/" + action, {
        messageId: message.id,
        [action === "star" ? "starred" : "trashed"]: value,
      }),
    onSuccess: async (_, { message, action, value }) => {
      if (action === "trash") {
        const detail = cache.getQueryData<{ messages: MailMessage[] }>([...key, "thread", message.threadId]);
        if (detail)
          rememberMailboxThread(
            userId,
            account,
            message.threadId,
            detail.messages.map((m) => (m.id === message.id ? { ...m, trashed: value } : m)),
            folder === "done" || folder === "snoozed" ? folder : "inbox",
          );
      }
      const leavesFolder = action === "trash" || (folder === "starred" && !value);
      if (leavesFolder) {
        const url = new URL(window.location.href);
        if (
          url.searchParams.get("account") === account.id &&
          url.searchParams.get("thread") === message.threadId
        ) {
          url.searchParams.delete("thread");
          history.replaceState(history.state, "", url);
        }
        select((current) => (current?.threadId === message.threadId ? null : current));
        setSnoozeOpen(false);
      }
      setNotice(
        action === "star"
          ? value
            ? "Message starred."
            : "Star removed."
          : value
            ? "Message moved to Trash."
            : "Message restored to Inbox.",
      );
      await refresh();
    },
  });
  const changeMessage = (message: MailMessage, action: "star" | "trash") => {
    if (messageAction.isPending) return;
    const value = action === "star" ? !message.starred : !message.trashed;
    if (
      action === "trash" &&
      account.shared &&
      !window.confirm(
        value
          ? "Move this message to Trash for everyone using the shared mailbox?"
          : "Restore this message to Inbox for everyone using the shared mailbox?",
      )
    )
      return;
    messageAction.mutate({ message, action, value });
  };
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
      const { instantIntro: _localIntro, ...draft } = editor;
      const payload: MailCompose = {
        ...draft,
        to: addresses(editor.to),
        cc: addresses(editor.cc),
        bcc: addresses(editor.bcc),
      };
      if (send && !payload.to.length && !payload.cc.length && !payload.bcc.length)
        throw new Error("Enter a recipient before sending.");
      const { id } = await call<{ id: string }>(base + "/drafts", payload);
      edit((e) => (e ? { ...e, draftId: id, expectedVersion:undefined } : e));
      for (const upload of uploads) {
        try {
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
        setUploads(files=>files.filter(f=>f!==upload));
        } catch {
          // The provider might already have attached the file. Reopen the saved draft before continuing.
          setUploads([]);edit(null);storeMailboxEditor(userId,draftKey,null);void refresh();
          throw new Error("Attachment could not be confirmed. Open the saved draft and check its files before sending.");
        }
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
  const updateEditorBody=(current:Editor,body:string):Editor=>({...current,body,preserveBody:current.body===body && current.preserveBody,
    ...(current.format && {format:rebaseFormat(current.body,body,current.format)})});
  function addAttachments(files: File[]) {
    if (!files.length) return;
    if (uploads.length + files.length > 10 || files.some(file => !file.size || file.size > 3 * 1024 * 1024)) {
      setNotice("Choose up to 10 nonempty files, up to 3 MB each.");
      return;
    }
    setUploads(current => [...current, ...files]);
  }
  const insertDraftText = (text: string, separate = false) => {
    if (!editor || action.isPending) return;
    const start = bodyInput.current?.selectionStart ?? editor.body.length;
    const end = bodyInput.current?.selectionEnd ?? start;
    const before = editor.body.slice(0, start);
    const after = editor.body.slice(end);
    const value = (separate && before && !before.endsWith("\n") ? "\n\n" : "") + text +
      (separate && after && !after.startsWith("\n") ? "\n\n" : "");
    edit(updateEditorBody(editor, before + value + after));
    requestAnimationFrame(() => {
      bodyInput.current?.focus();
      bodyInput.current?.setSelectionRange(start + value.length, start + value.length);
    });
  };
  const openEditor = (value: Editor, replacementApproved = false) => {
    if (editor && !replacementApproved && !window.confirm("Discard your unsaved changes?")) return;
    if (!value.to && !value.subject && !value.body && !value.replyId && !value.draftId) select(null);
    action.reset();
    schedule("");
    remind("");
    track(false);
    setRequest(crypto.randomUUID());
    setNotice("");
    setUploads([]);
    setCopyFields({cc:!!value.cc, bcc:!!value.bcc});
    edit(value);
  };
  useEffect(() => {
    const raw = window.location.search.slice(1);
    if (handledRoute.current === raw) return;
    handledRoute.current = raw;
    const params = new URLSearchParams(raw);
    const next = folders.find(([id]) => id === params.get("folder"))?.[0] || "inbox";
    if (params.has("compose")) {
      const launch = params.get("launch");
      if (launch) {
        const incoming = takeMailtoLaunch(launch);
        if (incoming) {
          const previous = editor || storedMailboxEditor<Editor>(userId, mailboxThreadKey(account.id, "new"));
          if (!previous || window.confirm("Replace your unsaved draft with this email link?")) {
            select(null);
            openEditor(incoming, true);
            setNotice("Review the recipients and message before sending.");
          }
        } else setNotice("This email link is invalid or expired. Open it again or compose a new message.");
      } else openEditor(empty());
      setMailboxLocation(folder);
    } else if (!params.get("thread") && !params.has("sharedDraft")) {
      changeFolder(next);
    } else if (params.get("account") === account.id && params.get("thread")) {
      setFolder(next);
      select({threadId: params.get("thread")!});
    }
  }, [routeSearch]);
  const open = (m: MailMessage) => {
    setHighlighted(m.id);
    if (m.threadId !== selection?.threadId) edit(null);
    setMailboxLocation(folder, m.threadId);
    select(m);
    setNotice("");
    if (m.unread && !m.draftId) mark.mutate({ id: m.id, read: true });
  };
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        e.defaultPrevented || e.isComposing || document.querySelector('[role="dialog"],dialog[open],.sm-mail-menu[open]') ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        target.closest("input,textarea,select,[contenteditable=true],[role=dialog]") ||
        editor
      )
        return;
      if (e.key === "0" && !e.repeat) {
        e.preventDefault(); setDayOpen(current => !current); return;
      }
      if (selection && (e.key === "ArrowLeft" || e.key === "Escape") && !e.defaultPrevented) {
        e.preventDefault(); returnToList(); return;
      }
      if ((selection || highlightedMessage) && !e.repeat && !triage.isPending) {
        if (e.key === "e") {
          e.preventDefault();
          triage.mutate(folder === "done" ? "inbox" : "done");
        }
        if (e.key === "z") {
          e.preventDefault();
          if (!selection && highlightedMessage) select(highlightedMessage);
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
      if (!selection && e.key === "Enter" && highlightedMessage &&
          !target.closest("a,input,button:not([data-mail-gesture-row]),summary")) {
        e.preventDefault();
        open(highlightedMessage);
      }
      if (["j", "k", "ArrowDown", "ArrowUp"].includes(e.key) && rows?.length) {
        if (selection && e.key.startsWith("Arrow")) return;
        e.preventDefault();
        const index = rows.findIndex(m => m.id === highlightedMessage?.id);
        const delta = e.key === "j" || e.key === "ArrowDown" ? 1 : -1;
        const next = rows[Math.max(0, Math.min(rows.length - 1, index + delta))];
        if (selection) open(next);
        else { setHighlighted(next.id); focusHighlight(next.id); }
      }

    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  });
  const reply = (m: MailMessage, mode: "reply" | "all" | "forward" | "draft", overrides:Partial<Pick<Editor,"to"|"cc"|"bcc"|"body"|"instantIntro">>={}) => {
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
      ...(!draft && !forwarded && {body:quoteExcerpt(quoteSelection(m.id))}),
      ...(draft && {...editableDraft(m.body,m.formattedBody),expectedVersion:m.draftVersion,preserveBody:true}),
      ...overrides,
    });
  };
  type ReplyAction = "reply" | "all" | "forward";
  const [listReply, setListReply] = useState<{row:MailMessage; mode:ReplyAction} | null>(null);
  const replyFromList = (mode: ReplyAction) => {
    if (!highlightedMessage) return;
    setListReply({row:highlightedMessage, mode});
    open(highlightedMessage);
  };
  useEffect(() => {
    if (!listReply) return;
    if (editor || selection?.threadId !== listReply.row.threadId || thread.isError) {
      setListReply(null);
      return;
    }
    if (!thread.data) return;
    const target = thread.data.messages.find(m => m.id === listReply.row.id ||
      (m.messageId && m.messageId === listReply.row.messageId));
    setListReply(null);
    if (target) reply(target, listReply.mode);
    else setNotice("The selected message changed. Choose a message in this conversation.");
  }, [listReply, selection?.threadId, editor, thread.data, thread.isError]);
  const latest = thread.data?.messages.at(-1);
  const selectedMessage = selection?.id
    ? thread.data?.messages.find((m) => m.id === selection.id || (m.messageId && m.messageId === selection.messageId))
    : selection ? latest : highlightedMessage;
  const actionableMessage =
    !editor && !selection?.draftId && selectedMessage && !selectedMessage.draftId && !selectedMessage.isDraft
      ? selectedMessage
      : null;
  const commandTarget = selection ? actionableMessage ?? latest : null;
  const introSource = editor ? thread.data?.messages.find(m => m.id === editor.replyId) : commandTarget;
  const eligibleIntro = introSource && introPeople(introSource, account.email).length >= 2 ? introSource : null;
  const introduce = (source: MailMessage, chosen?: string) => {
    if (action.isPending || (editor && editor.replyId !== source.id)) return;
    if (!introTemplate.data) {
      setNotice(introTemplate.isPending ? "Loading your Instant Intro settings. Try again in a moment." : "Your introduction settings are unavailable. Open Instant Intro settings to retry.");
      return;
    }
    const changes = applyInstantIntro(source, account.email, introTemplate.data, editor ?? undefined, editor?.instantIntro, chosen);
    if (!changes) {
      setNotice("Check the recipient addresses. Instant Intro needs the introducer and another contact in To or Cc.");
      return;
    }
    if (editor) edit({ ...updateEditorBody(editor, changes.body), ...changes });
    else reply(source, "all", changes);
    requestAnimationFrame(() => bodyInput.current?.focus());
  };
  const savedEditor = editor ? undefined : storedMailboxEditor<Editor>(userId, draftKey);
  useEffect(() => {
    if (!commands) return;
    commands.current = [
      { label: "Instant Intro settings", execute: () => showIntroSettings(true) },
      ...(eligibleIntro ? [{ label: "Instant Intro", shortcut: "⌘/Ctrl+Shift+I", execute: () => introduce(eligibleIntro) }] : []),
      { label: dayOpen ? "Close day calendar" : "Open day calendar", shortcut: "0", execute: () => setDayOpen(!dayOpen) },
      { label: "Compose email", shortcut: "C", execute: () => openEditor(empty()) },
      { label: "Search mailbox", shortcut: "/", execute: () => input.current?.focus() },
      ...(!selection && highlightedMessage && !editor ? [
        {label:"Open conversation",shortcut:"Enter",execute:() => open(highlightedMessage)},
        {label:folder === "done" ? "Move email to inbox" : "Mark email done", shortcut:"E",execute:() => triage.mutate(folder === "done" ? "inbox" : "done")},
        {label:highlightedMessage.unread ? "Mark email read" : "Mark email unread",execute:() => mark.mutate({id:highlightedMessage.id,read:highlightedMessage.unread})},
      ] : []),
      ...(!selection && actionableMessage ? [
        {label:"Reply to email",shortcut:"R",execute:() => replyFromList("reply")},
        {label:"Reply all",shortcut:"A",execute:() => replyFromList("all")},
        {label:"Forward email",shortcut:"F",execute:() => replyFromList("forward")},
      ] : []),
      ...(actionableMessage ? instantCommands(actionableMessage,account.id,account.email,setNotice,!selection) : []),
      { label: "Refresh mailbox", execute: () => void refresh() },
      ...(actionableMessage && !messageAction.isPending
        ? [
            {
              label: actionableMessage.starred ? "Unstar message" : "Star message",
              shortcut: "S",
              execute: () => changeMessage(actionableMessage, "star"),
            },
            {
              label: actionableMessage.trashed ? "Restore message to Inbox" : "Move message to Trash",
              shortcut: "#",
              execute: () => changeMessage(actionableMessage, "trash"),
            },
          ]
        : []),
      ...(commandTarget && !editor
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
            { label: "Reply to email", shortcut: "R", execute: () => reply(commandTarget, "reply") },
            { label: "Reply all", shortcut: "A", execute: () => reply(commandTarget, "all") },
            { label: "Forward email", shortcut: "F", execute: () => reply(commandTarget, "forward") },
            {
              label: commandTarget.unread ? "Mark email read" : "Mark email unread",
              execute: () => mark.mutate({ id: commandTarget.id, read: commandTarget.unread }),
            },
          ]
        : []),
    ];
    return () => {
      commands.current = [];
    };
  });
  useEffect(() => {
    if (!eligibleIntro || action.isPending) return;
    const shortcut = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "i" || !(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey ||
          e.isComposing || e.repeat || e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      introduce(eligibleIntro);
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  });
  useEffect(() => {
    if ((!latest && !highlightedMessage) || editor) return;
    const keydown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        document.querySelector('[role="dialog"],dialog[open],.sm-mail-menu[open]') ||
        (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]"))
      )
        return;
      if (actionableMessage && (e.key === "s" || e.key === "#")) {
        e.preventDefault();
        changeMessage(actionableMessage, e.key === "s" ? "star" : "trash");
        return;
      }
      const mode = ({ r: "reply", a: "all", f: "forward" } as const)[e.key as "r" | "a" | "f"];
      if (mode && actionableMessage) {
        e.preventDefault();
        if (commandTarget) reply(commandTarget, mode);
        else replyFromList(mode);
      }
    };
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  });
  const folderTitle = search && !activeSplit ? "Search results" : native
    ? extra.data?.folders.find(f => f.id === native)?.name
    : folders.find(([id]) => id === folder)?.[1];
  const viewTabs = (
    <nav className="sm-view-tabs" aria-label="Mailbox views">
      <button aria-pressed={!priority && !activeSplit} onClick={() => changeFolder(folder)}>
        {folderTitle}
      </button>
      {folder === "inbox" && !native && (["important", "other"] as const).map(split =>
        <button key={split} aria-pressed={priority === split} onClick={() => {
          changeFolder("inbox"); setPriority(split);
        }}>{split === "important" ? "Important" : "Other"}</button>
      )}
      {activeSplit && <span aria-current="page">{activeSplit.name}</span>}
    </nav>
  );
  const mobileDock = mobile && !selection && !editor && !dayOpen;
  const mailSearch = (
    <form className="sm-search" role="search"
      onSubmit={(e) => {
        e.preventDefault();
        returnToList(); setPriority(null); setActiveSplit(null);setSearch(term.trim());
        setPages([""]);
        if (mobileDock) input.current?.blur();
      }}
    >
      <Search size={15} />
      <input
        ref={input}
        placeholder="Search mail…"
        aria-label="Search mail"
        onKeyDown={e => { if (mobileDock && e.key === "Escape") e.currentTarget.blur(); }}
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />
    </form>
  );
  const dayToggle = (
    <button className="sm-icon" title="Day calendar (0)" aria-label="Day calendar" aria-pressed={dayOpen} onClick={() => setDayOpen(!dayOpen)}><CalendarDays size={17} /></button>
  );
  const mailMenu = (
    <MailMenu label="Mailbox options" icon={mobileDock ? <span className="sm-mobile-avatar">{account.email[0]?.toUpperCase()}</span> : <MoreHorizontal size={19} />}>
      <button onClick={() => void refresh()} aria-label="Refresh mailbox"><RefreshCw size={15} /> Refresh mailbox</button>
      <button onClick={() => setSharedDraft({kind:"list"})}>Shared drafts</button>
      <InboxAiSearch ownerId={userId} accountId={account.id} onOpen={(threadId: string) => select({ threadId })} />
      {accountControls}
      <label className="sm-offline-setting">
        <input type="checkbox" checked={extended || enablingOffline} disabled={enablingOffline} aria-busy={enablingOffline} onChange={async e=>{
          if(!e.target.checked){forgetExtendedOffline();setExtended(false);return;}
          setEnablingOffline(true);
          try {
            const session=offlineMail();
            if(session?.email!==userId.toLowerCase()) throw Error("Verify your staff session before enabling offline access.");
            await enableExtendedOffline(userId,session.epoch);setExtended(true);
          }catch(error){setNotice(error instanceof Error ? error.message : "Encrypted offline storage is unavailable in this browser.");}
          finally{setEnablingOffline(false);}
        }}/> Keep recent mail offline in this tab for up to 30 days
      </label>
      <div className="sm-folders">
        {folders.map(([value, label]) => (
          <button
            key={value}
            aria-pressed={!native && folder === value}
            onClick={e => {
              changeFolder(value);
              e.currentTarget.closest("details")?.removeAttribute("open");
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
              setPriority(null);setSearch("");setTerm("");setActiveSplit(null);setNative(e.target.value);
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
      <MailboxSplits account={account.id} owner={userId} active={activeSplit} apply={rule=>{
        setPriority(null);setActiveSplit(rule);setFolder(rule?.folder || "inbox");setSearch(rule?.query || "");setTerm(rule?.query || "");
        setNative("");setPages([""]);select(null);
      }}/>
      {folder==="inbox" && !native && list.data && <MailBulkCleanup key={account.id} account={account} messages={list.data.messages} refresh={refresh}/>}
      <MailArchiveRules accountId={account.id} userId={userId} sender={latest?.from} />
    </MailMenu>
  );
  return (
    <>
      {introSettings && <InstantIntroSettings userId={userId} close={() => showIntroSettings(false)} />}
      {sharedDraft && <SharedDraftDialog userId={userId} initial={sharedDraft} onClose={closeSharedDraft}
        needsCopyConfirmation={text => {
          const current = editor || savedEditor;
          return !!current && (current.subject !== text.subject || current.body !== text.body);
        }}
        onCopy={(text) => {
          if (action.isPending) return false;
          if (editor) edit({...editor,...text,format:undefined,preserveBody:false});
          else openEditor({...empty(), ...savedEditor, ...text,format:undefined,preserveBody:false});
          setNotice("Copied into your private composer. Review recipients and content before sending.");
          closeSharedDraft();
          requestAnimationFrame(() => bodyInput.current?.focus());
          return true;
        }} />}
      <MailHeader>
        <h1 className="sr-only">Mailboxes</h1>
        {mobile ? <button className="sm-mobile-folder-title" onClick={() => changeFolder(folder)}>{activeSplit?.name || folderTitle}</button> : viewTabs}
        <div className="sm-header-actions">
        <button className="sm-icon" aria-label="Compose" title="Compose (C)" onClick={() => openEditor(empty())}>
          <Pencil size={17} />
        </button>
        {!mobileDock && <>{mailSearch}{dayToggle}{mailMenu}</>}
        </div>
      </MailHeader>
      {savedEditor?.body && <div className="sm-notice">
        <button type="button" onClick={() => openEditor({ ...empty(), ...savedEditor })}>Resume local draft</button>
      </div>}
      {messageAction.error && (
        <p className="sm-notice" role="alert">{errorText(messageAction.error)} {repairButton(messageAction.error)}</p>
      )}
      {(notice || mark.error || filing.error) && (
        <p role="status" className="sm-notice">
          {mark.error || filing.error ? errorText(mark.error || filing.error) : notice}{" "}
          {repairButton(mark.error || filing.error)}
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
      <div ref={touchSurface} className={"sm-split" + (selection || editor ? " sm-show-reader" : "") + (dayOpen ? " sm-show-day" : "")}>

        <div className="sm-list" ref={listElement}>
          {list.isPending && <p role="status">Loading messages…</p>}
          {list.error && (
            <p role="alert">
              {errorText(list.error)} {repairButton(list.error)}{" "}
              <button onClick={() => list.refetch()}>Retry</button>
            </p>
          )}
          {list.data && !list.data.messages.length && (
            <div className="sm-blank">
              <Inbox />
              <h3>{search ? "No matching mail" : "No messages"}</h3>
            </div>
          )}
          {list.data?.messages.map((m, i, visible) => {
            const group = mailDateGroup(m.date, new Date());
            return <Fragment key={m.id}>
            {!search && group && (!i || mailDateGroup(visible[i-1].date, new Date()) !== group) && <h3 className="sm-date-group">{group}</h3>}
            <div className="sm-list-entry"
              onFocus={() => setHighlighted(m.id)}>
              <button
                className={
                  "sm-row" +
                  (m.unread ? " is-unread" : "") +
                  (highlightedMessage?.id === m.id ? " is-active" : "")
                }
                data-mail-gesture-row
                data-row-id={m.id}
                tabIndex={highlightedMessage?.id === m.id ? 0 : -1}
                onClick={() => open(m)}
              >
                <span className="sm-sender">{folder === "sent" || folder === "drafts" ? m.toName || senderParts(m.to || "No recipient").name : m.fromName || senderParts(m.from || account.email).name}</span>
                <span className="sm-summary"><strong>{m.subject || "(No subject)"}</strong>{m.body && <em>{m.body}</em>}</span>
                <time dateTime={m.date} title={formatDate(m.date)}>{listDate(m.date)}</time>
              </button>
              {!m.isDraft && !m.draftId && (
                <button className="sm-row-star" disabled={messageAction.isPending}
                  aria-pressed={!!m.starred} aria-label={"Star " + (m.subject || "untitled message")}
                  title={m.starred ? "Unstar message" : "Star message"}
                  onClick={() => changeMessage(m, "star")}>
                  <Star size={16} fill={m.starred ? "currentColor" : "none"} />
                </button>
              )}
            </div>
            </Fragment>;
          })}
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
          {presence.indicator}
          {editor ? (
            <div className="sm-editor" onFocusCapture={presence.noteActivity} onInputCapture={presence.noteActivity}
              onKeyDown={e => {
                if (action.isPending || e.repeat || e.nativeEvent.isComposing || !(e.metaKey || e.ctrlKey) || e.altKey ||
                    !e.currentTarget.contains(e.target as Node)) return;
                const key = e.key.toLowerCase();
                if (e.shiftKey && (key === "c" || key === "b")) {
                  e.preventDefault();
                  focusRecipient(key === "c" ? "cc" : "bcc");
                } else if (e.shiftKey && key === "u") {
                  e.preventDefault();
                  attachmentInput.current?.click();
                } else if (!e.shiftKey && key === "enter") {
                  e.preventDefault();
                  action.mutate(true);
                }
              }}
              onDragOver={e => { if (e.dataTransfer.types.includes("Files")) e.preventDefault(); }}
              onDrop={e => {
                if (!e.dataTransfer.types.includes("Files")) return;
                e.preventDefault();
                if (!action.isPending) addAttachments(Array.from(e.dataTransfer.files));
              }}>
              <header className="sm-compose-title">
                <h2>{editor.draftId ? "Edit draft" : "New message"}</h2>
                <button aria-label="Close" title="Close" disabled={action.isPending} onClick={() => {
                  if (window.confirm("Discard unsaved changes?")) { edit(null); setUploads([]); }
                }}><X size={16} /></button>
              </header>
              <div className="sm-compose-envelope">
                <p className="sm-compose-from"><span>From</span> {account.email}</p>
                <div className="sm-compose-to">
                  <label>To<input autoFocus={!editor.to} disabled={action.isPending} value={editor.to}
                    onChange={e => edit({...editor, to:e.target.value})} /></label>
                  {(["cc","bcc"] as const).map(field => !copyFields[field] && !editor[field] && (
                    <button key={field} disabled={action.isPending} onClick={() => focusRecipient(field)}
                      title={field === "cc" ? "Add Cc (⌘/Ctrl + Shift + C)" : "Add Bcc (⌘/Ctrl + Shift + B)"}>
                      {field === "cc" ? "Cc" : "Bcc"}
                    </button>
                  ))}
                </div>
                {(["cc","bcc"] as const).map(field => (copyFields[field] || !!editor[field]) && (
                  <label key={field}>{field === "cc" ? "Cc" : "Bcc"}
                    <input ref={field === "cc" ? ccInput : bccInput} disabled={action.isPending} value={editor[field]}
                      onChange={e => {setCopyFields(current => ({...current,[field]:true})); edit({...editor,[field]:e.target.value});}} />
                  </label>
                ))}
                <label className="sm-compose-subject">Subject
                  <input disabled={action.isPending} value={editor.subject} onChange={e => edit({...editor,subject:e.target.value})} />
                </label>
              </div>
              <textarea
                ref={bodyInput}
                autoFocus={!!editor.to}
                aria-label="Message body"
                disabled={action.isPending}
                placeholder="Write your message…"
                value={editor.body}
                onChange={(e) => edit(updateEditorBody(editor,e.target.value))}
              />
              {uploads.length > 0 && <ul className="sm-attachment-chips" aria-label="Attached files">
                {uploads.map((file, index) => <li key={index}><Paperclip size={13}/>{file.name}
                  <button type="button" aria-label={"Remove " + file.name} disabled={action.isPending}
                    onClick={() => setUploads(current => current.filter((_, at) => at !== index))}><X size={12}/></button>
                </li>)}
              </ul>}
              <div className="sm-compose-tools">
              <ComposeAvailability userId={userId} currentAccount={account} disabled={action.isPending} insert={text=>insertDraftText(text,true)}/>
              <SnippetPicker
                userId={userId}
                contact={{
                  email: addresses(editor.to)[0],
                  name: editor.to.includes("<") ? editor.to.split("<")[0].trim().replace(/^"|"$/g, "") : "",
                }}
                onInsert={insertDraftText}
              />
              <MailFormatTools input={bodyInput} body={editor.body} format={editor.format} disabled={action.isPending}
                change={format=>edit({...editor,format,preserveBody:false})}/>
              </div>
              <div className="sm-actions sm-compose-footer">
                <button
                  className="sm-primary" title="Send (⌘/Ctrl + Enter)"
                  disabled={action.isPending}
                  onClick={() => action.mutate(true)}
                >
                  <Send size={15} />
                  {sendAt ? "Schedule send" : "Send"}
                </button>
                <button aria-label="Save draft" title="Save draft" disabled={action.isPending} onClick={() => action.mutate(false)}>
                  <FileText size={15} />
                </button>
                <label className="sm-attach" title="Attach files (⌘/Ctrl + Shift + U)">
                  <Paperclip size={16} />
                  <input ref={attachmentInput} type="file" multiple aria-label="Attach files (up to 3 MB each)"
                    disabled={action.isPending} onChange={e => {
                      addAttachments(Array.from(e.target.files || []));
                      e.target.value = "";
                    }} />
                </label>
              <button type="button" aria-label="Share draft text" title="Share draft text" disabled={action.isPending}
                onClick={() => setSharedDraft({kind:"new", text:{subject:editor.subject, body:editor.body}})}>
                <Share2 size={15} />
              </button>
                {eligibleIntro && <button type="button" disabled={action.isPending} onClick={() => introduce(eligibleIntro)}>Instant Intro</button>}
              </div>
              <details className="sm-sendopts">
                <summary>Send options</summary>
                <label>
                  Send later{" "}
                  <input type="datetime-local" value={sendAt} onChange={(e) => schedule(e.target.value)} />
                </label>
                <SendTimeSuggestion recipient={addresses([editor.to, editor.cc, editor.bcc].join(",")).join(",")}
                  activity={thread.data?.messages ?? []} choose={schedule} />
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
              {action.error && (
                <p role="alert">
                  {errorText(action.error)} {repairButton(action.error)}
                </p>
              )}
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
                  onDraft={(body: string) => edit(updateEditorBody(editor,body))}
                />
              }
            </div>
          ) : !selection ? null : (
            <>
              <div className="sm-thread-toolbar" role="group" aria-label="Conversation actions">
                <button className="sm-back" aria-label="Message list" title="Message list (Esc)" onClick={returnToList}>
                  <ArrowLeft size={17}/>
                </button>
                {thread.data && <>
                  <button aria-label={folder === "done" ? "Move to inbox" : "Done"} title={folder === "done" ? "Move to inbox" : "Done"}
                    disabled={triage.isPending} onClick={() => triage.mutate(folder === "done" ? "inbox" : "done")}>
                    <Check size={17}/>
                  </button>
                  {folder === "snoozed" ? (
                    <button aria-label="Unsnooze" title="Unsnooze" disabled={triage.isPending} onClick={() => triage.mutate("inbox")}><Clock3 size={16}/></button>
                  ) : (
                    <button aria-label="Snooze" title="Snooze" aria-expanded={snoozeOpen} onClick={() => setSnoozeOpen((s) => !s)}><Clock3 size={16}/></button>
                  )}
                  <button aria-label="Archive in mailbox" title="Archive in mailbox" disabled={triage.isPending}
                    onClick={() => {
                      if (!account.shared || window.confirm("Archive this conversation in the shared mailbox for everyone?"))
                        triage.mutate("archive");
                    }}>
                    <Archive size={16}/>
                  </button>
                  {latest && <button aria-label="Create calendar event" title="Create calendar event" onClick={()=>{
                    sessionStorage.setItem("calendar-event-draft:"+userId,JSON.stringify({...eventDraftFromMail(latest,account.email),accountId:account.id}));
                    window.location.assign("/crm/calendar#new-event");
                  }}><CalendarDays size={16}/></button>}
                </>}
              </div>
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
              {triage.error && (
                <p role="alert">
                  {errorText(triage.error)} {repairButton(triage.error)}
                </p>
              )}
              {thread.isPending && <p role="status">Loading conversation…</p>}
              {thread.error && (
                <p role="alert">
                  {errorText(thread.error)} {repairButton(thread.error)}{" "}
                  <button onClick={() => thread.refetch()}>Retry</button>
                </p>
              )}
              {thread.data && (
                <>
                  <h2>{thread.data.messages[0]?.subject || "(No subject)"}</h2>
                  {actionableMessage && <SalesCrmPanel userId={userId} context={{account:account.id,thread:selection.threadId,message:actionableMessage.id}}/>}
                  {thread.data.messages.map((m) => (
                    <article data-mail-gesture-message={m.id} key={m.id}>
                      <header className="sm-message-header">
                        <details>
                          <summary title={m.from}>
                            <strong>{senderParts(m.from).name}</strong>
                            <span>to {m.to || "—"}</span>
                          </summary>
                          <dl>
                            <dt>From</dt><dd>{m.from}</dd>
                            <dt>To</dt><dd>{m.to || "—"}</dd>
                            {m.cc && <><dt>Cc</dt><dd>{m.cc}</dd></>}
                            {m.bcc && <><dt>Bcc</dt><dd>{m.bcc}</dd></>}
                          </dl>
                        </details>
                        <time dateTime={m.date}>{formatDate(m.date)}</time>
                        <div className="sm-message-tools" role="group" aria-label="Reply and manage message">
                          {m.draftId || (selection.draftId && selection.id === m.id) ? (
                            <button onClick={() => reply(m, "draft")}>Edit draft</button>
                          ) : (
                            <>
                              <button aria-label="Reply" title="Reply" onClick={() => reply(m, "reply")}><Reply size={16}/></button>
                              <button aria-label="Reply all" title="Reply all" onClick={() => reply(m, "all")}><ReplyAll size={16}/></button>
                              <button aria-label="Forward" title="Forward" onClick={() => reply(m, "forward")}><Forward size={16}/></button>
                              <button
                                disabled={messageAction.isPending}
                                aria-label={m.starred ? "Unstar message" : "Star message"}
                                title={m.starred ? "Unstar message" : "Star message"}
                                onClick={() => changeMessage(m, "star")}
                              >
                                <Star size={15} fill={m.starred ? "currentColor" : "none"}/>
                              </button>
                              <MessageShortcuts message={m} account={account.id} email={account.email} notice={setNotice}
                                quote={value=>reply(m,"reply",{body:quoteExcerpt(value)})}
                                quickIntro={() => introduce(m)} intro={(_to,bcc) => introduce(m,bcc)}>
                                {!m.isDraft && (
                                  <button
                                    disabled={messageAction.isPending}
                                    onClick={() => changeMessage(m, "trash")}
                                  >
                                    {m.trashed ? "Restore message to Inbox" : "Move message to Trash"}
                                  </button>
                                )}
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
                              </MessageShortcuts>
                            </>
                          )}
                        </div>
                      </header>
                      {folder === "sent" && m.from.toLowerCase().includes(account.email.toLowerCase()) && (
                        <ReadStatus
                          accountId={account.id}
                          messageId={account.transport === "imap" ? m.messageId || m.id : m.id}
                        />
                      )}
                      <FormattedMail message={m}/>
                      {m.mailingList?.kind === "website" && (
                        <a href={m.mailingList.href} target="_blank" rel="noopener noreferrer">
                          Manage subscription at {m.mailingList.host}
                        </a>
                      )}
                      {m.mailingList?.kind === "email" && (
                        <button type="button" onClick={() => {
                          const list = m.mailingList;
                          if (list?.kind === "email") openEditor({ ...empty(), to: list.address, subject: list.subject, body: list.body });
                        }}>Draft unsubscribe request</button>
                      )}
                      {m.attachments.map((f) => (
                        <span key={f.id}><a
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
                        {extended && f.size<=maxCachedFile && <button type="button" onClick={async()=>{
                          try{
                            const res=await fetch(prefix+base+"/attachments/"+enc(m.id)+"/"+enc(f.id)+"?"+new URLSearchParams({name:f.name}),{credentials:"same-origin",cache:"no-store"});
                            if(!res.ok || Number(res.headers.get("content-length"))>maxCachedFile)throw Error();
                            await saveOfflineFile(userId,fileKey(account.id,m.id,f.id),await res.arrayBuffer());
                            setNotice(f.name+" is available offline in this tab.");
                          }catch{setNotice("Could not save this attachment offline.");}
                        }}>Save offline</button>}</span>
                      ))}
                    </article>
                  ))}
                  {thread.data.messages.some(m => !m.isDraft && !m.draftId && !m.trashed) && <SharedConversationButton key={selection.threadId} userId={userId} target={{accountId:account.id,threadId:selection.threadId}} />}
                  {folder !== "trash" && !savedEditor && thread.data.messages.length > 0 &&
                    !thread.data.messages.some(m => m.isDraft || m.draftId) && (
                    <AutoReplyDraft
                      key={JSON.stringify([userId, account.id, selection.threadId, thread.data.messages.at(-1)!.id])}
                      owner={userId}
                      accountId={account.id}
                      threadId={selection.threadId}
                      sourceId={thread.data.messages.at(-1)!.id}
                      subject={thread.data.messages.at(-1)!.subject}
                      onUse={(text) => {
                        if (storedMailboxEditor<Editor>(userId, draftKey)) {
                          setNotice("You have a saved draft for this conversation.");
                          return;
                        }
                        reply(thread.data.messages.at(-1)!, "reply");
                        edit(current => current && !current.body && !current.draftId ? { ...current, body:text } : current);
                      }}
                    />
                  )}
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
        <MailContextColumn>{dayOpen ? <MailDayPanel owner={userId} account={account} onClose={() => setDayOpen(false)} /> :
          !editor && !selection && list.data?.messages.length ? <InboxContact
            message={highlightedMessage!}
            outgoing={folder === "sent" || folder === "drafts"} messages={list.data.messages} open={open} /> : null}</MailContextColumn>
      </div>
      {mobileDock && <footer className="sm-mobile-dock">
        {(activeSplit || (folder === "inbox" && !native && !search)) && viewTabs}
        <nav className="sm-mobile-navigation" aria-label="Mail navigation">
          <div className="sm-mobile-main-actions">
            <button className="sm-home-action" aria-label="Mail home" onClick={() => changeFolder("inbox")}><Mail size={19} /></button>
            {dayToggle}
            {mailSearch}
          </div>
          {mailMenu}
        </nav>
      </footer>}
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
