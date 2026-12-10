import { useState, useEffect, useLayoutEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useRoute } from "wouter";
import { Check, ChevronDown, Globe, Loader2, Mail, MapPin, Menu, Phone, Send, X } from "lucide-react";
import { LanguageSwitcher, useLocaleSwitchHref } from "@/components/language-switcher";
import { FranchiseLayout } from "@/components/franchise/franchise-layout";
import { DISCOVERY_CALL_URL } from "@/components/franchise/discovery-call-link";
import { trackEvent } from "@/lib/analytics";
import { BrandLogo } from "@/components/brand-logo";
import { LOCALES, localeInfo, useCopy, useLocale, useLocalizePath } from "@/i18n";
import { shellCopy, type NavGroupKey, type NavLinkId, type NavSectionKey, type ShellCopy } from "@/i18n/shell";
import mark from "@/assets/images/nhf-mark.png";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  address: "2601 N Zaragoza Rd",
  city: "El Paso, TX 79938",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
  facebook: "https://www.facebook.com/profile.php?id=61588637044169",
};

// All shell text (nav labels, footer, the legal disclaimer, the chat widget) lives in
// client/src/i18n/shell/, one file per locale, and follows the active locale.

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  );
}

// ─── Chrome styling ───────────────────────────────────────────────────────────
// The chrome is styled with Tailwind token classes (border-border, text-foreground,
// bg-primary…) rather than the --nd-* theme variables, because this shell also wraps
// /brokers and /crm/*, where body.nd-site — and so those variables — is
// absent. The one variable used (the footer surface) carries a token fallback, and the
// soft panel shadow repeats the theme's --nd-shadow-panel as a literal for the same reason.
const SURFACE = "bg-[color:var(--nd-surface,hsl(var(--muted)))]";
const SOFT_SHADOW = "shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-12px_rgb(0_0_0/0.16)]";
const MICRO_LABEL = "text-[11px] font-medium uppercase leading-[1.4] tracking-[0.09em] text-foreground/[0.46]";
const NAV_LINK =
  "inline-flex h-9 items-center gap-1 rounded-full px-3 text-[15px] whitespace-nowrap transition-colors hover:bg-foreground/[0.05] hover:text-foreground";
const MENU_PANEL = `rounded-[14px] border border-border bg-white p-1.5 ${SOFT_SHADOW}`;
const MENU_ROW =
  "block rounded-[10px] px-3 py-2 text-[14px] leading-snug transition-colors hover:bg-foreground/[0.05] hover:text-foreground";
const MOBILE_ROW =
  "flex items-center border-b border-border py-3.5 text-[20px] leading-[1.25] tracking-[-0.012em] text-foreground transition-opacity hover:opacity-70";
const FOOTER_LINK = "text-[14px] leading-snug text-foreground/70 transition-colors hover:text-foreground";

function tone(active: boolean) {
  return active ? "font-medium text-foreground" : "text-foreground/70";
}

function isCurrent(loc: string, href: string) {
  return loc === href || (href !== "/" && loc.startsWith(`${href}/`));
}

// Homepage section links ("/#attorneys") are plain anchors: the router ignores a change
// of hash alone, so a router Link would not scroll when the visitor is already home.
// Being plain anchors, they are not localized by the router, so the path before the hash
// is localized here ("/#attorneys" -> "/es#attorneys").
function NavHref({ href, ...props }: Omit<React.ComponentProps<"a">, "href"> & { href: string }) {
  const localize = useLocalizePath();
  if (href.includes("#")) {
    const [path, hash] = href.split("#");
    return <a href={`${localize(path || "/")}#${hash}`} {...props} />;
  }
  return <Link href={href} {...props} />;
}

// Labels come from shellCopy.menus, keyed by these ids (links) and keys (groups, sections).
type NavItem = { href: string; id: NavLinkId };
type NavSection = { key: NavSectionKey; items: NavItem[] };
// `sections` are labelled blocks after the group's own links: a second column in the
// desktop dropdown, further labelled lists in the drawer and their own footer column.
type NavGroup = { key: NavGroupKey; id: string; items: NavItem[]; sections?: NavSection[] };
type DesktopNavEntry = NavItem | NavGroup;

// One source for the desktop nav, the mobile drawer and the footer columns, so a
// destination added here shows up in all three. Ordered by the path a visitor takes
// (the opportunity, then the E-2 context, then how to proceed).
const OTHER_BUSINESSES_LINK: NavItem = { href: "/other-businesses", id: "other-businesses" };

// The franchise's business lines, then the services that support them.
const BUSINESSES_SECTION: NavSection = {
  key: "businesses",
  items: [
    { href: "/property-management", id: "property-management" },
    { href: "/insurance", id: "insurance" },
    { href: "/telecom", id: "telecom" },
    OTHER_BUSINESSES_LINK,
  ],
};

const SERVICES_SECTION: NavSection = {
  key: "services",
  items: [
    { href: "/marketing", id: "marketing" },
    { href: "/real-estate", id: "real-estate" },
  ],
};

