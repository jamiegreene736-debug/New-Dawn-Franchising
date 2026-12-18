import { followupReminder } from "@shared/pipeline-followup";
import type { Deal } from "@shared/lead-pipeline";

export function FollowupReminder({ deal }: { deal: Deal }) {
  if (deal.reviewOnly || deal.suppressed) return null;
  const reply = deal.risks?.includes("Unanswered for 24h+");
  const plan = followupReminder(deal);
  if (!reply && !plan) return null;
  return (
    <div className="nd-followup-note">
      <strong>
        {reply ? "Needs a personal reply" : plan?.due ? "Follow-up due" : "Follow-up reminder"}
      </strong>
      {!reply && plan && (
        <time className="block" dateTime={plan.dueAt}>
          {new Date(plan.dueAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
        </time>
      )}
      <a className="block underline" href={"/crm?" + new URLSearchParams({ view: "inbox", lead: deal.key })}>
        Open conversation
      </a>
    </div>
  );
}
