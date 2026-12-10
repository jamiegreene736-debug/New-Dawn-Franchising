import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ChevronRight,
  FileText,
  Layers,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  sources,
  leadStatuses,
  statusLabels,
  leadTypes,
  leadTypeLabels,
} from "@shared/lead-inbox";
import {
  defaultSplit,
  renderSnippet,
  snippetVariables,
  variableLabels,
  type PersonalSetting,
  type SavedSnippet,
  type SnippetValues,
  type SnippetVariable,
  type SplitRule,
} from "@shared/mail-personalization";
import { AppearanceControls, type MailAppearance } from "./mail-appearance";
import { InstantIntroSettingsButton } from "./instant-intro-settings";
import NotificationPreferences from "./notification-preferences";
import "./mail-personalization.css";

const endpoint = "/api/crm/mail-preferences";
const settingKey = (item: PersonalSetting) => item.sharedBy ? item.sharedBy + "/" + item.id : item.id;
export function useMailPreferences(userId: string) {
  return useQuery<PersonalSetting[]>({
    queryKey: ["mail-preferences", userId],
    queryFn: async ({ signal }) => {
      const response = await fetch(endpoint, { signal });
      if (!response.ok)
        throw new Error("Couldn’t load your personal mail settings.");
      return response.json();
    },
    enabled: Boolean(userId),
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  });
}

