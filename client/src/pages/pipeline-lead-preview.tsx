import { PartnerOutreach } from "./partner-outreach";
import { phoneCheckLabel } from "./phone-search";
import { MessagePanel } from "./pipeline-message";
import { ReviewEvidence } from "./pipeline-review";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSearch } from "wouter";
import { StageControl, usePipeline } from "./pipeline-control";
import { InlineField } from "./pipeline-inline-field";
import { ContactActions, LastContact } from "./pipeline-contact";
import { PipelineCampaignSetup } from "./pipeline-campaign-setup";
import { Expand, MessageSquareQuote } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { splitEmailHistory } from "@/lib/email-quoted-history";
import {
  leadTypeLabels,
  statusLabels,
  type Conversation,
  type LeadCard,
  type InboxEvent,
} from "@shared/lead-inbox";
import { stages, type Deal } from "@shared/lead-pipeline";

const stamp = (at: string) =>
  new Date(at).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });

export function InterestMessage({
  deal,
  message,
  event,
}: {
  deal: Deal;
  message: NonNullable<Deal["interestMessage"]>;
  event?: InboxEvent;
}) {
  const { current } = splitEmailHistory(event?.body || message.preview);
  return (
    <MessagePanel
      deal={deal}
      message={message}
      label="Why Interested?"
      className="rounded-xl bg-[#eff9f6] px-3.5 py-3 text-[13px] text-[#154c46]"
    >
      <div className="flex items-center gap-2 pr-5 font-semibold">
        <MessageSquareQuote size={15} /> Why Interested?
      </div>
      <div className="mt-1 text-xs text-[#456c68]">
        {message.id.startsWith("inst:") ? "Instantly" : message.source} ·{" "}
        {stamp(message.receivedAt)}
      </div>
      {event?.subject && (
        <div className="mt-2 font-medium">{event.subject}</div>
      )}
      <blockquote
        className={
          "mt-1.5 [overflow-wrap:anywhere] " +
          (event ? "whitespace-pre-wrap" : "line-clamp-3")
        }
      >
        {current || "No message text available."}
      </blockquote>
    </MessagePanel>
  );
}

function Fields({
  fields,
}: {
  fields: Record<string, string | null | undefined>;
}) {
  return (
    <dl className="grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
      {Object.entries(fields).map(([label, value]) =>
        value ? (
          <div key={label}>
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ) : null,
      )}
    </dl>
  );
}

function Profile({ card }: { card: LeadCard }) {
  return (
    <>
      <Fields
        fields={{
          "Directory category": card.role,
          "Lead type": leadTypeLabels[card.lead.leadType],
          Sources: card.directoryOrigins.join(", "),
          Campaigns: card.campaigns.join(", "),
        }}
      />
      {card.details.map((item, i) => (
        <Fields
          key={i}
          fields={{
            Company: item.company,
            Position: item.role,
            Phone: item.phone,
            Country: item.country,
            Address: item.address,
            LinkedIn: item.linkedin,
            Investment: item.investment,
            Timeline: item.timeline,
          }}
        />
      ))}
      {card.phoneResult && (
        <details>
          <summary>Phone lookup · {stamp(card.phoneResult.checkedAt)}</summary>
          {card.phoneResult.candidates.map((c) => (
            <p key={c.number}>
              {c.number} · {c.kind} · {c.sources.join(", ")}
            </p>
          ))}
          {card.phoneResult.checks.map((c) => (
            <p key={c.source}>
              {c.source} · {phoneCheckLabel(c.status)}
            </p>
          ))}
        </details>
      )}
      <h3>Notes · {card.notes.length}</h3>
      {card.notes.map((note) => (
        <div key={note.id}>
          <div className="text-xs text-slate-500">
            {note.origin} · {stamp(note.at)}
          </div>
          <p className="mt-1 whitespace-pre-wrap">{note.body}</p>
        </div>
      ))}
    </>
  );
}

