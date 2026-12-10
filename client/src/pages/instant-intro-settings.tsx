import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { defaultIntroTemplate, introPreference } from "@shared/instant-intro";

const endpoint = "/api/crm/mail-preferences/instant-intro";
const key = (userId: string) => ["instant-intro-settings", userId];
export function useIntroTemplate(userId: string) {
  return useQuery({
    queryKey: key(userId),
    queryFn: async ({ signal }) => {
      const res = await fetch(endpoint, { signal, cache: "no-store" });
      if (!res.ok) throw new Error("Couldn’t load your Instant Intro settings.");
      return introPreference.parse(await res.json()).template;
    },
    staleTime: 60000,
    enabled: !!userId,
  });
}

export function InstantIntroSettings({userId, close}: {userId: string; close: () => void}) {
  const cache = useQueryClient();
  const setting = useIntroTemplate(userId);
  const [input, setInput] = useState<string | null>(null);
  const value = input ?? setting.data ?? "";
  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch(endpoint, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ template: value }) });
      if (!res.ok) throw new Error("Couldn’t save your introduction message.");
      return introPreference.parse(await res.json()).template;
    },
    onSuccess: (template) => { cache.setQueryData(key(userId), template); close(); },
  });
  return <Dialog open onOpenChange={open => { if (!open && !save.isPending) close(); }}>
    <DialogContent className="mp-dialog" aria-describedby="instant-intro-hint">
      <DialogTitle>Instant Intro settings</DialogTitle>
      <p id="instant-intro-hint">Use {"{first_name}"} to thank the introducer by name.</p>
      {setting.isLoading ? <p role="status">Loading settings…</p> : setting.isError ? <p role="alert">{setting.error.message} <button type="button" onClick={() => void setting.refetch()}>Retry</button></p> :
      <form onSubmit={e => { e.preventDefault(); if (value.trim() && !save.isPending) save.mutate(); }}>
        <label>Introduction message<textarea value={value} onChange={e=>setInput(e.target.value)} required maxLength={12000} autoFocus /></label>
        {save.error && <p role="alert">{save.error.message}</p>}
        <button type="button" disabled={save.isPending} onClick={()=>setInput(defaultIntroTemplate)}>Restore default</button>
        <button type="submit" disabled={!value.trim() || save.isPending}>Save introduction message</button>
      </form>}
    </DialogContent>
  </Dialog>;
}
export function InstantIntroSettingsButton({userId}: {userId: string}) {
  const [open, setOpen] = useState(false);
  return <><button type="button" onClick={()=>setOpen(true)}>Instant Intro settings</button>
    {open && <InstantIntroSettings userId={userId} close={()=>setOpen(false)} />}</>;
}
