# Sales CRM contacts in the staff workspace

Staff can open **Sales CRM contact** on the CRM contact card or in an open mailbox conversation. Choosing a connection looks up the contact's email and displays a unique exact match with a link to the provider record. Outgoing mail with multiple external recipients requires opening a specific CRM contact. Drafts and trashed messages are ineligible.

## Configure connections

Set `SALES_CRM_CONNECTIONS` to a JSON array in the portal server environment. Each entry binds a connection to a tenant, credential, and explicit staff email list. Staff use the provider permissions of the configured integration identity. Use separate credentials and entries for teams with different visibility. Configure the referenced secret values in the deployment's secret store and restart the service.

```json
[
  {"id":"hs","provider":"hubspot","label":"Franchise sales","tenant":"123456","staff":["dylan@example.test"],"secretEnv":"SALES_CRM_SECRET_HUBSPOT"},
  {"id":"sf","provider":"salesforce","label":"Partner team","tenant":"example.my.salesforce.com","clientId":"example-client-id","staff":["chris@example.test"],"secretEnv":"SALES_CRM_SECRET_SALESFORCE"},
  {"id":"pd","provider":"pipedrive","label":"Prospecting","tenant":"example-company","staff":["dylan@example.test"],"secretEnv":"SALES_CRM_SECRET_PIPEDRIVE"}
]
```

| Provider | Tenant | Server secret and access |
|---|---|---|
| HubSpot | Numeric portal ID | Private app access token with `crm.objects.contacts.read`. The server verifies the token's portal ID before reading the contact by email. |
| Salesforce | My Domain hostname, including sandbox hostname when applicable | Enable the OAuth client credentials flow on the integration app and choose an integration user with API access and read access to Contact and Account Name. Set `clientId` to the consumer key and the secret to its client secret. The returned instance must match the configured hostname. |
| Pipedrive | Company domain slug from the company URL | API token for a user authorized to read the intended people. The server verifies the token's company domain, searches the email field and reads the matching person's emails before displaying it. |

The browser sends a shared lead key or an account, thread and message identifier. The server checks staff mailbox access and derives the email. Only the chosen provider receives the selected email during lookup. Provider results stay in the open contact panel. To disable a connection, remove its entry or its secret. An empty array disables all lookups.

[HubSpot contacts API](https://developers.hubspot.com/docs/api-reference/crm-contacts-v3/guide) · [Salesforce REST query](https://developer.salesforce.com/docs/atlas.en-us.api_rest.meta/api_rest/resources_query.htm) · [Pipedrive persons API](https://developers.pipedrive.com/docs/api/v1/Persons)