const FRANCHISE_GROUP: NavGroup = {
  key: "franchise", id: "franchise-group",
  items: [
    { href: "/e2-visa-franchise", id: "e2-visa-franchise" },
    { href: "/e2-fit", id: "e2" },
    { href: "/e-2-visa-process", id: "e2-process" },
    { href: "/process", id: "process" },
    { href: "/territories", id: "territories" },
  ],
  sections: [BUSINESSES_SECTION, SERVICES_SECTION],
};

// Footer only: the header leads with the broker referral and the discovery call instead.
const REQUEST_FDD_LINK: NavItem = { href: "/request-fdd", id: "request-fdd" };

const ABOUT_GROUP: NavGroup = {
  key: "about", id: "about-group",
  items: [
    { href: "/about", id: "about" },
    { href: "/team", id: "team" },
    { href: "/why-new-dawn", id: "why-new-dawn" },
    { href: "/blog", id: "blog" },
    { href: "/contact", id: "contact" },
  ],
};

const PARTNERS_LINK: NavItem = { href: "/partners", id: "partners" };
// One sign-in page for staff, brokers and franchisees; it sends each to their portal.
const LOGIN_LINK: NavItem = { href: "/login", id: "login" };
// The attorney section lives on the homepage; see NavHref for why it is a plain anchor.
const ATTORNEYS_LINK: NavItem = { href: "/#attorneys", id: "attorneys" };
const QUIZ_LINK: NavItem = { href: "/quiz", id: "quiz" };

// The portals are reached through the "Log in" button at the right, so it does not repeat here.
const DESKTOP_NAV: DesktopNavEntry[] = [
  FRANCHISE_GROUP,
  ABOUT_GROUP,
  ATTORNEYS_LINK,
  PARTNERS_LINK,
];

function isNavGroup(entry: DesktopNavEntry): entry is NavGroup {
  return "items" in entry;
}

function groupItems(group: NavGroup): NavItem[] {
  return [...group.items, ...(group.sections ?? []).flatMap((section) => section.items)];
}

// The drawer lists every destination: Home, the same two groups as the desktop
// nav, then the remaining single pages (Quiz and Legal are drawer/footer only).
const MOBILE_NAV: DesktopNavEntry[] = [
  { href: "/", id: "home" },
  FRANCHISE_GROUP,
  ABOUT_GROUP,
  {
    key: "more", id: "more-group",
    items: [
      ATTORNEYS_LINK,
      PARTNERS_LINK,
      QUIZ_LINK,
      { href: "/legal", id: "legal" },
      LOGIN_LINK,
    ],
  },
];

// Shared open/close behaviour for the header dropdowns: a mouse opens on hover, any
// pointer toggles on click, and the menu closes on Escape, on focus leaving it and on
// navigation. Hover is limited to real mice so a tap does not open-then-toggle shut.
function useNavMenu(loc: string) {
  const [state, setState] = useState<"closed" | "hover" | "clicked">("closed");
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => { setState("closed"); }, [loc]);
  useEffect(() => () => clearTimeout(timeout.current), []);

  return {
    open: state !== "closed",
    toggle: () => setState((current) => current === "clicked" ? "closed" : "clicked"),
    containerProps: {
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(timeout.current);
        setState((current) => current === "closed" ? "hover" : current);
      },
      onPointerLeave: (e: React.PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        timeout.current = setTimeout(() => setState("closed"), 150);
      },
      onKeyDown: (e: React.KeyboardEvent) => {
        if (e.key === "Escape") setState("closed");
      },
      onBlur: (e: React.FocusEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setState("closed");
      },
    },
  };
}

const SECTION_LABEL = `${MICRO_LABEL} px-3 pb-1 pt-2.5`;

