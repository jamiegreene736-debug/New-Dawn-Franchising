import { MessagePanel } from "./pipeline-message";
import { History, AlarmClock, ListChecks } from "lucide-react";
import {
  reviewViews,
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
              {reviewViews[key]} <b>{review?.[key] ?? "–"}</b>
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
          Instantly audit unavailable or outdated. The last complete results are
          shown if available.
        </p>
      )}
      {!!review?.unmatchedCount && view !== "risk" && (
        <button className="nd-review-warning" onClick={() => onSelect("risk")}>
          Review unmatched meeting mail ({review.unmatchedCount}) →
        </button>
      )}
      {review && review.positives > review.matched && view !== "audit" && (
        <button className="nd-review-warning" onClick={() => onSelect("audit")}>
          {review.positives - review.matched} positive replies need matching →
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
                Review missed meetings, external invitations, replies waiting 24
                hours and interested leads waiting 72 hours for follow-up.
                Scheduled reminders take priority.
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
              {review.checkedAt ? (
                <>
                  <strong>
                    {review.matched} of {review.positives} positive replies
                    matched to the CRM
                  </strong>
                  <small>
                    Workspace total · {review.scanned} received messages checked
                    · {review.excluded} positive{" "}
                    {review.excluded === 1 ? "flag" : "flags"} excluded after
                    sender and intent checks · {date(review.checkedAt)}
                  </small>
                  {!!review.missing.length && (
                    <div className="nd-review-warning">
                      <strong>Missing or mismatched replies</strong>
                      {review.missing.map((m) => (
                        <div className="nd-notice" key={m.id}>
                          {m.email} · {date(m.receivedAt)}
                          <div>{m.preview}</div>
                          <small>{m.id}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p>Awaiting the first complete Instantly audit.</p>
              )}
              <p>
                One card per matched lead. A past positive reply can belong to a
                lead who later declined.
              </p>
            </>
          )}
        </section>
      )}
    </>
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
      {d.risks?.length ? (
        <div className="nd-risk">{d.risks.join(" · ")}</div>
      ) : null}
      {showHistory && d.reviewOnly && (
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
