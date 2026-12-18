import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  stages,
  stageKeys,
  type Board,
  type Deal,
  type Stage,
} from "@shared/lead-pipeline";
import { apiRequest } from "@/lib/queryClient";
import "./pipeline.css";

export function usePipeline(filters: {
  keys?: string[];
  contactId?: string;
  q?: string;
  stage?: string;
  view?: string;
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

export function StageControl({ deal }: { deal: Deal }) {
  const move = useStageMove();
  return (
    <div className="nd-control">
      <div>
        <span className="nd-chip" data-manual={deal.manual}>
          {deal.manual ? "Manual" : "Auto"}
        </span>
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
            <option value="auto">Resume auto · {stages[deal.automatic]}</option>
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
      <small>
        {move.isPending
          ? "Saving…"
          : deal.manual
            ? "Auto would show " + stages[deal.automatic] + " · " + deal.reason
            : deal.reason}
      </small>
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
