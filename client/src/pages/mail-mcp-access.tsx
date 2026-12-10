import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
interface TokenInfo {
  expiresAt: string | null;
  token?: string;
  allowDrafts?: boolean;
}

export function MailMcpAccess({
  owner,
  accountId,
  email,
}: {
  owner: string;
  accountId: string;
  email: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <details onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Mailbox MCP access</summary>
      {open && (
        <TokenControls
          key={accountId}
          owner={owner}
          accountId={accountId}
          email={email}
        />
      )}
    </details>
  );
}
function TokenControls({
  owner,
  accountId,
  email,
}: {
  owner: string;
  accountId: string;
  email: string;
}) {
  const [days, setDays] = useState(7),
    [allowDrafts, setAllowDrafts] = useState(false),
    [secret, setSecret] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const url = "/api/crm/mail-mcp-grants/" + accountId;
  const status = useQuery({
    queryKey: ["mail-mcp", owner, accountId],
    queryFn: async () => {
      const r = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!r.ok) throw new Error("Could not read access settings.");
      return r.json() as Promise<TokenInfo>;
    },
  });
  async function change(action: "issue" | "revoke") {
    setBusy(true);
    setError("");
    setSecret("");
    try {
      const r = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "issue" ? { action, days, allowDrafts } : { action },
        ),
      });
      if (!r.ok) throw new Error("Could not change mailbox access.");
      const data: TokenInfo = await r.json();
      setSecret(data.token || "");
      await status.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not change access.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="ia-content">
      <p>
        Allow an MCP client to search and read {email}. Use a client that
        supports Streamable HTTP and a custom bearer token.
      </p>
      <label>
        Endpoint{" "}
        <input readOnly value={window.location.origin + "/api/mcp/mail"} />
      </label>
      {status.data?.expiresAt && (
        <p>
          {status.data.allowDrafts ? "Read and draft access" : "Read-only access"} expires {new Date(status.data.expiresAt).toLocaleString()}.
        </p>
      )}
      <label>
        Token lifetime{" "}
        <select value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[1, 7, 30].map((n) => (
            <option value={n} key={n}>
              {n} {n === 1 ? "day" : "days"}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input type="checkbox" checked={allowDrafts} disabled={busy} onChange={(e) => setAllowDrafts(e.target.checked)} />
        Allow the new token to create unsent drafts in {email}
      </label>
      <button
        type="button"
        disabled={busy || !status.isSuccess}
        onClick={() => change("issue")}
      >
        {status.data?.expiresAt ? "Replace token" : allowDrafts ? "Create read and draft token" : "Create read-only token"}
      </button>
      {status.data?.expiresAt && (
        <button type="button" disabled={busy} onClick={() => change("revoke")}>
          Revoke access
        </button>
      )}
      {secret && (
        <label>
          Copy this token into your client's bearer token setting. Closing these
          controls hides it.
          <input
            readOnly
            type="password"
            autoComplete="off"
            value={secret}
            onFocus={(e) => e.target.select()}
          />
          <button
            type="button"
            onClick={() =>
              navigator.clipboard
                .writeText(secret)
                .catch(() =>
                  setError("Select the token field and copy it manually."),
                )
            }
          >
            Copy token
          </button>
          <button type="button" onClick={() => setSecret("")}>
            Hide token
          </button>
        </label>
      )}
      {(error || status.isError) && (
        <p role="alert">{error || status.error?.message}</p>
      )}
    </div>
  );
}
