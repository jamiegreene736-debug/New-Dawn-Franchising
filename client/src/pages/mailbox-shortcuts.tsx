import {introPeople} from "@shared/instant-intro";
import {bodyLinks} from "@shared/mail-formatted-body";
import parseAddress from "nodemailer/lib/addressparser";
import { useEffect, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MailMessage } from "@shared/staff-mailboxes";
import { providerGallery, type ProviderSplit } from "@shared/provider-splits";
import type { MailCommand } from "./mail-commands";

export function introRecipients(
  message: Pick<MailMessage, "from" | "to" | "cc">,
  self: string,
) {
  const unique = new Map<string, string>();
  for (const field of [message.from, message.to, message.cc]) {
    for (const person of parseAddress(field, { flatten: true })) {
      const address = person.address.trim();
      if (address.includes("@") && address.toLowerCase() !== self.toLowerCase())
        unique.set(address.toLowerCase(), address);
    }
  }
  return [...unique.values()];
}
export function messageLinks(text: string): string[] {
  const links = new Set<string>();
  for (const raw of text.match(/https?:\/\/[^\s<>"']+/gi) || []) {
    try {
      let value = raw.replace(/[.,;:!?]+$/g, "");
      while (
        value.endsWith(")") &&
        (value.match(/\)/g) || []).length > (value.match(/\(/g) || []).length
      )
        value = value.slice(0, -1);
      const url = new URL(value);
      if (!url.username && !url.password) links.add(url.href);
      if (links.size >= 30) break;
    } catch {}
  }
  return [...links];
}
export function quoteSelection(id: string) {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount !== 1)
    return "";
  const element = (node: Node | null) =>
    node instanceof Element ? node : node?.parentElement;
  const from = element(selection.anchorNode)?.closest<HTMLElement>(
    "[data-mail-body]",
  );
  const to = element(selection.focusNode)?.closest<HTMLElement>(
    "[data-mail-body]",
  );
  return from && from === to && from.dataset.mailBody === id
    ? selection.toString().trim().slice(0, 30000)
    : "";
}
export const quoteExcerpt = (value: string) =>
  value
    ? "\n\n" +
      value
        .split(/\r?\n/)
        .map((line) => "> " + line)
        .join("\n")
    : "";
export function instantCommands(
  message: MailMessage,
  account: string,
  accountEmail: string,
  notice: (s: string) => void,
  summaryOnly = false,
): MailCommand[] {
  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      notice("Copied to clipboard.");
    } catch {
      notice("Clipboard access is unavailable.");
    }
  };
  const link = new URL("/crm/mailboxes", location.origin);
  link.search = new URLSearchParams({
    account,
    thread: message.threadId,
  }).toString();
  const commands: MailCommand[] = [
    { label: "Copy conversation link", execute: () => void copy(link.href) },
    { label: "Copy email subject", execute: () => void copy(message.subject) },
  ];
  const recipients = introRecipients(message, accountEmail);
  for (const address of recipients)
    commands.push({
      label: "Copy address · " + address,
      execute: () => void copy(address),
    });
  if (summaryOnly) return commands;
  commands.push({label:"Copy email body",execute:() => void copy(message.body)});
  for (const url of new Set([...bodyLinks(message.formattedBody),...messageLinks(message.body)]))
    commands.push(
      {
        label: "Open link · " + url,
        execute: () => {
          window.open(url, "_blank", "noopener,noreferrer");
        },
      },
      { label: "Copy link · " + url, execute: () => void copy(url) },
    );
  for (const file of message.attachments) {
    const href =
      "/api/crm/mailboxes/" +
      encodeURIComponent(account) +
      "/attachments/" +
      encodeURIComponent(message.id) +
      "/" +
      encodeURIComponent(file.id) +
      "?" +
      new URLSearchParams({ name: file.name });
    commands.push({
      label: "Open attachment · " + file.name,
      execute: () => {
        window.open(href, "_blank", "noopener,noreferrer");
      },
    });
  }
  return commands;
}
export function MessageShortcuts({
  message,
  account,
  email,
  notice,
  quote,
  quickIntro,
  intro,
  children,
}: {
  message: MailMessage;
  account: string;
  email: string;
  notice: (value: string) => void;
  quote: (value: string) => void;
  children: ReactNode;
  quickIntro: () => void;
  intro: (to: string, bcc: string) => void;
}) {
  const [text, setText] = useState(""),
    [review, setReview] = useState(false);
  const people = introPeople(message, email).map(person => person.address);
  const [introducer, choose] = useState(people[0] || "");
  useEffect(() => {
    const changed = () => setText(quoteSelection(message.id));
    document.addEventListener("selectionchange", changed);
    return () => document.removeEventListener("selectionchange", changed);
  }, [message.id]);
  const to = people.filter((p) => p !== introducer).join(", ");
  return (
    <>
      {text && (
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => quote(text)}
        >
          Reply to selected text
        </button>
      )}
      <details className="sm-message-more" onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }} onKeyDown={event => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
        <summary aria-label="Message actions" title="Message actions"><MoreHorizontal size={16}/></summary>
        <div className="sm-message-more-panel">
          {children}
          {!message.isDraft && <>
            {instantCommands(message, account, email, notice).map((action, i) => (
              <button key={i} type="button" onClick={action.execute}>
                {action.label}
              </button>
            ))}
            {people.length >= 2 && <button type="button" onClick={quickIntro}>Instant Intro</button>}
            {people.length >= 2 && (
              <button type="button" onClick={() => setReview(true)}>
                Reply to introduction
              </button>
            )}
            {review && (
              <fieldset>
                <legend>Review introduction reply</legend>
                <label>
                  Move introducer to Bcc
                  <select
                    value={introducer}
                    onChange={(e) => choose(e.target.value)}
                  >
                    {people.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <p>To {to}</p>
                <p>Bcc {introducer}</p>
                <button
                  type="button"
                  onClick={() => {
                    if (to && people.includes(introducer)) {
                      intro(to, introducer);
                      setReview(false);
                    }
                  }}
                >
                  Create reply draft
                </button>
                <button type="button" onClick={() => setReview(false)}>
                  Cancel
                </button>
              </fieldset>
            )}
          </>}
        </div>
      </details>
    </>
  );
}

