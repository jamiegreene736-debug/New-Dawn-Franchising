import { useReplyPresence } from "./reply-presence";
import { useCallback, useId, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Clock3,
  Paperclip,
  Reply,
  Send,
  SquarePen,
  X,
} from "lucide-react";
import type {
  Conversation,
  DirectoryPage,
  InboxEvent,
} from "@shared/lead-inbox";
import {
  MAX_MAIL_BYTES,
  type MailAttachment,
  type MailMode,
} from "@shared/mail-compose";
import type { OutboxItem } from "@shared/mail-outbox";
import { introTemplate, leadEmailTemplates, templateBody } from "./lead-email-templates";
import { SnippetPicker } from "./mail-personalization";
import { InboxAssistant } from "./inbox-assistant";
import { SendTimeSuggestion } from "./send-time-suggestion";

export const canReply = (event: InboxEvent) =>
  event.id.startsWith("inst:") ||
  event.id.startsWith("mail:") ||
  (event.id.startsWith("activity:") && event.source === "Email");
export type ComposeTarget = { dylanIntro?: boolean; origin?: "lead-intake"; event?: InboxEvent; mode: MailMode };
type Draft = {
  workSender?: string;
  origin?: "lead-intake";
  chosen: string | null;
  mode: MailMode;
  subject: string;
  body: string;
  id: string;
  to: string;
  cc: string;
  bcc: string;
  templateLabel: string;
  attachments: MailAttachment[];
  forwardFiles: number[];
  sendAt: string;
  remindAt: string;
  trackReads: boolean;
};
const defaultSubject = "Your New Dawn Franchising inquiry";
const memoryDrafts = new Map<string, Draft>();
if (typeof window !== "undefined")
  window.addEventListener("new-dawn-private-session-changed", () =>
    memoryDrafts.clear(),
  );