function Field({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: [string, string][];
  value: string;
  change: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <select aria-label={label} value={value} onChange={(e) => change(e.target.value)}>
        {options.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
const asOptions = (values: readonly string[]): [string, string][] =>
  values.map((value) => [value, value]);
const folderOptions: [string, string][] = [
  ["inbox", "Inbox"],
  ["snoozed", "Snoozed"],
  ["done", "Done"],
];
export function SettingEditor({
  initial,
  close,
  saved,
  userId,
}: {
  initial: PersonalSetting;
  close: () => void;
  saved?: (item: PersonalSetting) => void;
  userId: string;
}) {
  const [draft, setDraft] = useState(initial);
  const cache = useQueryClient();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      const { id, ...payload } = draft;
      const response = await fetch(endpoint + "/" + id, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.message ?? "Couldn’t save this setting.");
      }
      return (await response.json()) as PersonalSetting;
    },
    onSuccess: (item) => {
      cache.setQueryData<PersonalSetting[]>(
        ["mail-preferences", userId],
        (prev) =>
          [...(prev ?? []).filter((entry) => settingKey(entry) !== item.id), item].sort(
            (a, b) => a.name.localeCompare(b.name),
          ),
      );
      saved?.(item);
      close();
    },
  });
  function rule<K extends keyof SplitRule>(key: K, value: SplitRule[K]) {
    if (draft.kind === "split")
      setDraft({ ...draft, rule: { ...draft.rule, [key]: value } });
  }
  function variable(key: string) {
    if (draft.kind !== "snippet") return;
    const textarea = bodyRef.current;
    const at = textarea?.selectionStart ?? draft.body.length,
      end = textarea?.selectionEnd ?? at;
    const token = "{{" + key + "}}";
    setDraft({
      ...draft,
      body: draft.body.slice(0, at) + token + draft.body.slice(end),
    });
    requestAnimationFrame(() => {
      textarea?.focus();
      textarea?.setSelectionRange(at + token.length, at + token.length);
    });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) close();
      }}
    >
      <DialogContent className="mp-dialog" aria-describedby={undefined}>
        <DialogTitle>
          {draft.kind === "split" ? "Inbox split" : "Email snippet"}
        </DialogTitle>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (!mutation.isPending) mutation.mutate();
          }}
        >
          <label>
            Name
            <input
              value={draft.name}
              required
              maxLength={80}
              autoFocus
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </label>
          {draft.kind === "split" ? (
            <>
              <div className="mp-fields">
                <Field
                  label="Folder"
                  options={folderOptions}
                  value={draft.rule.folder}
                  change={(v) => rule("folder", v as SplitRule["folder"])}
                />
                <Field
                  label="Source"
                  options={[["", "Any source"], ...asOptions(sources)]}
                  value={draft.rule.source}
                  change={(v) => rule("source", v as SplitRule["source"])}
                />
                <Field
                  label="Status"
                  options={[
                    ["", "Any status"],
                    ...leadStatuses.map((v): [string, string] => [
                      v,
                      statusLabels[v],
                    ]),
                  ]}
                  value={draft.rule.status}
                  change={(v) => rule("status", v as SplitRule["status"])}
                />
                <Field
                  label="Lead type"
                  options={[
                    ["", "Any lead type"],
                    ...leadTypes.map((v): [string, string] => [
                      v,
                      leadTypeLabels[v],
                    ]),
                  ]}
                  value={draft.rule.leadType}
                  change={(v) => rule("leadType", v as SplitRule["leadType"])}
                />
              </div>
              <label>
                Search terms
                <input
                  maxLength={200}
                  value={draft.rule.q}
                  onChange={(e) => rule("q", e.target.value)}
                />
              </label>
              <Field
                label="Order"
                options={[
                  ["newest", "Newest first"],
                  ["oldest", "Oldest first"],
                  ["name", "Name A–Z"],
                ]}
                value={draft.rule.sort}
                change={(v) => rule("sort", v as SplitRule["sort"])}
              />
            </>
          ) : (
            <>
              <label>
                Snippet text
                <textarea
                  ref={bodyRef}
                  rows={6}
                  required
                  maxLength={12000}
                  value={draft.body}
                  onChange={(e) => setDraft({ ...draft, body: e.target.value })}
                />
              </label>
              <div className="mp-variables" aria-label="Insert a variable">
                {Object.entries(variableLabels).map(([key, label]) => (
                  <button key={key} type="button" onClick={() => variable(key)}>
                    {label}
                  </button>
                ))}
              </div>
              <Field label="Who can use this snippet?" options={[["private", "Just me"], ["team", "All New Dawn staff"]]}
                value={draft.visibility ?? "private"}
                change={(v) => setDraft({ ...draft, visibility: v === "team" ? "team" : "private" })} />
            </>
          )}
          {mutation.isError && <p role="alert">{mutation.error.message}</p>}
          <div className="mp-buttons">
            <button type="button" onClick={close} disabled={mutation.isPending}>
              Cancel
            </button>
            <button
              className="mp-primary"
              disabled={
                mutation.isPending ||
                !draft.name.trim() ||
                (draft.kind === "snippet" && !draft.body.trim())
              }
            >
              {mutation.isPending ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function newSplit(rule: SplitRule = defaultSplit): PersonalSetting {
  return { id: crypto.randomUUID(), kind: "split", name: "", rule };
}
export function MailSettings({ userId, appearance }: { userId: string; appearance: MailAppearance }) {
  const prefs = useMailPreferences(userId);
  const cache = useQueryClient();
  const [editing, setEditing] = useState<PersonalSetting | null>(null);
  const [deleting, setDeleting] = useState<PersonalSetting | null>(null);
  const [, navigate] = useLocation();
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(endpoint + "/" + id, { method: "DELETE" });
      if (!res.ok) throw new Error("Couldn’t delete this setting.");
      return id;
    },
    onSuccess: (id) => {
      cache.setQueryData<PersonalSetting[]>(
        ["mail-preferences", userId],
        (prev) => (prev ?? []).filter((p) => settingKey(p) !== id),
      );
      setDeleting(null);
    },
  });
  return (
    <main className="mp-page">
      <header>
        <h1>Mail preferences</h1>

      </header>
      <AppearanceControls appearance={appearance} />
      <InstantIntroSettingsButton userId={userId} />
      {prefs.isError && (
        <p role="alert">
          {prefs.error.message}{" "}
          <button onClick={() => prefs.refetch()}>Retry</button>
        </p>
      )}
      {(["split", "snippet"] as const).map((kind) => {
        const split = kind === "split",
          items = (prefs.data ?? []).filter((p) => p.kind === kind),
          Icon = split ? Layers : FileText;
        return (
          <section key={kind}>
            <header>
              <h2>
                <Icon size={18} />
                {split ? "Inbox splits" : "Email snippets"}
              </h2>
              <button
                onClick={() =>
                  setEditing(
                    split
                      ? newSplit()
                      : {
                          id: crypto.randomUUID(),
                          kind: "snippet",
                          name: "",
                          body: "",
                        },
                  )
                }
              >
                <Plus size={14} />
                New {kind}
              </button>
            </header>
            {prefs.isPending ? (
              <p>Loading…</p>
            ) : !items.length && !prefs.isError ? (
              <p>
                {split
                  ? "Save a set of filters to jump straight to the leads you need."
                  : "Save a passage you use regularly and insert it in any email."}
              </p>
            ) : (
              items.map((item) => (
                <div key={settingKey(item)} className="mp-item">
                  <div>
                    <strong>{item.name}</strong>
                    {item.kind === "snippet" && item.visibility === "team" && (
                      <small>{item.sharedBy ? "Shared by " + item.sharedBy : "Shared with all staff"}</small>
                    )}
                    <small>
                      {item.kind === "snippet"
                        ? item.body
                        : [
                            folderOptions.find(
                              ([key]) => key === item.rule.folder,
                            )?.[1],
                            item.rule.source,
                            item.rule.status && statusLabels[item.rule.status],
                            item.rule.leadType &&
                              leadTypeLabels[item.rule.leadType],
                            item.rule.q,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </small>
                  </div>
                  {item.kind === "split" && (
                    <button
                      title="Open split"
                      aria-label={"Open " + item.name}
                      onClick={() => navigate("/crm?split=" + item.id)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  )}
                  {!item.sharedBy && (
                    <>
                      <button
                        title="Edit"
                        aria-label={"Edit " + item.name}
                        onClick={() => setEditing(item)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        title="Delete"
                        aria-label={"Delete " + item.name}
                        onClick={() => {
                          remove.reset();
                          setDeleting(item);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </>
                  )}
                </div>
              ))
            )}
          </section>
        );
      })}
      <NotificationPreferences/>
      {editing && (
        <SettingEditor
          userId={userId}
          initial={editing}
          close={() => setEditing(null)}
        />
      )}
      {deleting && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open && !remove.isPending) setDeleting(null);
          }}
        >
          <DialogContent className="mp-dialog" aria-describedby={undefined}>
            <DialogTitle>Delete “{deleting.name}”?</DialogTitle>
            {remove.isError && <p role="alert">{remove.error.message}</p>}
            <div className="mp-buttons">
              <button
                type="button"
                disabled={remove.isPending}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>
              <button
                className="mp-primary"
                disabled={remove.isPending}
                onClick={() => remove.mutate(deleting.id)}
              >
                Delete
              </button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </main>
  );
}

export function SnippetPicker({
  userId,
  contact,
  onInsert,
}: {
  userId: string;
  contact: { name?: string; email?: string; phone?: string };
  onInsert: (text: string) => void;
}) {
  const prefs = useMailPreferences(userId);
  const snippets = (prefs.data ?? []).filter(
    (s): s is SavedSnippet => s.kind === "snippet",
  );
  const [snippet, setSnippet] = useState<SavedSnippet | null>(null);
  const [create, setCreate] = useState<PersonalSetting | null>(null);
  const [extra, setExtra] = useState<SnippetValues>({});
  const parts = contact.name?.trim().split(/\s+/) ?? [];
  const values: SnippetValues = {
    full_name: contact.name,
    first_name: parts[0],
    last_name: parts.slice(1).join(" "),
    email: contact.email,
    phone: contact.phone,
    sender_name: (userId.split("@")[0] || "")
      .split(/[._-]+/)
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" "),
  };
  const missing = snippet
    ? (snippetVariables(snippet.body) as SnippetVariable[]).filter(
        (k) => !values[k]?.trim(),
      )
    : [];
  function insert(item: SavedSnippet) {
    if (
      snippetVariables(item.body).some(
        (k) => !values[k as SnippetVariable]?.trim(),
      )
    ) {
      setExtra({});
      setSnippet(item);
      return;
    }
    onInsert(renderSnippet(item.body, values));
    setSnippet(null);
  }
  return (
    <>
      <label className="li-template">
        Email snippet
        <select
          aria-label="Email snippet"
          value=""
          onChange={(e) => {
            if (e.target.value === "+")
              setCreate({
                kind: "snippet",
                name: "",
                body: "",
                id: crypto.randomUUID(),
              });
            else {
              const chosen = snippets.find((s) => settingKey(s) === e.target.value);
              if (chosen) insert(chosen);
            }
          }}
        >
          <option value="">Insert a snippet…</option>
          {snippets.map((s) => (
            <option key={settingKey(s)} value={settingKey(s)}>
              {s.name}{s.visibility === "team" ? " · Team" : ""}
            </option>
          ))}
          <option value="+">Create snippet…</option>
        </select>
      </label>
      {prefs.isError && (
        <small role="alert">
          Snippets unavailable.{" "}
          <button type="button" onClick={() => prefs.refetch()}>
            Retry
          </button>
        </small>
      )}
      {create && (
        <SettingEditor
          initial={create}
          userId={userId}
          close={() => setCreate(null)}
          saved={(item) => {
            if (item.kind === "snippet") insert(item);
          }}
        />
      )}
      {snippet && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setSnippet(null);
          }}
        >
          <DialogContent className="mp-dialog" aria-describedby={undefined}>
            <DialogTitle>Complete “{snippet.name}”</DialogTitle>
            {missing.map((key) => (
              <label key={key}>
                {variableLabels[key]}
                <input
                  value={extra[key] ?? ""}
                  onChange={(e) =>
                    setExtra({ ...extra, [key]: e.target.value })
                  }
                />
              </label>
            ))}
            <button
              type="button"
              className="mp-primary"
              disabled={missing.some((k) => !extra[k]?.trim())}
              onClick={() => {
                onInsert(renderSnippet(snippet.body, { ...values, ...extra }));
                setSnippet(null);
              }}
            >
              Insert snippet
            </button>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