type SavedSplit = ProviderSplit & { id: string };
export function MailboxSplits({
  account,
  owner,
  apply,
  active,
}: {
  account: string;
  owner: string;
  apply: (rule: ProviderSplit | null) => void;
  active: ProviderSplit | null;
}) {
  const endpoint =
      "/api/crm/mailboxes/" + encodeURIComponent(account) + "/splits",
    key = ["provider-splits", owner, account];
  const cache = useQueryClient();
  const list = useQuery({
    queryKey: key,
    queryFn: async ({ signal }) => {
      const response = await fetch(endpoint, { signal, cache: "no-store" });
      if (!response.ok) throw Error("Could not load your mailbox splits.");
      return (await response.json()) as { items: SavedSplit[] };
    },
  });
  const [editing, setEditing] = useState<SavedSplit | null>(null);
  const update = useMutation({
    mutationFn: async ({
      id,
      rule,
    }: {
      id: string;
      rule: ProviderSplit | null;
    }) => {
      const res = await fetch(endpoint + "/" + encodeURIComponent(id), {
        method: rule ? "PUT" : "DELETE",
        headers: { "Content-Type": "application/json" },
        body: rule ? JSON.stringify(rule) : undefined,
      });
      if (!res.ok) throw Error("Could not save your mailbox splits.");
      return rule;
    },
    onSuccess: (rule) => {
      setEditing(null);
      apply(rule);
      void cache.invalidateQueries({ queryKey: key });
    },
  });
  const edit = (rule: ProviderSplit, id = crypto.randomUUID() as string) =>
    setEditing({ ...rule, id });
  return (
    <details className="sm-provider-splits">
      <summary>{active ? "Split · " + active.name : "Mailbox splits"}</summary>
      {active && <button onClick={() => apply(null)}>Clear split</button>}
      <fieldset>
        <legend>Split gallery</legend>
        {providerGallery.map((rule) => (
          <button key={rule.name} onClick={() => apply(rule)}>
            {rule.name}
          </button>
        ))}
        <button
          onClick={() =>
            edit({ ...providerGallery[0], name: "", unread: false })
          }
        >
          Create split
        </button>
      </fieldset>
      {list.error && <p role="alert">{list.error.message}</p>}
      {(list.data?.items || []).map(({ id, ...rule }) => (
        <div key={id}>
          <button onClick={() => apply(rule)}>{rule.name}</button>
          <button
            aria-label={"Edit " + rule.name}
            onClick={() => edit(rule, id)}
          >
            Edit
          </button>
        </div>
      ))}
      {editing && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const { id, ...rule } = editing;
            update.mutate({ id, rule });
          }}
        >
          <label>
            Split name
            <input
              required
              maxLength={80}
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
          </label>
          <label>
            Folder
            <select
              value={editing.folder}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  folder: e.target.value as ProviderSplit["folder"],
                })
              }
            >
              {["inbox", "all", "starred", "sent"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Search field
            <select
              value={editing.field}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  field: e.target.value as ProviderSplit["field"],
                })
              }
            >
              {["text", "from", "to", "subject"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            Contains
            <input
              maxLength={180}
              value={editing.query}
              onChange={(e) =>
                setEditing({ ...editing, query: e.target.value })
              }
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={editing.unread}
              onChange={(e) =>
                setEditing({ ...editing, unread: e.target.checked })
              }
            />
            Unread only
          </label>
          <button disabled={update.isPending}>Save split</button>
          {list.data?.items?.some((r) => r.id === editing.id) && (
            <button
              type="button"
              disabled={update.isPending}
              onClick={() => update.mutate({ id: editing.id, rule: null })}
            >
              Delete split
            </button>
          )}
          <button type="button" onClick={() => setEditing(null)}>
            Cancel
          </button>
        </form>
      )}
      {update.error && <p role="alert">{update.error.message}</p>}
    </details>
  );
}
