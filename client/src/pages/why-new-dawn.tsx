import { useEffect } from "react";
import {
  Bot,
  Building2,
  Check,
  FileText,
  Handshake,
  LineChart,
  MapPin,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react";
import { BrochureDownload } from "@/components/brochure-download";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Link } from "wouter";
import { useCopy, useLocalizePath, usePageMeta } from "@/i18n";
import { whyNewDawnCopy, type WhyNewDawnCopy } from "@/i18n/pages/why-new-dawn";
import whyNewDawnMeta from "@/i18n/pages/why-new-dawn/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const SITE_URL = "https://www.newdawnfranchising.com";

// All page text lives in client/src/i18n/pages/why-new-dawn/. The lists below hold only the
// non-text data (ids, anchors, icons) and fix the order; copy is looked up by id or index.

// ─── Three-pillar summary band ────────────────────────────────────────────────
const PILLARS = [
  { href: "#e2-compliance", id: "compliance" },
  { href: "#live-anywhere", id: "anywhere" },
  { href: "#human-ai", id: "human-ai" },
] as const;

// ─── Section 2 — Engineered for E-2 compliance ────────────────────────────────
const E2_PRINCIPLES = ["own-direct", "non-marginal", "substantial", "renewal-ready"] as const;

// ─── Section 3 — Remote oversight (section id stays #live-anywhere) ────────────
const ANYWHERE = ["oversight", "choose", "grow"] as const;

// ─── Section 5 — Disciplines (labels: t.team.disciplines, same order) ─────────
const DISCIPLINE_ICONS = [ShieldCheck, LineChart, Handshake, Bot, FileText, Building2];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const MICRO_LABEL = "text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]";
const CONTACT_LINK = "inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="nd-eyebrow text-center">{children}</div>;
}

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function MockPanel({ title, rows }: { title: string; rows: { label: string; status: string }[] }) {
  return (
    <div className="nd-panel" aria-hidden="true">
      <div className={MICRO_LABEL + " pb-2"}>{title}</div>
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[color:var(--nd-line)] py-[9px]"
        >
          <span>{row.label}</span>
          <span className="nd-chip">{row.status}</span>
        </div>
      ))}
    </div>
  );
}

