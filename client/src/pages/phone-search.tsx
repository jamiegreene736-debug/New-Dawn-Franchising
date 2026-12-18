import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  singleMobile,
  type LeadCard,
  type LeadPhoneResult,
} from "@shared/lead-inbox";
import { apiRequest } from "@/lib/queryClient";

export function usePhoneSearch(key: string, result?: LeadPhoneResult) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!result?.savedMobile) return;
    for (const queryKey of [
      ["lead-inbox"],
      ["lead-pipeline"],
      ["contact-directory"],
      ["lead-conversation", key],
    ]) {
      void qc.invalidateQueries({ queryKey });
    }
  }, [qc, key, result?.savedMobile]);

  return useMutation({
    mutationFn: async (saveCheckedAt?: string): Promise<LeadPhoneResult> =>
      (
        await apiRequest("POST", "/api/crm/inbox/find-phone", {
          key,
          saveCheckedAt,
        })
      ).json(),
    onSuccess: (phoneResult) => {
      qc.setQueryData<LeadCard>(
        ["lead-card", key],
        (old) =>
          old && {
            ...old,
            phoneResult,
          },
      );
      if (phoneResult.savedMobile)
        void qc.invalidateQueries({ queryKey: ["lead-card", key] });
    },
  });
}

export function phoneCheckLabel(status: string) {
  return status === "No match" ? "No number from this source" : status;
}

export function PhoneSummary({
  result,
  phone,
  save,
  busy,
}: {
  result: LeadPhoneResult;
  phone: string;
  save: () => void;
  busy: boolean;
}) {
  const waiting = result.checks
    .filter((c) => c.status === "Still pending")
    .map((c) => c.source)
    .join(" and ");
  const incomplete = result.checks.filter(
    (c) =>
      ![
        "Number found",
        "No match",
        "Still pending",
        "No eligible number",
      ].includes(c.status),
  );
  const mobile = singleMobile(result);
  const multiple =
    !mobile && result.candidates.some((c) => c.kind === "Mobile");
  return (
    <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm text-slate-800">
      {result.savedMobile ? (
        <strong className="text-emerald-800">Mobile saved to lead</strong>
      ) : mobile ? (
        <strong>Mobile found</strong>
      ) : multiple ? (
        <strong>Multiple mobiles found. Review before use.</strong>
      ) : result.candidates.length ? (
        <strong>Phone found</strong>
      ) : (
        !result.pending && (
          <strong>
            {incomplete.length ? "Search incomplete" : "No phone number found."}
          </strong>
        )
      )}
      {result.pending && (
        <p>
          Waiting for {waiting || "phone providers"}. You can close this window.
          Results update automatically.
        </p>
      )}
      {!result.pending && !!incomplete.length && (
        <p>{incomplete.map((c) => c.source + " · " + c.status).join(" / ")}</p>
      )}
      {!result.savedMobile &&
        mobile &&
        (phone ? (
          <p>Existing phone kept.</p>
        ) : result.pending ? (
          <p>
            We’ll save the mobile if the remaining checks show no conflicts.
          </p>
        ) : (
          <button
            type="button"
            className="font-semibold text-teal-800 underline"
            disabled={busy}
            onClick={save}
          >
            Save mobile to lead
          </button>
        ))}
    </div>
  );
}