function NavDropdown({ group, location: loc }: { group: NavGroup; location: string }) {
  const t = useCopy(shellCopy).menus;
  const menu = useNavMenu(loc);
  const isGroupActive = groupItems(group).some((item) => isCurrent(loc, item.href));

  const row = (item: NavItem) => {
    const isActive = isCurrent(loc, item.href);
    return (
      <Link
        key={item.id}
        data-testid={`link-nav-${item.id}`}
        href={item.href}
        aria-current={isActive ? "page" : undefined}
        className={`${MENU_ROW} ${tone(isActive)}`}
      >
        {t.links[item.id]}
      </Link>
    );
  };

  return (
    <div className="relative" {...menu.containerProps}>
      <button
        type="button"
        data-testid={`link-nav-${group.id}`}
        aria-haspopup="true"
        aria-expanded={menu.open}
        className={`${NAV_LINK} ${tone(isGroupActive)}`}
        onClick={menu.toggle}
      >
        {t.groups[group.key]}
        <ChevronDown className={`size-3.5 opacity-60 transition-transform ${menu.open ? "rotate-180" : ""}`} />
      </button>
      {menu.open && (
        <div className="absolute left-0 top-full z-50 pt-2">
          {group.sections ? (
            <div className={`${MENU_PANEL} grid w-[480px] grid-cols-2 gap-x-1.5`}>
              <div>
                <p className={SECTION_LABEL}>{t.overview}</p>
                {group.items.map(row)}
              </div>
              <div className="border-l border-border pl-1.5">
                {group.sections.map((section, i) => (
                  <div key={section.key} className={i > 0 ? "mt-2" : undefined}>
                    <p className={SECTION_LABEL}>{t.sections[section.key]}</p>
                    {section.items.map(row)}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className={`${MENU_PANEL} min-w-[230px]`}>{group.items.map(row)}</div>
          )}
        </div>
      )}
    </div>
  );
}

function MobileNavLink({ item, location: loc }: { item: NavItem; location: string }) {
  const t = useCopy(shellCopy).menus;
  const isActive = isCurrent(loc, item.href);
  return (
    <NavHref
      data-testid={`link-mobile-nav-${item.id}`}
      href={item.href}
      aria-current={isActive ? "page" : undefined}
      className={`${MOBILE_ROW} ${isActive ? "font-medium" : ""}`}
    >
      {t.links[item.id]}
    </NavHref>
  );
}

// Drawer groups are always expanded: a small label, then the group's links.
function MobileNavGroup({ group, location: loc }: { group: NavGroup; location: string }) {
  const t = useCopy(shellCopy).menus;
  return (
    <div>
      <p data-testid={`link-mobile-nav-${group.id}`} className={`${MICRO_LABEL} pb-1 pt-8`}>
        {t.groups[group.key]}
      </p>
      {group.items.map((item) => (
        <MobileNavLink key={item.id} item={item} location={loc} />
      ))}
      {group.sections?.map((section) => (
        <div key={section.key}>
          <p className={`${MICRO_LABEL} pb-1 pt-8`}>{t.sections[section.key]}</p>
          {section.items.map((item) => (
            <MobileNavLink key={item.id} item={item} location={loc} />
          ))}
        </div>
      ))}
    </div>
  );
}

function FooterColumn({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <nav aria-label={heading}>
      <p className={MICRO_LABEL}>{heading}</p>
      <ul className="mt-4 grid gap-2.5">{children}</ul>
    </nav>
  );
}

function FooterItem({ href, testId, children }: { href: string; testId: string; children: React.ReactNode }) {
  return (
    <li>
      <NavHref href={href} data-testid={testId} className={FOOTER_LINK}>
        {children}
      </NavHref>
    </li>
  );
}

function NewsletterSignup({ t }: { t: ShellCopy["newsletter"] }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      // The server's messages are English, so show the active locale's copy instead
      // (the English copy repeats the server's wording).
      if (!res.ok) {
        setErrorMsg(res.status === 400 ? t.invalidEmail : t.error);
        setStatus("error");
        return;
      }
      setStatus("success");
      setEmail("");
    } catch {
      setErrorMsg(t.error);
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div data-testid="newsletter-success" role="status" className="flex items-start gap-2 text-[14px] leading-snug text-foreground">
        <Check className="mt-0.5 size-4 shrink-0" />
        {t.success}
      </div>
    );
  }

  return (
    <form data-testid="form-newsletter" onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex gap-2">
        <input
          data-testid="input-newsletter-email"
          type="email"
          required
          autoComplete="email"
          aria-label={t.placeholder}
          placeholder={t.placeholder}
          value={email}
          onChange={(e) => { setEmail(e.target.value); if (status === "error") setStatus("idle"); }}
          className="h-11 min-w-0 flex-1 rounded-full border border-border bg-white px-4 text-base text-foreground transition-colors placeholder:text-foreground/[0.46] focus:border-foreground/40 md:text-[14px]"
        />
        <button
          data-testid="button-newsletter-submit"
          type="submit"
          disabled={status === "loading"}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {status === "loading" && <Loader2 className="size-3.5 animate-spin" />}
          {t.subscribe}
          {status !== "loading" && <span aria-hidden="true">→</span>}
        </button>
      </div>
      {status === "error" && (
        <p data-testid="text-newsletter-error" role="alert" className="px-4 text-[12.5px] text-destructive">{errorMsg}</p>
      )}
    </form>
  );
}

// ─── WhatsApp icon SVG ────────────────────────────────────────────────────────
function WAIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

type ChatMessage = { role: "user" | "assistant"; content: string; ts: number };

const CALENDLY_RE = /https?:\/\/calendly\.com\/[^\s)>\]"]+/g;

