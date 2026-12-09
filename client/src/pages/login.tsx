import { useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Eye, EyeOff, GraduationCap, Handshake, Loader2, ShieldCheck, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DISCOVERY_CALL_URL } from "@/components/franchise/discovery-call-link";

// One page signs in to all three portals. Visitors pick theirs with the switcher; the
// choice is kept in ?portal= (so other pages can link straight to one) and, after a
// successful sign-in, remembered on this device for next time.

type PortalId = "broker" | "franchisee" | "staff";

type Portal = {
  id: PortalId;
  tab: string;
  name: string;
  description: string;
  icon: LucideIcon;
  help: ReactNode;
};

const HELP_LINK =
  "font-medium text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

const PORTALS: Portal[] = [
  {
    id: "broker",
    tab: "Broker",
    name: "Broker portal",
    description: "Register clients, sign your agreement and follow your referrals.",
    icon: Handshake,
    help: (
      <>
        New broker?{" "}
        <Link href="/brokers" data-testid="link-login-broker-register" className={HELP_LINK}>
          Create a broker account
        </Link>
      </>
    ),
  },
  {
    id: "franchisee",
    tab: "Franchisee",
    name: "Franchisee academy",
    description: "Your launch checklist, training tracks and the Marketing Academy.",
    icon: GraduationCap,
    help: (
      <>
        Thinking about a franchise?{" "}
        <a href={DISCOVERY_CALL_URL} target="_blank" rel="noopener" data-testid="link-login-discovery-call" className={HELP_LINK}>
          Book a discovery call
        </a>
      </>
    ),
  },
  {
    id: "staff",
    tab: "Staff",
    name: "New Dawn CRM",
    description: "Leads, pipeline and outreach for the New Dawn team.",
    icon: ShieldCheck,
    help: "Staff accounts are set up by a New Dawn administrator.",
  },
];

const STORAGE_KEY = "nd-login-portal";

function isPortalId(value: string | null): value is PortalId {
  return PORTALS.some((portal) => portal.id === value);
}

function initialPortal(): PortalId {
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

// Franchisees have their own account system (the Training Academy). Brokers and staff
// share one, and the account's role decides where it opens, so an administrator who
// signs in from the Broker tab still lands in the CRM. Returns that destination.
async function signIn(portal: PortalId, email: string, password: string): Promise<string> {
  const res = await fetch(portal === "franchisee" ? "/api/franchisee/login" : "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await failure(res));
  if (portal === "franchisee") return "/training";
  const data = await res.json();
  return data.role === "admin" ? "/crm" : "/brokers";
}

async function failure(res: Response): Promise<string> {
  if (res.status === 401) {
    return "Incorrect email or password. If your account is for another portal, switch to it above.";
  }
  const body = await res.json().catch(() => null);
  return body?.message || body?.error || "Something went wrong. Please try again.";
}

export default function LoginPage() {
  const [portalId, setPortalId] = useState<PortalId>(initialPortal);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const portal = PORTALS.find((item) => item.id === portalId)!;
  const PortalIcon = portal.icon;

  const choosePortal = (id: PortalId) => {
    setPortalId(id);
    setError(null);
    window.history.replaceState(window.history.state, "", `/login?portal=${id}`);
  };

  const loginMutation = useMutation({
    mutationFn: () => signIn(portalId, email, password),
    onMutate: () => setError(null),
    onSuccess: (destination) => {
      try {
        localStorage.setItem(STORAGE_KEY, portalId);
      } catch {
        // Not remembering the portal is harmless.
      }
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/brokers/me"] });
      setLocation(destination);
    },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <section data-testid="page-login" className="bg-[color:var(--nd-surface)] px-5 pb-20 pt-14 sm:px-6 md:pb-28 md:pt-20">
      <div className="mx-auto w-full max-w-[440px]">
        <div className="text-center">
          <h1 className="text-[clamp(38px,6vw,48px)] leading-[1.04] tracking-[-0.024em]">Log in</h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[color:var(--nd-ink-70)]">
            Choose your portal, then sign in with your account email.
          </p>
        </div>

        <fieldset data-testid="portal-switcher" className="mt-8">
          <legend className="sr-only">Portal</legend>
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
                    {item.tab}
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
                {portal.name}
              </h2>
              <p data-testid="text-login-portal-description" className="mt-1 text-[14px] leading-snug text-[color:var(--nd-ink-70)]">
                {portal.description}
              </p>
            </div>
          </div>

          <form
            className="mt-7 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              loginMutation.mutate();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-[13px] font-medium">Email</Label>
              <Input
                data-testid="input-login-email"
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="h-11 rounded-[10px] px-3.5 text-base shadow-none md:text-[15px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password" className="text-[13px] font-medium">Password</Label>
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
                  aria-label={showPassword ? "Hide password" : "Show password"}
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
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" /> Logging in…
                </>
              ) : (
                <>
                  Log in <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </form>
        </div>

        <p data-testid="text-login-help" className="mt-6 text-center text-[14px] leading-relaxed text-[color:var(--nd-ink-70)]">
          {portal.help}
        </p>
      </div>
    </section>
  );
}
