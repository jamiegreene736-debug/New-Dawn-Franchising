import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import "./mail-archive-rules.css";

type Kind = "sender" | "domain";
type Rule = { id: string; kind: Kind; value: string };

async function request(path: string, body?: object) {
  const result = await fetch(path, {
    credentials: "same-origin", cache: "no-store", method: body ? "POST" : "GET",
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  if (!result.ok) throw new Error((await result.json()).message || "Could not update inbox rules.");
  return result.json();
}

export function MailArchiveRules({ accountId, userId, sender }: { accountId: string; userId: string; sender?: string }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>("sender");
  const [value, setValue] = useState("");
  const [notice, setNotice] = useState("");
  const panelId = useId();
  const cache = useQueryClient();
  const base = "/api/crm/mailboxes/" + encodeURIComponent(accountId) + "/archive-rules";
  const key = ["personal-mail", userId, accountId, "archive-rules"];
  const rules = useQuery<{rules: Rule[]}>({ queryKey: key, queryFn: () => request(base), enabled: open });
  const update = useMutation({
    mutationFn: (action: { value: string; kind: Kind } | { id: string }) =>
      "id" in action ? request(base + "/" + encodeURIComponent(action.id) + "/remove", {}) : request(base, action),
    onSuccess: async (_, action) => {
      await cache.invalidateQueries({queryKey: key});
      setNotice("id" in action ? "Rule removed." : "Rule saved.");
      setValue("");
    },
  });
  const selectedAddress = (sender?.match(/<([^<>]+)>\s*$/)?.[1] || sender || "").trim();
  const hasSender = /^[^\s<>@,]+@[^\s<>@,]+\.[^\s<>@,]+$/.test(selectedAddress);
  return (
    <section className="sm-archive-rules" aria-label="Personal inbox rules">
      <button type="button" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(!open)}>Inbox rules</button>
      {open && <div id={panelId}>
        <p>When you open or refresh this inbox, new mail from matching senders moves to your Done folder. These rules apply only to you.</p>
        <form onSubmit={event => {
          event.preventDefault();
          setNotice("");
          update.mutate({ kind, value: value.trim() });
        }}>
          <label>Match <select value={kind} onChange={e => {setKind(e.target.value as Kind); setValue("");}}>
            <option value="sender">Sender</option><option value="domain">Exact domain</option>
          </select></label>
          <label>{kind === "sender" ? "Email address" : "Domain"}
            <input type={kind === "sender" ? "email" : "text"} required maxLength={320} autoCapitalize="none"
              autoCorrect="off" value={value} onChange={e => setValue(e.target.value)}
              placeholder={kind === "sender" ? "name@example.com" : "example.com"}/>
          </label>
          {hasSender && <button type="button" onClick={() => setValue(kind === "sender" ? selectedAddress : selectedAddress.split("@")[1])}>Use selected sender</button>}
          <button type="submit" disabled={update.isPending || !value.trim()}>Add rule</button>
        </form>
        {rules.isPending && <p role="status">Loading rules…</p>}
        {rules.data && rules.data.rules.length > 0 && <ul>
          {rules.data.rules.map(rule => <li key={rule.id}><span>{rule.kind === "sender" ? "Sender" : "Domain"} · {rule.value}</span>
            <button type="button" aria-label={"Remove rule for " + rule.value} disabled={update.isPending}
              onClick={() => {setNotice(""); update.mutate({id: rule.id});}}>Remove</button></li>)}
        </ul>}
        {(rules.error || update.error) && <p role="alert">{(rules.error || update.error)?.message}</p>}
        {notice && <p role="status">{notice}</p>}
      </div>}
    </section>
  );
}