function renderMsgContent(text: string, bookCallLabel: string) {
  const urls = text.match(CALENDLY_RE);
  if (!urls) return <span>{text}</span>;
  const url = urls[0];
  const parts = text.split(url);
  return (
    <>
      {parts[0] && <span>{parts[0]}</span>}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 flex items-center justify-center gap-2 rounded-full bg-primary px-3 py-2 text-[12px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        {bookCallLabel}
      </a>
      {parts[1] && <span className="block mt-1">{parts[1]}</span>}
    </>
  );
}

function AIChatWidget() {
  const t = useCopy(shellCopy).chat;
  const { dateLocale } = localeInfo(useLocale());
  const [open, setOpen] = useState(false);
  const [notifDot, setNotifDot] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { role: "assistant", content: t.greeting, ts: Date.now() },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showLeaveMsg, setShowLeaveMsg] = useState(false);
  const [leaveForm, setLeaveForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [leaveStatus, setLeaveStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: waConfig } = useQuery<{ number: string }>({
    queryKey: ["/api/config/whatsapp"],
    queryFn: () => fetch("/api/config/whatsapp").then((r) => r.json()),
    staleTime: Infinity,
  });
  const WA_NUMBER = waConfig?.number || "19158995538";

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading]);

  useEffect(() => {
    if (open) {
      setNotifDot(false);
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [open]);

  async function sendMessage() {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");
    const newMsgs: ChatMessage[] = [...messages, { role: "user", content: userMsg, ts: Date.now() }];
    setMessages(newMsgs);
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMsgs.map((m) => ({ role: m.role, content: m.content })) }),
      });
      if (!res.ok) throw new Error("Chat request failed");
      const data = await res.json();
      if (typeof data.reply !== "string" || !data.reply.trim()) throw new Error("Missing chat reply");
      setMessages((prev) => [...prev, { role: "assistant", content: data.reply, ts: Date.now() }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: t.techError, ts: Date.now() },
      ]);
    } finally {
      setLoading(false);
    }
  }

  async function submitLeaveMsg() {
    if (leaveStatus === "sending") return;
    setLeaveStatus("sending");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: leaveForm.name.trim(),
          email: leaveForm.email.trim(),
          phone: leaveForm.phone.trim(),
          message: `[Chat Widget] ${leaveForm.message.trim()}`,
        }),
      });
      if (!response.ok) throw new Error("Message submission failed");
      setLeaveStatus("sent");
    } catch {
      setLeaveStatus("error");
    }
  }

  const lastUserMsg = messages.filter((m) => m.role === "user").at(-1)?.content || "";
  const waUrl = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
    lastUserMsg ? t.whatsappAbout(lastUserMsg.slice(0, 120)) : t.whatsappDefault
  )}`;

  const chatField =
    "w-full border border-border bg-white px-3.5 py-2 text-[13px] text-foreground transition-colors placeholder:text-foreground/[0.46] focus:border-foreground/40";

  return (
    <>
      {/* ── Chat window ── */}
      <div
        inert={!open}
        className={`fixed bottom-24 right-5 z-50 flex flex-col overflow-hidden rounded-[20px] border border-border bg-white text-foreground ${SOFT_SHADOW} transition-all duration-300 ${
          open ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-5 pointer-events-none"
        }`}
        style={{ width: "min(22rem, calc(100vw - 2.5rem))", maxHeight: "min(560px, 80vh)" }}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 bg-primary px-4 py-3 text-primary-foreground">
          <div className="relative shrink-0">
            <img src="/dylan-headshot.png" alt="Dylan" className="size-10 rounded-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = "https://ui-avatars.com/api/?name=Dylan+Delaney&background=1a3a4a&color=fff&size=80"; }} />
            <span className="absolute bottom-0 right-0 size-3 rounded-full border-2 border-primary bg-[#25D366]" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-medium leading-tight">Dylan Delaney</p>
            <p className="mt-0.5 text-[12px] leading-tight opacity-70">{t.repliesInstantly}</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1.5 opacity-70 transition-opacity hover:opacity-100" aria-label={t.closeChat}>
            <X className="size-4" />
          </button>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className={`min-h-0 flex-1 space-y-3 overflow-y-auto px-3 py-3 ${SURFACE}`}>
          {messages.map((m, i) => (
            <div key={i} className={`flex items-end gap-1.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
              {m.role === "assistant" && (
                <img src="/dylan-headshot.png" alt="Dylan" className="mb-0.5 size-6 shrink-0 rounded-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = "https://ui-avatars.com/api/?name=D&background=1a3a4a&color=fff&size=40"; }} />
              )}
              <div
                className={`max-w-[78%] rounded-[18px] px-3.5 py-2 text-[14px] leading-relaxed ${
                  m.role === "user"
                    ? "rounded-br-[6px] bg-primary text-primary-foreground"
                    : "rounded-bl-[6px] border border-border bg-white text-foreground"
                }`}
              >
                {m.role === "assistant" ? renderMsgContent(m.content, t.bookCallWithDylan) : <span>{m.content}</span>}
                <div className="mt-0.5 text-right text-[10px] opacity-50">
                  {new Date(m.ts).toLocaleTimeString(dateLocale, { hour: "numeric", minute: "2-digit" })}
                </div>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div className="flex items-end gap-1.5 justify-start">
              <img src="/dylan-headshot.png" alt="Dylan" className="size-6 shrink-0 rounded-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = "https://ui-avatars.com/api/?name=D&background=1a3a4a&color=fff&size=40"; }} />
              <div className="flex items-center gap-1 rounded-[18px] rounded-bl-[6px] border border-border bg-white px-4 py-3">
                <span className="size-1.5 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "0ms" }} />
                <span className="size-1.5 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "150ms" }} />
                <span className="size-1.5 animate-bounce rounded-full bg-foreground/40" style={{ animationDelay: "300ms" }} />
                <span className="ml-1.5 text-[11px] text-foreground/50">{t.typing}</span>
              </div>
            </div>
          )}
        </div>

        {/* Input row */}
        <div className="flex shrink-0 items-center gap-2 border-t border-border bg-white px-3 py-2.5">
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder={t.messagePlaceholder}
            aria-label={t.messageLabel}
            disabled={loading}
            className="h-10 min-w-0 flex-1 rounded-full border border-border bg-white px-4 text-[14px] text-foreground transition-colors placeholder:text-foreground/[0.46] focus:border-foreground/40"
          />
          <button
            type="button"
            onClick={sendMessage}
            disabled={loading || !input.trim()}
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={t.send}
          >
            <Send className="size-4" />
          </button>
        </div>

        {/* Bottom CTAs */}
        <div className="shrink-0 space-y-2 bg-white px-3 pb-3">
          <div className="flex gap-2">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-foreground/20 text-[12px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <WAIcon className="size-3.5 text-[#25D366]" />
              {t.continueOnWhatsApp}
            </a>
            <button
              type="button"
              disabled={leaveStatus === "sending"}
              onClick={() => { setShowLeaveMsg((v) => !v); setLeaveStatus("idle"); }}
              className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-foreground/20 text-[12px] font-medium text-foreground transition-colors hover:border-foreground"
            >
              <Mail className="size-3.5" />
              {t.leaveMessage}
            </button>
          </div>

          {showLeaveMsg && leaveStatus !== "sent" && (
            <form className="space-y-1.5" onSubmit={(e) => { e.preventDefault(); void submitLeaveMsg(); }}>
              <input
                value={leaveForm.name}
                onChange={(e) => setLeaveForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={t.namePlaceholder}
                className={`${chatField} rounded-full`}
              />
              <input
                value={leaveForm.email}
                onChange={(e) => setLeaveForm((f) => ({ ...f, email: e.target.value }))}
                placeholder={t.emailPlaceholder}
                type="email"
                className={`${chatField} rounded-full`}
              />
              <input
                value={leaveForm.phone}
                onChange={(e) => setLeaveForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder={t.phonePlaceholder}
                type="tel"
                className={`${chatField} rounded-full`}
              />
              <textarea
                value={leaveForm.message}
                onChange={(e) => setLeaveForm((f) => ({ ...f, message: e.target.value }))}
                placeholder={t.briefMessagePlaceholder}
                rows={2}
                className={`${chatField} resize-none rounded-[14px]`}
              />
              <button
                type="submit"
                disabled={leaveStatus === "sending" || !leaveForm.name.trim() || !leaveForm.email.trim() || !leaveForm.message.trim()}
                className="h-9 w-full rounded-full bg-primary text-[13px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t.sendMessage}
              </button>
              {leaveStatus === "error" && <p role="alert">{t.leaveError}</p>}
            </form>
          )}

          {showLeaveMsg && leaveStatus === "sent" && (
            <p className="py-1 text-center text-[13px] font-medium text-foreground">{t.thanks}</p>
          )}
        </div>
      </div>

      {/* ── Floating trigger button (WhatsApp green: the launcher people recognise) ── */}
      <div className="fixed bottom-5 right-5 z-50 group">
        <button
          type="button"
          data-testid="button-whatsapp-chat"
          onClick={() => setOpen((v) => !v)}
          className="relative flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
          aria-label={t.chatWithUs}
          aria-expanded={open}
        >
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#25D366] opacity-30" />
          {open ? <X className="relative size-6" /> : <WAIcon className="relative size-7" />}
        </button>
        {/* Notification dot */}
        {notifDot && !open && (
          <span className="pointer-events-none absolute -right-1 -top-1 size-3.5 animate-pulse rounded-full border-2 border-white bg-destructive" />
        )}
        {/* Tooltip */}
        {!open && (
          <span className="pointer-events-none absolute bottom-full right-0 mb-2 whitespace-nowrap rounded-full bg-foreground px-3 py-1 text-[12px] text-background opacity-0 transition-opacity group-hover:opacity-100">
            {t.chatWithUs}
          </span>
        )}
      </div>
    </>
  );
}

// ─── Visitor tracking beacon ──────────────────────────────────────────────────
const SKIP_TRACK = ["/crm", "/login", "/seo", "/marketing", "/real-estate", "/brokers"];

function getOrCreateSessionId(): string {
  try {
    let sid = localStorage.getItem("_nd_sid");
    if (!sid) {
      sid = crypto.randomUUID();
      localStorage.setItem("_nd_sid", sid);
    }
    return sid;
  } catch {
    return Math.random().toString(36).slice(2);
  }
}

function useVisitorTracking(location: string) {
  // Inside /es, /fr… `location` is relative to the locale route, so the skip list still
  // matches it, while the page view records the full path ("/es/process").
  const path = useLocalizePath()(location);
  const pageStartRef = useRef<number>(Date.now());
  const lastPathRef = useRef<string>("");
  const sessionId = useRef<string>(getOrCreateSessionId());
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Send heartbeat every 30 s
  useEffect(() => {
    heartbeatRef.current = setInterval(async () => {
      if (SKIP_TRACK.some((p) => location.startsWith(p))) return;
      try {
        await fetch("/api/track/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: sessionId.current, seconds: 30 }),
        });
      } catch {}
    }, 30000);
    return () => { if (heartbeatRef.current) clearInterval(heartbeatRef.current); };
  }, []);

  // Track page view on route change
  useEffect(() => {
    if (SKIP_TRACK.some((p) => location.startsWith(p))) return;
    if (lastPathRef.current === path) return;
    lastPathRef.current = path;
    pageStartRef.current = Date.now();
    try {
      fetch("/api/track/pageview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId.current,
          path,
          title: document.title,
          referrer: document.referrer || "",
        }),
      }).catch(() => {});
    } catch {}
  }, [location, path]);
}

