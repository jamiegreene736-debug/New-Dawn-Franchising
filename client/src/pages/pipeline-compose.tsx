import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { normalizePhone } from "@shared/workspace-texts";
import type { Deal } from "@shared/lead-pipeline";
import { QuoReply } from "./lead-inbox";
import { MailComposer } from "./mail-composer";

export default function PipelineCompose({ deal, field, close }: {
  deal: Deal;
  field: "email" | "phone";
  close: () => void;
}) {
  const cache = useQueryClient();
  const userId = cache.getQueryData<{email: string}>(["/api/auth/me"])?.email;
  function refresh() {
    for (const key of ["lead-pipeline", "lead-inbox", "lead-conversation", "lead-card"]) {
      void cache.invalidateQueries({ queryKey: [key] });
    }
  }
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="li-mail-dialog nd-compose">
        <DialogTitle>{field === "email" ? "Compose email" : "Send a text"}</DialogTitle>
        <DialogDescription>{deal.name} · {deal[field]}</DialogDescription>
        {!userId ? (
          <p role="alert">Sign in again to send messages.</p>
        ) : deal.suppressed ? (
          <p role="alert">This lead is on the do-not-contact list.</p>
        ) : field === "email" ? (
          <MailComposer userId={userId} target={null} changed={refresh}
            fixedRecipient={{key: deal.key, email: deal.email}} />
        ) : (
          <QuoReply userId={userId} phone={normalizePhone(deal.phone)} intake={false} changed={refresh} />
        )}
      </DialogContent>
    </Dialog>
  );
}
