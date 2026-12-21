import { useRef, useState } from "react";
import { OutreachSummary } from "./partner-outreach";
import type { OutreachFilter } from "@shared/partner-outreach";
import { FollowupReminder } from "./pipeline-followup";
import { ReviewBar } from "./pipeline-review";
import { PipelineExplanation } from "./pipeline-explanation";
import { Search, Workflow } from "lucide-react";
import {
  stages,
  stageKeys,
  reviewViews,
  type ReviewView,
  type HistoryScope,
  type Deal,
  type Stage,
} from "@shared/lead-pipeline";
import {
  ContactActions,
  LastContact,
  LastContactLink,
} from "./pipeline-contact";
import { InlineField } from "./pipeline-inline-field";
import { LeadPreview } from "./pipeline-lead-preview";
import { StageControl, usePipeline, useStageMove } from "./pipeline-control";

const stageColors: Record<Stage | "", string> = {
  "": "#92a6b9",
  new: "#4384df",
  contacted: "#4384df",
  responded: "#1599a1",
  interested: "#1599a1",
  not_interested: "#c75443",
  call_scheduled: "#955ad9",
  fdd_sent: "#955ad9",
  fdd_signed: "#d48627",
  agreement_sent: "#d48627",
  agreement_signed: "#148666",
  wire_received: "#148666",
  active_partner: "#148666",
  closed: "#db6672",
};

