export interface RecipientActivity {
  from: string;
  date: string;
}

const dayKey = (date: Date) => [date.getFullYear(), date.getMonth(), date.getDate()].join("-");
const weekend = (date: Date) => date.getDay() === 0 || date.getDay() === 6;

export function suggestSendTime(recipient: string, activity: RecipientActivity[], now = new Date()) {
  const address = recipient.trim().toLowerCase();
  if (!/^[^\s<>,;@]+@[^\s<>,;@]+$/.test(address)) return null;
  // Count days, so a burst of messages on one day cannot establish a habit.
  const buckets = new Map<number, Map<string, Date>>();
  for (const event of activity) {
    const sender = (event.from.match(/<([^<>]+)>$/)?.[1] ?? event.from).trim().toLowerCase();
    const date = new Date(event.date);
    const elapsed = now.getTime() - date.getTime();
    if (sender !== address || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > 90 * 86400_000) continue;
    const hour = date.getHours();
    const days = buckets.get(hour) ?? new Map<string, Date>();
    days.set(dayKey(date), date);
    buckets.set(hour, days);
  }
  // Require a repeated hour and use the most recently observed hour to break ties.
  const candidates = [...buckets.entries()].filter(([, days]) => days.size >= 3);
  const mostRecent = (days: Map<string, Date>) => Math.max(...[...days.values()].map(d => d.getTime()));
  candidates.sort((a,b) => b[1].size - a[1].size || mostRecent(b[1]) - mostRecent(a[1]));
  if (!candidates.length) return null;
  const [hour, days] = candidates[0];
  const isWeekend = [...days.values()].filter(weekend).length > days.size / 2;
  const at = new Date(now);
  at.setHours(hour, 0, 0, 0);
  while (at.getTime() <= now.getTime() + 60000 || weekend(at) !== isWeekend) {
    at.setDate(at.getDate() + 1);
    at.setHours(hour, 0, 0, 0);
  }
  return { at, days: days.size };
}
