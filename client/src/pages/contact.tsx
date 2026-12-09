import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const VISITOR_TYPES = [
  { value: "", label: "Select one…" },
  { value: "investor", label: "I'm an investor exploring the E-2 visa" },
  { value: "attorney", label: "I'm an immigration attorney" },
  { value: "broker", label: "I'm a referring broker / advisor" },
  { value: "other", label: "Other" },
];

const COUNTRIES = [
  "", "Mexico", "Canada", "Colombia", "Argentina", "Brazil", "Chile", "Peru", "Venezuela",
  "Spain", "Germany", "France", "United Kingdom", "Italy", "Portugal", "Netherlands", "Belgium",
  "Turkey", "South Korea", "Japan", "China", "India", "Pakistan", "Australia", "New Zealand",
  "South Africa", "Nigeria", "Kenya", "UAE", "Saudi Arabia", "Israel", "Other",
];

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
        title: "Missing info",
        description: "Please add your name and email.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const { visitorType, ...rest } = state;
      const payload = {
        ...rest,
        message: [
          visitorType ? `Visitor type: ${VISITOR_TYPES.find((t) => t.value === visitorType)?.label ?? visitorType}` : "",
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
        throw new Error(data?.message || "Something went wrong");
      }

      setSubmitted(true);
      toast({
        title: "Request received",
        description: "We'll be in touch shortly with your overview deck.",
      });
    } catch (err: any) {
      toast({
        title: "Couldn't submit",
        description: err.message || "Please try again or email us directly.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isAttorney = state.visitorType === "attorney";

  const nextSteps = isAttorney
    ? [
        { t: "We send you our attorney partnership overview", id: "a1" },
        { t: "We confirm your client's country and timeline", id: "a2" },
        { t: "We schedule a brief intro call", id: "a3" },
        { t: "We provide the FDD and required materials", id: "a4" },
      ]
    : [
        { t: "We send the overview deck + operating model", id: "w1" },
        { t: "We confirm your timeline and territory interest", id: "w2" },
        { t: "We schedule a short intro call", id: "w3" },
        { t: "We share next steps and required materials", id: "w4" },
      ];

  return (
    <div data-testid="page-contact" className="min-h-screen">
      <section data-testid="section-contact-hero" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-x-10 gap-y-10 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-x-16 md:grid-rows-[auto_1fr] md:gap-y-12">
            <div className="flex flex-col items-start gap-4 md:col-start-1 md:row-start-1 md:pt-4">
              <span className="nd-eyebrow">Contact</span>
              <h1 data-testid="contact-title" className="nd-display text-[clamp(38px,4.6vw,56px)]">
                Request information.{" "}
                <span className="nd-soft">A few details is all we need to start.</span>
              </h1>
              <p data-testid="contact-subtitle" className="nd-lead">
                Share a few details and we will send you our overview deck and next steps.{" "}
                <span lang="es" className="text-[color:var(--nd-ink-50)]">También hablamos español.</span>
              </p>
            </div>

            <Card
              data-testid="card-contact-form"
              className="self-start border-0 p-6 shadow-none md:col-start-2 md:row-span-2 md:row-start-1 md:p-8"
            >
              {submitted ? (
                <div data-testid="form-success" className="flex flex-col items-center gap-4 py-12 text-center">
                  <CheckCircle2 className="size-7 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
                  <div className="nd-subtitle">Confirmed — we've received your request</div>
                  <p className="nd-body max-w-sm">
                    Thanks, {state.fullName.split(" ")[0]}. A member of our team will be in touch with you shortly.
                  </p>
                </div>
              ) : (
                <form onSubmit={onSubmit} className="grid gap-5">
                  <div className="grid gap-2">
                    <Label data-testid="label-visitor-type" htmlFor="visitorType" className={LABEL}>
                      I am a… *
                    </Label>
                    <select
                      data-testid="select-visitor-type"
                      id="visitorType"
                      value={state.visitorType}
                      onChange={(e) => update("visitorType", e.target.value)}
                      required
                      className={SELECT}
                    >
                      {VISITOR_TYPES.map((t) => (
                        <option key={t.value} value={t.value} disabled={t.value === ""}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid gap-2">
                    <Label data-testid="label-fullname" htmlFor="fullName" className={LABEL}>
                      Full name *
                    </Label>
                    <Input
                      data-testid="input-fullname"
                      id="fullName"
                      value={state.fullName}
                      onChange={(e) => update("fullName", e.target.value)}
                      placeholder="Your name"
                      required
                      className={FIELD}
                    />
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 sm:gap-3 md:grid-cols-1 md:gap-5 lg:grid-cols-2 lg:gap-3">
                    <div className="grid gap-2">
                      <Label data-testid="label-email" htmlFor="email" className={LABEL}>
                        Email *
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
                        Phone (optional)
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
                      Country of residence
                    </Label>
                    <select
                      data-testid="select-country"
                      id="country"
                      value={state.country}
                      onChange={(e) => update("country", e.target.value)}
                      className={SELECT}
                    >
                      <option value="">Select country…</option>
                      {COUNTRIES.filter(Boolean).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>

                  {!isAttorney && (
                    <>
                      <div className="grid gap-5 sm:grid-cols-2 sm:gap-3 md:grid-cols-1 md:gap-5 lg:grid-cols-2 lg:gap-3">
                        <div className="grid gap-2">
                          <Label data-testid="label-timeline" htmlFor="timeline" className={LABEL}>
                            Investment timeline
                          </Label>
                          <Input
                            data-testid="input-timeline"
                            id="timeline"
                            value={state.timeline}
                            onChange={(e) => update("timeline", e.target.value)}
                            placeholder="e.g., 3–6 months"
                            className={FIELD}
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label data-testid="label-capital" htmlFor="capitalRange" className={LABEL}>
                            Investment range
                          </Label>
                          <Input
                            data-testid="input-capital"
                            id="capitalRange"
                            value={state.capitalRange}
                            onChange={(e) => update("capitalRange", e.target.value)}
                            placeholder="e.g., $225k–$350k"
                            className={FIELD}
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <div className="grid gap-2">
                    <Label data-testid="label-message" htmlFor="message" className={LABEL}>
                      {isAttorney ? "How can we help your client?" : "Notes (optional)"}
                    </Label>
                    <Textarea
                      data-testid="textarea-message"
                      id="message"
                      value={state.message}
                      onChange={(e) => update("message", e.target.value)}
                      placeholder={
                        isAttorney
                          ? "Tell us about your client's situation or your preferred way to collaborate…"
                          : "What are you looking for in a franchise?"
                      }
                      className="min-h-28 rounded-[10px] px-3.5 py-3 text-base shadow-none md:text-[15px]"
                    />
                  </div>

                  <Button
                    data-testid="button-submit-lead"
                    type="submit"
                    className="mt-1 min-h-12 w-full gap-2 text-[15px]"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting…" : "Send request"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Button>

                  <div data-testid="text-form-note" className="nd-fine">
                    By submitting, you're requesting information about the franchise. This is not legal or immigration advice.
                  </div>
                </form>
              )}
            </Card>

            <div data-testid="card-contact-what" className="md:col-start-1 md:row-start-2">
              <h2 className="nd-subtitle">What happens next</h2>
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
                    <div className="font-medium text-[color:var(--nd-ink)]">Give us a call</div>
                    <div className="text-[color:var(--nd-ink-70)]">
                      Call us at{" "}
                      <a href={`tel:${COMPANY.phoneTel}`} className={ROW_LINK}>{COMPANY.phone}</a>
                    </div>
                  </div>
                </div>
                <div className={ROW}>
                  <Mail className={ROW_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="font-medium text-[color:var(--nd-ink)]">Prefer email?</div>
                    <div className="break-words text-[color:var(--nd-ink-70)]">
                      Send a note to{" "}
                      <a href={`mailto:${COMPANY.email}`} className={ROW_LINK}>{COMPANY.email}</a>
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
                    <div className="font-medium text-[color:var(--nd-ink)]">Visit our office</div>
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
