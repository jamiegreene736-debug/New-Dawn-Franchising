import { json, Router } from "express";
import {
  digestMailToken,
  resolveMailGrant,
  spendMailRequest,
} from "./mcp-grants";
import { mailRpc, rpcError } from "./mcp-protocol";
import { createGrantedDraft } from "./mcp-drafts";
import { getStaffMailboxAccess } from "./access";

export function allowedMailMcpOrigin(value?: string) {
  if (value === undefined) return true;
  return [process.env.STAFF_OAUTH_BASE_URL, process.env.APP_BASE_URL].some(
    (base) => {
      if (!base) return false;
      try {
        const u = new URL(base);
        return u.protocol === "https:" && u.origin === value;
      } catch {
        return false;
      }
    },
  );
}
export function mailMcpRouter(directory: ReadonlySet<string>) {
  const r = Router();
  const parseBody = json({ limit: "8kb", inflate: false });
  r.all("/", async (req, res) => {
    res
      .set("Cache-Control", "private, no-store")
      .set("Vary", "Origin, Accept, Authorization");
    if (!allowedMailMcpOrigin(req.get("Origin"))) return res.sendStatus(403);
    if (req.method !== "POST") return res.set("Allow", "POST").sendStatus(405);
    const auth = req
      .get("authorization")
      ?.match(/^Bearer (ndm_[a-zA-Z0-9_-]{43})$/i)?.[1];
    const reject = () =>
      res
        .set("WWW-Authenticate", 'Bearer realm="New Dawn Mail"')
        .status(401)
        .end();
    if (!auth) return reject();
    const hash = digestMailToken(auth);
    const grant = await resolveMailGrant(hash, directory);
    if (!grant) return reject();
    if (!req.is("application/json")) return res.sendStatus(415);
    const accepts = (req.get("accept") || "")
      .toLowerCase()
      .split(",")
      .map((s) => s.split(";")[0].trim());
    if (
      !accepts.includes("application/json") ||
      !accepts.includes("text/event-stream")
    )
      return res.sendStatus(406);
    if (!(await spendMailRequest(hash)))
      return res.set("Retry-After", "60").sendStatus(429);
    const parseError = await new Promise<{ status?: number } | undefined>(
      (resolve) => parseBody(req, res, resolve),
    );
    if (parseError)
      return res
        .status(parseError.status || 400)
        .json(rpcError(null, -32700, "Invalid JSON body"));
    const result = await mailRpc(
      req.body,
      {
        version: req.get("mcp-protocol-version"),
        method: req.get("mcp-method"),
        name: req.get("mcp-name"),
      },
      () => getStaffMailboxAccess(grant.owner_id, grant.account_id),
      grant.allow_drafts
        ? (draft) => createGrantedDraft(hash, grant, draft)
        : undefined,
    );
    if (!(await resolveMailGrant(hash, directory))) return reject();
    if (!result.body) return res.status(result.status).end();
    return res.status(result.status).json(result.body);
  });
  return r;
}
