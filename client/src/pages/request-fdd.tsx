// Single FDD lead-capture form (the one mechanism the homepage CTAs point to).
// Submits into the existing /api/leads pipeline (creates a CRM client + internal
// and confirmation emails). No HubSpot / GoHighLevel hook exists in this repo yet
// — see the clearly-marked TODO in server/routes.ts (the /api/leads handler) for
// exactly where to POST the lead to HubSpot/GHL.
//
// COMPLIANCE (FTC Franchise Rule): this page must never state, imply, summarize,
// estimate, or chart any earnings / revenue / income figures. All financial
// performance information lives in Item 19 of the FDD. Keep all copy framed as
// "Request the FDD" / "review our Item 19". The same rule applies to every translation.
import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, CheckCircle2, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrochureDownload } from "@/components/brochure-download";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useCopy, usePageMeta } from "@/i18n";
import type { CountryValue } from "@/i18n/pages/contact";
import { requestFddCopy } from "@/i18n/pages/request-fdd";
import requestFddMeta from "@/i18n/pages/request-fdd/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// Country values as the server receives them (English); display names come from copy.
// Reused from contact.tsx — keep in sync if that list changes.
const COUNTRIES: CountryValue[] = [
  "Mexico", "Canada", "Colombia", "Argentina", "Brazil", "Chile", "Peru", "Venezuela",
  "Spain", "Germany", "France", "United Kingdom", "Italy", "Portugal", "Netherlands", "Belgium",
  "Turkey", "South Korea", "Japan", "China", "India", "Pakistan", "Australia", "New Zealand",
  "South Africa", "Nigeria", "Kenya", "UAE", "Saudi Arabia", "Israel", "Other",
];

const NEXT_STEP_IDS = ["n1", "n2", "n3"];

type FddFormState = {
  fullName: string;
  email: string;
  country: string;
  phone: string;
  // Honeypot — must stay empty for real users; bots fill it. Server drops it.
  companyWebsite: string;
};

const DEFAULTS: FddFormState = {
  fullName: "",
  email: "",
  country: "",
  phone: "",
  companyWebsite: "",
};

type FieldErrors = Partial<Record<"fullName" | "email" | "country", string>>;

const LABEL = "text-[13px] font-medium text-[color:var(--nd-ink)]";
const FIELD = "h-11 rounded-[10px] px-3.5 text-base shadow-none md:text-[15px]";
const SELECT =
  "flex h-11 w-full rounded-[10px] border border-input bg-background px-3.5 text-base text-[color:var(--nd-ink)] md:text-[15px]";
const ROW = "flex items-start gap-3 border-t border-[color:var(--nd-line)] py-4 text-[15px] leading-[1.5]";
const ROW_ICON = "mt-[3px] size-[17px] shrink-0 text-[color:var(--nd-ink)]";
const ROW_LINK = "font-medium text-[color:var(--nd-ink)] underline-offset-4 hover:underline";
const INLINE_LINK =
  "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