export default function CrmPipelinePage() {
  const [outreach, setOutreach] = useState<OutreachFilter>();
  const [stage, setStage] = useState<Stage | "">("interested");
  const [view, setView] = useState<ReviewView>();
  const [historyScope, setHistoryScope] = useState<HistoryScope>("all");
  const [selected, setSelected] = useState<Deal | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  function openLead(deal: Deal, trigger: HTMLButtonElement) {
    opener.current = trigger;
    setSelected(deal);
  }
  const [q, setQ] = useState("");
  const [mode, setMode] = useState("all");
  const [sort, setSort] = useState("latest");
  const [offset, setOffset] = useState(0);
  const { data, isLoading, isError, refetch } = usePipeline({
    stage: view || outreach ? "" : stage,
    outreach,
    view,
    historyScope: view === "history" ? historyScope : undefined,
    q,
    mode,
    offset,
    sort,
  });
  const move = useStageMove();
  const total = Object.values(data?.counts || {}).reduce((a, b) => a + b, 0);
  return (
    <main className="nd-board">
      <header>
        <div>
          <div className="nd-eyebrow">
            <Workflow size={16} /> NEW DAWN CRM
          </div>
          <h1>Pipeline</h1>
          <p className="max-w-2xl">
            The CRM updates stages from replies, meetings and signed documents.
            Open a lead to choose an outreach path. You review and send each email yourself.
          </p>
        </div>
        <div className="nd-filters">
          <label>
            <Search size={17} />
            <input
              type="search"
              aria-label="Search pipeline"
              placeholder="Search leads"
              value={q}
              maxLength={200}
              onChange={(e) => {
                setQ(e.target.value);
                setOffset(0);
              }}
            />
          </label>
          <select
            aria-label="Stage control"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setOffset(0);
            }}
          >
            <option value="all">All leads</option>
            <option value="auto">Set by CRM</option>
            <option value="manual">Manual</option>
          </select>
        </div>
      </header>
      <ReviewBar
        view={view}
        review={data?.review}
        historyScope={historyScope}
        onScopeChange={(scope) => {
          setHistoryScope(scope);
          setOffset(0);
        }}
        onSelect={(v) => {
          setOutreach(undefined);
          setView(v);
          setHistoryScope("all");
          setOffset(0);
        }}
      />
      <div className="nd-outreach-filters" role="group" aria-label="Manual outreach">
        {(["due", "all"] as const).map(filter => (
          <button key={filter} aria-pressed={outreach === filter}
            onClick={() => {
              setView(undefined);
              setOutreach(outreach === filter ? undefined : filter);
              setOffset(0);
            }}>
            {filter === "due" ? "Outreach due" : "All outreach"} <b>{data?.outreachCounts?.[filter] ?? "–"}</b>
          </button>
        ))}
      </div>
      <nav aria-label="Filter by pipeline stage">
        {(["", ...stageKeys] as const).map((s) => (
          <button
            type="button"
            key={s}
            data-stage={s}
            aria-pressed={!outreach && !view && stage === s}
            onClick={() => {
              setView(undefined);
              setOutreach(undefined);
              setStage(s);
              setOffset(0);
            }}
            onDragOver={(e) => {
              if (s) e.preventDefault();
            }}
            onDrop={(e) => {
              e.preventDefault();
              const key = e.dataTransfer.getData("application/x-lead");
              if (s && data?.rows.some((d) => d.key === key && d.stage !== s))
                move.mutate({ key, stage: s });
            }}
          >
            <i style={{ background: stageColors[s] }} />
            {s ? stages[s] : "All stages"}{" "}
            <b>{data ? (s ? data.counts[s] : total) : "–"}</b>
          </button>
        ))}
      </nav>
      {move.isError && <p role="alert">Move failed. Please retry.</p>}
      {isError && (
        <button onClick={() => refetch()}>
          Couldn’t load the pipeline. Retry
        </button>
      )}
      {isLoading && <p role="status">Checking lead activity…</p>}
      {data && (
        <>
          <div className="nd-summary">
            <h2>
              {outreach ? (outreach === "due" ? "Outreach due" : "All outreach") : view ? reviewViews[view] : stage ? stages[stage] : "All stages"}
              {view === "history" &&
                historyScope === "current" &&
                " · Currently Interested"}
              {view === "history" &&
                historyScope === "other" &&
                " · Other stages"}{" "}
              · {data.total.toLocaleString()}
            </h2>
            <select
              className="nd-sort"
              aria-label="Pipeline order"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setOffset(0);
              }}
            >
              <option value="latest">Latest activity first</option>
              <option value="oldest">Oldest leads first</option>
            </select>
          </div>
          {!data.total && <p>No leads match this view.</p>}
          <div className="nd-grid">
            {data.rows.map((d) => (
              <article
                key={d.key}
                draggable
                className="cursor-pointer"
                onClick={(event) => {
                  if (!event.currentTarget.contains(event.target as Node) ||
                      (event.target as Element).closest("button,a,input,textarea,select,summary,label,[role=button]") ||
                      window.getSelection()?.toString()) return;
                  event.currentTarget.querySelector<HTMLButtonElement>("[data-open-lead]")?.click();
                }}
                onDragStart={(e) => {
                  if (e.currentTarget.querySelector(".nd-inline-edit input")) {
                    e.preventDefault();
                    return;
                  }
                  e.dataTransfer.setData("application/x-lead", d.key);
                  e.dataTransfer.effectAllowed = "move";
                }}
              >
                <div className="nd-identity">
                  <span aria-hidden>{d.name.slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <InlineField deal={d} field="name" onOpenLead={d.stage === "new" || d.stage === "interested"
                        ? trigger=>openLead(d,trigger) : undefined} />
                      <ContactActions deal={d} />
                    </div>
                    <small className="line-clamp-2">
                      {[d.company !== d.name && d.company, d.country]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    {d.sources?.length ? <small className="block font-medium">{d.sources.join(" · ")}</small> : null}
                    <InlineField deal={d} field="email" />
                    <InlineField deal={d} field="phone" />
                    <InlineField deal={d} field="role" />
                  </div>
                </div>
                <PipelineExplanation deal={d} view={view} />
                <StageControl deal={d} compact />
                {d.outreach ? <OutreachSummary deal={d} plan={d.outreach} /> : <FollowupReminder deal={d} />}
                <footer>
                  {view === "risk" ? <LastContact deal={d} /> : <LastContactLink deal={d} />}
                  <button
                    type="button"
                    data-open-lead
                    onClick={(e) => openLead(d, e.currentTarget)}
                  >
                    {d.stage === "new" ? "Set up outreach →" : "Open lead →"}
                  </button>
                </footer>
              </article>
            ))}
          </div>
          {(offset > 0 || data.total > 60) && (
            <div className="nd-summary">
              <button
                className="nd-more"
                disabled={!offset}
                onClick={() => setOffset(offset - 60)}
              >
                Previous
              </button>
              <small>
                Page {offset / 60 + 1} of {Math.ceil(data.total / 60)}
              </small>
              <button
                className="nd-more"
                disabled={offset + 60 >= data.total}
                onClick={() => setOffset(offset + 60)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <LeadPreview
          key={selected.key}
          deal={data?.rows.find((row) => row.key === selected.key) ?? selected}
          onClose={() => setSelected(null)}
          restoreFocus={() => opener.current?.focus()}
        />
      )}
    </main>
  );
}
