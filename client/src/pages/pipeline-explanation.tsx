import { splitEmailHistory } from "@/lib/email-quoted-history";
import { stages, type Deal, type ReviewView } from "@shared/lead-pipeline";
import { MessagePanel } from "./pipeline-message";
import { MeetingMail, RiskReasons } from "./pipeline-review";

type Explanation = {
  label: string;
  reason: string;
  message?: Deal["interestMessage"] | Deal["lastContact"];
};

const stamp = (at: string) =>
  new Date(at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function explanation(deal: Deal, view?: ReviewView): Explanation {
  if (view === "audit") {
    const count = deal.auditedReplies ?? 0;
    return {
      label: "Instantly replies",
      reason: count === 1 ? "1 positive reply matched this lead." : count + " positive replies matched this lead.",
      message: deal.auditedMessage,
    };
  }
  if (view === "history") {
    return {
      label: "Earlier interest",
      reason: deal.historicalInterest || "Interest recorded in the CRM",
      message: deal.previousMessage ?? deal.interestMessage,
    };
  }

  const label = "Why " + stages[deal.stage] + "?";
  if (deal.manual) {
    const by = deal.manualBy ? " by " + deal.manualBy : "";
    const when = deal.manualAt ? " on " + stamp(deal.manualAt) : "";
    return { label, reason: "Set manually" + by + when + "." };
  }

  // A later staff reply must never replace the inbound event that set the stage.
  const last = deal.lastContact;
  let message: Explanation["message"];
  switch (deal.stage) {
    case "interested":
      message = deal.interestMessage;
      break;
    case "responded":
      message = deal.responseMessage ?? (last?.outgoing === false ? last : undefined);
      break;
    case "closed":
      message = deal.responseMessage;
      break;
    case "contacted":
      if (last?.outgoing) message = last;
      break;
  }
  return { label, reason: deal.reason, message };
}

function ReasonCard({ deal, view }: { deal: Deal; view?: ReviewView }) {
  if (view === "risk") return <RiskReasons deal={deal} />;

  const { label, reason, message } = explanation(deal, view);
  const heading = <><strong>{label}</strong><span>{reason}</span></>;
  if (!message) return <div className="nd-message">{heading}</div>;

  const at = "at" in message ? message.at : message.receivedAt;
  const channel = message.id.startsWith("inst:")
    ? "Instantly"
    : "channel" in message ? message.channel : message.source;
  const preview = splitEmailHistory(message.preview || "").current.trim();
  return (
    <MessagePanel deal={deal} label={label} message={message} className="nd-message">
      {heading}
      <small>{channel} · <time dateTime={at}>{stamp(at)}</time></small>
      <blockquote className="line-clamp-3">{preview || "Open full message"}</blockquote>
    </MessagePanel>
  );
}

export function PipelineExplanation({ deal, view }: { deal: Deal; view?: ReviewView }) {
  return (
    <div className="nd-explanation" data-reason={view ?? deal.stage}>
      <ReasonCard deal={deal} view={view} />
      {view !== "risk" && deal.reviewOnly && (
        <small className="nd-caution">Review only · Do not contact</small>
      )}
      {view !== "risk" && !deal.reviewOnly && deal.risks?.includes("Unanswered for 24h+") && (
        <a className="text-xs underline" href={"/crm?" + new URLSearchParams({ view: "inbox", lead: deal.key })}>
          Open conversation
        </a>
      )}
      {(view === "risk" || (!view && deal.stage === "call_scheduled")) && (
        <MeetingMail deal={deal} />
      )}
    </div>
  );
}
