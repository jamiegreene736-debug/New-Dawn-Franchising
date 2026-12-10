import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CustomAiLabel } from "@shared/inbox-assistant";
import { ask } from "./inbox-assistant-request";

export function InboxCustomLabels({
  owner,
  accountId,
  refresh,
}: {
  owner: string;
  accountId?: string;
  refresh: () => void;
}) {
  const cache = useQueryClient();
  const key = ["inbox-assistant", owner, accountId ?? "crm", "custom-labels"];
  const query = useQuery({
    queryKey: key,
    queryFn: () =>
      ask<{ labels: CustomAiLabel[] }>(
        "custom-labels" +
          (accountId ? "?" + new URLSearchParams({ accountId }) : ""),
      ),
  });
  const [name, setName] = useState(""),
    [description, setDescription] = useState("");
  const save = useMutation({
    mutationFn: (labels: CustomAiLabel[]) =>
      ask<{ labels: CustomAiLabel[] }>("custom-labels", { accountId, labels }),
    onSuccess(data) {
      cache.setQueryData(key, data);
      setName("");
      setDescription("");
      refresh();
    },
  });
  return (
    <details>
      <summary>My custom labels</summary>
      {query.isError && <p role="alert">{query.error.message}</p>}
      {query.data && (
        <>
          {query.data.labels.map((label) => (
            <div key={label.name}>
              <strong>{label.name}</strong> · {label.description}{" "}
              <button
                type="button"
                disabled={save.isPending}
                onClick={() =>
                  save.mutate(
                    query.data.labels.filter((l) => l.name !== label.name),
                  )
                }
              >
                Remove {label.name}
              </button>
            </div>
          ))}
          {query.data.labels.length < 8 && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate([
                  ...query.data.labels,
                  { name: name.trim(), description: description.trim() },
                ]);
              }}
            >
              <label>
                Label name
                <input
                  value={name}
                  maxLength={40}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                When to use this label
                <input
                  value={description}
                  maxLength={200}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <button
                type="submit"
                disabled={!name.trim() || !description.trim() || save.isPending}
              >
                Add label
              </button>
            </form>
          )}
        </>
      )}
      {save.isError && <p role="alert">{save.error.message}</p>}
    </details>
  );
}
