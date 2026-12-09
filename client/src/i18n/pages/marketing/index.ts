import { defineCopy } from "@/i18n";
import en from "./en";

export type MarketingCopy = typeof en;

export const marketingCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