export default function RequestFddPage() {
  const t = useCopy(requestFddCopy);
  usePageMeta(requestFddMeta);
  const { toast } = useToast();
  const [state, setState] = useState<FddFormState>(DEFAULTS);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const nextSteps = NEXT_STEP_IDS.map((id, i) => ({ t: t.nextSteps[i], id }));

  function update<K extends keyof FddFormState>(key: K, value: FddFormState[K]) {
    setState((s) => ({ ...s, [key]: value }));
    // Clear a field's inline error as the user corrects it.
    setErrors((e) => (key in e ? { ...e, [key]: undefined } : e));
  }

  function validate(s: FddFormState): FieldErrors {
    const e: FieldErrors = {};
    if (!s.fullName.trim()) e.fullName = t.errors.fullName;
    if (!s.email.trim()) e.email = t.errors.emailRequired;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email.trim())) e.email = t.errors.emailInvalid;
    if (!s.country.trim()) e.country = t.errors.country;
    return e;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Honeypot: a real user never fills this. If it's filled, treat as spam —
    // show the success state but submit nothing.
    if (state.companyWebsite.trim()) {
      setSubmitted(true);
      return;
    }

    const v = validate(state);
    setErrors(v);
    if (Object.keys(v).length > 0) {
      toast({ title: t.toasts.checkTitle, description: t.toasts.checkDescription });
      return;
    }

    setIsSubmitting(true);
    try {
      // The leads schema accepts { fullName, email, phone, country, timeline,
      // capitalRange, message }. We tag the note so the CRM knows it's an FDD
      // request. (companyWebsite is the honeypot — the server drops it.)
      const payload = {
        fullName: state.fullName,
        email: state.email,
        phone: state.phone,
        country: state.country,
        message: "[FDD Request]",
        companyWebsite: state.companyWebsite,
      };

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || t.toasts.errorFallback);
      }

      setSubmitted(true);
    } catch (err: any) {
      toast({
        title: t.toasts.errorTitle,
        description: err.message || t.toasts.errorDescription,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div data-testid="page-request-fdd" className="min-h-screen">
      <p className="border-b border-[color:var(--nd-line)] px-6 py-3 text-center text-[13.5px] leading-[1.5] text-[color:var(--nd-ink-70)]">
        {t.partnerBanner.before}
        <Link className={INLINE_LINK} href="/partner-review">{t.partnerBanner.link}</Link>
        {t.partnerBanner.after}
      </p>
      <section data-testid="section-fdd-hero" id="request-fdd" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-x-10 gap-y-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-16 md:grid-rows-[auto_1fr] md:gap-y-12">
            <div className="flex flex-col items-start gap-4 md:col-start-1 md:row-start-1 md:pt-4">
              <span className="nd-eyebrow">{t.eyebrow}</span>
              <h1 data-testid="fdd-title" className="nd-display text-[clamp(36px,4.4vw,54px)]">
                {t.title}{" "}
                <span className="nd-soft">{t.titleSoft}</span>
              </h1>
              <p data-testid="fdd-subtitle" className="nd-lead">
                {t.subtitle}
              </p>
            </div>

            {/* Right column — the form */}
            <Card
              data-testid="card-fdd-form"
              className="self-start border-0 p-6 shadow-none md:col-start-2 md:row-span-2 md:row-start-1 md:p-8"
            >
              {submitted ? (
                <div data-testid="form-success" className="flex flex-col items-center gap-4 py-12 text-center">
                  <CheckCircle2 className="size-7 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
                  <div className="nd-subtitle max-w-sm">
                    {t.success.title}
                  </div>
                  <p className="nd-body max-w-sm">
                    {t.success.body}
                  </p>
                  <BrochureDownload kind="investor" variant="outline" label={t.success.brochureLabel} testId="button-fdd-success-brochure" />
                </div>
              ) : (
                <form onSubmit={onSubmit} className="grid gap-5" noValidate>
                  <div className="grid gap-2">
                    <Label data-testid="label-fullname" htmlFor="fullName" className={LABEL}>
                      {t.form.fullNameLabel}
                    </Label>
                    <Input
                      data-testid="input-fullname"
                      id="fullName"
                      value={state.fullName}
                      onChange={(e) => update("fullName", e.target.value)}
                      placeholder={t.form.fullNamePlaceholder}
                      required
                      aria-required="true"
                      aria-invalid={!!errors.fullName}
                      aria-describedby={errors.fullName ? "err-fullName" : undefined}
                      className={FIELD}
                    />
                    {errors.fullName && (
                      <p id="err-fullName" className="text-[0.8rem] font-medium text-destructive">{errors.fullName}</p>
                    )}
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 sm:gap-3 md:grid-cols-1 md:gap-5 lg:grid-cols-2 lg:gap-3">
                    <div className="grid content-start gap-2">
                      <Label data-testid="label-email" htmlFor="email" className={LABEL}>
                        {t.form.emailLabel}
                      </Label>
                      <Input
                        data-testid="input-email"
                        id="email"
                        type="email"
                        value={state.email}
                        onChange={(e) => update("email", e.target.value)}
                        placeholder="you@example.com"
                        required
                        aria-required="true"
                        aria-invalid={!!errors.email}
                        aria-describedby={errors.email ? "err-email" : undefined}
                        className={FIELD}
                      />
                      {errors.email && (
                        <p id="err-email" className="text-[0.8rem] font-medium text-destructive">{errors.email}</p>
                      )}
                    </div>
                    <div className="grid content-start gap-2">
                      <Label data-testid="label-phone" htmlFor="phone" className={LABEL}>
                        {t.form.phoneLabel}
                      </Label>
                      <Input
                        data-testid="input-phone"
                        id="phone"
                        type="tel"
                        value={state.phone}
                        onChange={(e) => update("phone", e.target.value)}
                        placeholder="+1 (___) ___-____"
                        className={FIELD}
                      />
                    </div>
                  </div>

                  <div className="grid gap-2">
                    <Label data-testid="label-country" htmlFor="country" className={LABEL}>
                      {t.form.countryLabel}
                    </Label>
                    <select
                      data-testid="select-country"
                      id="country"
                      value={state.country}
                      onChange={(e) => update("country", e.target.value)}
                      required
                      aria-required="true"
                      aria-invalid={!!errors.country}
                      aria-describedby={errors.country ? "err-country" : undefined}
                      className={SELECT}
                    >
                      <option value="">{t.form.selectCountry}</option>
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>{t.countryNames[c]}</option>
                      ))}
                    </select>
                    {errors.country && (
                      <p id="err-country" className="text-[0.8rem] font-medium text-destructive">{errors.country}</p>
                    )}
                  </div>

                  {/* Honeypot — hidden from real users; bots fill it and get silently dropped. */}
                  <div aria-hidden="true" className="pointer-events-none absolute left-[-9999px] top-[-9999px] h-0 w-0 overflow-hidden">
                    {/* Deliberately English in every locale: only bots read this label. */}
                    <label htmlFor="companyWebsite">Company website (leave this field empty)</label>
                    <input
                      id="companyWebsite"
                      name="companyWebsite"
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={state.companyWebsite}
                      onChange={(e) => update("companyWebsite", e.target.value)}
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <Button
                      data-testid="button-submit-fdd"
                      type="submit"
                      className="mt-1 min-h-12 w-full gap-2 text-[15px]"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? t.form.submitting : t.form.submit}
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                    <div data-testid="text-form-note" className="nd-fine">
                      {t.form.note}
                    </div>
                  </div>
                </form>
              )}
            </Card>

            {/* Left column — what the FDD is + what happens next */}
            <div data-testid="card-fdd-intro" className="md:col-start-1 md:row-start-2">
              <h2 className="nd-subtitle">{t.intro.title}</h2>
              <p className="nd-body mt-3">
                {t.intro.body}
              </p>

              <h2 className="nd-subtitle mt-10">{t.nextTitle}</h2>
              <ol className="mt-5 grid list-none gap-3.5 p-0">
                {nextSteps.map((x, i) => (
                  <li key={x.id} data-testid={`row-fdd-next-${x.id}`} className="flex items-start gap-3.5">
                    <span className="nd-step-tag shrink-0" aria-hidden="true">
                      <span>{String(i + 1).padStart(2, "0")}</span>
                    </span>
                    <span className="nd-body pt-[3px]">{x.t}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-9 border-b border-[color:var(--nd-line)]">
                <div className={ROW}>
                  <Phone className={ROW_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <div>
                    <div className="font-medium text-[color:var(--nd-ink)]">{t.call.title}</div>
                    <div className="text-[color:var(--nd-ink-70)]">
                      {t.call.before}
                      <a href={`tel:${COMPANY.phoneTel}`} className={ROW_LINK}>{COMPANY.phone}</a>
                      {t.call.after}
                    </div>
                  </div>
                </div>
                <a href={COMPANY.mapsUrl} target="_blank" rel="noopener noreferrer" className={ROW + " group"}>
                  <MapPin className={ROW_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <div>
                    <div className="font-medium text-[color:var(--nd-ink)]">{t.office.title}</div>
                    <div className="text-[color:var(--nd-ink-70)] underline-offset-4 group-hover:underline">
                      {COMPANY.addressFull}
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Page-level fine-print disclaimer ── */}
      <section data-testid="section-fdd-disclaimer">
        <div className="nd-container pb-16">
          <hr className="nd-divider" />
          <div className="mt-6 max-w-[96ch]">
            <div className="text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
              {t.disclaimer.title}
            </div>
            <p className="nd-fine mt-2">
              {t.disclaimer.body}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
