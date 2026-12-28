import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient, type UseMutationOptions } from "@tanstack/react-query";
import { BriefcaseBusiness, Check, Mail, Scale, Send, Sparkles } from "lucide-react";
import type { Board, Deal } from "@shared/lead-pipeline";
import { contactRestriction, needsAiDraft, partnerStatus, type PartnerPlan } from "@shared/partner-outreach";
import { partnerSteps, partnerTemplate, type PartnerTrack } from "@shared/partner-templates";

const paths = {
  attorney: {
    title: "Immigration attorney",
    detail: "Client options and owner responsibilities",
    icon: Scale,
  },
  consultant: {
    title: "Immigration consultant",
    detail: "Client options and franchise referral commissions",
    icon: BriefcaseBusiness,
  },
};
const stamp = (at: string) =>
  new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const localTime = (at: string) => {
  const date = new Date(at);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const statusLabels = {
  due: "Due now",
  upcoming: "Next reminder",
  paused: "Paused",
  reply: "Review reply",
  complete: "Complete",
  sending: "Check delivery",
  changed: "Review address",
  blocked: "Unavailable",
};

export function OutreachSummary({ deal, plan }: { deal: Deal; plan: PartnerPlan }) {
  const status = partnerStatus(deal, plan);
  return (
    <div className="text-xs font-medium text-teal-800">
      {paths[plan.track].title} · {statusLabels[status]}
      {status !== "complete" && (
        <>
          {" "}
          · Step {plan.history.length + 1} of {partnerSteps.length}
        </>
      )}
      {status === "upcoming" && (
        <time className="block" dateTime={plan.dueAt}>
          {stamp(plan.dueAt)}
        </time>
      )}
    </div>
  );
}

type Action =
  | { action: "start" | "switch"; track: PartnerTrack }
  | { action: "pause" | "resume" | "skip" | "rebind" | "verified" }
  | { action: "draft" }
  | { action: "reschedule"; dueAt: string }
  | { action: "save"; subject: string; text: string }
  | { action: "send"; confirmed: true; subject: string; text: string };

const notices = {
  start: "Path saved. Edit the first email below.",
  switch: "Path changed. Review the new template.",
  send: "Email sent.",
  skip: "Step skipped. No email sent.",
  pause: "Reminders paused.",
  resume: "Outreach resumed.",
  draft: "AI draft ready. Check it before you send.",
  save: "Draft saved for the team.",
  reschedule: "Reminder updated.",
  rebind: "Address updated. Resume when ready.",
  verified: "Delivery recorded.",
};

export function PartnerOutreach({ deal }: { deal: Deal }) {
  const cache = useQueryClient();
  const panel = useRef<HTMLElement>(null);
  const plan = deal.outreach;
  const restriction = contactRestriction(deal);
  const options: UseMutationOptions<PartnerPlan, Error, Action & { revision: string | null }> = {
    mutationFn: async (input) => {
      const response = await fetch("/api/crm/inbox/partner-outreach", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          key: deal.key,
          email: deal.email,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.outreach)
        throw new Error(
          result?.message || "Couldn’t confirm this change. Refresh and check the conversation.",
        );
      return result.outreach as PartnerPlan;
    },
    onSuccess(outreach) {
      cache.setQueriesData<Board>(
        { queryKey: ["lead-pipeline"] },
        (board) =>
          board && {
            ...board,
            rows: board.rows.map((row) => (row.key === deal.key ? { ...row, outreach } : row)),
          },
      );
    },
    onSettled(_plan, _error, input) {
      for (const queryKey of [
        ["lead-pipeline"],
        ["lead-conversation", deal.key],
        ["lead-inbox"],
        ["lead-card", deal.key],
      ])
        void cache.invalidateQueries({ queryKey });
      // The AI draft starts when a lead opens. Do not move someone who is reading.
      if (input.action === "draft") return;
      requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "start" }));
    },
  };
  const update = useMutation(options);
  // The next draft starts as soon as a step is sent. Keep "Email sent" on screen.
  const draft = useMutation(options);
  const act = (action: Action) => {
    // Send the revision being shown. A draft can start before the mutations see a new plan.
    const input = { ...action, revision: plan?.revision ?? null };
    if (input.action === "draft") return draft.mutate(input);
    draft.reset();
    update.mutate(input);
  };

  return (
    <section ref={panel} className="nd-partner" role="group" aria-label="Manual outreach">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <strong className="inline-flex items-center gap-2 text-base">
          <Mail size={17} /> Manual outreach
        </strong>
        {plan && <OutreachSummary deal={deal} plan={plan} />}
      </div>
      <p className="text-xs text-slate-600">
        Reminders only. Each email requires your review and a click to send.
      </p>
      {update.isError && (
        <p role="alert" className="mt-2 text-red-800">
          {update.error.message}
        </p>
      )}
      {update.isSuccess && (
        <p role="status" className="mt-2 font-semibold text-teal-800">
          {notices[update.variables.action]}
        </p>
      )}
      {draft.isError && (
        <p role="alert" className="mt-2 text-red-800">
          {draft.error.message}
        </p>
      )}
      {draft.isSuccess && (
        <p role="status" className="mt-2 font-semibold text-teal-800">
          {notices.draft}
        </p>
      )}
      {update.isPending && (
        <p role="status">{update.variables.action === "send" ? "Sending…" : "Saving…"}</p>
      )}
      {restriction ? (
        <p className="mt-2">{restriction}</p>
      ) : (
        <fieldset disabled={update.isPending || draft.isPending} className="mt-3 min-w-0">
          {!plan ? (
            <>
              <legend className="mb-2 font-semibold">Choose a path for {deal.email}</legend>
              <div className="nd-paths">
                {(["attorney", "consultant"] as const).map((track) => {
                  const { title, detail, icon: Icon } = paths[track];
                  return (
                    <button
                      type="button"
                      key={track}
                      onClick={() => act({ action: "start", track })}
                    >
                      <Icon size={20} aria-hidden />
                      <span>
                        {title}
                        <span className="mt-1 block text-xs font-normal text-slate-600">{detail}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-600">
                Suggested timing · Today, day 3, day 7 and day 14. Introduction, E-2 owner roles, EB-5
                proposal and a final check-in.
              </p>
            </>
          ) : (
            <Sequence key={plan.revision} deal={deal} plan={plan} act={act} drafting={draft.isPending} />
          )}
        </fieldset>
      )}
    </section>
  );
}

type StepProps = {
  deal: Deal;
  plan: PartnerPlan;
  act: (action: Action) => void;
  drafting: boolean;
};

function Sequence({ deal, plan, act, drafting }: StepProps) {
  const current = plan.history.length;
  const status = partnerStatus(deal, plan);
  const other = plan.track === "attorney" ? "consultant" : "attorney";
  const [due, setDue] = useState(localTime(plan.dueAt));
  const [preview, setPreview] = useState<number>();
  const example =
    preview === undefined ? null : partnerTemplate(plan.track, preview, deal.name, "Dylan");
  return (
    <>
      <ol className="nd-sequence">
        {partnerSteps.map((step, i) => {
          const record = plan.history[i];
          return (
            <li key={i} aria-current={i === current ? "step" : undefined}>
              <span className="nd-sequence-number">
                {record && record.kind !== "skipped" ? <Check size={14} /> : i + 1}
              </span>
              <div>
                {i > current ? (
                  <button
                    aria-expanded={preview === i}
                    onClick={() => setPreview(preview === i ? undefined : i)}
                  >
                    {step.title}
                  </button>
                ) : (
                  <strong>{step.title}</strong>
                )}
                <div className="mt-0.5 text-xs font-normal text-slate-600">
                  {record ? (
                    <>
                      {record.kind === "skipped"
                        ? "Skipped"
                        : record.kind === "verified"
                          ? "Verified"
                          : "Sent"}{" "}
                      · {stamp(record.at)} · {record.by} · {record.track}
                    </>
                  ) : i === current ? (
                    status === "due" || status === "upcoming" ? (
                      stamp(plan.dueAt)
                    ) : (
                      statusLabels[status]
                    )
                  ) : (
                    "+" + step.delayDays + " days · Preview"
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      {example && (
        <div className="my-3 rounded-xl border bg-white p-3">
          <strong>Template preview · {example.subject}</strong>
          <p className="mt-2 whitespace-pre-wrap">{example.body}</p>
          <button onClick={() => setPreview(undefined)}>Close preview</button>
        </div>
      )}
      {status === "complete" && <p>All four steps are finished. No further reminders.</p>}
      {status === "paused" && (
        <button className="nd-primary" onClick={() => act({ action: "resume" })}>
          Resume
        </button>
      )}
      {status === "reply" && (
        <>
          <p>New inbound activity. Review the conversation before continuing.</p>
          <a
            className="mr-4 underline"
            href={"/crm?" + new URLSearchParams({ view: "inbox", lead: deal.key })}
          >
            Open conversation
          </a>
          <button onClick={() => act({ action: "resume" })}>I reviewed it · Resume</button>
        </>
      )}
      {status === "changed" && (
        <>
          <p>
            The email changed from {plan.email} to {deal.email}. Updating it clears the previous draft.
          </p>
          <button onClick={() => act({ action: "rebind" })}>Use {deal.email}</button>
        </>
      )}
      {status === "sending" && (
        <>
          <p>
            Delivery is pending or unconfirmed. Check Sent before taking further action. This step is
            locked against duplicate sends. After five minutes, you can record a verified send or skip
            this step.
          </p>
          {plan.sendingAt && Date.now() - Date.parse(plan.sendingAt) >= 300000 && (
            <div className="flex flex-wrap gap-x-4">
              <button onClick={() => act({ action: "verified" })}>
                I verified this email in Sent · Mark sent
              </button>
              <button onClick={() => act({ action: "skip" })}>Skip without resending</button>
            </div>
          )}
        </>
      )}
      {(status === "due" || status === "upcoming") && (
        <>
          <Editor deal={deal} plan={plan} act={act} drafting={drafting} />
          <details className="mt-3">
            <summary>Change reminder, skip or switch path</summary>
            <div className="mt-2 flex flex-wrap items-end gap-2">
              <label>
                Reminder in your time zone
                <input type="datetime-local" value={due} onChange={(e) => setDue(e.target.value)} />
              </label>
              <button
                disabled={!Number.isFinite(Date.parse(due))}
                onClick={() => act({ action: "reschedule", dueAt: new Date(due).toISOString() })}
              >
                Save reminder
              </button>
            </div>
            <p className="mt-2 text-xs">
              Save edits before changing the reminder. Skipping or switching clears this draft and keeps
              your history.
            </p>
            <div className="flex flex-wrap gap-x-4">
              <button onClick={() => act({ action: "skip" })}>Skip this step</button>
              <button onClick={() => act({ action: "switch", track: other })}>
                Switch to {paths[other].title.toLowerCase()}
              </button>
            </div>
          </details>
        </>
      )}
    </>
  );
}

function Editor({ deal, plan, act, drafting }: StepProps) {
  const step = plan.history.length;
  const template = partnerTemplate(plan.track, step, deal.name, "Dylan");
  const [subject, setSubject] = useState(plan.draft?.subject ?? template.subject);
  const [text, setText] = useState(plan.draft?.text ?? template.body);
  const [review, setReview] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const valid = !!subject.trim() && !!text.trim();
  // Every step works from the lead's own emails. Without one, use the reviewed template.
  const canDraft = !!deal.lastInboundAt;
  useEffect(() => {
    if (needsAiDraft(deal, plan)) act({ action: "draft" });
    // Once per saved revision. A failed draft leaves the template in place.
  }, []);
  function toggleReview(value: boolean) {
    setReview(value);
    requestAnimationFrame(() => box.current?.focus());
  }
  return (
    <div className="nd-editor" tabIndex={-1} ref={box}>
      <strong>
        {review ? "Review email" : "Step " + (step + 1) + " · " + partnerSteps[step].title}
      </strong>
      <div className="mt-2 text-xs leading-5 text-slate-600">
        From Dylan · franchising@newdawnfranchising.com
        <br />
        To <strong>{deal.email}</strong>
      </div>
      {drafting ? (
        <p role="status" className="my-4 flex items-center gap-2 font-semibold text-teal-800">
          <Sparkles size={16} className="animate-pulse" aria-hidden /> {step ? "Reading the conversation and writing this email…" : "Reading their email and writing a reply…"}
        </p>
      ) : !review ? (
        <>
          {plan.draft?.ai && (
            <div className="mt-3 rounded-lg bg-[#f1f8f7] p-3 text-xs leading-5">
              <strong className="flex items-center gap-1.5 text-teal-800">
                <Sparkles size={14} aria-hidden /> {plan.draft.ai.followUp ? "AI follow-up to" : "AI draft answering"} their{" "}
                {stamp(plan.draft.ai.at)} message
              </strong>
              <p className="mt-1 max-h-28 overflow-y-auto whitespace-pre-wrap text-slate-700">
                {plan.draft.ai.excerpt}
              </p>
            </div>
          )}
          <label>
            Subject
            <input maxLength={400} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label>
            Message
            <textarea
              rows={10}
              maxLength={12000}
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <button className="nd-primary" disabled={!valid} onClick={() => toggleReview(true)}>
              Review email
            </button>
            <button disabled={!valid} onClick={() => act({ action: "save", subject, text })}>
              Save draft
            </button>
            <button onClick={() => act({ action: "pause" })}>Pause</button>
          </div>
          {canDraft && (
            <div className="flex flex-wrap items-center gap-x-4">
              <button onClick={() => act({ action: "draft" })}>Write a new AI draft</button>
              <button
                onClick={() => {
                  setSubject(template.subject);
                  setText(template.body);
                }}
              >
                Use the standard {step ? "email" : "introduction"}
              </button>
            </div>
          )}
          <p className="mt-1 text-xs text-slate-600">Save edits before pausing or closing.</p>
        </>
      ) : (
        <>
          <div className="my-3 border-y py-3">
            <strong>{subject.trim()}</strong>
            <p className="mt-3 whitespace-pre-wrap">{text.trim()}</p>
          </div>
          <p className="mb-2 text-xs text-slate-600">
            The mailbox adds the address and unsubscribe link. Only this email will be sent.
          </p>
          {Date.parse(plan.dueAt) > Date.now() && (
            <p className="mb-2 font-semibold text-amber-800">
              Sending early · Reminder set for {stamp(plan.dueAt)}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-4">
            <button onClick={() => toggleReview(false)}>Back to edit</button>
            <button
              className="nd-primary"
              onClick={() => act({ action: "send", confirmed: true, subject, text })}
            >
              <Send size={15} /> Send email now
            </button>
          </div>
        </>
      )}
    </div>
  );
}
