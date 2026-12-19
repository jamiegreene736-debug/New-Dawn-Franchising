import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  GraduationCap,
  Handshake,
  Loader2,
  ShieldCheck,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { DISCOVERY_CALL_URL } from "@/components/franchise/discovery-call-link";
import { StaffPasswordRecovery, type RecoveryView } from "./staff-password-recovery";
import { initialStaffRecoveryLink, clearInitialRecoveryLink, readStaffRecoveryLink } from "@/lib/staff-recovery-link";
import { rotateStaffSession } from "@/lib/offline-mail";
import { useCopy, useLocale, useLocalizePath, usePageMeta } from "@/i18n";
import { loginCopy, type LoginCopy } from "@/i18n/pages/login";
import loginMeta from "@/i18n/pages/login/meta";

// One page signs in to all three portals (and registers new brokers inline). Visitors
// pick their portal with the switcher; the choice is kept in ?portal= and remembered on
// this device for next time.
//
// The page is translated (/es/login, …) but every portal behind it is English-only, so
// redirects into the portals are absolute ("~/brokers"), never locale-relative.

type PortalId = "broker" | "franchisee" | "staff";
type AuthMode = "login" | "register";

type Portal = {
  id: PortalId;
  icon: LucideIcon;
};

const PORTALS: Portal[] = [
  { id: "broker", icon: Handshake },
  { id: "franchisee", icon: GraduationCap },
  { id: "staff", icon: ShieldCheck },
];

const STORAGE_KEY = "nd-login-portal";

const INPUT_CLASS =
  "h-10 w-full rounded-lg border border-[#dfe1e5] bg-white px-3 text-base md:pointer-fine:text-[13.5px] text-[#101112] placeholder:text-[#898a8d] transition-colors focus:border-[#266df0] focus:outline-none focus:ring-2 focus:ring-[#266df0]/15";
const LABEL_CLASS = "mb-1.5 block text-[12.5px] font-medium text-[#3b3d41]";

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

function initialMode(portal: PortalId): AuthMode {
  if (portal !== "broker") return "login";
  return new URLSearchParams(window.location.search).get("mode") === "register"
    ? "register"
    : "login";
}

type LoginErrors = LoginCopy["errors"] & {
  /** The server's own messages are English: shown on the English page only. */
  showServerMessage: boolean;
};