// Canonical link and FAQPage structured data (JSON-LD) for the active locale. The title,
// description and social tags come from usePageMeta.
function useWhyNewDawnStructuredData(faqs: WhyNewDawnCopy["faq"]["items"]) {
  const canonicalHref = SITE_URL + useLocalizePath()("/why-new-dawn");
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

export default function WhyNewDawnPage() {
  const t = useCopy(whyNewDawnCopy);
  usePageMeta(whyNewDawnMeta);
  useWhyNewDawnStructuredData(t.faq.items);

  return (
    <div data-testid="page-why-new-dawn" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-wnd-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="wnd-hero-title" className="nd-display">
              {t.hero.title} <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="wnd-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-wnd-hero-call" className="nd-btn nd-btn-ghost">
                {t.hero.callCta} <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-wnd-hero-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <Arrow />
              </Link>
            </div>
          </div>

          {/* Three-pillar summary band */}
          <div className="nd-bento nd-bento-3 mt-14 md:mt-20">
            {PILLARS.map((p) => (
              <a
                key={p.id}
                href={p.href}
                data-testid={`card-wnd-pillar-${p.id}`}
                className="nd-card group flex flex-col transition-colors hover:bg-[color:var(--nd-line)]"
              >
                <span className={TILE_TITLE}>{t.pillars[p.id].title}</span>
                <span className="nd-body mt-2 block">{t.pillars[p.id].desc}</span>
                <span className="mt-auto block pt-6 text-[14px] font-medium text-[color:var(--nd-ink-70)] transition-colors group-hover:text-[color:var(--nd-ink)]">
                  {t.readMore} <Arrow />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — The problem we set out to solve ── */}
      <section data-testid="section-wnd-problem" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.problem.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-problem-title" className="nd-title">
              {t.problem.title} <span className="nd-soft">{t.problem.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.problem.lead}</p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-wnd-problem-traditional" className="nd-card">
              <h3 className={TILE_TITLE}>{t.problem.traditionalTitle}</h3>
              <p className="nd-body mt-2">{t.problem.traditionalBody}</p>
            </div>
            <div data-testid="card-wnd-problem-passive" className="nd-card">
              <h3 className={TILE_TITLE}>{t.problem.passiveTitle}</h3>
              <p className="nd-body mt-2">{t.problem.passiveBody}</p>
            </div>
          </div>

          {/* Comparison block */}
          <div className="nd-card-white mt-[6px] overflow-hidden p-0">
            <div className="grid grid-cols-2">
              <div className={MICRO_LABEL + " flex items-center gap-2 px-5 py-4 md:px-8"}>
                <X className="size-3.5 shrink-0" aria-hidden="true" />
                {t.problem.traditionalColumn}
              </div>
              <div className={MICRO_LABEL + " flex items-center gap-2 border-l border-[color:var(--nd-line)] px-5 py-4 md:px-8"}>
                <Check className="size-3.5 shrink-0 text-[color:var(--nd-ink)]" aria-hidden="true" />
                {t.problem.newDawnColumn}
              </div>
            </div>
            {t.problem.comparison.map((row, i) => (
              <div
                key={i}
                data-testid={`wnd-comparison-row-${i}`}
                className="grid grid-cols-2 border-t border-[color:var(--nd-line)] text-[14px] leading-[1.5] md:text-[15px]"
              >
                <div className="px-5 py-4 text-[color:var(--nd-ink-70)] md:px-8">{row.traditional}</div>
                <div className="border-l border-[color:var(--nd-line)] px-5 py-4 font-medium text-[color:var(--nd-ink)] md:px-8">
                  {row.newDawn}
                </div>
              </div>
            ))}
          </div>

          <p className="nd-body mx-auto mt-10 max-w-3xl text-center">{t.problem.closing}</p>
        </div>
      </section>

      {/* ── SECTION 2 — Engineered for E-2 compliance ── */}
      <section id="e2-compliance" data-testid="section-wnd-compliance" className="nd-section scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.compliance.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-compliance-title" className="nd-title">
              {t.compliance.title} <span className="nd-soft">{t.compliance.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.compliance.lead}</p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-2">
            {E2_PRINCIPLES.map((id) => {
              const p = t.compliance.principles[id];
              const panel =
                id === "own-direct"
                  ? { title: t.compliance.ownerPanelTitle, rows: t.compliance.ownerRows }
                  : id === "renewal-ready"
                    ? { title: t.compliance.trailPanelTitle, rows: t.compliance.trailRows }
                    : null;
              return (
                <div
                  key={id}
                  data-testid={`card-wnd-e2-${id}`}
                  className={
                    "nd-card " + (panel ? "grid items-center gap-8 md:col-span-2 md:grid-cols-2 md:gap-12" : "")
                  }
                >
                  <div>
                    <h3 className={TILE_TITLE}>{p.title}</h3>
                    <p className="nd-body mt-2">{p.desc}</p>
                  </div>
                  {panel && <MockPanel title={panel.title} rows={panel.rows} />}
                </div>
              );
            })}
          </div>

          {/* "Short version" pull-quote */}
          <div data-testid="wnd-compliance-pullquote" className="nd-card-white mt-[6px]">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">{t.compliance.shortVersionLabel}</span>
              {t.compliance.shortVersionBody}
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Remote oversight (id kept: other pages link to #live-anywhere) ── */}
      <section id="live-anywhere" data-testid="section-wnd-anywhere" className="nd-section-alt scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.anywhere.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-anywhere-title" className="nd-title">
              {t.anywhere.title} <span className="nd-soft">{t.anywhere.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.anywhere.lead}</p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-2">
            {ANYWHERE.map((id) => {
              const a = t.anywhere.items[id];
              const isOversight = id === "oversight";
              return (
                <div
                  key={id}
                  data-testid={`card-wnd-anywhere-${id}`}
                  className={
                    "nd-card " + (isOversight ? "grid items-center gap-8 md:col-span-2 md:grid-cols-2 md:gap-12" : "")
                  }
                >
                  <div>
                    <h3 className={TILE_TITLE}>{a.title}</h3>
                    <p className="nd-body mt-2">{a.desc}</p>
                  </div>
                  {isOversight && <MockPanel title={t.anywhere.dashboardTitle} rows={t.anywhere.dashboardRows} />}
                </div>
              );
            })}
          </div>

          <p className="nd-body mx-auto mt-10 max-w-3xl text-center">
            {t.anywhere.difference.before}
            <span className="font-medium text-[color:var(--nd-ink)]">{t.anywhere.difference.a}</span>
            {t.anywhere.difference.middle}
            <span className="font-medium text-[color:var(--nd-ink)]">{t.anywhere.difference.b}</span>
            {t.anywhere.difference.after}
          </p>
        </div>
      </section>

      {/* ── SECTION 4 — Human-run operations, AI-powered growth ── */}
      <section id="human-ai" data-testid="section-wnd-human-ai" className="nd-section scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.humanAi.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-human-ai-title" className="nd-title">
              {t.humanAi.title} <span className="nd-soft">{t.humanAi.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.humanAi.lead}</p>
          </div>

          {/* Two-column "Humans do / AI does" */}
          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-wnd-humans-do" className="nd-card">
              <h3 className="nd-subtitle">{t.humanAi.humansTitle}</h3>
              <p className={MICRO_LABEL + " mt-3"}>{t.humanAi.humansLabel}</p>
              <ul className="nd-check-list mt-5">
                {t.humanAi.humansItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div data-testid="card-wnd-ai-does" className="nd-card">
              <h3 className="nd-subtitle">{t.humanAi.aiTitle}</h3>
              <p className={MICRO_LABEL + " mt-3"}>{t.humanAi.aiLabel}</p>
              <ul className="nd-check-list mt-5">
                {t.humanAi.aiItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-card-white mt-[6px]">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">{t.humanAi.whyLabel}</span>
              {t.humanAi.whyBody}
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 5 — Backed by an experienced, in-house team ── */}
      <section data-testid="section-wnd-team" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.team.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-team-title" className="nd-title">
              {t.team.title} <span className="nd-soft">{t.team.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.team.lead}</p>
            {/* TODO(client): name key team members / credentials here if you want to
                surface them, consistent with the team/leadership page. (Placeholder #1) */}
            <div className="nd-actions justify-center">
              <Link href="/team" data-testid="button-wnd-team" className="nd-btn nd-btn-ghost">
                {t.team.cta} <Arrow />
              </Link>
            </div>
          </div>

          <div className="nd-bento mt-12 sm:grid-cols-2 lg:grid-cols-3">
            {DISCIPLINE_ICONS.map((Icon, i) => (
              <div
                key={i}
                data-testid={`card-wnd-discipline-${i}`}
                className="nd-card flex items-center gap-3 px-6 py-5"
              >
                <Icon className="size-4 shrink-0 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
                <span className="text-[15px] font-medium text-[color:var(--nd-ink)]">{t.team.disciplines[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 6 — Backed by the Group of Companies ── */}
      <section data-testid="section-wnd-path" className="nd-section">
        <div className="nd-container">
          <div
            data-testid="card-wnd-backing"
            className="nd-card grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12"
          >
            <div>
              <div className="nd-eyebrow">{t.backing.eyebrow}</div>
              <h2 className="nd-title mt-4">
                {t.backing.title} <span className="nd-soft">{t.backing.titleSoft}</span>
              </h2>
            </div>
            <p className="nd-body md:pt-1">{t.backing.body}</p>
          </div>
        </div>
      </section>

      {/* ── SECTION 7 — FAQ ── */}
      <section data-testid="section-wnd-faq" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>{t.faq.eyebrow}</SectionEyebrow>
            <h2 data-testid="wnd-faq-title" className="nd-title">
              {t.faq.title} <span className="nd-soft">{t.faq.titleSoft}</span>
            </h2>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full border-t border-[color:var(--nd-line)]">
              {t.faq.items.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`wnd-faq-item-${i}`}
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

      {/* ── SECTION 8 — CTA / contact ── */}
      <section data-testid="section-wnd-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 data-testid="wnd-cta-title" className="nd-title">
              {t.cta.title} <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-3 justify-center">
              <a data-testid="button-wnd-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
              <BrochureDownload kind="investor" variant="outline" testId="button-wnd-cta-brochure" />
              <Link href="/request-fdd" data-testid="button-wnd-cta-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <Arrow />
              </Link>
            </div>

            <div className="mt-6 flex w-full flex-col items-center gap-x-6 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:justify-center">
              <a
                data-testid="link-wnd-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={CONTACT_LINK}
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a data-testid="link-wnd-phone" href={`tel:${COMPANY.phoneTel}`} className={CONTACT_LINK}>
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-wnd-email"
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
      <section data-testid="section-wnd-disclaimer" className="border-t border-[color:var(--nd-line)]">
        <div className="nd-container py-10">
          <div className="max-w-4xl">
            <div className={MICRO_LABEL}>{t.disclaimer.label}</div>
            <p className="nd-fine mt-2">{t.disclaimer.body}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