function History({
  conversation,
  trigger,
}: {
  conversation: Conversation;
  trigger?: string;
}) {
  return (
    <>
      <h3>Conversation · {conversation.events.length}</h3>
      {conversation.warning && <p role="status">{conversation.warning}</p>}
      {[...conversation.events].reverse().map((m) => {
        const { current, quoted } =
          m.source === "Email" || m.source === "Cold email"
            ? splitEmailHistory(m.body)
            : { current: m.body, quoted: "" };
        const matched = !m.outgoing && m.id === trigger;
        return (
          <article
            key={m.id}
            className="rounded-xl border border-slate-200 p-4"
          >
            <div className="flex flex-wrap justify-between gap-1">
              <strong>
                {m.outgoing
                  ? m.sender || "New Dawn"
                  : m.name && m.name.length <= 90
                    ? m.name
                    : conversation.lead.email || "Lead"}
              </strong>
              <time className="text-xs text-slate-500" dateTime={m.at}>
                {stamp(m.at)}
              </time>
            </div>
            <div className="mt-1 text-xs text-slate-500">
              {[
                matched && "Flagged Interested",
                m.outgoing && "Sent",
                m.source,
                conversation.campaigns[m.campaign],
              ]
                .filter(Boolean)
                .join(" · ")}
            </div>
            {m.subject && <div className="mt-2 font-medium">{m.subject}</div>}
            {m.to?.length || m.cc?.length || m.replyTo?.length ? (
              <details>
                <summary>Recipients</summary>
                <Fields
                  fields={{
                    To: m.to?.join(", "),
                    Cc: m.cc?.join(", "),
                    "Reply to": m.replyTo?.join(", "),
                  }}
                />
              </details>
            ) : null}
            <p className="mt-2 whitespace-pre-wrap">
              {current || "No message text available."}
            </p>
            {quoted && (
              <details>
                <summary>Quoted history</summary>
                <p className="whitespace-pre-wrap">{quoted}</p>
              </details>
            )}
            {m.files?.map((file) => (
              <div key={file.id}>
                {file.available ? (
                  <a
                    className="underline"
                    download
                    href={
                      "/api/crm/inbox/attachment?" +
                      new URLSearchParams({ event: m.id, id: String(file.id) })
                    }
                  >
                    {file.name}
                  </a>
                ) : (
                  file.name + " · original mailbox"
                )}
              </div>
            ))}
          </article>
        );
      })}
    </>
  );
}

// Campaign, drip and dialer records can be outside the shared inbox thread.
function AdditionalContact({ deal }: { deal: Deal }) {
  const last = deal.lastContact!;
  const detail = useQuery({
    queryKey: ["pipeline-activity", deal.key, last.id],
    enabled: last.outgoing,
    queryFn: async (): Promise<{ body: string; subject: string }> =>
      (
        await apiRequest(
          "GET",
          "/api/crm/inbox/contact-activity?" +
            new URLSearchParams({ key: deal.key, id: last.id }),
        )
      ).json(),
  });
  return (
    <section className="rounded-xl border border-slate-200 p-4">
      <LastContact deal={deal} />
      {detail.data?.subject && (
        <h4 className="mt-2 font-semibold">{detail.data.subject}</h4>
      )}
      <p className="mt-2 whitespace-pre-wrap">
        {detail.data?.body || last.preview || "No message text recorded."}
      </p>
      {detail.isError && (
        <p role="status">Only the saved preview is available.</p>
      )}
    </section>
  );
}

function LeadDetails({ deal, full = false }: { deal: Deal; full?: boolean }) {
  const key = deal.key;
  const get = async <T,>(path: string): Promise<T> =>
    (
      await apiRequest(
        "GET",
        "/api/crm/inbox/" + path + "?" + new URLSearchParams({ key }),
      )
    ).json();
  const card = useQuery({
    queryKey: ["lead-card", key],
    queryFn: () => get<LeadCard>("card"),
    refetchInterval: q => q.state.data?.phoneResult?.pending ? 5000 : false,
    staleTime: 0,
  });
  const thread = useQuery({
    queryKey: ["lead-conversation", key],
    queryFn: () => get<Conversation>("conversation"),
    staleTime: 0,
  });
  const conv = thread.data;
  const lead = conv?.lead ?? card.data?.lead;
  const evidence = deal.interestMessage;
  const event =
    evidence && conv?.events.find((m) => !m.outgoing && m.id === evidence.id);
  const profile = (
    <>
      {deal.originalName && deal.originalName !== deal.name && (
        <details>
          <summary>Original name field</summary>
          <p className="mt-2">{deal.originalName}</p>
        </details>
      )}
      <ReviewEvidence deal={deal} />
      {evidence && <InterestMessage deal={deal} message={evidence} event={event} />}
      {evidence && conv && !event && (
        <p role="status">
          Only the saved preview is available for the flagged message.
        </p>
      )}
      {deal.stage === "interested" && !evidence && (
        <p>
          {deal.manual
            ? "A team member set this stage manually."
            : "No specific message is linked to this interest status."}
        </p>
      )}
      {conv?.blocked && (
        <p className="font-semibold text-red-700">Do not contact</p>
      )}
      <h3>Contact details</h3>
      <Fields
        fields={{
          Email: deal.email || lead?.email,
          "Original inbox address": deal.inboxEmail,
          Phone: deal.phone || card.data?.lead.phone || lead?.phone,
          "Contact role": deal.role || "Role unknown",
          Company: deal.company,
          Country: deal.country,
          "First seen": stamp(deal.firstAt),
          "Inbox status": lead && statusLabels[lead.status],
          Folder: lead?.folder,
        }}
      />
      <LastContact deal={deal} />
      {card.isLoading && <p role="status">Loading profile and notes…</p>}
      {card.isError && (
        <p role="alert">
          Profile unavailable.{" "}
          <button onClick={() => card.refetch()}>Retry profile</button>
        </p>
      )}
      {card.data && <Profile card={card.data} />}
    </>
  );
  const history = (
    <>
      {deal.lastContact &&
        conv &&
        !conv.events.some((m) => m.id === deal.lastContact?.id) && (
          <AdditionalContact deal={deal} />
        )}
      {thread.isLoading && <p role="status">Loading conversation…</p>}
      {thread.isError && (
        <p role="alert">
          Conversation unavailable.{" "}
          <button onClick={() => thread.refetch()}>Retry conversation</button>
        </p>
      )}
      {conv && <History conversation={conv} trigger={evidence?.id} />}
    </>
  );
  if (full)
    return (
      <div className="nd-full-grid">
        <section className="nd-lead-scroll space-y-4 rounded-2xl border bg-white p-5">
          <StageControl deal={deal} />
          {profile}
        </section>
        <section className="nd-lead-scroll space-y-4 rounded-2xl border bg-white p-5">
          {history}
        </section>
      </div>
    );
  return (
    <>
      {profile}
      {history}
    </>
  );
}

