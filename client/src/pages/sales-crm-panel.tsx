import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { salesCrmLabels, type ContactContext, type SalesCrmConnection, type CrmContact } from "@shared/sales-crm";

const base = "/api/crm/sales-crm";
async function json<T>(path:string, context?:ContactContext): Promise<T> {
  const r = await fetch(base+path,{credentials:"same-origin",cache:"no-store",
    ...(context ? {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(context)} : {})});
  const data = await r.json();
  if (!r.ok) throw Error(data.message || "Sales CRM lookup failed.");
  return data;
}
function Panel({ userId, context }: {userId:string;context:ContactContext}) {
  const [open,setOpen] = useState(false);
  const connections = useQuery({queryKey:["sales-crm-connections",userId],queryFn:() => json<{connections:SalesCrmConnection[]}>(""),staleTime:30000});
  const lookup = useMutation({mutationFn:(id:string) => json<{contact:CrmContact | null}>("/"+encodeURIComponent(id)+"/lookup",context)});
  const available=connections.data?.connections;
  if (!Array.isArray(available) || available.length===0) return null;
  const contact = lookup.data?.contact;
  return <section className="sales-crm-panel">
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Sales CRM contact</button>
    {open && <div>
      {available.map(c => <button type="button" disabled={lookup.isPending} key={c.id} onClick={() => lookup.mutate(c.id)}>
        Look up in {salesCrmLabels[c.provider]} · {c.label}
      </button>)}
      {lookup.isPending && <p role="status">Looking up contact…</p>}
      {lookup.isError && <p role="alert">{lookup.error.message}</p>}
      {lookup.isSuccess && !contact && <p>No unique exact email match.</p>}
      {contact && <div><strong>{contact.name || contact.email}</strong><p>{[contact.title,contact.company].filter(Boolean).join(" · ")}</p>
        <p>{contact.email}</p><a href={contact.url} target="_blank" rel="noopener noreferrer">Open CRM record</a></div>}
    </div>}
  </section>;
}
export function SalesCrmPanel(props:{userId:string;context:ContactContext}) {
  return <Panel key={JSON.stringify([props.userId,props.context])} {...props}/>;
}
