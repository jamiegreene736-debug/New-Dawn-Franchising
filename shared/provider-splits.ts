import { z } from "zod";
export const providerSplitRule = z
  .object({
    name: z.string().trim().min(1).max(80),
    folder: z.enum(["inbox", "sent", "all", "starred"]),
    field: z.enum(["text", "from", "to", "subject"]),
    query: z
      .string()
      .trim()
      .max(180)
      .refine((s) => !/[\x00-\x1f"]/u.test(s)),
    unread: z.boolean(),
  })
  .strict();
export type ProviderSplit = z.infer<typeof providerSplitRule>;
export const providerGallery: ProviderSplit[] = [
  {
    name: "Unread inbox",
    folder: "inbox",
    field: "text",
    query: "",
    unread: true,
  },
  {
    name: "Unread starred",
    folder: "starred",
    field: "text",
    query: "",
    unread: true,
  },
  {
    name: "Introductions",
    folder: "inbox",
    field: "subject",
    query: "Introduction",
    unread: false,
  },
];
export type SplitField = ProviderSplit["field"];
