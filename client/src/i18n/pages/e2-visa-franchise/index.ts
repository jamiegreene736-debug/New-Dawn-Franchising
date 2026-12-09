import { defineCopy } from "@/i18n";
import en from "./en";

export type E2VisaFranchiseCopy = typeof en;

export const e2VisaFranchiseCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
