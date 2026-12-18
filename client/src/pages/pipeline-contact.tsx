import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownLeft, ArrowUpRight, Pencil, UserSearch } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { splitEmailHistory } from "@/lib/email-quoted-history";
import type { LeadCard, LeadPhoneResult } from "@shared/lead-inbox";
import type { Deal } from "@shared/lead-pipeline";
import "./pipeline.css";

export function LastContact({ deal }: { deal: Deal }) {
  const last = deal.lastContact;
  if (!last) return <small>No contact recorded</small>;
  const Arrow = last.outgoing ? ArrowUpRight : ArrowDownLeft;
  return (
    <small className="nd-last">
      <strong>
        <Arrow size={14} aria-hidden />
        {last.outgoing ? "We reached out" : "They contacted us"} ·{" "}
        {last.channel}
      </strong>
      <time dateTime={last.at}>
        {new Date(last.at).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </time>
    </small>
  );
}

export function MessagePreview({ deal }: { deal: Deal }) {
  const last = deal.lastContact;
  const preview = splitEmailHistory(last?.preview || "").current.trim();
  return (
    <div className="nd-message">
      <strong>
        {last ? (last.outgoing ? "Sent by us" : "From lead") : "Lead overview"}
      </strong>
      <div className="line-clamp-3">
        {preview ||
          (last
            ? "No message text recorded."
            : deal.company || deal.role || "No messages recorded yet.")}
      </div>
    </div>
  );
}

function EditLabel({ deal, close }: { deal: Deal; close: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(deal.displayName || "");
  const [role, setRole] = useState(deal.displayRole || "");
  const save = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/crm/inbox/pipeline-label", {
        key: deal.key,
        name,
        role,
      }),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["lead-pipeline"] }),
        qc.invalidateQueries({ queryKey: ["lead-card", deal.key] }),
      ]);
      close();
    },
  });
  return (
    <>
      <DialogTitle>Edit pipeline details</DialogTitle>
      <DialogDescription>
        Set a display name or role for your team. Clear a field to use the
        original contact details. Messages stay unchanged.
      </DialogDescription>
      <form
        className="nd-edit"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label>
          Display name
          <input
            autoFocus
            maxLength={90}
            placeholder={deal.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Contact role
          <input
            maxLength={90}
            placeholder={deal.role || "e.g. Immigration consultant"}
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </label>
        {deal.originalName && (
          <details>
            <summary>Original name field</summary>
            <p>{deal.originalName}</p>
          </details>
        )}
        {save.isError && (
          <p role="alert">Couldn’t save the changes. Please try again.</p>
        )}
        <div className="flex justify-end gap-4">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="nd-primary" disabled={save.isPending}>
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}

function Enrich({ deal }: { deal: Deal }) {
  const qc = useQueryClient();
  const card = useQuery({
    queryKey: ["lead-card", deal.key],
    staleTime: 0,
    queryFn: async (): Promise<LeadCard> =>
      (
        await apiRequest(
          "GET",
          "/api/crm/inbox/card?" + new URLSearchParams({ key: deal.key }),
        )
      ).json(),
  });
  const search = useMutation({
    mutationFn: async (): Promise<LeadPhoneResult> =>
      (
        await apiRequest("POST", "/api/crm/inbox/find-phone", { key: deal.key })
      ).json(),
    onSuccess: (phoneResult) =>
      qc.setQueryData<LeadCard>(
        ["lead-card", deal.key],
        (old) => old && { ...old, phoneResult },
      ),
  });
  const result = search.data || card.data?.phoneResult;
  const blocked =
    deal.suppressed ||
    ["opt_out", "dnc"].includes(card.data?.lead.status || "");
  return (
    <>
      <DialogTitle>Enrich contact</DialogTitle>
      <DialogDescription>
        {deal.name} · {deal.email || deal.phone}
      </DialogDescription>
      {blocked ? (
        <p>Lookup is disabled for this contact.</p>
      ) : !deal.email ? (
        <p>An email address is needed for phone lookup.</p>
      ) : (
        <>
          <p className="text-sm">
            Check replies and phone providers for a match. A search may use
            lookup credits. Review matches before use. Saved numbers stay
            unchanged.
          </p>
          <button
            className="nd-primary"
            disabled={card.isFetching || !card.data || search.isPending}
            onClick={() => search.mutate()}
          >
            {search.isPending
              ? "Searching…"
              : result
                ? "Search again"
                : "Find phone number"}
          </button>
          {card.isError && (
            <p role="alert">
              Couldn’t check the contact.{" "}
              <button onClick={() => card.refetch()}>Retry</button>
            </p>
          )}
          {search.isError && (
            <p role="alert">
              Couldn’t complete the phone search. Please check the contact and
              try again.
            </p>
          )}
          {result && (
            <div className="space-y-3 text-sm" role="status">
              <p>Checked {new Date(result.checkedAt).toLocaleString()}</p>
              {!result.candidates.length && <p>No phone number found.</p>}
              {result.candidates.map((c) => (
                <p key={c.number}>
                  <strong className="select-all">{c.number}</strong> · {c.kind}
                  <br />
                  {c.sources.join(" · ")}
                </p>
              ))}
              {result.checks.map((c) => (
                <div key={c.source}>
                  {c.source} · {c.status}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}

export function ContactActions({ deal }: { deal: Deal }) {
  const [action, setAction] = useState<"edit" | "enrich" | null>(null);
  const close = () => setAction(null);
  return (
    <div className="nd-actions">
      <button
        type="button"
        aria-label={"Edit details for " + deal.name}
        title="Edit name and role"
        onClick={() => setAction("edit")}
      >
        <Pencil size={15} />
      </button>
      <button
        type="button"
        aria-label={"Enrich contact for " + deal.name}
        title="Enrich contact · Find a phone number"
        onClick={() => setAction("enrich")}
      >
        <UserSearch size={17} />
      </button>
      <Dialog
        open={!!action}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[94vw] max-w-md overflow-y-auto rounded-2xl bg-white text-[#19334b] [overflow-wrap:anywhere]">
          {action === "edit" ? (
            <EditLabel deal={deal} close={close} />
          ) : (
            <Enrich deal={deal} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
