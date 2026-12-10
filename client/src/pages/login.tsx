import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, GraduationCap, Handshake, Loader2, ShieldCheck, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DISCOVERY_CALL_URL } from "@/components/franchise/discovery-call-link";
import { StaffPasswordRecovery, type RecoveryView } from "./staff-password-recovery";
import { initialStaffRecoveryLink, clearInitialRecoveryLink, readStaffRecoveryLink } from "@/lib/staff-recovery-link";
import { rotateStaffSession } from "@/lib/offline-mail";
import { useCopy, useLocale, useLocalizePath, usePageMeta } from "@/i18n";
import { loginCopy, type LoginCopy } from "@/i18n/pages/login";
import loginMeta from "@/i18n/pages/login/meta";

// One page signs in to all three portals. Visitors pick theirs with the switcher; the
// choice is kept in ?portal= (so other pages can link straight to one) and, after a
// successful sign-in, remembered on this device for next time.
//
// The page is translated (/es/login, …) but every portal behind it is English-only, so
// links and redirects into the portals are absolute ("~/brokers"), never locale-relative.

type PortalId = "broker" | "franchisee" | "staff";

type Portal = {
  id: PortalId;
  icon: LucideIcon;
};

const HELP_LINK =
  "font-medium text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

// Order of the switcher. Names, descriptions and help lines are in the copy, keyed by id.
const PORTALS: Portal[] = [
  { id: "broker", icon: Handshake },
  { id: "franchisee", icon: GraduationCap },
  { id: "staff", icon: ShieldCheck },
];

function PortalHelp({ id }: { id: PortalId }) {
  const t = useCopy(loginCopy).portals;
  if (id === "broker") {
    return (
      <>
        {t.broker.helpBefore}
        <Link href="~/brokers" data-testid="link-login-broker-register" className={HELP_LINK}>
          {t.broker.helpLink}
        </Link>
      </>
    );
  }
  if (id === "franchisee") {
    return (
      <>
        {t.franchisee.helpBefore}
        <a href={DISCOVERY_CALL_URL} target="_blank" rel="noopener" data-testid="link-login-discovery-call" className={HELP_LINK}>
          {t.franchisee.helpLink}
        </a>
      </>
    );
  }
  return <>{t.staff.help}</>;
}

const STORAGE_KEY = "nd-login-portal";

function isPortalId(value: string | null): value is PortalId {
  return PORTALS.some((portal) => portal.id === value);
}

function initialPortal(): PortalId {
  if (initialStaffRecoveryLink() !== null) return "staff";
  const fromUrl = new URLSearchParams(window.location.search).get("portal");
  if (isPortalId(fromUrl)) return fromUrl;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isPortalId(saved)) return saved;
  } catch {
    // Storage can be blocked (private mode, strict settings); fall back to the default.
  }
  return "broker";
}

type LoginErrors = LoginCopy["errors"] & {
  /** The server's own messages are English: shown on the English page only. */
  showServerMessage: boolean;
};

