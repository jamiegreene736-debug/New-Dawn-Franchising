import { followupReminder } from "@shared/pipeline-followup";
import type { Deal } from "@shared/lead-pipeline";

export function FollowupReminder({ deal, compact }: { deal: Deal; compact?: boolean }) {
  // Unanswered messages already have a conversation link in the risk panel.
  if (deal.risks?.includes("Unanswered for 24h+")) return null;
  const plan = followupReminder(deal);
  if (!plan) return null;
  return (
    <div className={compact ? "text-xs" : "nd-followup-note"}>
      <strong>{plan.due ? "Follow-up due" : "Follow-up reminder"}</strong>{" "}
      <time className={compact ? "inline" : "block"} dateTime={plan.dueAt}>
        {new Date(plan.dueAt).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </time>
      <a className="block underline" href={"/crm?" + new URLSearchParams({ view: "inbox", lead: deal.key })}>
        Open conversation
      </a>
    </div>
  );
}
