import type { InboxAnswer } from "@shared/inbox-assistant";

export function InboxEvidence({
  answer,
  onOpen,
}: {
  answer: InboxAnswer;
  onOpen: (threadId: string) => void;
}) {
  return (
    <section aria-label="Answer with sources">
      {answer.claims.length ? (
        answer.claims.map((claim, i) => (
          <article key={i}>
            <p>{claim.text}</p>
            <details>
              <summary>Sources ({claim.sources.length})</summary>
              {claim.sources.map((s, n) => (
                <blockquote key={n}>
                  <q>{s.quote}</q>
                  <br />
                  {s.threadId ? (
                    <button type="button" onClick={() => onOpen(s.threadId!)}>
                      {s.kind} · {s.title}
                    </button>
                  ) : s.url ? (
                    <a href={s.url} rel="noreferrer" target="_blank">
                      {s.title}
                    </a>
                  ) : (
                    <small>
                      {s.kind} · {s.title}
                    </small>
                  )}
                </blockquote>
              ))}
            </details>
          </article>
        ))
      ) : (
        <p role="status">The available sources did not establish an answer.</p>
      )}
      {answer.notices.map((n) => (
        <small key={n}>{n} </small>
      ))}
    </section>
  );
}
