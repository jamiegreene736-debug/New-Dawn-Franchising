import { defineCopy } from "@/i18n";
import en from "./en";

export type QuizCopy = typeof en;
export type QuizQuestionId = keyof QuizCopy["questions"];
export type QuizTier = keyof QuizCopy["tiers"];

export const quizCopy = defineCopy(en, {
  es: () => import("./es"),
  fr: () => import("./fr"),
  zh: () => import("./zh"),
  ja: () => import("./ja"),
  ko: () => import("./ko"),
  tr: () => import("./tr"),
});
