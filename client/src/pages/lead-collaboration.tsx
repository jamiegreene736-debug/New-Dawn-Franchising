import { useEffect, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  AtSign,
  Link2,
  MessagesSquare,
  Send,
  UserRound,
  X,
} from "lucide-react";
import { useSearch } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { chatRequest, teamWorkspaceKey } from "./team-workspace-data";
import type {
  LeadDiscussion,
  LeadTeamUpdate,
} from "@shared/lead-collaboration";
import "./lead-collaboration.css";

type Props = { leadKey: string; userId: string };
type Change =
  | { kind: "comment"; body: string; mentions: string[]; id: string }
  | {
      kind: "assignment";
      owner: string | null;
      expectedOwner: string | null;
      id: string;
    };
const title = (email: string) => email.split("@")[0] || email;
function Discussion({ leadKey, userId }: Props) {
  const params = new URLSearchParams(useSearch());
  const focus =
    params.get("lead") === leadKey ? params.get("discussion") : null;
  const [open, setOpen] = useState(Boolean(focus));
  const [body, setBody] = useState("");
  const [mentions, setMentions] = useState<string[]>([]);
  const [pickMention, setPickMention] = useState(false);
  const [copied, setCopied] = useState("");
  const requestId = useRef(crypto.randomUUID());
  const text = useRef<HTMLTextAreaElement>(null);
  const client = useQueryClient();
  const queryKey = ["lead-discussion", userId, leadKey, focus] as const;
  const history = useInfiniteQuery({
    queryKey,
    initialPageParam: null as number | null,
    queryFn: ({ pageParam }) => {
      const q = new URLSearchParams({ key: leadKey });
      if (pageParam) q.set("before", String(pageParam));
      if (focus && /^[a-f\d-]{36}$/i.test(focus)) q.set("focus", focus);
      return chatRequest<LeadDiscussion>("/lead-discussion?" + q);
    },
    getNextPageParam: (page) => page.before ?? undefined,
    staleTime: 10000,
    refetchInterval: open ? 12000 : 30000,
  });
  const page = history.data?.pages[0];
  const all =
    history.data?.pages
      .slice()
      .reverse()
      .flatMap((p) => p.updates ?? []) ?? [];
  if (page?.highlight && !all.some((row) => row.id === page.highlight!.id))
    all.unshift(page.highlight);
  const members = page?.members ?? [];
  const name = (id: string) =>
    members.find((m) => m.id === id)?.name || title(id);
  const owner = page?.owner;
  const save = useMutation({
    mutationFn: (value: Change) =>
      chatRequest("/lead-discussion", { key: leadKey, ...value }),
    onSuccess: (_result, value) => {
      if (value.kind === "comment") {
        setBody("");
        setMentions([]);
        setPickMention(false);
        requestId.current = crypto.randomUUID();
      }
      void client.invalidateQueries({
        queryKey: ["lead-discussion", userId, leadKey],
      });
      void client.invalidateQueries({ queryKey: teamWorkspaceKey(userId) });
    },
    onError: () => {
      void history.refetch();
    },
  });
  const posting = useRef(false);
  useEffect(() => {
    if (!save.isPending) posting.current = false;
  }, [save.isPending]);
  const submit = () => {
    if (posting.current || !body.trim()) return;
    posting.current = true;
    save.mutate({
      kind: "comment",
      id: requestId.current,
      body: body.trim(),
      mentions,
    });
  };
  function setMention(ids: string[]) {
    setMentions(ids);
    requestId.current = crypto.randomUUID();
  }
  useEffect(() => {
    if (focus) setOpen(true);
  }, [focus]);
  useEffect(() => {
    if (open && focus && page) {
      const timer = requestAnimationFrame(() =>
        document
          .getElementById("lead-team-" + focus)
          ?.scrollIntoView({ block: "nearest" }),
      );
      return () => cancelAnimationFrame(timer);
    }
  }, [open, focus, page?.highlight?.id]);
  async function copyLink(row: LeadTeamUpdate) {
    try {
      await navigator.clipboard.writeText(
        new URL("/crm/team?update=" + row.id, location.origin).href,
      );
      setCopied(row.id);
    } catch {
      setCopied("error");
    }
  }
  return (
    <>
      <button
        className="lc-trigger"
        type="button"
        title="Team discussion and owner"
        aria-label={owner ? "Team discussion, assigned to " + name(owner) : "Team discussion"}
        onClick={() => setOpen(true)}
      >
        <MessagesSquare size={15} />
        Team discussion
        {owner && (
          <span>
            <UserRound size={12} />
            Assigned to {name(owner)}
          </span>
        )}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="lc-panel">
          <DialogHeader>
            <DialogTitle>Team discussion</DialogTitle>
            <DialogDescription>
              Internal to your New Dawn staff team.
            </DialogDescription>
          </DialogHeader>
          {history.isPending && <p role="status">Loading discussion…</p>}
          {history.isError && (
            <div className="lc-error" role="alert">
              Couldn’t load this discussion.{" "}
              <button onClick={() => void history.refetch()}>Retry</button>
            </div>
          )}
          {page && (
            <>
              <label className="lc-owner">
                <span>
                  <UserRound size={15} />
                  Conversation owner
                </span>
                <select
                  aria-label="Conversation owner"
                  value={owner ?? ""}
                  disabled={save.isPending}
                  onChange={(e) =>
                    save.mutate({
                      kind: "assignment",
                      id: crypto.randomUUID(),
                      owner: e.target.value || null,
                      expectedOwner: owner ?? null,
                    })
                  }
                >
                  <option value="">Unassigned</option>
                  {owner && !members.some((m) => m.id === owner) && (
                    <option value={owner}>{name(owner)}</option>
                  )}
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                      {m.id === userId ? " (you)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <section className="lc-timeline" aria-label="Discussion history">
                {history.hasNextPage && (
                  <button
                    className="lc-earlier"
                    disabled={history.isFetchingNextPage}
                    onClick={() => void history.fetchNextPage()}
                  >
                    Earlier updates
                  </button>
                )}
                {!all.length && (
                  <p className="lc-empty">No team updates yet.</p>
                )}
                {all.map((row) => (
                  <article
                    key={row.id}
                    id={"lead-team-" + row.id}
                    className={focus === row.id ? "lc-focus" : ""}
                  >
                    <header>
                      <strong>{name(row.author)}</strong>
                      <time dateTime={row.at}>
                        {new Date(row.at).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                      <button
                        type="button"
                        title="Copy discussion link"
                        aria-label="Copy discussion link"
                        onClick={() => void copyLink(row)}
                      >
                        <Link2 size={13} />
                      </button>
                    </header>
                    {row.kind === "assignment" ? (
                      <p className="lc-assignment">
                        {row.owner
                          ? "Assigned this conversation to " +
                            name(row.owner) +
                            "."
                          : "Removed the conversation owner."}
                      </p>
                    ) : (
                      <>
                        <p>{row.body}</p>
                        {row.mentions.length > 0 && (
                          <div className="lc-mentions">
                            {row.mentions.map((id) => (
                              <span key={id}>@{name(id)}</span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                    {copied === row.id && (
                      <small role="status">Link copied</small>
                    )}
                  </article>
                ))}
              </section>
              <form
                className="lc-compose"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <textarea
                  ref={text}
                  aria-label="Internal team comment"
                  placeholder="Leave an internal comment…"
                  rows={3}
                  maxLength={6000}
                  disabled={save.isPending}
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    requestId.current = crypto.randomUUID();
                  }}
                  onKeyDown={(e) => {
                    if (
                      (e.metaKey || e.ctrlKey) &&
                      e.key === "Enter" &&
                      !e.nativeEvent.isComposing
                    ) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                />
                {mentions.length > 0 && (
                  <div className="lc-mentions">
                    {mentions.map((id) => (
                      <button
                        type="button"
                        key={id}
                        disabled={save.isPending}
                        onClick={() =>
                          setMention(mentions.filter((x) => x !== id))
                        }
                      >
                        @{name(id)} <X size={11} />
                      </button>
                    ))}
                  </div>
                )}
                <footer>
                  <button
                    type="button"
                    aria-label="Mention teammate"
                    disabled={save.isPending}
                    onClick={() => setPickMention(!pickMention)}
                  >
                    <AtSign size={15} />
                    Mention
                  </button>
                  {pickMention && (
                    <select
                      autoFocus
                      aria-label="Select teammate to mention"
                      value=""
                      onChange={(e) => {
                        if (e.target.value)
                          setMention([...mentions, e.target.value]);
                        setPickMention(false);
                        text.current?.focus();
                      }}
                    >
                      <option value="">Choose teammate</option>
                      {members
                        .filter((m) => !mentions.includes(m.id))
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                    </select>
                  )}
                  <button
                    type="submit"
                    className="lc-post"
                    disabled={!body.trim() || save.isPending}
                  >
                    <Send size={13} />
                    Post comment
                  </button>
                </footer>
              </form>
            </>
          )}
          {copied === "error" && (
            <p role="alert" className="lc-error">
              Couldn’t copy the link to your clipboard.
            </p>
          )}
          {save.isError && (
            <p role="alert" className="lc-error">
              {save.error.message}
            </p>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
export default function LeadCollaboration(props: Props) {
  return <Discussion key={props.userId + ":" + props.leadKey} {...props} />;
}