const split = (addresses: string) => [
  ...new Set(
    addresses
      .split(/[,;]/)
      .map((address) => address.trim().toLowerCase())
      .filter(Boolean),
  ),
];
const defaultDraft = (conv?: Conversation): Draft => ({
  chosen: null,
  mode: "new",
  subject: conv ? defaultSubject : "",
  body: "",
  id: crypto.randomUUID(),
  to: conv?.lead.email || "",
  cc: "",
  bcc: "",
  templateLabel: "",
  attachments: [],
  forwardFiles: [],
  sendAt: "",
  remindAt: "",
  trackReads: false,
});
function readDraft(key: string, conv?: Conversation): Draft | undefined {
  if (memoryDrafts.has(key)) return memoryDrafts.get(key);
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) || "null");
    if (
      saved &&
      typeof saved.body === "string" &&
      typeof saved.subject === "string" &&
      typeof saved.id === "string"
    )
      return {
        ...defaultDraft(conv),
        mode: saved.chosen ? "reply" : "new",
        ...saved,
      };
  } catch {
    /* The session can continue with browser storage disabled. */
  }
}
function saveDraft(key: string, draft?: Draft) {
  if (draft) memoryDrafts.set(key, draft);
  else memoryDrafts.delete(key);
  try {
    if (draft) sessionStorage.setItem(key, JSON.stringify(draft));
    else sessionStorage.removeItem(key);
  } catch {
    /* Attachments exceeding the tab quota stay in memory. Remove any outdated version. */
    try {
      sessionStorage.removeItem(key);
    } catch {}
  }
}
async function api<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(
    "/api/crm/inbox" + url,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (response.status === 401) {
    window.location.assign(
      "/login?portal=staff&next=" +
        encodeURIComponent(location.pathname + location.search),
    );
    throw new Error("Sign in to continue.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(data.message || "The request could not be completed.");
  return data;
}
function quoteForward(event: InboxEvent) {
  const sender = event.outgoing ? event.sender : event.email;
  return (
    "\n\n---------- Forwarded message ----------\nFrom: " +
    sender +
    "\nDate: " +
    new Date(event.at).toLocaleString() +
    "\nSubject: " +
    event.subject +
    "\n\n" +
    event.body
  );
}
function addressDraft(
  conv: Conversation | undefined,
  event: InboxEvent | undefined,
  mode: MailMode,
) {
  if (mode === "forward" || !conv) return { to: "", cc: "", bcc: "" };
  const own = new Set(
    [conv.sender, event?.sender]
      .map((address) => address?.toLowerCase())
      .filter(Boolean),
  );
  const to =
    event && !event.outgoing && event.replyTo?.length
      ? event.replyTo
      : mode === "replyAll" && event?.outgoing && event.to?.length
        ? event.to
        : [conv.lead.email];
  const cc =
    mode === "replyAll" && event
      ? [
          ...new Set([
            ...(event.outgoing ? [] : (event.to ?? [])),
            ...(event.cc ?? []),
          ]),
        ].filter(
          (address) => !own.has(address.toLowerCase()) && !to.includes(address),
        )
      : [];
  return { to: to.join(", "), cc: cc.join(", "), bcc: "" };
}
function readFile(file: File): Promise<MailAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve({
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        data: String(reader.result).split(",")[1] ?? "",
      });
    reader.onerror = () =>
      reject(new Error("The attachment could not be read."));
    reader.readAsDataURL(file);
  });
}
export function MailComposer({
  conv,
  userId,
  target,
  changed,
  onLink,
  initialReply,
  fixedRecipient,
}: {
  conv?: Conversation;
  userId: string;
  target: ComposeTarget | null;
  changed: () => void;
  onLink?: (key: string) => void;
  initialReply?: boolean;
  fixedRecipient?: { key: string; email: string };
}) {
  const cache = useQueryClient();
  const recipientsListId = useId();
  // A corrected pipeline address must never inherit another recipient’s draft.
  const key = "new-dawn:mail-draft:" + JSON.stringify(fixedRecipient
    ? [userId, "pipeline", fixedRecipient.key, fixedRecipient.email]
    : [userId, conv?.lead.key ?? "new"]);
  const recipient = fixedRecipient?.email ?? conv?.lead.email ?? "";
  const newDraft = () => ({ ...defaultDraft(conv), to: recipient });
  const [saved] = useState(() => readDraft(key, conv));
  const [draft, setDraft] = useState<Draft>(() =>
    fixedRecipient && saved?.to !== recipient ? newDraft() : saved ?? newDraft()
  );
  const [expanded, setExpanded] = useState(!conv || !!saved || !!initialReply);
  const [notice, setNotice] = useState("");
  const [linkAddress, setLinkAddress] = useState("");
  const [schedule, setSchedule] = useState(
    !!(saved?.sendAt || saved?.remindAt),
  );
  const [copies, setCopies] = useState(!!(saved?.cc || saved?.bcc));
  const [reading, setReading] = useState(false);
  const [search, setSearch] = useState("");
  const [undo, setUndo] = useState<{
    id: string;
    draft: Draft;
    until: number;
  } | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const toInput = useRef<HTMLInputElement>(null);
  const latestReply = [...(conv?.events ?? [])]
    .reverse()
    .find((event) => !event.outgoing && canReply(event));
  const parent = conv?.events.find((event) => event.id === draft.chosen);
  const presence = useReplyPresence(conv?.replyTicket,
    expanded && !!parent && (draft.mode === "reply" || draft.mode === "replyAll"));
  const originalInstant = !!parent?.id.startsWith("inst:") && draft.mode !== "forward";
  const originalSender = originalInstant ? parent?.sender : (conv?.sender ?? "franchising@newdawnfranchising.com");
  const workEmail = userId.trim().toLowerCase();
  const canChooseWork = workEmail.endsWith("@newdawnfranchising.com") && workEmail !== "franchising@newdawnfranchising.com";
  const instant = originalInstant && !draft.workSender;
  const workMailbox = useQuery({
    queryKey: ["staff-mailboxes", userId],
    queryFn: async () => {
      const response = await fetch("/api/crm/mailboxes", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not check work Gmail.");
      return response.json() as Promise<{ accounts: { email: string; provider: string }[] }>;
    },
    enabled: expanded && !!draft.workSender,
    refetchOnWindowFocus: "always",
    retry: false,
  });
  const needsConnection = !!draft.workSender && (draft.workSender !== workEmail ||
    !workMailbox.data?.accounts?.some(a => a.provider === "google" && a.email.toLowerCase() === workEmail));
  const needsShared = conv?.senderConfigured === false && !instant && !draft.workSender;
  const edit = (updates: Partial<Draft>) => {
    setNotice("");
    setDraft((current) => ({ ...current, ...updates }));
  };
  const focus = () => {
    setExpanded(true);
    requestAnimationFrame(() => input.current?.focus());
  };
  const changedDraft = !!(
    draft.workSender ||
    draft.body ||
    draft.templateLabel ||
    draft.cc ||
    draft.bcc ||
    draft.attachments.length ||
    draft.trackReads ||
    draft.sendAt ||
    draft.remindAt ||
    draft.subject !== (conv ? defaultSubject : "") ||
    draft.to !== recipient
  );
  useEffect(() => {
    saveDraft(key, changedDraft ? draft : undefined);
  }, [key, draft, changedDraft]);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(
      () => setUndo(null),
      Math.max(0, undo.until - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [undo]);
  function begin(next: ComposeTarget) {
    const { event, mode } = next;
    if (next.dylanIntro && conv && mode === "new") {
      if (conv.blocked || conv.lead.status !== "needs_reply") {
        setNotice("This lead is no longer waiting for an introduction.");
        setExpanded(true);
        return;
      }
      if (changedDraft && !window.confirm("Replace the existing draft and its recipients, attachments and schedule with Dylan’s introduction?")) {
        focus();
        return;
      }
      setDraft({
        ...defaultDraft(conv),
        templateLabel: introTemplate.label,
        subject: introTemplate.subject,
        body: templateBody(introTemplate.message, conv.lead.name),
      });
      setCopies(false);
      setSchedule(false);
      setNotice("");
      focus();
      return;
    }
    if (
      mode === "forward" &&
      draft.body.trim() &&
      !window.confirm("Replace this draft with the forwarded message?")
    )
      return;
    const addresses = addressDraft(conv, event, mode);
    setCopies(!!addresses.cc);
    setNotice("");
    setDraft((current) => ({
      ...current,
      ...addresses,
      origin: next.origin ?? current.origin,
      chosen: event?.id ?? null,
      forwardFiles:
        mode === "forward"
          ? (event?.files
              ?.filter((file) => file.available)
              .map((file) => file.id) ?? [])
          : [],
      mode,
      ...(mode === "forward" && event
        ? {
            subject: /^fw(d)?:/i.test(event.subject)
              ? event.subject
              : "Fwd: " + event.subject,
            body: quoteForward(event),
            templateLabel: "",
          }
        : {
            subject: event
              ? /^re:/i.test(event.subject)
                ? event.subject
                : "Re: " + event.subject
              : conv
                ? defaultSubject
                : "",
          }),
    }));
    setExpanded(true);
    requestAnimationFrame(() =>
      mode === "forward" ? toInput.current?.focus() : input.current?.focus(),
    );
  }
  const lastTarget = useRef<ComposeTarget | null>(null);
  useEffect(() => {
    if (target && target !== lastTarget.current) {
      lastTarget.current = target;
      begin(target);
    }
  }, [target]);
  const directory = useQuery({
    queryKey: ["mail-recipient-suggestions", search],
    queryFn: () =>
      api<DirectoryPage>("/contacts?" + new URLSearchParams({ q: search })),
    enabled: expanded && search.length >= 2,
    staleTime: 30000,
  });
  const invalidate = () => {
    changed();
    void cache.invalidateQueries({ queryKey: ["/api/crm/inbox/outbox"] });
  };
  const queue = useMutation({
    mutationFn: async (submitted: Draft) => {
      const addresses = split(submitted.to);
      const sendAt = submitted.sendAt ? new Date(submitted.sendAt) : null;
      const remindAt = submitted.remindAt ? new Date(submitted.remindAt) : null;
      if (!addresses.length) throw new Error("Enter at least one recipient.");
      if (sendAt && sendAt.getTime() <= Date.now())
        throw new Error("Choose a future delivery time.");
      if (
        remindAt &&
        remindAt.getTime() <= (sendAt?.getTime() ?? Date.now() + 10000)
      )
        throw new Error("Set the reminder after delivery.");
      return api<OutboxItem>("/outbox", {
        key: conv?.lead.key ?? "email:" + addresses[0],
        origin: submitted.origin,
        workSender: submitted.workSender,
        parent: submitted.chosen,
        mode: submitted.mode,
        to: addresses,
        cc: split(submitted.cc),
        bcc: split(submitted.bcc),
        attachments: submitted.attachments,
        forwardFiles: submitted.forwardFiles,
        trackReads:
          submitted.trackReads &&
          new Set([
            ...split(submitted.to),
            ...split(submitted.cc),
            ...split(submitted.bcc),
          ]).size === 1,
        requestId: submitted.id,
        subject: submitted.subject,
        text: submitted.body,
        hasTemplateSignature: !!submitted.templateLabel,
        sendAt: sendAt?.toISOString(),
        remindAt: remindAt?.toISOString(),
      });
    },
    onSuccess: (job, submitted) => {
      saveDraft(key);
      setUndo({
        id: job.id,
        draft: submitted,
        until: Math.min(Date.parse(job.sendAt), Date.now() + 10000),
      });
      setNotice(
        submitted.sendAt
          ? "Scheduled for " + new Date(job.sendAt).toLocaleString() + "."
          : "Queued for delivery.",
      );
      setDraft(newDraft());
      setExpanded(!conv);
      setCopies(false);
      setSchedule(false);
      invalidate();
    },
    onError: (error) => setNotice(error.message),
  });
  const cancel = useMutation({
    mutationFn: async (item: NonNullable<typeof undo>) => {
      await api("/outbox/" + encodeURIComponent(item.id) + "/cancel", {});
      return item;
    },
    onSuccess: (item) => {
      setDraft({ ...item.draft, id: crypto.randomUUID() });
      setCopies(!!(item.draft.cc || item.draft.bcc));
      setSchedule(!!(item.draft.sendAt || item.draft.remindAt));
      setUndo(null);
      setNotice("Send cancelled. Draft restored.");
      focus();
      invalidate();
    },
    onError: (error) => setNotice(error.message),
  });
  const link = useMutation({
    mutationFn: () =>
      api<{ key: string }>("/address", {
        key: conv?.lead.key,
        email: linkAddress,
      }),
    onSuccess: (r) => onLink?.(r.key),
  });
  const insert = useCallback((text: string) => {
    const current = input.current;
    const at = current?.selectionStart ?? 0;
    const end = current?.selectionEnd ?? at;
    setDraft((old) => ({
      ...old,
      body: old.body.slice(0, at) + text + old.body.slice(end),
    }));
    requestAnimationFrame(() => {
      input.current?.focus();
      input.current?.setSelectionRange(at + text.length, at + text.length);
    });
  }, []);
  async function attach(files: File[]) {
    const existingBytes = draft.attachments.reduce(
      (total, item) =>
        total +
        Math.floor((item.data.length * 3) / 4) -
        (item.data.match(/=*$/)?.[0].length ?? 0),
      0,
    );
    if (
      files.length + draft.attachments.length > 8 ||
      files.reduce((n, file) => n + file.size, existingBytes) > MAX_MAIL_BYTES
    ) {
      setNotice("Choose up to eight files, totaling 5 MB or less.");
      return;
    }
    setReading(true);
    try {
      const next = await Promise.all(files.map(readFile));
      edit({ attachments: [...draft.attachments, ...next] });
    } catch {
      setNotice("The attachment could not be read.");
    } finally {
      setReading(false);
    }
  }
  const declinedIntro = draft.templateLabel === introTemplate.label && conv?.lead.status === "declined";
  const usable =
    !queue.isPending &&
    !reading &&
    !conv?.blocked && !declinedIntro &&
    !needsShared && !needsConnection;
  const renderNotice =
    notice || undo ? (
      <div className="li-delivery-notice" role="status">
        {notice}{" "}
        {undo && (
          <button
            type="button"
            onClick={() => {
              if (
                !changedDraft ||
                window.confirm(
                  "Cancel the queued send and replace this draft with its contents?",
                )
              )
                cancel.mutate(undo);
            }}
            disabled={cancel.isPending}
          >
            Undo send
          </button>
        )}
      </div>
    ) : null;
  return (
    <>
      {presence.indicator}
      <InboxAssistant
        key={conv?.lead.key ?? "compose"}
        version={conv?.events.at(-1)?.id}
        target={conv ? { leadKey: conv.lead.key } : { compose: true }}
        draft={draft.body}
        allowDraft={!conv || (!conv.blocked && !!conv.lead.email)}
        onDraft={(body: string) => {
          edit({ body, templateLabel: "" });
          focus();
        }}
      />
      <div className="li-compose">
        {renderNotice}
        {conv?.blocked ? (
          <p>This lead is on the do-not-contact list.</p>
        ) : conv && !conv.lead.email ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              link.mutate();
            }}
          >
            <label>
              Add an email to contact this lead
              <input
                type="email"
                required
                value={linkAddress}
                onChange={(event) => setLinkAddress(event.target.value)}
              />
            </label>
            <button className="li-primary" disabled={link.isPending}>
              Save email
            </button>
            {link.error && <p role="alert">{link.error.message}</p>}
          </form>
        ) : !expanded ? (
          <div className="li-reply-bar">
            {(latestReply || parent) && (
              <button
                className="li-reply-link"
                onClick={() => begin({ mode: "new" })}
              >
                <SquarePen size={15} />
                New email
              </button>
            )}
            <button
              className="li-primary"
              onClick={() =>
                changedDraft
                  ? focus()
                  : begin({
                      mode: latestReply ? "reply" : "new",
                      event: latestReply,
                    })
              }
            >
              <Reply size={15} />
              {changedDraft
                ? "Resume draft"
                : latestReply
                  ? "Reply"
                  : "Compose"}{" "}
              <kbd>R</kbd>
            </button>
          </div>
        ) : (
          <form
            onFocusCapture={presence.noteActivity}
            onInputCapture={presence.noteActivity}
            onSubmit={(event) => {
              event.preventDefault();
              if (usable && draft.body.trim()) queue.mutate(draft);
            }}
            onKeyDown={(event) => {
              if (
                (event.metaKey || event.ctrlKey) &&
                event.key === "Enter" &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                event.currentTarget.requestSubmit();
              }
            }}
          >
            <fieldset
              className="li-compose-fields"
              disabled={queue.isPending || cancel.isPending}
            >
              <div className="li-composetitle">
                <b>
                  {draft.mode === "forward"
                    ? "Forward"
                    : draft.mode === "replyAll"
                      ? "Reply all"
                      : draft.mode === "reply"
                        ? "Reply"
                        : "New email"}
                </b>
                {canChooseWork ? (
                  <label className="li-from">
                    From
                    <select aria-label="From" value={draft.workSender ?? ""}
                      onChange={event => {
                        const workSender = event.target.value || undefined;
                        const template = leadEmailTemplates.find(t => t.label === draft.templateLabel);
                        const name = conv?.lead.name ?? "";
                        // Only reformat an untouched template. Preserve all hand-written edits.
                        const untouched = template && draft.body === templateBody(template.message, name, draft.workSender);
                        edit({ workSender, ...(untouched ? { body: templateBody(template.message, name, workSender) } : {}) });
                        if (template && !untouched) setNotice("Check your signature before sending from this address.");
                      }}>
                      <option value="">{originalSender}{originalInstant ? " (Instantly)" : ""}</option>
                      <option value={workEmail}>{workEmail}</option>
                    </select>
                  </label>
                ) : <span>From {originalSender}</span>}
                {conv && (
                  <button
                    type="button"
                    className="li-collapse"
                    aria-label="Minimize composer"
                    onClick={() => setExpanded(false)}
                  >
                    <ChevronDown size={16} />
                  </button>
                )}
              </div>
              <div className="li-address-line">
                <label>
                  To
                  <input
                    ref={toInput}
                    readOnly={!!fixedRecipient}
                    type="email"
                    multiple
                    required
                    autoComplete="off"
                    list={recipientsListId}
                    value={draft.to}
                    onChange={(event) => {
                      edit({ to: event.target.value });
                      setSearch(
                        event.target.value.split(",").pop()?.trim() ?? "",
                      );
                    }}
                  />
                </label>
                <button
                  type="button"
                  aria-expanded={copies}
                  onClick={() => setCopies(!copies)}
                >
                  Cc / Bcc
                </button>
              </div>
              <datalist id={recipientsListId}>
                {directory.data?.contacts
                  .filter((contact) => contact.email)
                  .map((contact) => (
                    <option key={contact.key} value={contact.email}>
                      {contact.name}
                    </option>
                  ))}
              </datalist>
              {copies && (
                <div className="li-copy-fields">
                  {(["cc", "bcc"] as const).map((field) => (
                    <label key={field}>
                      {field === "cc" ? "Cc" : "Bcc"}
                      <input
                        type="email"
                        multiple
                        value={draft[field]}
                        onChange={(event) =>
                          edit({ [field]: event.target.value })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
              <label>
                Subject
                <input
                  required
                  maxLength={400}
                  value={draft.subject}
                  readOnly={!!parent && draft.mode !== "forward"}
                  onChange={(event) => edit({ subject: event.target.value })}
                />
              </label>
              <div className="li-compose-tools">
                <label className="li-template">
                  Template
                  <select
                    value={draft.templateLabel}
                    onChange={(event) => {
                      const next = leadEmailTemplates.find(
                        (template) => template.label === event.target.value,
                      );
                      if (
                        (draft.body.trim() ||
                          draft.subject !== (conv ? defaultSubject : "")) &&
                        !window.confirm("Replace the draft with this template?")
                      )
                        return;
                      edit({
                        templateLabel: next?.label ?? "",
                        body: next
                          ? templateBody(next.message, conv?.lead.name ?? "", draft.workSender)
                          : "",
                        ...(parent
                          ? {}
                          : {
                              subject:
                                next?.subject ?? (conv ? defaultSubject : ""),
                            }),
                      });
                    }}
                  >
                    <option value="">Write your own</option>
                    {leadEmailTemplates.filter(template =>
                      template !== introTemplate || (draft.mode === "new" && !draft.workSender && conv?.lead.status !== "declined") ||
                      draft.templateLabel === introTemplate.label
                    ).map((template) => (
                      <option key={template.label}>{template.label}</option>
                    ))}
                  </select>
                </label>
                <SnippetPicker
                  userId={userId}
                  contact={conv?.lead ?? { email: split(draft.to)[0] }}
                  onInsert={insert}
                />
              </div>
              <textarea
                ref={input}
                aria-label="Email message"
                placeholder="Write your email…"
                required
                maxLength={50000}
                value={draft.body}
                onChange={(event) => edit({ body: event.target.value })}
              />
              {!instant && (
                <label className="li-attach">
                  <Paperclip size={14} />
                  {reading ? "Reading files…" : "Attach files"}
                  <input
                    type="file"
                    multiple
                    disabled={reading}
                    onChange={(event) => {
                      void attach(Array.from(event.target.files ?? []));
                      event.target.value = "";
                    }}
                  />
                </label>
              )}
              {draft.mode === "forward" && parent?.files?.length ? (
                <div className="li-forward-files">
                  {parent.files.map((file) => (
                    <label className="li-read-toggle" key={file.id}>
                      <input
                        type="checkbox"
                        disabled={!file.available}
                        checked={draft.forwardFiles.includes(file.id)}
                        onChange={(event) =>
                          edit({
                            forwardFiles: event.target.checked
                              ? [...draft.forwardFiles, file.id]
                              : draft.forwardFiles.filter(
                                  (id) => id !== file.id,
                                ),
                          })
                        }
                      />
                      {file.name}
                      {!file.available && " · reattach from original mailbox"}
                    </label>
                  ))}
                </div>
              ) : null}
              {draft.attachments.length > 0 && (
                <ul className="li-files">
                  {draft.attachments.map((file, i) => (
                    <li key={i}>
                      {file.filename}
                      <button
                        type="button"
                        aria-label={"Remove " + file.filename}
                        onClick={() =>
                          edit({
                            attachments: draft.attachments.filter(
                              (_, index) => i !== index,
                            ),
                          })
                        }
                      >
                        <X size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {instant && draft.attachments.length > 0 && (
                <p role="alert">
                  Remove attachments or compose a new email to use the
                  franchising mailbox.
                </p>
              )}
              {needsConnection && (
                <p role="status">
                  {workMailbox.isFetching ? "Checking work Gmail…" : <>
                    {workMailbox.isError ? "Could not check Gmail. " : "Connect your work Gmail to send from this address. "}
                    <a href="/crm/mailboxes?manage=1" target="_blank" rel="noopener noreferrer">Connect with Google</a>
                    {" · "}<button type="button" className="li-reply-link" onClick={() => void workMailbox.refetch()}>Check again</button>
                  </>}
                </p>
              )}
              {declinedIntro && <p role="alert">This lead declined. Dylan’s introduction is disabled.</p>}
              {needsShared && (
                <p role="status">
                  Connect the franchising mailbox before sending.
                </p>
              )}
              {new Set([
                ...split(draft.to),
                ...split(draft.cc),
                ...split(draft.bcc),
              ]).size === 1 && (
                <label className="li-read-toggle">
                  <input
                    type="checkbox"
                    checked={draft.trackReads}
                    onChange={(event) =>
                      edit({ trackReads: event.target.checked })
                    }
                  />{" "}
                  Track image opens for this email
                </label>
              )}
              {schedule && (
                <div className="li-schedule-fields">
                  <label>
                    Send later
                    <input
                      type="datetime-local"
                      value={draft.sendAt}
                      onChange={(event) => edit({ sendAt: event.target.value })}
                    />
                  </label>
                  <SendTimeSuggestion
                    recipient={[draft.to, draft.cc, draft.bcc].filter(Boolean).join(",")}
                    activity={(conv?.events ?? [])
                      .filter(event => !event.outgoing && (event.source === "Email" || event.source === "Cold email"))
                      .map(event => ({ from: event.email, date: event.at }))}
                    choose={value => edit({ sendAt: value })}
                  />
                  <label>
                    Remind me if no reply
                    <input
                      type="datetime-local"
                      value={draft.remindAt}
                      onChange={(event) =>
                        edit({ remindAt: event.target.value })
                      }
                    />
                  </label>
                </div>
              )}
              <div className="li-sendrow">
                <button
                  type="button"
                  className="li-reply-link"
                  aria-expanded={schedule}
                  onClick={() => setSchedule(!schedule)}
                >
                  <Clock3 size={15} /> Schedule &amp; remind
                </button>
                <button
                  className="li-primary"
                  disabled={
                    !usable ||
                    !draft.body.trim() ||
                    !draft.to.trim() ||
                    (instant && !!draft.attachments.length)
                  }
                >
                  <Send size={14} />
                  {queue.isPending
                    ? "Queuing…"
                    : draft.sendAt
                      ? "Schedule email"
                      : "Send email"}
                </button>
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </>
  );
}
