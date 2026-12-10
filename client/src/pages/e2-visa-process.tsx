import { useEffect } from "react";
import { MapPin, Phone } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "wouter";
import { useCopy, useLocalizePath, usePageMeta } from "@/i18n";
import { e2VisaProcessCopy, type E2VisaProcessCopy } from "@/i18n/pages/e2-visa-process";
import e2VisaProcessMeta from "@/i18n/pages/e2-visa-process/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// ─── SEO / metadata. usePageMeta sets the title, description and social tags for
// the active locale (i18n/pages/e2-visa-process/meta.ts); this page also sets its
// canonical link and FAQPage JSON-LD, and restores both on unmount. ─────────────
const SITE_URL = "https://www.newdawnfranchising.com";
const PAGE_PATH = "/e-2-visa-process";

// ─── Treaty country examples (illustrative only — list changes over time) ──────
// Each id is the data-testid suffix; the country name is in the copy under the same id.
const TREATY_EXAMPLES = [
  "mexico",
  "canada",
  "germany",
  "japan",
  "south-korea",
  "spain",
  "italy",
  "turkey",
  "israel",
  "argentina",
  "colombia",
  "united-kingdom",
  "france",
] as const satisfies ReadonlyArray<keyof E2VisaProcessCopy["treaty"]["countries"]>;

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const INLINE_LINK = "underline underline-offset-2 transition-colors hover:text-[color:var(--nd-ink)]";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="nd-eyebrow text-center">{children}</div>;
}

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function useE2VisaProcessSeo(faqs: E2VisaProcessCopy["faq"]["items"]) {
  usePageMeta(e2VisaProcessMeta);
  const canonicalHref = SITE_URL + useLocalizePath()(PAGE_PATH);

  useEffect(() => {
    // Canonical link
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const createdCanonical = !canonical;
    const prevCanonical = canonical?.getAttribute("href") ?? null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalHref);

    // FAQPage structured data (JSON-LD)
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
    document.head.appendChild(ld);

    return () => {
      if (createdCanonical) canonical?.remove();
      else if (prevCanonical !== null) canonical?.setAttribute("href", prevCanonical);
      ld.remove();
    };
  }, [canonicalHref, faqs]);
}

// "Property Management, Telecom, and Insurance", each linked to its vertical page.
// The separators come from the copy so each language can punctuate the list its own way.
function VerticalLinks({ t, sep1, sep2 }: { t: E2VisaProcessCopy; sep1: string; sep2: string }) {
  return (
    <>
      <Link href="/property-management" className={INLINE_LINK}>
        {t.verticals.propertyManagement}
      </Link>
      {sep1}
      <Link href="/telecom" className={INLINE_LINK}>
        {t.verticals.telecom}
      </Link>
      {sep2}
      <Link href="/insurance" className={INLINE_LINK}>
        {t.verticals.insurance}
      </Link>
    </>
  );
}

