import { defineCopy } from "@/i18n";
import en from "./en";

export type TerritoriesCopy = typeof en;
export type TerritoryVerticalKey = keyof TerritoriesCopy["verticals"];

export const territoriesCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
