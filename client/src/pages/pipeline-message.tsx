import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Expand } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import type { Deal } from "@shared/lead-pipeline";

type Message = NonNullable<Deal["lastContact"] | Deal["previousMessage"]>;
type Detail = { id: string; subject?: string; body?: string };

// Keep the selected event fixed if the board updates while the dialog is open.
export function MessagePanel({
  deal,
  message,
  label,
  className,
  children,
}: {
  deal: Deal;
  message?: Message;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const [selection, setSelection] = useState<{
    key: string;
    name: string;
    message?: Message;
    label: string;
  }>();
  const selected = selection?.message;
  const outgoing = selected && "outgoing" in selected && selected.outgoing;
  const direction = outgoing ? "outbound" : "inbound";
  const detail = useQuery({
    queryKey: ["pipeline-message", selection?.key, selected?.id, direction],
    enabled: !!selected,
    staleTime: 0,
    queryFn: async (): Promise<Detail> => {
      if (!selection || !selected) throw Error("No message selected");
      const params = new URLSearchParams({
        key: selection.key,
        id: selected.id,
        direction,
      });
      const record = await (
        await apiRequest("GET", "/api/crm/inbox/contact-activity?" + params)
      ).json();
      if (record.id !== selected.id) throw Error("Message changed");
      return record;
    },
  });
  const at = selected && ("at" in selected ? selected.at : selected.receivedAt);
  const channel =
    selected &&
    ("channel" in selected
      ? selected.channel
      : selected.id.startsWith("inst:")
        ? "Instantly"
        : selected.source);
  return (
    <Dialog
      open={!!selection}
      onOpenChange={(open) =>
        setSelection(
          open ? { key: deal.key, name: deal.name, message, label } : undefined,
        )
      }
    >
      <DialogTrigger
        type="button"
        className={"nd-read-message " + className}
        aria-label={label + " · " + deal.name}
        title={message ? "Read full message" : "View stage history"}
      >
        <Expand
          size={14}
          aria-hidden
          className="absolute right-3 top-3.5 opacity-75"
        />
        {children}
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] w-[94vw] max-w-2xl flex-col gap-0 overflow-hidden rounded-2xl bg-white p-0 text-[#19334b] [overflow-wrap:anywhere]">
        <div className="shrink-0 border-b px-5 py-4 pr-12">
          <DialogTitle>{selection?.label}</DialogTitle>
          <DialogDescription className="mt-1.5 text-sm text-slate-600">
            {selection?.name}
            {at && (
              <>
                {" "}
                · {channel} ·{" "}
                <time dateTime={at}>
                  {new Date(at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </time>
              </>
            )}
          </DialogDescription>
        </div>
        <div
          className="min-h-0 overflow-y-auto overscroll-contain p-5 text-sm leading-relaxed"
          tabIndex={0}
          role="region"
          aria-label="Message details"
        >
          {!selected ? (
            <p>No message is linked to this stage change.</p>
          ) : detail.isLoading ? (
            <p role="status">Loading message…</p>
          ) : (
            <>
              {detail.data?.subject && (
                <h3 className="mb-3 text-base font-semibold">
                  {detail.data.subject}
                </h3>
              )}
              {detail.isError ? (
                <p role="alert" className="mb-3 text-amber-900">
                  Couldn’t load the full message.{" "}
                  <button
                    className="font-semibold underline"
                    onClick={() => detail.refetch()}
                  >
                    Retry
                  </button>
                </p>
              ) : (
                !detail.data?.body?.trim() && <p>No message text was saved.</p>
              )}
              {detail.data?.body?.trim() ? (
                <p className="whitespace-pre-wrap">{detail.data.body}</p>
              ) : (
                selected.preview && (
                  <div className="mt-3 whitespace-pre-wrap rounded-xl bg-slate-50 p-3">
                    <strong className="block">Saved preview</strong>
                    {selected.preview}
                  </div>
                )
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