export default function E2VisaProcessPage() {
  const t = useCopy(e2VisaProcessCopy);
  useE2VisaProcessSeo(t.faq.items);

  return (
    <div data-testid="page-e2-visa-process" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[820px]">
            <div className="nd-eyebrow text-center">{t.hero.eyebrow}</div>
            <h1 data-testid="e2-hero-title" className="nd-display">
              {t.hero.title}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="e2-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-e2-hero-call" className="nd-btn nd-btn-ghost">
                {t.hero.call}
                <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-e2-hero-fdd" className="nd-btn nd-btn-primary">
                {t.hero.fdd}
                <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — What is the E-2 visa ── */}
      <section data-testid="section-e2-what" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.what.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-what-title" className="nd-title">
              {t.what.title}
            </h2>
            <p className="nd-lead">{t.what.body}</p>
            <p className="nd-lead">
              {t.what.verticalsBefore}
              <VerticalLinks t={t} sep1={t.what.verticalsSep1} sep2={t.what.verticalsSep2} />
              {t.what.verticalsAfter}
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Treaty countries ── */}
      <section data-testid="section-e2-treaty" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.treaty.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-treaty-title" className="nd-title">
              {t.treaty.title}
            </h2>
            <p className="nd-lead">{t.treaty.lead}</p>
          </div>

          <ul className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-x-8 sm:grid-cols-3 md:grid-cols-4">
            {TREATY_EXAMPLES.map((id) => (
              <li
                key={id}
                data-testid={`chip-e2-treaty-${id}`}
                className="border-t border-[color:var(--nd-line)] py-3 text-[15px] text-[color:var(--nd-ink)]"
              >
                {t.treaty.countries[id]}
              </li>
            ))}
          </ul>

          <p className="nd-fine mx-auto mt-8 max-w-2xl text-center">{t.treaty.note}</p>
        </div>
      </section>

      {/* ── SECTION 4 — Substantial & at-risk investment ── */}
      <section data-testid="section-e2-investment" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.investment.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-investment-title" className="nd-title">
              {t.investment.title}
            </h2>
            <p className="nd-lead">{t.investment.lead}</p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            <div data-testid="card-e2-investment-amount" className="nd-card flex flex-col justify-between gap-10">
              <div className="nd-stat-value">$225,000</div>
              <div className="nd-stat-label">{t.investment.statLabel}</div>
            </div>
            <div data-testid="card-e2-investment-explain" className="nd-card md:col-span-2">
              <h3 className={TILE_TITLE}>{t.investment.cardTitle}</h3>
              <p className="nd-body mt-3">
                {t.investment.cardBefore}
                <Link href="/request-fdd" className={INLINE_LINK}>
                  {t.investment.cardLink}
                </Link>
                {t.investment.cardAfter}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 5 — Own and direct ── */}
      <section data-testid="section-e2-own-direct" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.ownDirect.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-own-direct-title" className="nd-title">
              {t.ownDirect.title}
            </h2>
            <p className="nd-lead">{t.ownDirect.lead}</p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-direct-you" className="nd-card">
              <h3 className={TILE_TITLE}>{t.ownDirect.youTitle}</h3>
              <ul className="nd-check-list mt-4">
                {t.ownDirect.youItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
            <div data-testid="card-e2-direct-teams" className="nd-card">
              <h3 className={TILE_TITLE}>{t.ownDirect.newDawnTitle}</h3>
              <p className="nd-body mt-4">{t.ownDirect.newDawnBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6 — Marginality ── */}
      <section data-testid="section-e2-marginality" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.marginality.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-marginality-title" className="nd-title">
              {t.marginality.title}
            </h2>
            <p className="nd-lead">{t.marginality.lead}</p>
          </div>

          <div data-testid="e2-marginality-note" className="nd-card mx-auto mt-12 max-w-3xl">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">{t.marginality.noteLabel}</span>{" "}
              {t.marginality.noteBody}
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 7 — Typical timeline ── */}
      <section data-testid="section-e2-timeline" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.timeline.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-timeline-title" className="nd-title">
              {t.timeline.title}
            </h2>
            <p className="nd-lead">{t.timeline.lead}</p>
          </div>

          <ol className="nd-steps mx-auto mt-12 max-w-4xl">
            {t.timeline.steps.map((s, i) => (
              <li
                key={i}
                data-testid={`card-e2-timeline-${i + 1}`}
                className="nd-step bg-[color:var(--nd-tile)] md:grid-cols-[72px_minmax(0,1fr)]"
              >
                <span className="nd-step-tag" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className={TILE_TITLE}>{s.title}</h3>
                  <p className="nd-body mt-2">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div data-testid="e2-timeline-note" className="nd-card-white mx-auto mt-[6px] max-w-4xl">
            <p className="nd-body">{t.timeline.note}</p>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Role of partner immigration attorneys ── */}
      <section data-testid="section-e2-attorneys" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.attorneys.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-attorneys-title" className="nd-title">
              {t.attorneys.title}
            </h2>
            <p className="nd-lead">{t.attorneys.lead}</p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-attorney-newdawn" className="nd-card">
              <h3 className="nd-subtitle">{t.attorneys.newDawnTitle}</h3>
              <p className="nd-body mt-3">{t.attorneys.newDawnBody}</p>
            </div>
            <div data-testid="card-e2-attorney-counsel" className="nd-card">
              <h3 className="nd-subtitle">{t.attorneys.counselTitle}</h3>
              <p className="nd-body mt-3">{t.attorneys.counselBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-e2-faq" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.faq.eyebrow}</SectionEyebrow>
            <h2 data-testid="e2-faq-title" className="nd-title">
              {t.faq.title}
            </h2>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full border-t border-[color:var(--nd-line)]">
              {t.faq.items.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`e2-faq-item-${i}`}
                  className="border-[color:var(--nd-line)]"
                >
                  <AccordionTrigger className="group gap-6 py-[22px] text-left text-[17px] font-medium tracking-[-0.012em] text-[color:var(--nd-ink)] hover:no-underline [&>svg]:hidden">
                    <span>{f.q}</span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-[22px] font-light leading-none text-[color:var(--nd-ink-50)] transition-transform duration-200 group-data-[state=open]:rotate-45"
                    >
                      +
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="max-w-[68ch] pb-6 text-[15px] leading-[1.65] text-[color:var(--nd-ink-70)]">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* ── SECTION 10 — CTA / contact ── */}
      <section data-testid="section-e2-cta" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 data-testid="e2-cta-title" className="nd-title max-w-[640px]">
              {t.cta.title}{" "}
              <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">
              {t.cta.leadBefore}
              <VerticalLinks t={t} sep1={t.cta.leadSep1} sep2={t.cta.leadSep2} />
              {t.cta.leadAfter}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a data-testid="button-e2-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
              <Link href="/request-fdd" data-testid="button-e2-cta-fdd" className="nd-btn nd-btn-primary">
                {t.cta.fdd}
                <Arrow />
              </Link>
            </div>

            <div className="mt-6 flex w-full flex-col items-center gap-x-6 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:justify-center">
              <a
                data-testid="link-e2-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-e2-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-e2-email"
                href={`mailto:${COMPANY.email}`}
                className="break-all transition-colors hover:text-[color:var(--nd-ink)]"
              >
                {COMPANY.email}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Page-level fine-print disclaimer (in addition to the site-wide footer disclaimer) ── */}
      <section data-testid="section-e2-disclaimer" className="border-t border-[color:var(--nd-line)]">
        <div className="nd-container py-10">
          <div className="max-w-4xl">
            <div className="text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
              {t.disclaimer.heading}
            </div>
            <p className="nd-fine mt-2">{t.disclaimer.body}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
