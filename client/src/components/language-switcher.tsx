import { useLocation, useSearch } from "wouter";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  LOCALES,
  localeInfo,
  localizePath,
  switchLocalePath,
  useCopy,
  useLocale,
  type LocaleCode,
} from "@/i18n";
import { shellCopy } from "@/i18n/shell";

// Locale switcher. Text labels (not flag icons — flags represent countries, not
// languages). Picking a language keeps the visitor on the same page in that
// language; pages that only exist in English send them to that locale's home.

/**
 * Hrefs for "this page in another language". They start with "~" so wouter treats
 * them as absolute even inside a locale route (whose links are otherwise relative
 * to "/es", "/fr", …). Use with <Link href={…}> or navigate(…).
 */
export function useLocaleSwitchHref(): (target: LocaleCode) => string {
  const [location] = useLocation(); // relative to the active locale route
  const search = useSearch();
  const absolute = localizePath(location, useLocale());
  return (target) => `~${switchLocalePath(absolute, target)}${search ? `?${search}` : ""}`;
}

// Quiet text control ("EN ⌄"). The menu matches the header's dropdown panels: white,
// 14px radius, hairline border, soft shadow. Token classes only, so it also renders
// correctly on routes without the public theme.
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const [, navigate] = useLocation();
  const active = useLocale();
  const hrefFor = useLocaleSwitchHref();
  const t = useCopy(shellCopy);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="language-switcher"
        aria-label={t.common.language}
        className={
          "group inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[14px] whitespace-nowrap text-foreground/70 transition-colors hover:bg-foreground/[0.05] hover:text-foreground data-[state=open]:text-foreground " +
          className
        }
      >
        <span translate="no">{localeInfo(active).short}</span>
        <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="min-w-[10.5rem] rounded-[14px] border-border bg-white p-1.5 text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.16)]"
      >
        {LOCALES.map((locale) => {
          const isActive = locale.code === active;
          return (
            <DropdownMenuItem
              key={locale.code}
              data-testid={`link-lang-${locale.code}`}
              lang={locale.htmlLang}
              translate="no"
              onSelect={() => navigate(hrefFor(locale.code))}
              className={
                "flex cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-[14px] focus:bg-foreground/[0.05] focus:text-foreground " +
                (isActive ? "font-medium text-foreground" : "text-foreground/70")
              }
            >
              <span>{locale.label}</span>
              {isActive && <Check className="size-3.5 opacity-70" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
