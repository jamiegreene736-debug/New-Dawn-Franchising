import { defineCopy } from "@/i18n";
import en from "./en";

export type TeamCopy = typeof en;
export type TeamMemberId = keyof TeamCopy["members"];

export const teamCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
