import { MessagePanel } from "./pipeline-message";
import { History, AlarmClock, ListChecks } from "lucide-react";
import {
  reviewViews,
  stages,
  type Deal,
  type MeetingNotice,
  type ReviewSummary,
  type ReviewView,
  type HistoryScope,
} from "@shared/lead-pipeline";

const date = (at: string) =>
  new Date(at).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }) + " ET";
const icons = { history: History, risk: AlarmClock, audit: ListChecks };

function Notice({ notice: n }: { notice: MeetingNotice }) {
  return (
    <div className="nd-notice">
      <strong>
        {n.spam && "Spam · "}
        {n.kind}
        {n.possible && " · Possible match"}
      </strong>
      <div>{n.subject}</div>
      <small>
        {n.from} · Received {date(n.at)}
      </small>
    </div>
  );
}
export function ReviewBar({
  view,
  onSelect,
  historyScope,
  onScopeChange,
  review,
}: {
  view?: ReviewView;
  onSelect: (view: ReviewView) => void;
  historyScope: HistoryScope;
  onScopeChange: (scope: HistoryScope) => void;
  review?: ReviewSummary;
}) {
  return (
    <>
      <div
        role="group"
        aria-label="Review across all stages"
        className="nd-review-tabs"
      >
        {(Object.keys(reviewViews) as ReviewView[]).map((key) => {
          const Icon = icons[key];
          return (
            <button
              key={key}
              type="button"
              aria-pressed={view === key}
              onClick={() => onSelect(key)}
            >
              <Icon size={16} aria-hidden />
              {reviewViews[key]}{" "}
              <b>
                {review?.[key] ?? "–"}
                {key === "audit" && (review?.audit === 1 ? " lead" : " leads")}
              </b>
            </button>
          );
        })}
      </div>
      {review?.mailError && (
        <p role="alert">
          Meeting scan unavailable or outdated. Check the shared inbox and Spam.
        </p>
      )}
      {review?.auditError && (
        <p role="alert">
          Instantly reply check unavailable or outdated. The last complete
          results are shown if available.
        </p>
      )}
      {!!review?.unmatchedCount && view !== "risk" && (
        <button className="nd-review-warning" onClick={() => onSelect("risk")}>
          Review unmatched meeting mail ({review.unmatchedCount}) →
        </button>
      )}
      {review && review.positives > review.matched && view !== "audit" && (
        <button className="nd-review-warning" onClick={() => onSelect("audit")}>
          {review.positives - review.matched} positive Instantly{" "}
          {review.positives - review.matched === 1
            ? "reply needs"
            : "replies need"}{" "}
          a CRM match →
        </button>
      )}
      {view && review && (
        <section className="nd-review-intro">
          {view === "history" && (
            <>
              <p>
                <strong>Interested</strong> is a lead’s current stage.{" "}
                <strong>Interest history</strong> includes everyone with a
                record of interest, even if they later declined or moved ahead.
              </p>
              <div
                className="nd-review-tabs nd-history"
                role="group"
                aria-label="Interest history by current stage"
              >
                {(
                  [
                    ["all", "All", review.history],
                    ["current", "Currently Interested", review.historyCurrent],
                    [
                      "other",
                      "Other stages",
                      review.history - review.historyCurrent,
                    ],
                  ] as const
                ).map(([scope, label, count]) => (
                  <button
                    key={scope}
                    type="button"
                    aria-pressed={historyScope === scope}
                    onClick={() => onScopeChange(scope)}
                  >
                    {label} <b>{count}</b>
                  </button>
                ))}
              </div>
            </>
          )}
          {view === "risk" && (
            <>
              <p>
                Each card explains what needs attention. A meeting issue can
                flag a closed lead for review without reopening it.
              </p>
              <small>
                Shared mailbox · Last 30 days including Spam ·{" "}
                {review.mailCheckedAt
                  ? "Checked " + date(review.mailCheckedAt)
                  : "Awaiting first complete scan"}
              </small>
              {!!review.unmatched.length && (
                <details>
                  <summary>
                    {review.unmatched.length} meeting notices without a
                    confirmed lead
                  </summary>
                  {review.unmatched.map((n, i) => (
                    <Notice key={i} notice={n} />
                  ))}
                </details>
              )}
            </>
          )}
          {view === "audit" && (
            <>
              <p>
                This check finds positive Instantly replies missing from the
                CRM. The tab counts matched leads, including those who later
                declined. Each lead can have several replies.
              </p>
              {review.checkedAt ? (
                <>
                  <strong>
                    {review.positives === 0
                      ? "No positive replies found"
                      : review.matched === review.positives
                        ? "All positive replies matched to the CRM (" +
                          review.matched +
                          ")"
                        : `${review.matched} of ${review.positives} positive ${review.positives === 1 ? "reply" : "replies"} matched to the CRM`}
                  </strong>
                  <small>
                    Entire workspace · {review.scanned} incoming messages
                    checked · {date(review.checkedAt)}
                    {!!review.excluded &&
                      ` · ${review.excluded} excluded after checking sender and intent`}
                  </small>
                  {!!review.missing.length && (
                    <div className="nd-review-warning">
                      <strong>
                        Unmatched replies ({review.missing.length})
                      </strong>
                      <p>
                        Search the inbox for these senders to check for missed
                        leads.
                      </p>
                      {review.missing.map((m) => (
                        <div className="nd-notice" key={m.id}>
                          {m.email} · {date(m.receivedAt)}
                          <div>{m.preview}</div>
                          <details>
                            <summary>Message ID</summary>
                            <small>{m.id}</small>
                          </details>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p>Waiting for the first Instantly reply check.</p>
              )}
            </>
          )}
        </section>
      )}
    </>
  );
}

function riskReason(deal: Deal, risk: string) {
  const context = deal.riskContext;
  const when = (at?: string) => (at ? ` on ${date(at)}` : "");
  const notice = (mail: MeetingNotice | undefined, fallback: string) =>
    mail
      ? `${mail.possible ? "Possible match · " : ""}${mail.kind} from ${mail.from}, received ${date(mail.at)}`
      : fallback;
  switch (risk) {
    case "Missed meeting reported":
      return context?.missedInMessage
        ? `The lead mentioned a missed meeting or call in their message${when(context.inboundAt)}.`
        : notice(
            deal.meetings?.find((m) => m.kind === "Missed meeting"),
            risk,
          ) + ".";
    case "Meeting mail in Spam":
      if (
        !context?.missedInMessage &&
        deal.meetings?.find((m) => m.kind === "Missed meeting")?.spam
      )
        return "The missed meeting notice went to Spam.";
      return (
        "Found in Spam · " +
        notice(
          deal.meetings?.find((m) => m.spam),
          "Meeting email",
        ) +
        "."
      );
    case "Check external meeting":
      return (
        notice(deal.meetings?.[0], "Meeting email") +
        ". No booking is recorded in the CRM."
      );
    case "Unanswered for 24h+":
      return `No reply from us for at least 24 hours after their message${when(context?.inboundAt)}.`;
    case "Follow-up reminder overdue":
      return `The follow-up reminder was due${when(context?.reminderAt)}. No later contact is recorded.`;
    case "Follow-up overdue · 72h+":
      return `This lead showed interest and has had no recorded contact for at least 72 hours.${context?.activityAt ? " Last activity on " + date(context.activityAt) + "." : ""}`;
    case "Earlier interest outside Interested":
      return `Earlier interest recorded. Check whether ${stages[deal.stage]} is still the right stage.`;
    default:
      return risk;
  }
}

export function RiskReasons({ deal }: { deal: Deal }) {
  if (!deal.risks?.length) return null;
  return (
    <section className="nd-risk" aria-label="Why at risk">
      <strong>Why at risk</strong>
      <ul>
        {deal.risks.map((risk) => (
          <li key={risk}>{riskReason(deal, risk)}</li>
        ))}
      </ul>
      {deal.reviewOnly ? (
        <strong>Review only · Do not contact</strong>
      ) : (
        deal.risks.includes("Unanswered for 24h+") && (
          <a
            className="underline"
            href={
              "/crm?" + new URLSearchParams({ view: "inbox", lead: deal.key })
            }
          >
            Open conversation
          </a>
        )
      )}
    </section>
  );
}

export function ReviewEvidence({
  deal: d,
  view,
  full,
}: {
  deal: Deal;
  view?: ReviewView;
  full?: boolean;
}) {
  const previous = d.previousMessage;
  const showHistory =
    full || view === "history" || view === "audit" || view === "risk";
  return (
    <>
      {full && <RiskReasons deal={d} />}
      {showHistory && d.reviewOnly && !d.risks?.length && (
        <div className="nd-review-warning">Review only · Do not contact</div>
      )}
      {(full || view === "audit") && !!d.auditedReplies && (
        <small>
          Instantly · {d.auditedReplies} matched positive{" "}
          {d.auditedReplies === 1 ? "reply" : "replies"}
        </small>
      )}
      {showHistory &&
        d.historicalInterest &&
        (!d.interestMessage || d.interestMessage.id !== previous?.id) && (
          <MessagePanel
            deal={d}
            label="Earlier interest"
            message={previous}
            className="nd-prior"
          >
            <strong>Earlier interest · {d.historicalInterest}</strong>
            {previous && (
              <>
                <small>
                  {previous.id.startsWith("inst:")
                    ? "Instantly"
                    : previous.source}{" "}
                  · {date(previous.receivedAt)}
                </small>
                <span className="line-clamp-3">{previous.preview}</span>
              </>
            )}
          </MessagePanel>
        )}
      {!!d.meetings?.length && (
        <details className="nd-meetings">
          <summary>Meeting mail ({d.meetings.length})</summary>
          {d.meetings.map((n, i) => (
            <Notice key={i} notice={n} />
          ))}
        </details>
      )}
    </>
  );
}
