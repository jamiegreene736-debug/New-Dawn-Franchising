import { defineCopy } from "@/i18n";
import en from "./en";

export type ContactCopy = typeof en;
export type VisitorType = keyof ContactCopy["visitorTypes"];
export type { CountryValue } from "./countries/en";

export const contactCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
