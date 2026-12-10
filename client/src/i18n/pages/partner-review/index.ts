import { defineCopy } from "@/i18n";
import en from "./en";

export type PartnerReviewCopy = typeof en;

export const partnerReviewCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
