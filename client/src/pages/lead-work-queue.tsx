import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, AtSign, ChevronRight, UserRound } from "lucide-react";
import { Link } from "wouter";
import { chatRequest } from "./team-workspace-data";
import "./lead-collaboration.css";

interface Page {
  items: {
    id: string;
    label: string;
    key: string;
    at: string;
    author: string;
  }[];
  before: number | null;
}
export default function LeadWorkQueue({
  userId,
  kind,
}: {
  userId: string;
  kind: "assigned" | "mentions";
}) {
  const query = useInfiniteQuery({
    queryKey: ["team-workspace", userId, "lead-work", kind],
    initialPageParam: null as number | null,
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ kind });
      if (pageParam) params.set("before", String(pageParam));
      return chatRequest<Page>("/lead-discussion/work?" + params);
    },
    getNextPageParam: (page) => page.before ?? undefined,
    refetchInterval: 15000,
    staleTime: 5000,
  });
  const rows = query.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <section className="lc-work">
      <Link href="/crm/team" className="lc-return">
        <ArrowLeft size={15} />
        Team chat
      </Link>
      <h1>{kind === "assigned" ? "Assigned to me" : "Mentions"}</h1>
      <nav aria-label="Shared conversations">
        <Link
          href="/crm/team?work=assigned"
          aria-current={kind === "assigned" ? "page" : undefined}
        >
          <UserRound size={14} />
          Assigned to me
        </Link>
        <Link
          href="/crm/team?work=mentions"
          aria-current={kind === "mentions" ? "page" : undefined}
        >
          <AtSign size={14} />
          Mentions
        </Link>
      </nav>
      {query.isPending && <p role="status">Loading conversations…</p>}
      {query.isError && (
        <p role="alert">
          Couldn’t load conversations.{" "}
          <button onClick={() => void query.refetch()}>Retry</button>
        </p>
      )}
      {query.data && !rows.length && (
        <p>
          {kind === "assigned"
            ? "No conversations assigned to you."
            : "No teammates have mentioned you in a lead discussion yet."}
        </p>
      )}
      <div>
        {rows.map((row) => (
          <Link
            key={row.id}
            className="lc-work-row"
            href={
              "/crm?" +
              new URLSearchParams({ lead: row.key, discussion: row.id })
            }
          >
            <span>
              <strong>{row.label || row.key}</strong>
              <small>{new Date(row.at).toLocaleString()}</small>
            </span>
            <ChevronRight size={15} />
          </Link>
        ))}
      </div>
      {query.hasNextPage && (
        <button
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
        >
          More conversations
        </button>
      )}
    </section>
  );
}