async function signIn(
  portal: PortalId,
  email: string,
  password: string,
  errors: LoginErrors,
): Promise<string> {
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

async function registerBroker(
  form: {
    fullName: string;
    email: string;
    phone: string;
    company: string;
    password: string;
    confirmPassword: string;
  },
  errors: LoginErrors,
): Promise<string> {
  if (form.password !== form.confirmPassword) {
    throw new Error("Passwords do not match");
  }
  const res = await fetch("/api/brokers/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      fullName: form.fullName,
      email: form.email,
      phone: form.phone || undefined,
      company: form.company || undefined,
      password: form.password,
    }),
  });
  if (!res.ok) throw new Error(await failure(res, errors));
  return "/brokers";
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
  const [mode, setMode] = useState<AuthMode>(() => initialMode(initialPortal()));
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
      setMode("login");
      setRecovery(value ? "reset" : "invalid");
    }
    window.addEventListener("hashchange", receiveLink);
    return () => window.removeEventListener("hashchange", receiveLink);
  }, []);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [regForm, setRegForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    company: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const portal = PORTALS.find((item) => item.id === portalId)!;
  const portalCopy = t.portals[portalId];
  const PortalIcon = portal.icon;
  const isBrokerRegister = portalId === "broker" && mode === "register";

  const updateUrl = (nextPortal: PortalId, nextMode: AuthMode) => {
    const query =
      nextPortal === "broker" && nextMode === "register"
        ? `?portal=${nextPortal}&mode=register`
        : `?portal=${nextPortal}`;
    window.history.replaceState(window.history.state, "", localizePath(`/login${query}`));
  };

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
    setMode("login");
    setError(null);
    updateUrl(id, "login");
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    updateUrl(portalId, nextMode);
  };

  const handleSuccess = (destination: string) => {
    try {
      localStorage.setItem(STORAGE_KEY, portalId);
    } catch {
      // Not remembering the portal is harmless.
    }
    // Session-bound inboxes, drafts, chat, and cached auth queries must refetch under the new account.
    rotateStaffSession(destination === "/crm" ? email : undefined);
    queryClient.clear();
    const next = new URLSearchParams(window.location.search).get("next");
    const target =
      destination === "/crm" && next && /^\/crm(?:[/?#]|$)/.test(next)
        ? new URL(next, window.location.origin)
        : null;
    const returnTo =
      target?.origin === window.location.origin && /^\/crm(?:\/|$)/.test(target.pathname)
        ? target.pathname + target.search + target.hash
        : destination;
    // "~" makes it absolute: inside /es the portals would otherwise resolve to /es/crm, a 404.
    setLocation(`~${returnTo}`);
  };

  useEffect(() => {
    const result = new URLSearchParams(window.location.search).get("google");
    if (portalId !== "staff" || !result) return;
    if (result !== "complete") {
      setError(t.googleFailure);
      return;
    }
    let active = true;
    void fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error();
        const account = await response.json();
        if (account.role !== "admin" || !account.email) throw new Error();
        if (!active) return;
        rotateStaffSession(account.email);
        queryClient.clear();
        window.location.replace("/crm");
      })
      .catch(() => { if (active) setError(t.googleFailure); });
    return () => { active = false; };
  }, [portalId, queryClient, t.googleFailure]);

  const loginMutation = useMutation({
    mutationFn: () =>
      signIn(portalId, email, password, { ...t.errors, showServerMessage: locale === "en" }),
    onMutate: () => setError(null),
    onSuccess: handleSuccess,
    onError: (err: Error) => setError(err.message),
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      registerBroker(regForm, { ...t.errors, showServerMessage: locale === "en" }),
    onMutate: () => setError(null),
    onSuccess: handleSuccess,
    onError: (err: Error) => setError(err.message),
  });

  return (
    <section
      data-testid="page-login"
      className="nd-portal min-h-[calc(100vh-140px)] bg-white px-5 pt-7 pb-12 sm:px-6 md:pt-10 md:pb-16"
    >
      <div className="mx-auto w-full max-w-[420px]">
        <div className="text-center">
          <h1 className="text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-[#101112]">
            {isBrokerRegister ? "Create account" : t.title}
          </h1>
        </div>

        {/* Segmented Portal Switcher */}
        <fieldset data-testid="portal-switcher" className="mt-5">
          <legend className="sr-only">{t.portalLegend}</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#ebecee] bg-[#f4f5f6] p-1">
            {PORTALS.map((item) => {
              const Icon = item.icon;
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
                    className={`flex h-9 select-none items-center justify-center gap-1.5 rounded-lg text-[13px] transition-all peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#101112] ${
                      selected
                        ? "bg-white font-medium text-[#101112] shadow-[0_1px_2px_rgba(16,17,18,0.06)] ring-1 ring-black/[0.06]"
                        : "cursor-pointer font-normal text-[#707277] hover:text-[#101112]"
                    }`}
                  >
                    <Icon aria-hidden="true" className="hidden size-3.5 sm:block" strokeWidth={1.7} />
                    {t.portals[item.id].tab}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Auth Card */}
        <div className="mt-3 rounded-xl border border-[#ebecee] bg-white p-6 sm:p-7">
          <div className="flex items-center gap-3 border-b border-[#ebecee] pb-4">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[#ebecee] bg-[#f7f7f8] text-[#101112]">
              <PortalIcon aria-hidden="true" className="size-4" strokeWidth={1.7} />
            </span>
            <h2
              data-testid="text-login-portal"
              className="text-[15px] font-semibold leading-snug tracking-[-0.015em] text-[#101112]"
            >
              {portalCopy.name}
            </h2>
          </div>

          {portalId === "staff" && recovery !== "login" ? (
            <StaffPasswordRecovery
              key={recovery}
              view={recovery}
              token={resetToken}
              email={email}
              onEmail={setEmail}
              navigate={navigateRecovery}
              clearToken={() => setResetToken(null)}
              copy={t}
            />
          ) : isBrokerRegister ? (
            <form
              className="mt-5 space-y-3.5"
              onSubmit={(e) => {
                e.preventDefault();
                registerMutation.mutate();
              }}
            >
              <div>
                <label htmlFor="reg-name" className={LABEL_CLASS}>
                  Full name *
                </label>
                <input
                  data-testid="input-reg-name"
                  id="reg-name"
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  placeholder="Alex Rivera"
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="reg-email" className={LABEL_CLASS}>
                  Email *
                </label>
                <input
                  data-testid="input-reg-email"
                  id="reg-email"
                  type="email"
                  value={regForm.email}
                  onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                  placeholder={t.emailPlaceholder}
                  autoComplete="email"
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-phone" className={LABEL_CLASS}>
                    Phone
                  </label>
                  <input
                    data-testid="input-reg-phone"
                    id="reg-phone"
                    type="tel"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    placeholder="Optional"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label htmlFor="reg-company" className={LABEL_CLASS}>
                    Company
                  </label>
                  <input
                    data-testid="input-reg-company"
                    id="reg-company"
                    value={regForm.company}
                    onChange={(e) => setRegForm({ ...regForm, company: e.target.value })}
                    placeholder="Optional"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-password" className={LABEL_CLASS}>
                  Password *{" "}
                  <span className="font-normal text-[#898a8d]">(min. 8 characters)</span>
                </label>
                <input
                  data-testid="input-reg-password"
                  id="reg-password"
                  type="password"
                  value={regForm.password}
                  onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="reg-confirm" className={LABEL_CLASS}>
                  Confirm password *
                </label>
                <input
                  data-testid="input-reg-confirm"
                  id="reg-confirm"
                  type="password"
                  value={regForm.confirmPassword}
                  onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })}
                  autoComplete="new-password"
                  required
                  className={INPUT_CLASS}
                />
              </div>

              {error && (
                <p
                  role="alert"
                  data-testid="text-login-error"
                  className="rounded-lg border border-[#ffd9d9] bg-[#ffefef] px-3 py-2.5 text-[13px] leading-snug text-[#b42323]"
                >
                  {error}
                </p>
              )}

              <button
                data-testid="button-register"
                type="submit"
                disabled={registerMutation.isPending}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:cursor-wait disabled:opacity-60"
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  <>
                    Create account
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form
              className="mt-5 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                loginMutation.mutate();
              }}
            >
              <div>
                <label htmlFor="login-email" className={LABEL_CLASS}>
                  {t.emailLabel}
                </label>
                <input
                  data-testid="input-login-email"
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  autoComplete="email"
                  required
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label htmlFor="login-password" className={LABEL_CLASS}>
                  {t.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    data-testid="input-login-password"
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                    className={`${INPUT_CLASS} pr-10`}
                  />
                  <button
                    type="button"
                    data-testid="button-login-show-password"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? t.hidePassword : t.showPassword}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-[#898a8d] transition-colors hover:text-[#101112]"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="size-4" strokeWidth={1.7} />
                    ) : (
                      <Eye aria-hidden="true" className="size-4" strokeWidth={1.7} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  data-testid="text-login-error"
                  className="rounded-lg border border-[#ffd9d9] bg-[#ffefef] px-3 py-2.5 text-[13px] leading-snug text-[#b42323]"
                >
                  {error}
                </p>
              )}

              {portalId === "staff" && (
                <a href="/api/auth/staff-google" className="flex h-10 w-full items-center justify-center rounded-lg border border-[#dfe1e5] bg-white text-[13.5px] font-medium">
                  {t.googleSignIn}
                </a>
              )}
              <button
                data-testid="button-login"
                type="submit"
                disabled={loginMutation.isPending}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-[#101112] px-4 text-[13.5px] font-medium text-white transition-colors hover:bg-[#26282b] disabled:cursor-wait disabled:opacity-60"
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                    {t.submitting}
                  </>
                ) : (
                  <>
                    {t.submit}
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </>
                )}
              </button>

              {portalId === "staff" && (
                <div className="text-center">
                  <button
                    type="button"
                    onClick={() => navigateRecovery("request")}
                    className="text-[12.5px] font-medium text-[#4c4e52] underline decoration-[#cfd1d6] underline-offset-4 transition-colors hover:text-[#101112] hover:decoration-[#101112]"
                  >
                    {t.recovery.forgot}
                  </button>
                </div>
              )}
            </form>
          )}

          {/* Create account / back to login / onboarding CTA */}
          <div data-testid="text-login-help" className="mt-5 border-t border-[#ebecee] pt-5">
            {portalId === "broker" && !isBrokerRegister && (
              <div className="space-y-2.5">
                <p className="text-center text-[12.5px] text-[#707277]">
                  {t.portals.broker.helpBefore.trim()}
                </p>
                <button
                  type="button"
                  data-testid="link-login-broker-register"
                  onClick={() => switchMode("register")}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13.5px] font-medium text-[#101112] transition-colors hover:bg-[#f7f7f8]"
                >
                  <UserPlus className="size-4 text-[#4c4e52]" strokeWidth={1.7} />
                  {t.portals.broker.helpLink}
                </button>
              </div>
            )}

            {isBrokerRegister && (
              <div className="space-y-2.5">
                <p className="text-center text-[12.5px] text-[#707277]">
                  Already have an account?
                </p>
                <button
                  type="button"
                  data-testid="link-switch-login"
                  onClick={() => switchMode("login")}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13.5px] font-medium text-[#101112] transition-colors hover:bg-[#f7f7f8]"
                >
                  {t.submit}
                </button>
              </div>
            )}

            {portalId === "franchisee" && (
              <div className="space-y-2.5">
                <p className="text-center text-[12.5px] text-[#707277]">
                  {t.portals.franchisee.helpBefore.trim()}
                </p>
                <a
                  href={DISCOVERY_CALL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-login-discovery-call"
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[#dfe1e5] bg-white px-4 text-[13.5px] font-medium text-[#101112] transition-colors hover:bg-[#f7f7f8]"
                >
                  {t.portals.franchisee.helpLink}
                  <ArrowUpRight className="size-3.5 text-[#707277]" />
                </a>
              </div>
            )}

            {portalId === "staff" && (
              <p className="text-center text-[12.5px] text-[#707277]">
                {t.portals.staff.help}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
