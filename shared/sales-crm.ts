export const salesCrmLabels = { hubspot: "HubSpot", salesforce: "Salesforce", pipedrive: "Pipedrive" } as const;
export type SalesCrmProvider = keyof typeof salesCrmLabels;
export type ContactContext = { leadKey: string } | { account: string; thread: string; message: string };
export type SalesCrmConnection = { id: string; provider: SalesCrmProvider; label: string };
export type CrmContact = { name: string; email: string; company: string; title: string; url: string };
