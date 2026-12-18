import { MessagePanel } from "./pipeline-message";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PhoneSummary, phoneCheckLabel, usePhoneSearch } from "./phone-search";
import { ArrowDownLeft, ArrowUpRight, UserSearch } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { splitEmailHistory } from "@/lib/email-quoted-history";
import type { LeadCard } from "@shared/lead-inbox";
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
  if (!last)
    return (
      <div className="nd-message">
        <strong>Lead overview</strong>
        <div className="line-clamp-3">
          {deal.company || deal.role || "No messages recorded yet."}
        </div>
      </div>
    );
  const label = last.outgoing ? "Sent by us" : "From lead";
  const preview = splitEmailHistory(last.preview || "").current.trim();
  return (
    <MessagePanel
      deal={deal}
      label={label}
      message={last}
      className="nd-message"
    >
      <strong>{label}</strong>
      <span className="line-clamp-3">
        {preview || "No message text recorded."}
      </span>
    </MessagePanel>
  );
}

function Enrich({ deal }: { deal: Deal }) {
  const card = useQuery({
    queryKey: ["lead-card", deal.key],
    staleTime: 0,
    refetchInterval: (q) => (q.state.data?.phoneResult?.pending ? 5000 : false),
    queryFn: async (): Promise<LeadCard> =>
      (
        await apiRequest(
          "GET",
          "/api/crm/inbox/card?" + new URLSearchParams({ key: deal.key }),
        )
      ).json(),
  });
  const result = card.data?.phoneResult;
  const search = usePhoneSearch(deal.key, result);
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
            lookup credits. A single mobile is saved automatically when the lead
            has no phone.
          </p>
          <button
            className="nd-primary"
            disabled={
              card.isFetching ||
              !card.data ||
              search.isPending ||
              result?.pending
            }
            onClick={() => search.mutate(undefined)}
          >
            {search.isPending || result?.pending
              ? search.variables
                ? "Saving…"
                : "Searching…"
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
          {result && !search.isPending && (
            <div className="space-y-3 text-sm" role="status">
              <p>Checked {new Date(result.checkedAt).toLocaleString()}</p>
              <PhoneSummary
                result={result}
                phone={card.data?.lead.phone || deal.phone}
                save={() => search.mutate(result.checkedAt)}
                busy={card.isFetching}
              />
              {result.candidates.map((c) => (
                <p key={c.number}>
                  <strong className="select-all">{c.number}</strong> · {c.kind}
                  <br />
                  {c.sources.join(" · ")}
                </p>
              ))}
              <details>
                <summary className="cursor-pointer">
                  Sources checked ({result.checks.length})
                </summary>
                {result.checks.map((c) => (
                  <div key={c.source}>
                    {c.source} · {phoneCheckLabel(c.status)}
                  </div>
                ))}
              </details>
            </div>
          )}
        </>
      )}
    </>
  );
}

export function ContactActions({ deal }: { deal: Deal }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="nd-actions">
      <button
        type="button"
        aria-label={"Enrich contact for " + deal.name}
        title="Enrich contact · Find a phone number"
        onClick={() => setOpen(true)}
      >
        <UserSearch size={16} aria-hidden /> Enrich
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] w-[94vw] max-w-md overflow-y-auto rounded-2xl bg-white text-[#19334b] [overflow-wrap:anywhere]">
          <Enrich deal={deal} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
