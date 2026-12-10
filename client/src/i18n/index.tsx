// React side of the public-site i18n.
//
// How a page is translated (see client/src/i18n/README.md for the full guide):
//   client/src/i18n/pages/<page>/en.ts     English copy, the source of truth and the type
//   client/src/i18n/pages/<page>/<xx>.ts   one file per translated locale, typed against en
//   client/src/i18n/pages/<page>/index.ts  `export const xCopy = defineCopy(en, { es: () => import("./es"), ... })`
//   client/src/i18n/pages/<page>/meta.ts   title + description for every locale (server SEO reads it too)
// and in the page: `const t = useCopy(xCopy); usePageMeta(xMeta);`
//
// Non-English copy is code-split per page and locale, so English visitors never
// download translations. useCopy suspends while a translation chunk loads; the
// route Suspense boundary keeps the header and footer on screen meanwhile.

import { createContext, use, useContext, useEffect, type ReactNode } from "react";
import {
  localeInfo,
  localizePath,
  type LocaleCode,
  type TranslatedLocale,
} from "./locales";

export * from "./locales";

const LocaleContext = createContext<LocaleCode>("en");

/** Provides the active locale to everything below it and keeps <html lang> in sync. */
export function LocaleProvider({ locale, children }: { locale: LocaleCode; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = localeInfo(locale).htmlLang;
  }, [locale]);
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleCode {
  return useContext(LocaleContext);
}

/**
 * Turns a root-relative English path into the active locale's path, for the few
 * places that need an absolute URL (window.location, share links, redirects).
 * Wouter <Link href="/contact"> and navigate("/contact") are already relative to
 * the locale route, so they never need this.
 */
export function useLocalizePath(): (path: string) => string {
  const locale = useLocale();
  return (path) => localizePath(path, locale);
}

// ─── Copy ──────────────────────────────────────────────────────────────────────

type Loader<T> = () => Promise<{ default: T }>;

export type LazyCopy<T> = {
  readonly kind: "lazy";
  readonly en: T;
  readonly loaders: Record<TranslatedLocale, Loader<T>>;
};

export type StaticCopy<T> = {
  readonly kind: "static";
  readonly all: Record<LocaleCode, T>;
};

/** Page copy: English bundled, each translation code-split and loaded on demand. */
export function defineCopy<T>(en: T, loaders: Record<TranslatedLocale, Loader<T>>): LazyCopy<T> {
  return { kind: "lazy", en, loaders };
}

/** Small copy needed before anything renders (the header and footer): every locale bundled. */
export function defineStaticCopy<T>(all: Record<LocaleCode, T>): StaticCopy<T> {
  return { kind: "static", all };
}

const loaded = new WeakMap<LazyCopy<unknown>, Partial<Record<TranslatedLocale, Promise<unknown>>>>();

function loadCopy<T>(copy: LazyCopy<T>, locale: TranslatedLocale): Promise<T> {
  let byLocale = loaded.get(copy as LazyCopy<unknown>);
  if (!byLocale) {
    byLocale = {};
    loaded.set(copy as LazyCopy<unknown>, byLocale);
  }
  // A failed chunk (offline, stale deploy) falls back to English rather than a blank page.
  byLocale[locale] ??= copy.loaders[locale]().then(
    (mod) => mod.default,
    () => copy.en,
  );
  return byLocale[locale] as Promise<T>;
}

/** The active locale's copy. Suspends the first time a translation chunk is needed. */
export function useCopy<T>(copy: LazyCopy<T> | StaticCopy<T>): T {
  const locale = useLocale();
  if (copy.kind === "static") return copy.all[locale];
  if (locale === "en") return copy.en;
  return use(loadCopy(copy, locale));
}

// ─── Page metadata ─────────────────────────────────────────────────────────────

export type PageMeta = { title: string; description: string };
export type PageMetaSet = Record<LocaleCode, PageMeta>;

/** Sets <title>, the description and the social tags for the active locale; restores them on unmount. */
export function usePageMeta(meta: PageMetaSet) {
  const locale = useLocale();
  const { title, description } = meta[locale];
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title;
    const tags = [
      ["name", "description", description],
      ["property", "og:title", title],
      ["property", "og:description", description],
      ["name", "twitter:title", title],
      ["name", "twitter:description", description],
    ] as const;
    const cleanups = tags.map(([attribute, key, content]) => {
      const existing = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      const element = existing ?? document.createElement("meta");
      const previous = element.getAttribute("content");
      element.setAttribute(attribute, key);
      element.setAttribute("content", content);
      if (!existing) document.head.appendChild(element);
      return () => {
        if (!existing) element.remove();
        else if (previous === null) element.removeAttribute("content");
        else element.setAttribute("content", previous);
      };
    });
    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [title, description]);
}

// ─── Formatting ────────────────────────────────────────────────────────────────

/** Locale-aware date formatter, e.g. formatDate(post.publishedAt, { dateStyle: "long" }). */
export function useFormatDate(): (date: Date | string | number, options?: Intl.DateTimeFormatOptions) => string {
  const { dateLocale } = localeInfo(useLocale());
  return (date, options = { year: "numeric", month: "long", day: "numeric" }) =>
    new Date(date).toLocaleDateString(dateLocale, options);
}
