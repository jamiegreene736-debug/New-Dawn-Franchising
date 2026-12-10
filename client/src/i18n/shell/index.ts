import { defineStaticCopy } from "@/i18n";
import en from "./en";
import es from "./es";
import fr from "./fr";
import zh from "./zh";
import ja from "./ja";
import ko from "./ko";
import tr from "./tr";

export type ShellCopy = typeof en;
export type NavLinkId = keyof ShellCopy["menus"]["links"];
export type NavGroupKey = keyof ShellCopy["menus"]["groups"];
export type NavSectionKey = keyof ShellCopy["menus"]["sections"];

// Bundled in every locale (defineStaticCopy) so the header and footer never suspend.
export const shellCopy = defineStaticCopy({ en, es, fr, zh, ja, ko, tr });
