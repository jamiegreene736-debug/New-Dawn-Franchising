import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Deal } from "@shared/lead-pipeline";

const labels = { name: "Name", email: "Email", role: "Title" };
const empty = { name: "Add name", email: "Add email", role: "Add title" };

export function InlineField({
  deal,
  field,
}: {
  deal: Deal;
  field: keyof typeof labels;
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
  const tapped = useRef(0);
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
    tapped.current = 0;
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
          type={field === "email" ? "email" : "text"}
          autoComplete="off"
          maxLength={field === "email" ? 254 : 90}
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
              requestAnimationFrame(() => trigger.current?.focus());
            }
          }}
        />
        {save.isPending && <small role="status">Saving…</small>}
        {error && <small role="alert">{error}</small>}
      </span>
    );
  return (
    <button
      type="button"
      ref={trigger}
      className={"nd-field nd-field-" + field}
      data-empty={!value}
      title={field === "name" ? "Edit name" : "Double-click to edit " + labels[field].toLowerCase()}
      onDoubleClick={edit}
      onKeyDown={(e) => {
        if (e.key === "F2") {
          e.preventDefault();
          edit();
        }
      }}
      onClick={(e) => {
        if (field === "name" || e.detail === 0) {
          edit();
          return;
        }
        const now = Date.now();
        if (e.detail === 2 || now - tapped.current < 440) {
          edit();
          return;
        }
        tapped.current = now;
      }}
    >
      {value || empty[field]}
    </button>
  );
}
