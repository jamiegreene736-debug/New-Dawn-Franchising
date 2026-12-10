import { z } from "zod";
import {
  inboxFolders,
  leadSorts,
  leadStatuses,
  leadTypes,
  sources,
} from "./lead-inbox";

export const splitRule = z
  .object({
    folder: z.enum(inboxFolders),
    source: z.union([z.literal(""), z.enum(sources)]),
    status: z.union([z.literal(""), z.enum(leadStatuses)]),
    leadType: z.union([z.literal(""), z.enum(leadTypes)]),
    sort: z.enum(leadSorts),
    q: z.string().trim().max(200),
  })
  .strict();
export type SplitRule = z.infer<typeof splitRule>;
export const defaultSplit: SplitRule = {
  folder: "inbox",
  source: "",
  status: "",
  leadType: "",
  sort: "newest",
  q: "",
};

export const variableLabels = {
  first_name: "First name",
  last_name: "Last name",
  full_name: "Full name",
  email: "Email",
  phone: "Phone",
  sender_name: "Sender name",
};
export type SnippetVariable = keyof typeof variableLabels;
export type SnippetValues = Partial<Record<SnippetVariable, string>>;
export function snippetVariables(body: string): string[] {
  return [
    ...new Set(
      Array.from(body.matchAll(/\{\{([^{}]*)\}\}/g), (match) =>
        match[1].trim(),
      ),
    ),
  ];
}
export function renderSnippet(body: string, values: SnippetValues): string {
  return body.replace(
    /\{\{([^{}]*)\}\}/g,
    (_match, key: string) => values[key.trim() as SnippetVariable] ?? "",
  );
}
const name = z.string().trim().min(1).max(80);
export const settingInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("split"), name, rule: splitRule }).strict(),
  z
    .object({
      kind: z.literal("snippet"),
      name,
      visibility: z.enum(["private", "team"]).optional(),
      body: z
        .string()
        .trim()
        .min(1)
        .max(12000)
        .refine(
          (body) =>
            snippetVariables(body).every((key) =>
              Object.hasOwn(variableLabels, key),
            ) && !body.replace(/\{\{[^{}]*\}\}/g, "").match(/\{\{|\}\}/),
          "Use a supported variable enclosed in double braces.",
        ),
    })
    .strict(),
]);
export type PersonalSetting = z.infer<typeof settingInput> & { id: string; sharedBy?: string };
export type SavedSplit = Extract<PersonalSetting, { kind: "split" }>;
export type SavedSnippet = Extract<PersonalSetting, { kind: "snippet" }>;
