import { CircleHelp } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  stages,
  stageKeys,
  type Board,
  type Deal,
  type Stage,
  type HistoryScope,
} from "@shared/lead-pipeline";
import { apiRequest } from "@/lib/queryClient";
import "./pipeline.css";

export function usePipeline(filters: {
  keys?: string[];
  contactId?: string;
  q?: string;
  stage?: string;
  view?: string;
  outreach?: "all" | "due";
  historyScope?: HistoryScope;
  mode?: string;
  limit?: number;
  offset?: number;
  sort?: string;
}) {
  return useQuery<Board>({
    queryKey: ["lead-pipeline", filters],
    enabled: !filters.keys || !!filters.keys.length,
    refetchInterval: 30000,
    staleTime: 5000,
    refetchOnWindowFocus: true,
    queryFn: async () =>
      (await apiRequest("POST", "/api/crm/inbox/pipeline", filters)).json(),
  });
}

export function useStageMove() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      key,
      stage,
    }: {
      key: string;
      stage: Stage | "auto";
    }) => {
      await apiRequest("POST", "/api/crm/inbox/stage", { key, stage });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lead-pipeline"] }),
  });
}

export function useStageIndex(keys: string[]) {
  const { data } = usePipeline({ keys: keys.slice(0, 500) });
  return new Map(data?.rows.map((d) => [d.key, d]));
}
export function StageBadge({ deal }: { deal?: Deal }) {
  return deal ? (
    <span className="nd-chip" data-manual={deal.manual} title={deal.reason}>
      {stages[deal.stage]}
      {deal.manual && " · Manual"}
    </span>
  ) : null;
}

export function StageControl({ deal, compact }: { deal: Deal; compact?: boolean }) {
  const move = useStageMove();
  const reason = deal.manual
    ? "Set manually · CRM suggests " + stages[deal.automatic] + " · " + deal.reason
    : "Set by CRM · " + deal.reason;
  return (
    <div className="nd-control">
      <div>
        <Popover>
          <PopoverTrigger
            type="button"
            className="nd-chip gap-1"
            data-manual={deal.manual}
            aria-label={
              deal.manual
                ? "How manual stages work"
                : "How automatic stages work"
            }
          >
            {deal.manual ? "Manual" : "CRM stage"}{" "}
            <CircleHelp size={13} aria-hidden />
          </PopoverTrigger>
          <PopoverContent align="start" className="max-w-[90vw] text-sm">
            <strong>{deal.manual ? "Manual stage" : "Automatic stage"}</strong>
            <p className="mt-1">
              {deal.manual
                ? "The stage stays fixed until you select Resume automatic updates."
                : "The CRM updates this stage from replies, bookings and other recorded activity. Choosing a stage manually holds it until you select Resume automatic updates."}
            </p>
            {compact && <p className="mt-2">{reason}</p>}
            <p className="mt-2">This setting doesn’t send messages.</p>
          </PopoverContent>
        </Popover>
        <select
          aria-label={"Pipeline stage for " + deal.name}
          disabled={move.isPending}
          value={deal.manual ? deal.stage : ""}
          onChange={(e) =>
            move.mutate({
              key: deal.key,
              stage: e.target.value as Stage | "auto",
            })
          }
        >
          {!deal.manual && (
            <option disabled value="">
              {stages[deal.stage]}
            </option>
          )}
          {deal.manual && (
            <option value="auto">
              Resume automatic updates · {stages[deal.automatic]}
            </option>
          )}
          <optgroup label="Set manually">
            {stageKeys.map((s) => (
              <option key={s} value={s}>
                {stages[s]}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      {move.isPending ? <small>Saving…</small> : !compact && <small>{reason}</small>}
      {move.isError && <small role="alert">Couldn’t save. Please retry.</small>}
    </div>
  );
}
export function ProfileStage({
  leadKey,
  contactId,
}: {
  leadKey?: string;
  contactId?: string;
}) {
  const { data, isError, isLoading } = usePipeline(
    leadKey ? { keys: [leadKey] } : { contactId },
  );
  return (
    <section className="nd-profile">
      <strong>Pipeline stage</strong>
      {data?.rows[0] ? (
        <StageControl deal={data.rows[0]} />
      ) : (
        <small>
          {isLoading
            ? "Checking activity…"
            : isError
              ? "Stage unavailable"
              : "No pipeline activity yet"}
        </small>
      )}
    </section>
  );
}