// One header for every public page. The homepage and /other-businesses use their own
// layout, which renders this through its `header` prop. It owns the mobile drawer.
function SiteHeader() {
  const [location] = useLocation();
  const t = useCopy(shellCopy);
  const activeLocale = useLocale();
  const hrefFor = useLocaleSwitchHref();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
        <header
          data-testid="header-site"
          className="sticky top-0 z-50 border-b border-border bg-white/85 backdrop-blur-md"
        >
          <div className="nd-container flex h-16 items-center gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <Link
                data-testid="link-brand"
                href="/"
                className="-ml-1 flex shrink-0 items-center rounded-lg px-1 py-1 transition-opacity hover:opacity-80"
              >
                <BrandLogo data-testid="img-logo" />
              </Link>
            </div>

            <nav data-testid="nav-site" aria-label={t.header.mainNavLabel} className="hidden items-center gap-0.5 lg:flex">
              {DESKTOP_NAV.map((entry) => {
                if (isNavGroup(entry)) {
                  return <NavDropdown key={entry.id} group={entry} location={location} />;
                }
                const isActive = isCurrent(location, entry.href);
                return (
                  <NavHref
                    key={entry.id}
                    data-testid={`link-nav-${entry.id}`}
                    href={entry.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`${NAV_LINK} ${tone(isActive)}`}
                  >
                    {t.menus.links[entry.id]}
                  </NavHref>
                );
              })}
            </nav>

            <div className="flex flex-1 items-center justify-end gap-1.5">
              {/* Phones pick a language in the drawer: the header has no room beside the logo. */}
              <div className="hidden lg:block">
                <LanguageSwitcher />
              </div>
              <Link
                data-testid="button-top-cta"
                href={LOGIN_LINK.href}
                aria-current={isCurrent(location, LOGIN_LINK.href) ? "page" : undefined}
                className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/20 px-4 text-[14px] font-medium whitespace-nowrap text-foreground transition-colors hover:border-foreground"
              >
                {t.menus.links[LOGIN_LINK.id]} <span aria-hidden="true">→</span>
              </Link>
              <button
                type="button"
                data-testid="button-mobile-menu"
                className="-mr-2 inline-flex size-10 items-center justify-center text-foreground lg:hidden"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label={mobileOpen ? t.header.closeMenu : t.header.openMenu}
                aria-expanded={mobileOpen}
                aria-controls="site-mobile-menu"
              >
                {mobileOpen ? <X className="size-6" strokeWidth={1.5} /> : <Menu className="size-6" strokeWidth={1.5} />}
              </button>
            </div>
          </div>
        </header>

        {mobileOpen && (
          <div
            data-testid="mobile-menu-overlay"
            className="fixed inset-0 z-[55] bg-foreground/30 lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        )}

        {/* Full-height sheet. It sits above the chat launcher so the CTA at its foot is never covered. */}
        <div
          id="site-mobile-menu"
          data-testid="mobile-menu"
          inert={!mobileOpen}
          className={`fixed inset-y-0 right-0 z-[60] flex w-full flex-col bg-white transition-[transform,visibility] duration-300 ease-in-out sm:max-w-[420px] sm:border-l sm:border-border lg:hidden ${
            mobileOpen ? "visible translate-x-0" : "invisible translate-x-full"
          }`}
        >
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-6">
            <span className={MICRO_LABEL}>{t.mobileDrawer.title}</span>
            <button
              type="button"
              data-testid="button-close-mobile-menu"
              className="-mr-2 inline-flex size-10 items-center justify-center text-foreground"
              onClick={() => setMobileOpen(false)}
              aria-label={t.header.closeMenu}
            >
              <X className="size-6" strokeWidth={1.5} />
            </button>
          </div>

          <nav
            aria-label={t.mobileDrawer.title}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-8"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest("a")) setMobileOpen(false);
            }}
          >
            {MOBILE_NAV.map((entry) =>
              isNavGroup(entry) ? (
                <MobileNavGroup key={entry.id} group={entry} location={location} />
              ) : (
                <MobileNavLink key={entry.id} item={entry} location={location} />
              ),
            )}
            <div>
              <p className={`${MICRO_LABEL} pb-3 pt-8`}>{t.common.language}</p>
              <div className="flex flex-wrap gap-2">
                {LOCALES.map((locale) => {
                  const isActive = locale.code === activeLocale;
                  return (
                    <Link
                      key={locale.code}
                      data-testid={`link-mobile-lang-${locale.code}`}
                      href={hrefFor(locale.code)}
                      lang={locale.htmlLang}
                      hrefLang={locale.hreflang}
                      translate="no"
                      aria-current={isActive ? "page" : undefined}
                      className={`rounded-full border px-3.5 py-1.5 text-[15px] transition-colors ${
                        isActive ? "border-foreground text-foreground" : "border-border text-foreground/70 hover:text-foreground"
                      }`}
                    >
                      {locale.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          </nav>

          <div className="shrink-0 border-t border-border px-6 pb-6 pt-5">
            <a
              data-testid="button-mobile-cta"
              data-booking="menu"
              href={DISCOVERY_CALL_URL}
              target="_blank"
              rel="noopener"
              onClick={() => trackEvent("discovery_call_click", { placement: "menu" })}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-[16px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            >
              {t.common.bookDiscoveryCall}
              <span aria-hidden="true">↗</span>
            </a>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[14px] text-foreground/70">
              <a
                href={`mailto:${COMPANY.email}?subject=New%20Horizons%20Franchising%20Inquiry`}
                className="inline-flex items-center gap-2 py-1 transition-colors hover:text-foreground"
              >
                <Mail className="size-4" strokeWidth={1.5} />
                {t.mobileDrawer.emailUs}
              </a>
              <a
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-2 py-1 transition-colors hover:text-foreground"
              >
                <Phone className="size-4" strokeWidth={1.5} />
                {COMPANY.phone}
              </a>
            </div>
          </div>
        </div>
    </>
  );
}

// One footer for every page; the homepage layout receives it through its `footer` prop.
// The columns mirror the header (Franchise, then its Businesses and Services, then
// About as Company, then the partner audiences and Log in), so each destination reads
// the same in both.
function SiteFooter({ note }: { note?: string }) {
  const t = useCopy(shellCopy);
  const activeLocale = useLocale();
  const hrefFor = useLocaleSwitchHref();
  const [legalOpen, setLegalOpen] = useState(false);

  return (
    <footer data-testid="footer-site" className={`border-t border-border ${SURFACE}`}>
      {/* The deep bottom padding keeps the last row clear of the chat button and the phone call bar. */}
      <div className="nd-container pb-24 pt-16 md:pt-20">
        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div>
            <Link
              data-testid="text-footer-brand"
              href="/"
              aria-label={t.brand.homeLabel}
              className="inline-flex text-foreground transition-opacity hover:opacity-80"
            >
              <BrandLogo size="lg" />
            </Link>
            <p className="mt-4 text-[15px] leading-normal text-foreground/70">{t.brand.tagline}</p>
            <ul className="mt-6 grid gap-2.5">
              <li>
                <a
                  data-testid="link-footer-address"
                  href={COMPANY.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-start gap-2 ${FOOTER_LINK}`}
                >
                  <MapPin className="mt-[3px] size-3.5 shrink-0" strokeWidth={1.5} />
                  {COMPANY.addressFull}
                </a>
              </li>
              <li>
                <a data-testid="button-footer-phone" href={`tel:${COMPANY.phoneTel}`} className={`inline-flex items-center gap-2 ${FOOTER_LINK}`}>
                  <Phone className="size-3.5 shrink-0" strokeWidth={1.5} />
                  {COMPANY.phone}
                </a>
              </li>
              <li>
                <a data-testid="button-footer-email" href={`mailto:${COMPANY.email}`} className={`inline-flex items-center gap-2 [overflow-wrap:anywhere] ${FOOTER_LINK}`}>
                  <Mail className="size-3.5 shrink-0" strokeWidth={1.5} />
                  {COMPANY.email}
                </a>
              </li>
            </ul>
            <nav aria-label={t.common.language} className="mt-6 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[13px] text-foreground/70">
              <Globe className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              {LOCALES.map((locale) => {
                const isActive = locale.code === activeLocale;
                return (
                  <Link
                    key={locale.code}
                    data-testid={`link-footer-lang-${locale.code}`}
                    href={hrefFor(locale.code)}
                    lang={locale.htmlLang}
                    hrefLang={locale.hreflang}
                    translate="no"
                    aria-current={isActive ? "page" : undefined}
                    className={isActive ? "text-foreground" : "transition-colors hover:text-foreground"}
                  >
                    {locale.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            <FooterColumn heading={t.menus.groups[FRANCHISE_GROUP.key]}>
              {[...FRANCHISE_GROUP.items, REQUEST_FDD_LINK, QUIZ_LINK].map((item) => (
                <FooterItem key={item.id} href={item.href} testId={`link-footer-nav-${item.id}`}>{t.menus.links[item.id]}</FooterItem>
              ))}
            </FooterColumn>

            <div className="grid content-start gap-10">
              {FRANCHISE_GROUP.sections?.map((section) => (
                <FooterColumn key={section.key} heading={t.menus.sections[section.key]}>
                  {section.items.map((item) => (
                    <FooterItem key={item.id} href={item.href} testId={`link-footer-nav-${item.id}`}>{t.menus.links[item.id]}</FooterItem>
                  ))}
                </FooterColumn>
              ))}
            </div>

            <FooterColumn heading={t.footer.companyHeading}>
              {ABOUT_GROUP.items.map((item) => (
                <FooterItem key={item.id} href={item.href} testId={`link-footer-nav-${item.id}`}>{t.menus.links[item.id]}</FooterItem>
              ))}
            </FooterColumn>

            <FooterColumn heading={t.footer.partnersHeading}>
              {[ATTORNEYS_LINK, PARTNERS_LINK, LOGIN_LINK].map((item) => (
                <FooterItem key={item.id} href={item.href} testId={`link-footer-nav-${item.id}`}>{t.menus.links[item.id]}</FooterItem>
              ))}
            </FooterColumn>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-5 border-t border-border pt-8 md:flex-row md:items-center md:justify-between md:gap-10">
          <div className="max-w-md">
            <p data-testid="text-newsletter-title" className="text-[15px] font-medium text-foreground">{t.newsletter.title}</p>
            <p data-testid="text-newsletter-desc" className="mt-1 text-[13.5px] leading-normal text-foreground/70">
              {t.newsletter.description}
            </p>
          </div>
          <div className="w-full md:max-w-[400px]">
            <NewsletterSignup t={t.newsletter} />
          </div>
        </div>

        <div data-testid="footer-legal-disclaimer" className="mt-8 border-t border-border pt-8">
          <p className={MICRO_LABEL}>{t.legal.heading}</p>
          <p data-testid="text-disclaimer-lead" className="mt-3 text-[12.5px] font-medium leading-[1.6] text-foreground/70">
            {t.legal.lead}
          </p>
          {/* Phones show the lead sentence and fold the rest behind a toggle; wider screens
              always show it all. The text stays in the page either way. */}
          <button
            type="button"
            data-testid="button-footer-disclaimer-toggle"
            aria-expanded={legalOpen}
            aria-controls="footer-legal-full"
            onClick={() => setLegalOpen(!legalOpen)}
            className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-foreground/70 underline underline-offset-2 transition-colors hover:text-foreground md:hidden"
          >
            {legalOpen ? t.legal.hideFull : t.legal.readFull}
            <ChevronDown className={`size-3.5 transition-transform ${legalOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          <div
            id="footer-legal-full"
            className={`mt-2 gap-12 text-[12.5px] leading-[1.6] text-muted-foreground md:block lg:columns-2 [&>p]:mb-2 ${legalOpen ? "block" : "hidden"}`}
          >
            {t.legal.paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
            {note && <p data-testid="text-footer-page-note">{note}</p>}
            <p>
              {t.legal.seeFull.before}
              <Link href="/terms" data-testid="link-disclaimer-terms" className="underline underline-offset-2 transition-colors hover:text-foreground">
                {t.legal.seeFull.link}
              </Link>
              {t.legal.seeFull.after}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 text-[13px] leading-normal text-foreground/70 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <span>&copy; {new Date().getFullYear()} New Dawn Franchising LLC. {t.footer.rightsReserved}</span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/privacy-policy" data-testid="link-footer-privacy" className="transition-colors hover:text-foreground">{t.footer.privacy}</Link>
            <Link href="/terms" data-testid="link-footer-terms" className="transition-colors hover:text-foreground">{t.footer.terms}</Link>
            <Link href="/legal" data-testid="link-footer-legal" className="transition-colors hover:text-foreground">{t.footer.legal}</Link>
            <a
              data-testid="button-footer-facebook"
              href={COMPANY.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.facebookLabel}
              className="-mr-2 inline-flex size-9 items-center justify-center rounded-full transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
            >
              <FacebookIcon className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isOtherBusinesses] = useRoute("/other-businesses");
  const t = useCopy(shellCopy);
  const footer = <SiteFooter note={location === "/" ? t.footer.homeNote : undefined} />;

  useVisitorTracking(location);

  // The editorial public theme (styles/site-theme.css) is scoped to body.nd-site so
  // portaled dialogs and menus pick it up too. Internal tools that render inside this
  // shell (broker portal, CRM) keep the original navy/gold tokens. The login page is
  // public-facing, so it uses the public theme like the header and footer around it.
  const usesPublicTheme = !/^\/(brokers|crm)(\/|$)/.test(location);
  useLayoutEffect(() => {
    document.body.classList.toggle("nd-site", usesPublicTheme);
    return () => document.body.classList.remove("nd-site");
  }, [usesPublicTheme]);

  useEffect(() => {
    const id = location === "/" && window.location.hash ? window.location.hash.slice(1) : "";
    const target = id ? document.getElementById(id) : null;
    if (target || !id) {
      if (target) target.scrollIntoView({ behavior: "instant" });
      else window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    // On a translated home page the sections render only once the translation
    // chunk has loaded, so wait (briefly) for the target to appear.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const observer = new MutationObserver(() => {
      const found = document.getElementById(id);
      if (!found) return;
      observer.disconnect();
      found.scrollIntoView({ behavior: "instant" });
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const timeout = window.setTimeout(() => observer.disconnect(), 5000);
    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
    };
  }, [location]);

  if (location === "/" || isOtherBusinesses) {
    return (
      <FranchiseLayout isHome={location === "/"} header={<SiteHeader />} footer={footer}>
        {children}
      </FranchiseLayout>
    );
  }

  return (
    <div data-testid="site-shell" className="min-h-screen">
      <SiteHeader />

      <main data-testid="main-site">{children}</main>

      <AIChatWidget />

      {footer}
    </div>
  );
}
