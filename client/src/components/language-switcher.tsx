import { useLocation } from "wouter";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";

// Locale switcher. Text labels (not flag icons — flags represent countries, not
// languages). Add new locales here as their landing pages ship; the dropdown
// scales automatically. Rendered as a compact dropdown so it stays tidy in the
// header/footer regardless of how many locales exist.
type Locale = { code: string; label: string; href: string };

export const LOCALES: Locale[] = [
  { code: "en", label: "English", href: "/" },
  { code: "es", label: "Español", href: "/es" },
  { code: "fr", label: "Français", href: "/fr" },
  { code: "zh", label: "中文", href: "/zh" },
  { code: "ja", label: "日本語", href: "/ja" },
  { code: "ko", label: "한국어", href: "/ko" },
  { code: "tr", label: "Türkçe", href: "/tr" },
];

// Short labels for the trigger button (keeps the header compact).
const SHORT: Record<string, string> = {
  en: "EN",
  es: "ES",
  fr: "FR",
  zh: "中文",
  ja: "日本語",
  ko: "한국어",
  tr: "TR",
};

export function currentLocale(location: string): Locale {
  const match = LOCALES.find(
    (l) => l.href !== "/" && (location === l.href || location.startsWith(l.href + "/")),
  );
  return match ?? LOCALES[0];
}

// Quiet text control ("EN ⌄"). The menu matches the header's dropdown panels: white,
// 14px radius, hairline border, soft shadow. Token classes only, so it also renders
// correctly on routes without the public theme.
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const [location, navigate] = useLocation();
  const active = currentLocale(location);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid="language-switcher"
        aria-label="Language"
        className={
          "group inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[14px] whitespace-nowrap text-foreground/70 transition-colors hover:bg-foreground/[0.05] hover:text-foreground data-[state=open]:text-foreground " +
          className
        }
      >
        <span translate="no">{SHORT[active.code]}</span>
        <ChevronDown className="size-3.5 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="min-w-[10.5rem] rounded-[14px] border-border bg-white p-1.5 text-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.16)]"
      >
        {LOCALES.map((locale) => {
          const isActive = locale.code === active.code;
          return (
            <DropdownMenuItem
              key={locale.code}
              data-testid={`link-lang-${locale.code}`}
              translate="no"
              onSelect={() => navigate(locale.href)}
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
