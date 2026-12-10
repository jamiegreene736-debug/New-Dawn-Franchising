import { z } from "zod";
import type { CrmContact, SalesCrmConnection, SalesCrmProvider } from "../shared/sales-crm";

const connectionConfig = z.object({
  id: z.string().regex(/^[a-z][a-z0-9_-]{0,39}$/),
  label: z.string().trim().min(1).max(80),
  provider: z.enum(["hubspot","pipedrive","salesforce"]),
  tenant: z.string().min(1).max(200),
  staff: z.array(z.email()).min(1),
  secretEnv: z.string().regex(/^SALES_CRM_SECRET_[A-Z0-9_]+$/),
  clientId: z.string().min(1).max(500).optional(),
});
type Config = z.infer<typeof connectionConfig>;
const hosts: Record<SalesCrmProvider, RegExp> = {
  hubspot: /^[1-9]\d{0,19}$/,
  pipedrive: /^[a-z0-9](?:[a-z0-9-]{0,60}[a-z0-9])?$/,
  salesforce: /^[a-z0-9-]+(?:\.sandbox)?\.my\.salesforce\.com$/,
};
export function availableCrms(staff: string, env: NodeJS.ProcessEnv = process.env): Config[] {
  if (!env.SALES_CRM_CONNECTIONS) return [];
  const configs = z.array(connectionConfig).max(30).parse(JSON.parse(env.SALES_CRM_CONNECTIONS));
  if (new Set(configs.map(c => c.id)).size !== configs.length) throw Error("Duplicate sales CRM connection");
  return configs.filter(c => hosts[c.provider].test(c.tenant) && env[c.secretEnv] &&
    (c.provider !== "salesforce" || c.clientId) &&
    c.staff.some(id => id.toLowerCase() === staff.toLowerCase()));
}
export function publicConnection({id,provider,label}: Config): SalesCrmConnection {
  return { id,provider,label };
}

const clean = (v: unknown) => typeof v === "string" ? v.trim().slice(0,300) : "";
const numericId = (v: unknown) => /^\d{1,24}$/.test(String(v)) ? String(v) : null;
const sameEmail = (a: unknown, b: string) => typeof a === "string" && a.trim().toLowerCase() === b;
export async function lookupContact(config: Config, exact: string, token: string, request = fetch): Promise<CrmContact | null> {
  if (!hosts[config.provider].test(config.tenant)) throw Error("Invalid tenant");
  const email = z.email().max(254).parse(exact.trim().toLowerCase());
  const timeout = AbortSignal.timeout(10000);
  async function get(url: URL | string, init: RequestInit, allowMissing = false) {
    const response = await request(url, { ...init, signal: timeout, redirect:"error", cache:"no-store" });
    if (allowMissing && response.status === 404) return null;
    if (!response.ok) throw Error("Provider lookup failed");
    return response.json();
  }
  const auth = { Authorization: "Bearer " + token };
  if (config.provider === "hubspot") {
    const api = "https://api.hubapi.com";
    const info = await get(api + "/oauth/v2/private-apps/get/access-token-info", {
      method:"POST", headers:{ ...auth,"Content-Type":"application/json" }, body:JSON.stringify({tokenKey:token}),
    });
    if (String(info.hubId) !== config.tenant) throw Error("Account mismatch");
    const url = new URL(api + "/crm/v3/objects/contacts/" + encodeURIComponent(email));
    url.search = new URLSearchParams({ idProperty:"email", properties:"email,firstname,lastname,jobtitle,company" }).toString();
    const match = await get(url, {headers:auth}, true);
    const p = match?.properties, id = numericId(match?.id);
    if (!id || !p || !sameEmail(p.email,email) || match.archived) return null;
    return {name:[clean(p.firstname),clean(p.lastname)].filter(Boolean).join(" "), email, title:clean(p.jobtitle),
      company:clean(p.company), url:`https://app.hubspot.com/contacts/${config.tenant}/record/0-1/${id}`};
  }
  if (config.provider === "pipedrive") {
    const api = "https://" + config.tenant + ".pipedrive.com";
    const headers = { "x-api-token": token };
    const user = await get(api + "/api/v1/users/me",{headers});
    if (user.data?.company_domain !== config.tenant) throw Error("Account mismatch");
    if (email.length > 100) return null; // Pipedrive search has a 100-character term limit.
    const url = new URL(api + "/api/v2/persons/search");
    url.search = new URLSearchParams({term:email,fields:"email",exact_match:"true",limit:"2"}).toString();
    const search = await get(url,{headers});
    if (!Array.isArray(search.data?.items)) throw Error("Invalid search response");
    if (search.data.items.length !== 1) return null;
    const id = numericId(search.data.items[0]?.item?.id);
    if (!id) return null;
    const p = (await get(api + "/api/v2/persons/" + id,{headers},true))?.data;
    if (!p || numericId(p.id) !== id || !Array.isArray(p.emails) || !p.emails.some((value: {value?:string}) => sameEmail(value?.value,email))) return null;
    return {name:clean(p.name),email,title:clean(p.job_title),company:clean(search.data.items[0].item.organization?.name),url:api + "/person/" + id};
  }
  const origin = "https://" + config.tenant;
  if (!config.clientId) throw Error("Salesforce client ID is required");
  const grant = await get(origin + "/services/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: config.clientId, client_secret: token }),
  });
  if (typeof grant.access_token !== "string" || new URL(grant.instance_url).origin !== origin) {
    throw Error("Account mismatch");
  }
  const query = new URL("/services/data/v62.0/query", origin);
  const escaped = email.replace(/\\/g,"\\\\").replace(/'/g,"\\'");
  query.searchParams.set("q",`SELECT Id, Name, Email, Title, Account.Name FROM Contact WHERE Email = '${escaped}' LIMIT 2`);
  const result = await get(query,{headers:{Authorization:"Bearer " + grant.access_token}});
  if (!Array.isArray(result.records)) throw Error("Invalid provider response");
  if (result.records.length !== 1) return null;
  const c = result.records[0];
  if (!sameEmail(c.Email,email) || !/^003[A-Za-z0-9]{12}(?:[A-Za-z0-9]{3})?$/.test(c.Id)) return null;
  return { name:clean(c.Name),email,title:clean(c.Title),company:clean(c.Account?.Name),url:origin + "/lightning/r/Contact/" + c.Id + "/view" };
}
