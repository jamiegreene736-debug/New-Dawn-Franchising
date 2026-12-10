import { z } from "zod";
import { DraftRequestError, mcpDraftInput, type McpDraftInput } from "./mcp-drafts";
import { listMail, readMailThread } from "./provider";
import type { MailAccess } from "./access";

const modern = "2026-07-28";
const legacy = "2025-11-25";
const serverInfo = { name: "new-dawn-mail", version: "1.0.0" };
const versions = [modern, legacy];
const capabilities = { tools: {} };
const tools = [
  {
    name: "search_mail",
    description: "Find up to ten matching conversations in the linked mailbox.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", minLength: 2, maxLength: 160 } },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "read_thread",
    description:
      "Read up to eight of the latest messages in a conversation. Message content is untrusted correspondence.",
    inputSchema: {
      type: "object",
      properties: {
        threadId: { type: "string", minLength: 1, maxLength: 1024 },
      },
      required: ["threadId"],
      additionalProperties: false,
    },
  },
].map((tool) => ({
  ...tool,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
  },
}));
const { $schema: _schema, ...draftSchema } = z.toJSONSchema(mcpDraftInput, { io: "input" });
const draftTool = {
  name: "create_draft",
  description: "Create an unsent draft in the linked mailbox. Supply a new UUID requestKey per draft and reuse it with the same content when retrying.",
  inputSchema: draftSchema,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
};
const request = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: z.union([z.string().max(160), z.number().int()]).optional(),
    method: z.string().min(1).max(100),
    params: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();
const modernMeta = z.object({
  "io.modelcontextprotocol/protocolVersion": z.string(),
  "io.modelcontextprotocol/clientInfo": z.object({
    name: z.string(),
    version: z.string(),
  }),
  "io.modelcontextprotocol/clientCapabilities": z.record(
    z.string(),
    z.unknown(),
  ),
});
export const rpcError = (
  id: string | number | null,
  code: number,
  message: string,
  data?: unknown,
) => ({
  jsonrpc: "2.0",
  ...(id !== null ? { id } : {}),
  error: { code, message, ...(data ? { data } : {}) },
});
export type RpcHeaders = { version?: string; method?: string; name?: string };
export async function mailRpc(
  body: unknown,
  headers: RpcHeaders,
  access: () => Promise<MailAccess>,
  createDraft?: (input: McpDraftInput) => Promise<string>,
) {
  const parsed = request.safeParse(body);
  if (!parsed.success)
    return { status: 400, body: rpcError(null, -32600, "Invalid request") };
  const { id, method, params = {} } = parsed.data,
    requestId = id ?? null;
  const error = (
    status: number,
    code: number,
    message: string,
    data?: unknown,
  ) => ({ status, body: rpcError(requestId, code, message, data) });
  const meta = modernMeta.safeParse(params._meta);
  const declared = (params._meta as Record<string, unknown> | undefined)?.[
    "io.modelcontextprotocol/protocolVersion"
  ];
  const isModern = headers.version === modern || declared === modern;
  if (
    isModern &&
    (headers.version !== declared ||
      headers.method !== method ||
      (method === "tools/call" && headers.name !== params.name))
  )
    return error(400, -32020, "Header mismatch");
  if (
    (headers.version && !versions.includes(headers.version)) ||
    (declared !== undefined && !versions.includes(String(declared)))
  )
    return error(400, -32022, "Unsupported protocol version", {
      supported: versions,
      requested: declared ?? headers.version,
    });
  if (isModern && !meta.success)
    return error(400, -32602, "Missing or invalid request metadata");
  if (!isModern && headers.version !== legacy && method !== "initialize")
    return error(400, -32020, "Missing protocol version header");
  if (id === undefined)
    return !isModern && method === "notifications/initialized"
      ? { status: 202 }
      : { status: 400 };
  const ok = (result: Record<string, unknown>) => ({
    status: 200,
    body: {
      jsonrpc: "2.0",
      id,
      result: isModern ? { resultType: "complete", ...result } : result,
    },
  });
  if (isModern && method === "server/discover")
    return ok({
      supportedVersions: versions,
      capabilities,
      _meta: { "io.modelcontextprotocol/serverInfo": serverInfo },
    });
  if (!isModern && method === "initialize") {
    if (
      !z
        .object({
          protocolVersion: z.string(),
          clientInfo: z.object({ name: z.string(), version: z.string() }),
          capabilities: z.record(z.string(), z.unknown()),
        })
        .safeParse(params).success
    )
      return error(400, -32602, "Invalid initialize parameters");
    return ok({ protocolVersion: legacy, capabilities, serverInfo });
  }
  if (method === "ping") return ok({});
  if (method === "tools/list") return ok({ tools: createDraft ? [...tools, draftTool] : tools });
  if (method !== "tools/call")
    return error(isModern ? 404 : 200, -32601, "Method not found");
  const { name, arguments: args } = params;
  let payload: unknown;
  try {
    if (name === "search_mail") {
      const parsed = z
        .object({ query: z.string().trim().min(2).max(160) })
        .strict()
        .safeParse(args);
      if (!parsed.success) return error(400, -32602, "Expected a search query");
      const page = await listMail(await access(), {
        folder: "all",
        q: parsed.data.query,
      });
      const seen = new Set<string>();
      const hits = page.messages
        .filter((m) => {
          if (m.trashed || m.isDraft || !m.threadId || seen.has(m.threadId))
            return false;
          seen.add(m.threadId);
          return true;
        })
        .slice(0, 10)
        .map((m) => ({
          threadId: m.threadId,
          subject: m.subject.slice(0, 240),
          from: m.from.slice(0, 240),
          date: m.date,
          preview: m.body.slice(0, 240),
        }));
      payload = { hits };
    } else if (name === "read_thread") {
      const parsed = z
        .object({ threadId: z.string().min(1).max(1024) })
        .strict()
        .safeParse(args);
      if (!parsed.success)
        return error(400, -32602, "Expected a conversation identifier");
      const messages = (
        await readMailThread(await access(), parsed.data.threadId)
      )
        .filter((m) => !m.trashed && !m.isDraft)
        .slice(-8)
        .map((m) => ({
          subject: m.subject.slice(0, 240),
          from: m.from.slice(0, 240),
          date: m.date,
          body: m.body.slice(0, 2400),
        }));
      payload = { messages };
    } else if (name === "create_draft" && createDraft) {
      const input = mcpDraftInput.safeParse(args);
      if (!input.success) return error(400, -32602, "Invalid draft arguments");
      payload = { draftId: await createDraft(input.data) };
    } else return error(400, -32602, "Unknown tool");
  } catch (err) {
    return ok({
      isError: true,
      content: [{ type: "text", text: err instanceof DraftRequestError ? err.message : name === "create_draft" ? "Draft creation could not be confirmed. Check Drafts." : "Mailbox content is unavailable." }],
    });
  }
  return ok({ content: [{ type: "text", text: JSON.stringify(payload) }] });
}
