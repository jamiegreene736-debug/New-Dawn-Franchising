// Locale definitions and path helpers for the public site.
//
// Plain TypeScript with no React or browser APIs, so the server (SEO shell
// injection, sitemap) can import it too.
//
// URL scheme: English lives at the root ("/process"); every other locale is the
// same path under its code ("/es/process", "/zh/process"). The locale home is
// "/es", not "/es/".

export const LOCALES = [
  { code: "en", label: "English", short: "EN", htmlLang: "en", hreflang: "en", dateLocale: "en-US" },
  { code: "es", label: "Español", short: "ES", htmlLang: "es", hreflang: "es", dateLocale: "es" },
  { code: "fr", label: "Français", short: "FR", htmlLang: "fr", hreflang: "fr", dateLocale: "fr-FR" },
  { code: "zh", label: "中文", short: "中文", htmlLang: "zh-Hans", hreflang: "zh-Hans", dateLocale: "zh-CN" },
  { code: "ja", label: "日本語", short: "日本語", htmlLang: "ja", hreflang: "ja", dateLocale: "ja-JP" },
  { code: "ko", label: "한국어", short: "한국어", htmlLang: "ko", hreflang: "ko", dateLocale: "ko-KR" },
  { code: "tr", label: "Türkçe", short: "TR", htmlLang: "tr", hreflang: "tr", dateLocale: "tr-TR" },
] as const;

export type LocaleInfo = (typeof LOCALES)[number];
export type LocaleCode = LocaleInfo["code"];
export type TranslatedLocale = Exclude<LocaleCode, "en">;

export const DEFAULT_LOCALE: LocaleCode = "en";
export const LOCALE_CODES = LOCALES.map((l) => l.code) as LocaleCode[];
export const TRANSLATED_LOCALES = LOCALE_CODES.filter((c) => c !== "en") as TranslatedLocale[];

export function localeInfo(code: LocaleCode): LocaleInfo {
  return LOCALES.find((l) => l.code === code) ?? LOCALES[0];
}

export function isLocaleCode(value: string): value is LocaleCode {
  return (LOCALE_CODES as string[]).includes(value);
}

/**
 * Public pages that exist in every locale. A path missing from this list is
 * English-only (portals, CRM): the language switcher sends visitors to the
 * locale's home page instead of a 404.
 */
export const LOCALIZED_PATHS = [
  "/",
  "/about",
  "/blog",
  "/contact",
  "/e-2-visa-process",
  "/e2-fit",
  "/e2-visa-franchise",
  "/insurance",
  "/legal",
  "/login",
  "/marketing",
  "/other-businesses",
  "/partner-review",
  "/partners",
  "/privacy-policy",
  "/process",
  "/property-management",
  "/quiz",
  "/real-estate",
  "/request-fdd",
  "/team",
  "/telecom",
  "/terms",
  "/territories",
  "/why-new-dawn",
] as const;

export type LocalizedPath = (typeof LOCALIZED_PATHS)[number];

/** Dynamic localized routes, matched by pattern rather than listed above. */
const LOCALIZED_PATTERNS = [/^\/blog\/[^/]+$/];

function trimTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

export function isLocalizedPath(path: string): boolean {
  const p = trimTrailingSlash(path);
  return (LOCALIZED_PATHS as readonly string[]).includes(p) || LOCALIZED_PATTERNS.some((re) => re.test(p));
}

/** "/es/process" -> { locale: "es", path: "/process" }; "/process" -> { locale: "en", path: "/process" }. */
export function splitLocale(pathname: string): { locale: LocaleCode; path: string } {
  const match = pathname.match(/^\/([a-z]{2})(?=\/|$)(.*)$/);
  if (match && match[1] !== "en" && isLocaleCode(match[1])) {
    return { locale: match[1], path: match[2] || "/" };
  }
  return { locale: "en", path: pathname || "/" };
}

/** ("/process", "es") -> "/es/process"; ("/", "es") -> "/es"; English paths are unchanged. */
export function localizePath(path: string, locale: LocaleCode): string {
  if (locale === "en") return path || "/";
  if (!path || path === "/") return `/${locale}`;
  return `/${locale}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * Where the language switcher should send a visitor on `pathname` who picks
 * `target`: the same page in that language when it is localized, otherwise the
 * target locale's home page.
 */
export function switchLocalePath(pathname: string, target: LocaleCode): string {
  const { path } = splitLocale(pathname);
  return localizePath(isLocalizedPath(path) ? trimTrailingSlash(path) : "/", target);
}
