import { defineCopy } from "@/i18n";
import en from "./en";

export type BrochureDownloadCopy = typeof en;

export const brochureDownloadCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
