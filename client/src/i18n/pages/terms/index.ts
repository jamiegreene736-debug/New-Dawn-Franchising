import { defineCopy } from "@/i18n";
import en from "./en";

export type TermsCopy = typeof en;

export const termsCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