export function PipelineLeadPage() {
  const key = new URLSearchParams(useSearch()).get("lead") || "";
  const board = usePipeline({ keys: key ? [key] : [] });
  const deal = board.data?.rows.find((row) => row.key === key);
  return (
    <main className="nd-full">
      <a className="font-semibold text-teal-800" href="/crm/pipeline">
        ← Pipeline
      </a>
      {board.isLoading ? (
        <p role="status">Loading lead…</p>
      ) : board.isError ? (
        <button onClick={() => board.refetch()}>
          Couldn’t load the lead. Retry
        </button>
      ) : !deal ? (
        <p role="alert">This lead is no longer in the pipeline.</p>
      ) : (
        <>
          <header className="my-5 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1 basis-72">
              <div className="nd-eyebrow">{stages[deal.stage]}</div>
              <h1 className="text-2xl font-bold">
                <InlineField deal={deal} field="name" />
              </h1>
              <InlineField deal={deal} field="email" />
              <InlineField deal={deal} field="phone" />
              <InlineField deal={deal} field="role" />
              {deal.company && <p className="text-slate-600">{deal.company}</p>}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <ContactActions deal={deal} />
              <a
                className="nd-primary"
                href={
                  "/crm?" + new URLSearchParams({ view: "inbox", lead: key })
                }
              >
                Open in inbox
              </a>
            </div>
          </header>
          <PartnerOutreach deal={deal} />
          <LeadDetails deal={deal} full />
        </>
      )}
    </main>
  );
}

export function LeadPreview({
  deal: initial,
  onClose,
  restoreFocus,
}: {
  deal: Deal;
  onClose: () => void;
  restoreFocus: () => void;
}) {
  // Sending or pausing can move this lead out of the current board filter.
  const details = usePipeline({ keys: [initial.key] });
  const deal = details.data?.rows.find(row => row.key === initial.key) ?? initial;
  const [path, setPath] = useState<"manual" | "campaign">(initial.stage === "new" ? "campaign" : "manual");
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        className="flex max-h-[92dvh] w-[96vw] max-w-3xl flex-col gap-0 overflow-hidden rounded-2xl bg-white p-0 text-[#19334b] [overflow-wrap:anywhere]"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          restoreFocus();
        }}
      >
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b px-5 py-4 pr-12">
          <div className="min-w-0 flex-1 basis-52">
            <DialogTitle className="line-clamp-2 text-xl">
              {deal.name}
            </DialogTitle>
            <DialogDescription className="mt-1 text-sm text-slate-600">
              {stages[deal.stage]} ·{" "}
              {deal.manual ? "Set manually" : deal.reason}
            </DialogDescription>
          </div>
          <a
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#006e62] px-3 text-sm font-semibold text-white hover:bg-[#00594f]"
            href={
              "/crm/pipeline/lead?" + new URLSearchParams({ lead: deal.key })
            }
          >
            Open full page <Expand size={16} />
          </a>
        </div>
        <div
          className="nd-lead-scroll min-h-0 space-y-4 overflow-y-auto overscroll-contain p-5 text-sm"
          tabIndex={0}
          role="region"
          aria-label="Lead details"
        >
          <div className="nd-outreach-filters" role="group" aria-label="Lead outreach options">
            <button type="button" aria-pressed={path === "manual"} onClick={()=>setPath("manual")}>Manual outreach</button>
            <button type="button" aria-pressed={path === "campaign"} onClick={()=>setPath("campaign")}>Campaign templates</button>
          </div>
          <div hidden={path !== "manual"}><PartnerOutreach deal={deal} /></div>
          <div hidden={path !== "campaign"}><PipelineCampaignSetup key={JSON.stringify([deal.key,deal.email,deal.stage,deal.name])} deal={deal} visible={path === "campaign"} /></div>
          <LeadDetails deal={deal} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
