import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { useCopy, useLocale, usePageMeta } from "@/i18n";
import { contactCopy, type CountryValue, type VisitorType } from "@/i18n/pages/contact";
import contactMeta from "@/i18n/pages/contact/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// Option values sent to the server; the labels come from copy. "" is the disabled placeholder.
const VISITOR_TYPES: ("" | VisitorType)[] = ["", "investor", "attorney", "broker", "other"];

// The CRM reads the visitor type from the lead's message, always in English.
function visitorTypeForCrm(value: string): string {
  return contactCopy.en.visitorTypes[value as VisitorType] ?? value;
}

// Country values as the server receives them (English); display names come from copy.
// Keep in sync with request-fdd.tsx.
const COUNTRIES: CountryValue[] = [
  "Mexico", "Canada", "Colombia", "Argentina", "Brazil", "Chile", "Peru", "Venezuela",
  "Spain", "Germany", "France", "United Kingdom", "Italy", "Portugal", "Netherlands", "Belgium",
  "Turkey", "South Korea", "Japan", "China", "India", "Pakistan", "Australia", "New Zealand",
  "South Africa", "Nigeria", "Kenya", "UAE", "Saudi Arabia", "Israel", "Other",
];

const NEXT_STEP_IDS = {
  attorney: ["a1", "a2", "a3", "a4"],
  investor: ["w1", "w2", "w3", "w4"],
};

type LeadFormState = {
  fullName: string;
  email: string;
  phone: string;
  country: string;
  visitorType: string;
  timeline: string;
  capitalRange: string;
  message: string;
};

const DEFAULTS: LeadFormState = {
  fullName: "",
  email: "",
  phone: "",
  country: "",
  visitorType: "",
  timeline: "",
  capitalRange: "",
  message: "",
};

const LABEL = "text-[13px] font-medium text-[color:var(--nd-ink)]";
const FIELD = "h-11 rounded-[10px] px-3.5 text-base shadow-none md:text-[15px]";
const SELECT =
  "flex h-11 w-full rounded-[10px] border border-input bg-background px-3.5 text-base text-[color:var(--nd-ink)] md:text-[15px]";
const ROW = "flex items-start gap-3 border-t border-[color:var(--nd-line)] py-4 text-[15px] leading-[1.5]";
const ROW_ICON = "mt-[3px] size-[17px] shrink-0 text-[color:var(--nd-ink)]";
const ROW_LINK = "font-medium text-[color:var(--nd-ink)] underline-offset-4 hover:underline";

