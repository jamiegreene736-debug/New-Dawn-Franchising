export async function ask<T>(action: string, input?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/crm/inbox-assistant/" + action, {
    method: input === undefined ? "GET" : "POST",
    credentials: "same-origin",
    signal,
    headers: input === undefined ? undefined : { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "The inbox assistant is unavailable.");
  return result;
}
