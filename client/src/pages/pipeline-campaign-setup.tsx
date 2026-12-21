import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import type { CampaignTemplate } from "@shared/campaign-templates";
import type { Deal } from "@shared/lead-pipeline";
import { contactRestriction } from "@shared/partner-outreach";
import { greetingName } from "@shared/greeting-name";

type Review = { template: CampaignTemplate; version?: string; note?: string; personalized?: boolean };

export function PipelineCampaignSetup({ deal, visible }: { deal: Deal; visible: boolean }) {
  const cache = useQueryClient();
  const restriction = contactRestriction(deal);
  const { data, isLoading, isError, refetch } = useQuery<{ templates: CampaignTemplate[] }>({
    queryKey: ["/api/crm/campaign-templates"],
    enabled: visible && !restriction,
  });
  const [templateId, setTemplateId] = useState("");
  const [name, setName] = useState("");
  const request = useRef<{ templateId: string; name: string; email: string; key: string }>(null);
  const template = data?.templates.find(item=>item.id === templateId);
  const preview = useMutation({
    mutationFn: async (): Promise<Review> => {
      if (!template || restriction) throw new Error("Choose an available template.");
      if (template.steps.length === 1) return { template };
      const response = await fetch(`/api/crm/campaign-templates/${encodeURIComponent(templateId)}/review`, {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: deal.key, email: deal.email }),
      });
      const result = await response.json().catch(()=>null);
      if (!response.ok || !result?.version || result.template?.id !== templateId)
        throw new Error(result?.message || "Couldn’t load the campaign review. Please retry.");
      return result;
    },
  });
  const review = preview.data;
  const emails = (review?.template ?? template)?.steps.filter(step=>step.channel === "email") ?? [];
  const mutation = useMutation({
    mutationFn: async () => {
      const nextName = name.trim();
      if (restriction || !template || !nextName || !review) throw new Error("Review the campaign before creating a draft.");
      if (!request.current || request.current.templateId !== templateId ||
        request.current.name !== nextName || request.current.email !== deal.email) {
        request.current = { templateId, name: nextName, email: deal.email, key: crypto.randomUUID() };
      }
      const response = await fetch(`/api/crm/campaign-templates/${encodeURIComponent(templateId)}/create`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: nextName, includeSms: false, requestKey: request.current.key, reviewVersion: review.version,
          lead: { key: deal.key, email: deal.email },
        }),
      });
      const result = await response.json().catch(()=>null);
      if (!response.ok || !result?.id)
        throw new Error(result?.message || "Couldn’t confirm the draft. Retry to recover the same campaign.");
      return { id: String(result.id), email: deal.email, active: result.isActive === true };
    },
    onSuccess: ()=>cache.invalidateQueries({ queryKey: ["/api/crm/campaigns"] }),
  });

  return (
    <section className="nd-partner space-y-3" role="group" aria-label="Campaign setup">
      <h3 className="inline-flex items-center gap-2 text-base font-semibold"><Mail size={17} /> Set up email campaign</h3>
      {restriction ? <p>{restriction}</p> : mutation.data ? (
        <>
          <p role="status">{mutation.data.active ? "Campaign already active for" : "Paused draft created for"} <strong>{mutation.data.email}</strong>.</p>
          <a className="nd-primary inline-flex" href={"/crm/tools?" + new URLSearchParams({tab:"emails",campaign:mutation.data.id})}>
            Open campaign editor
          </a>
        </>
      ) : isLoading ? <p role="status">Loading campaign templates…</p> : isError ? (
        <p role="alert">Couldn’t load campaign templates. <button type="button" onClick={()=>refetch()}>Retry</button></p>
      ) : (
        <form className="space-y-3" onSubmit={event=>{
          event.preventDefault();
          if (review && !mutation.isPending) mutation.mutate();
        }}>
          <p>To <strong>{deal.email}</strong></p>
          {!review && (
            <label className="block">
              <span className="mb-1 block font-semibold">Campaign template</span>
              <select disabled={preview.isPending} className="w-full min-w-0 rounded-lg border bg-white p-2" value={templateId}
                onChange={event=>{
                  const next = data?.templates.find(item=>item.id === event.target.value);
                  preview.reset();
                  setTemplateId(next?.id || "");
                  setName(next ? `${next.name} — ${deal.name}`.slice(0,150) : "");
                }}>
                <option value="">Choose a template</option>
                {data?.templates.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          )}
          {template && (
            <>
              {review ? <p className="font-semibold">{name.trim()}</p> : (
                <label className="block">
                  <span className="mb-1 block font-semibold">Campaign name</span>
                  <input className="w-full min-w-0 rounded-lg border bg-white p-2" required maxLength={150}
                    value={name} onChange={event=>setName(event.target.value)} />
                </label>
              )}
              <p className="text-xs text-slate-600">{emails.length} email{emails.length===1?"":"s"} · {template.description}</p>
              {review?.note && <p role="status" className="text-sm">{review.note}
                {review.personalized && " This sequence is restricted to this recipient."}</p>}
              {review && (
                <ol className="space-y-2">
                  {emails.map((step,index)=><li key={index} className="rounded-lg border border-slate-200 bg-white p-3">
                    <details open={index===0}>
                      <summary className="cursor-pointer font-medium">Day {step.day} · {step.subject}</summary>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed">{step.body.replaceAll("{{firstName}}",()=>greetingName(deal.name).firstName)}</p>
                    </details>
                  </li>)}
                </ol>
              )}
              <div className="flex flex-wrap gap-2">
                {review ? (
                  <>
                    <button type="button" disabled={mutation.isPending} onClick={()=>{preview.reset(); mutation.reset();}}>Back to edit</button>
                    <button type="submit" className="nd-primary" disabled={mutation.isPending}>
                      {mutation.isPending ? "Creating paused draft…" : "Create paused campaign"}
                    </button>
                  </>
                ) : <button type="button" className="nd-primary" disabled={!name.trim() || preview.isPending} onClick={()=>preview.mutate()}>
                  {preview.isPending ? "Preparing review…" : "Review campaign"}
                </button>}
              </div>
              <p className="text-xs text-slate-600">The campaign stays paused until you activate it in the campaign editor.</p>
            </>
          )}
          {preview.error && <p role="alert" className="text-red-800">{preview.error.message}</p>}
          {mutation.error && <p role="alert" className="text-red-800">{mutation.error.message}</p>}
        </form>
      )}
    </section>
  );
}
