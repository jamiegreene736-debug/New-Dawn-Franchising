import { suggestSendTime, type RecipientActivity } from "@shared/suggest-send-time";

export function SendTimeSuggestion({ recipient, activity, choose }: {
  recipient: string; activity: RecipientActivity[]; choose: (localTime: string) => void;
}) {
  const suggestion = suggestSendTime(recipient, activity);
  if (!suggestion) return null;
  const { at, days } = suggestion;
  const label = at.toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  function selectTime() {
    const local = new Date(at.getTime() - at.getTimezoneOffset() * 60000);
    choose(local.toISOString().slice(0, 16));
  }
  return (
    <div>
      <button type="button" onClick={selectTime}>Use {label}</button>
      <small> This recipient emailed around this hour on {days} days in this conversation.</small>
    </div>
  );
}