export default function ContactPage() {
  const t = useCopy(contactCopy);
  usePageMeta(contactMeta);
  const locale = useLocale();
  const { toast } = useToast();
  const [state, setState] = useState<LeadFormState>(DEFAULTS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");
    if (type === "attorney") {
      setState((s) => ({ ...s, visitorType: "attorney" }));
    } else if (type === "investor") {
      setState((s) => ({ ...s, visitorType: "investor" }));
    }
  }, []);

  function update<K extends keyof LeadFormState>(key: K, value: LeadFormState[K]) {
    setState((s) => ({ ...s, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!state.fullName.trim() || !state.email.trim()) {
      toast({
        title: t.toasts.missingTitle,
        description: t.toasts.missingDescription,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { visitorType, ...rest } = state;
      const payload = {
        ...rest,
        message: [
          visitorType ? `Visitor type: ${visitorTypeForCrm(visitorType)}` : "",
          rest.message,
        ]
          .filter(Boolean)
          .join("\n"),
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
      toast({
        title: t.toasts.successTitle,
        description: t.toasts.successDescription,
      });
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

  const isAttorney = state.visitorType === "attorney";

  const nextSteps = isAttorney
    ? NEXT_STEP_IDS.attorney.map((id, i) => ({ t: t.nextStepsAttorney[i], id }))
    : NEXT_STEP_IDS.investor.map((id, i) => ({ t: t.nextStepsInvestor[i], id }));

  return (
    <div data-testid="page-contact" className="min-h-screen">
      <section data-testid="section-contact-hero" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-x-10 gap-y-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-16 md:grid-rows-[auto_1fr] md:gap-y-12">
            <div className="flex flex-col items-start gap-4 md:col-start-1 md:row-start-1 md:pt-4">
              <span className="nd-eyebrow">{t.eyebrow}</span>
              <h1 data-testid="contact-title" className="nd-display text-[clamp(38px,4.6vw,56px)]">
                {t.title}{" "}
                <span className="nd-soft">{t.titleSoft}</span>
              </h1>
              <p data-testid="contact-subtitle" className="nd-lead">
                {t.subtitle}{" "}
                {/* The English page carries this line in Spanish; other locales translate it. */}
                <span lang={locale === "en" ? "es" : undefined} className="text-[color:var(--nd-ink-50)]">
                  {t.alsoSpanish}
                </span>
              </p>
            </div>

            <Card
              data-testid="card-contact-form"
              className="self-start border-0 p-6 shadow-none md:col-start-2 md:row-span-2 md:row-start-1 md:p-8"
            >
              {submitted ? (
                <div data-testid="form-success" className="flex flex-col items-center gap-4 py-12 text-center">
                  <CheckCircle2 className="size-7 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
                  <div className="nd-subtitle">{t.success.title}</div>
                  <p className="nd-body max-w-sm">{t.success.body(state.fullName.split(" ")[0])}</p>
                </div>
              ) : (
                <form onSubmit={onSubmit} className="grid gap-5">
                  <div className="grid gap-2">
                    <Label data-testid="label-visitor-type" htmlFor="visitorType" className={LABEL}>
                      {t.form.visitorTypeLabel}
                    </Label>
                    <select
                      data-testid="select-visitor-type"
                      id="visitorType"
                      value={state.visitorType}
                      onChange={(e) => update("visitorType", e.target.value)}
                      required
                      className={SELECT}
                    >
                      {VISITOR_TYPES.map((value) => (
                        <option key={value} value={value} disabled={value === ""}>
                          {value === "" ? t.form.selectOne : t.visitorTypes[value]}
                        </option>
                      ))}
                    </select>
                  </div>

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
                      className={FIELD}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 sm:gap-3 md:grid-cols-1 md:gap-5 lg:grid-cols-2 lg:gap-3">
                    <div className="grid gap-2">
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
                        className={FIELD}
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label data-testid="label-phone" htmlFor="phone" className={LABEL}>
                        {t.form.phoneLabel}
                      </Label>
                      <Input
                        data-testid="input-phone"
                        id="phone"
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
                      className={SELECT}
                    >
                      <option value="">{t.form.selectCountry}</option>
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>{t.countryNames[c]}</option>
                      ))}
                    </select>
                  </div>

                  {!isAttorney && (
                    <>
                      <div className="grid gap-5 sm:grid-cols-2 sm:gap-3 md:grid-cols-1 md:gap-5 lg:grid-cols-2 lg:gap-3">
                        <div className="grid gap-2">
                          <Label data-testid="label-timeline" htmlFor="timeline" className={LABEL}>
                            {t.form.timelineLabel}
                          </Label>
                          <Input
                            data-testid="input-timeline"
                            id="timeline"
                            value={state.timeline}
                            onChange={(e) => update("timeline", e.target.value)}
                            placeholder={t.form.timelinePlaceholder}
                            className={FIELD}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label data-testid="label-capital" htmlFor="capitalRange" className={LABEL}>
                            {t.form.capitalLabel}
                          </Label>
                          <Input
                            data-testid="input-capital"
                            id="capitalRange"
                            value={state.capitalRange}
                            onChange={(e) => update("capitalRange", e.target.value)}
                            placeholder={t.form.capitalPlaceholder}
                            className={FIELD}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="grid gap-2">
                    <Label data-testid="label-message" htmlFor="message" className={LABEL}>
                      {isAttorney ? t.form.messageLabelAttorney : t.form.messageLabel}
                    </Label>
                    <Textarea
                      data-testid="textarea-message"
                      id="message"
                      value={state.message}
                      onChange={(e) => update("message", e.target.value)}
                      placeholder={isAttorney ? t.form.messagePlaceholderAttorney : t.form.messagePlaceholder}
                      className="min-h-28 rounded-[10px] px-3.5 py-3 text-base shadow-none md:text-[15px]"
                    />
                  </div>

                  <Button
                    data-testid="button-submit-lead"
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
                </form>
              )}
            </Card>

            <div data-testid="card-contact-what" className="md:col-start-1 md:row-start-2">
              <h2 className="nd-subtitle">{t.nextTitle}</h2>
              <ol className="mt-5 grid list-none gap-3.5 p-0">
                {nextSteps.map((x, i) => (
                  <li key={x.id} data-testid={`row-next-${x.id}`} className="flex items-start gap-3.5">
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
                <div className={ROW}>
                  <Mail className={ROW_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-medium text-[color:var(--nd-ink)]">{t.email.title}</div>
                    <div className="break-words text-[color:var(--nd-ink-70)]">
                      {t.email.before}
                      <a href={`mailto:${COMPANY.email}`} className={ROW_LINK}>{COMPANY.email}</a>
                      {t.email.after}
                    </div>
                  </div>
                </div>
                <a
                  href={COMPANY.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={ROW + " group"}
                >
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
    </div>
  );
}