// Franchisees have their own account system (the Training Academy). Brokers and staff
// share one, and the account's role decides where it opens, so an administrator who
// signs in from the Broker tab still lands in the CRM. Returns that destination, an
// English-only app path that the caller navigates to absolutely.
async function signIn(portal: PortalId, email: string, password: string, errors: LoginErrors): Promise<string> {
  const res = await fetch(portal === "franchisee" ? "/api/franchisee/login" : "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await failure(res, errors));
  if (portal === "franchisee") return "/training";
  const data = await res.json();
  return data.role === "admin" ? "/crm" : "/brokers";
}

async function failure(res: Response, errors: LoginErrors): Promise<string> {
  if (res.status === 401) {
    return errors.invalidCredentials;
  }
  const body = await res.json().catch(() => null);
  const serverMessage = errors.showServerMessage ? body?.message || body?.error : null;
  return serverMessage || errors.generic;
}

export default function LoginPage() {
  const t = useCopy(loginCopy);
  const locale = useLocale();
  const localizePath = useLocalizePath();
  usePageMeta(loginMeta);
  const [portalId, setPortalId] = useState<PortalId>(initialPortal);
  const [resetToken, setResetToken] = useState<string | null>(initialStaffRecoveryLink);
  const [recovery, setRecovery] = useState<RecoveryView>(() => {
    if (resetToken !== null) return resetToken ? "reset" : "invalid";
    if (portalId !== "staff") return "login";
    const params = new URLSearchParams(window.location.search);
    if (params.get("setup") === "gmail") return "gmail";
    return params.get("recovery") === "1" ? "request" : "login";
  });
  useEffect(() => {
    clearInitialRecoveryLink();
    function receiveLink() {
      const value = readStaffRecoveryLink();
      if (value === null) return;
      setResetToken(value);
      setPortalId("staff");
      setRecovery(value ? "reset" : "invalid");
    }
    window.addEventListener("hashchange", receiveLink);
    return () => window.removeEventListener("hashchange", receiveLink);
  }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const portal = PORTALS.find((item) => item.id === portalId)!;
  const portalCopy = t.portals[portalId];
  const PortalIcon = portal.icon;

  const navigateRecovery = (view: RecoveryView) => {
    const url = new URL(window.location.href);
    if (view === "gmail") url.searchParams.set("setup", "gmail");
    else url.searchParams.delete("setup");
    if (view === "request") url.searchParams.set("recovery", "1");
    else url.searchParams.delete("recovery");
    window.history.replaceState(window.history.state, "", url.pathname + url.search);
    setResetToken(null);
    setPassword("");
    setError(null);
    setRecovery(view);
  };

  const choosePortal = (id: PortalId) => {
    setRecovery("login");
    setPassword("");
    setResetToken(null);
    setPortalId(id);
    setError(null);
    // Absolute URL, so it keeps the locale prefix (/es/login?portal=…).
    window.history.replaceState(window.history.state, "", localizePath(`/login?portal=${id}`));
  };

  const loginMutation = useMutation({
    mutationFn: () => signIn(portalId, email, password, { ...t.errors, showServerMessage: locale === "en" }),
    onMutate: () => setError(null),
    onSuccess: (destination) => {
      try {
        localStorage.setItem(STORAGE_KEY, portalId);
      } catch {
        // Not remembering the portal is harmless.
      }
      // Session-bound inboxes, drafts, and chat must refetch under the new account.
      rotateStaffSession(destination === "/crm" ? email : undefined);
      queryClient.clear();
      const next = new URLSearchParams(window.location.search).get("next");
      const target = destination === "/crm" && next && /^\/crm(?:[/?#]|$)/.test(next)
        ? new URL(next, window.location.origin)
        : null;
      const returnTo = target?.origin === window.location.origin && /^\/crm(?:\/|$)/.test(target.pathname)
        ? target.pathname + target.search + target.hash
        : destination;
      // "~" makes it absolute: inside /es the portals would otherwise resolve to /es/crm, a 404.
      setLocation(`~${returnTo}`);
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <section data-testid="page-login" className="bg-[color:var(--nd-surface)] px-5 pb-20 pt-14 sm:px-6 md:pb-28 md:pt-20">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="text-center">
          <h1 className="text-[clamp(38px,6vw,48px)] leading-[1.04] tracking-[-0.024em]">{t.title}</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[color:var(--nd-ink-70)]">
            {t.subtitle}
          </p>
        </div>

        <fieldset data-testid="portal-switcher" className="mt-8">
          <legend className="sr-only">{t.portalLegend}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-full border border-[color:var(--nd-line)] bg-white p-1">
            {PORTALS.map((item) => {
              const Icon = item.icon;
              // State comes from React, not peer-checked: in Tailwind 4 a hover colour
              // outranks peer-checked, which turned the selected label black on black.
              const selected = portalId === item.id;
              return (
                <label key={item.id} className="block">
                  <input
                    type="radio"
                    name="portal"
                    value={item.id}
                    checked={selected}
                    onChange={() => choosePortal(item.id)}
                    data-testid={`radio-portal-${item.id}`}
                    className="peer sr-only"
                  />
                  <span
                    className={`flex h-10 select-none items-center justify-center gap-1.5 rounded-full text-[14px] font-medium transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[color:var(--nd-ink)] ${
                      selected
                        ? "bg-[color:var(--nd-ink)] text-white"
                        : "cursor-pointer text-[color:var(--nd-ink-70)] hover:bg-foreground/[0.05] hover:text-[color:var(--nd-ink)]"
                    }`}
                  >
                    <Icon aria-hidden="true" className="hidden size-4 sm:block" />
                    {t.portals[item.id].tab}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-3 rounded-[20px] border border-[color:var(--nd-line)] bg-white p-6 shadow-[var(--nd-shadow-panel)] sm:p-8">
          <div className="flex items-start gap-3.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--nd-tile)]">
              <PortalIcon aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 data-testid="text-login-portal" className="text-[24px] leading-[1.15] tracking-[-0.018em]">
                {portalCopy.name}
              </h2>
              <p data-testid="text-login-portal-description" className="mt-1 text-[14px] leading-snug text-[color:var(--nd-ink-70)]">
                {portalCopy.description}
              </p>
            </div>
          </div>

          {portalId === "staff" && recovery !== "login" ?
            <StaffPasswordRecovery key={recovery} view={recovery} token={resetToken} email={email} onEmail={setEmail}
              navigate={navigateRecovery} clearToken={() => setResetToken(null)} copy={t} /> : <form
            className="mt-7 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              loginMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-[13px] font-medium">{t.emailLabel}</Label>
              <Input
                data-testid="input-login-email"
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.emailPlaceholder}
                autoComplete="email"
                required
                className="h-11 rounded-[10px] px-3.5 text-base shadow-none md:text-[15px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-[13px] font-medium">{t.passwordLabel}</Label>
              <div className="relative">
                <Input
                  data-testid="input-login-password"
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="h-11 rounded-[10px] pl-3.5 pr-11 text-base shadow-none md:text-[15px]"
                />
                <button
                  type="button"
                  data-testid="button-login-show-password"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? t.hidePassword : t.showPassword}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-[10px] text-[color:var(--nd-ink-50)] transition-colors hover:text-[color:var(--nd-ink)]"
                >
                  {showPassword ? <EyeOff aria-hidden="true" className="size-[18px]" /> : <Eye aria-hidden="true" className="size-[18px]" />}
                </button>
              </div>
            </div>

            {error && (
              <p role="alert" data-testid="text-login-error" className="rounded-[10px] bg-red-50 px-3.5 py-2.5 text-[13.5px] leading-snug text-red-800">
                {error}
              </p>
            )}

            <button
              data-testid="button-login"
              type="submit"
              disabled={loginMutation.isPending}
              className="nd-btn nd-btn-primary mt-2 w-full disabled:cursor-wait disabled:opacity-70"
            >
              {loginMutation.isPending ? (
                <>
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" /> {t.submitting}
                </>
              ) : (
                <>
                  {t.submit} <span aria-hidden="true">→</span>
                </>
              )}
            </button>
            {portalId === "staff" && <button type="button" className={HELP_LINK} onClick={() => navigateRecovery("request")}>
              {t.recovery.forgot}
            </button>}
          </form>}
        </div>

        <p data-testid="text-login-help" className="mt-6 text-center text-[14px] leading-relaxed text-[color:var(--nd-ink-70)]">
          <PortalHelp id={portalId} />
        </p>
      </div>
    </section>
  );
}
