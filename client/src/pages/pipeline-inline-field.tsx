import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Deal } from "@shared/lead-pipeline";
import { normalizePhone } from "@shared/workspace-texts";

const PipelineCompose = lazy(() => import("./pipeline-compose"));
const labels = { name: "Name", email: "Email", phone: "Phone", role: "Title" };
const empty = { name: "Add name", email: "Add email", phone: "Add phone", role: "Add title" };

export function InlineField({
  deal,
  field,
  onOpenLead,
}: {
  deal: Deal;
  field: keyof typeof labels;
  onOpenLead?: (trigger: HTMLButtonElement) => void;
}) {
  const qc = useQueryClient();
  const fallback =
    field === "name" &&
    !deal.displayName &&
    (deal.name === deal.email ||
      deal.name === deal.phone ||
      deal.name === "Website visitor");
  const value = fallback ? "" : deal[field] || "";
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const contact = field === "email" || field === "phone";
  const [recipient, setRecipient] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  function stopClick() {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  }
  // Never retarget a pending click or open draft when the board refreshes.
  useEffect(() => {
    setRecipient(null);
    return stopClick;
  }, [deal.key, field, value]);
  const cancel = useRef(false);

  const save = useMutation({
    mutationFn: async (next: string) => {
      const response = await apiRequest(
        "POST",
        "/api/crm/inbox/pipeline-label",
        { key: deal.key, [field]: next },
      );
      if (!(await response.json()).ok) throw new Error("Not saved");
    },
    onSuccess: async () => {
      toast({
        title: field === "name" ? "Name saved" : "Saved",
        description: field === "name" ? undefined : labels[field] + " updated",
        duration: 2200,
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["lead-pipeline"] }),
        qc.invalidateQueries({ queryKey: ["lead-card", deal.key] }),
      ]);
      setDraft(null);
    },
    onError: (err: Error) => {
      setError(
        err.message.startsWith("400:")
          ? "Check the " + labels[field].toLowerCase() + " and try again."
          : "Not saved. Retry or press Escape to cancel.",
      );
    },
  });
  function edit() {
    stopClick();
    cancel.current = false;
    setError("");
    setDraft(value);
  }
  function finish() {
    if (cancel.current || draft === null || save.isPending) return;
    const next = draft.trim();
    if (next === value) {
      setDraft(null);
      return;
    }
    if (
      field === "email" &&
      next &&
      !/^[^\s<>,;@]+@[^\s<>,;@]+\.[^\s<>,;@]+$/.test(next)
    ) {
      setError("Enter a valid email address.");
      return;
    }
    if (field === "phone" && next && !normalizePhone(next)) {
      setError("Enter a 10-digit US number or include the country code.");
      return;
    }
    setError("");
    save.mutate(next);
  }
  if (draft !== null)
    return (
      <span className="nd-inline-edit">
        <input
          autoFocus
          aria-label={labels[field]}
          aria-invalid={!!error}
          type={field === "email" ? "email" : field === "phone" ? "tel" : "text"}
          autoComplete="off"
          maxLength={field === "email" ? 254 : field === "phone" ? 50 : 90}
          value={draft}
          readOnly={save.isPending}
          placeholder={empty[field]}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setDraft(e.target.value);
            setError("");
          }}
          onBlur={finish}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || save.isPending) return;
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              cancel.current = true;
              setDraft(null);
              setError("");
              requestAnimationFrame(() => {
                if (document.activeElement === document.body) trigger.current?.focus();
              });
            }
          }}
        />
        {save.isPending && <small role="status">Saving…</small>}
        {error && <small role="alert">{error}</small>}
      </span>
    );
  const action = field === "email" ? "Compose email" : "Send a text";
  const hint = contact
    ? value ? action + " · Double-click or press F2 to edit" : empty[field]
    : field === "name" ? "Edit name" : "Double-click to edit title";
  return (
    <>
      <button
        type="button"
        ref={trigger}
        className={"nd-field nd-field-" + field}
        data-empty={!value}
        aria-haspopup={onOpenLead || (contact && value) ? "dialog" : undefined}
        aria-keyshortcuts="F2"
        title={onOpenLead ? "Open lead · Press F2 to edit name" : hint}
        onBlur={stopClick}
        onDoubleClick={edit}
        onKeyDown={(e) => {
          if (e.key === "Escape") stopClick();
          if (e.key === "F2") {
            e.preventDefault();
            edit();
          }
        }}
        onClick={(e) => {
          if (onOpenLead) {
            onOpenLead(e.currentTarget);
          } else if (field === "name" || (contact && !value) || (!contact && e.detail === 0)) {
            edit();
          } else if (e.detail === 0) {
            stopClick();
            setRecipient(value);
          } else if (e.detail === 2 || timer.current !== undefined) {
            edit();
          } else {
            // Touch browsers may report both taps as single clicks.
            timer.current = window.setTimeout(() => {
              timer.current = undefined;
              if (contact) setRecipient(value);
            }, 440);
          }
        }}
      >
        {value || (onOpenLead ? deal.name : empty[field])}
      </button>
      {recipient === value && contact && (
        <Suspense fallback={<small role="status">Opening…</small>}>
          <PipelineCompose
            deal={deal}
            field={field}
            close={() => {
              setRecipient(null);
              requestAnimationFrame(() => trigger.current?.focus());
            }}
          />
        </Suspense>
      )}
    </>
  );
}
