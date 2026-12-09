import { useEffect } from "react";
import {
  BadgeCheck,
  Briefcase,
  ClipboardList,
  FileText,
  Gauge,
  Handshake,
  LineChart,
  MapPin,
  Phone,
  Repeat,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  UserCheck,
  type LucideIcon,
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
import { insuranceCopy, type InsuranceCopy } from "@/i18n/pages/insurance";
import insuranceMeta from "@/i18n/pages/insurance/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// Title, description and social tags come from usePageMeta(insuranceMeta). The canonical link and the
// FAQPage JSON-LD are set by useInsuranceStructuredData below, for the active locale's URL and copy.
const SITE_URL = "https://www.newdawnfranchising.com";
const PAGE_PATH = "/insurance";

// All visible text lives in client/src/i18n/pages/insurance/. These lists hold only the non-text data (icons,
// stable ids used for data-testids), and each id keys its tile copy.

// ─── Section 1 — The business at a glance ─────────────────────────────────────
const GLANCE: Array<{ icon: LucideIcon; id: keyof InsuranceCopy["glance"]["tiles"] }> = [
  { icon: Repeat, id: "recurring" },
  { icon: ClipboardList, id: "systems" },
  { icon: ShieldCheck, id: "retention" },
];

// ─── Section 2 — The contracts: where the revenue comes from ──────────────────
// TODO(client): confirm lines of business, agency structure (independent multi-
// carrier vs. captive/branded), whether carriers are named, and the exact
// commission components (new-business %, renewal, contingent/bonus) against the
// FDD before publish. Page copy and the FDD must not contradict — keep generic
// until verified. (See brief Section 2 / placeholders #1–#3.)
const COMMISSIONS: Array<{ icon: LucideIcon; id: keyof InsuranceCopy["contracts"]["commissions"] }> = [
  { icon: FileText, id: "new-business" },
  { icon: Repeat, id: "renewal" },
  { icon: TrendingUp, id: "contingent" },
];

// ─── Section 3 — You direct it, we implement it ─────────────────────────────────────
const OPERATIONS: Array<{ icon: LucideIcon; id: keyof InsuranceCopy["operations"]["tiles"] }> = [
  { icon: UserCheck, id: "teams" },
  { icon: Settings, id: "technology" },
  { icon: Gauge, id: "dashboards" },
  { icon: Briefcase, id: "back-office" },
];

// ─── Section 4 — Roles an insurance agency creates ────────────────────────────
// TODO(client): confirm specific roles, headcount targets, and licensing makeup
// against the FDD / business plan before publish. Do NOT publish invented job
// numbers — USCIS and the consular officer compare them to the actual plan.
// (See brief Section 4 / placeholder #4.)
const JOBS: Array<{ icon: LucideIcon; id: keyof InsuranceCopy["jobs"]["tiles"] }> = [
  { icon: UserCheck, id: "producers" },
  { icon: Handshake, id: "account-managers" },
  { icon: Users, id: "service" },
  { icon: Briefcase, id: "admin" },
];

// ─── Section 5 — Why insurance works for E-2 investors ────────────────────────
const WHY: Array<{ icon: LucideIcon; id: keyof InsuranceCopy["why"]["tiles"] }> = [
  { icon: BadgeCheck, id: "own-direct" },
  { icon: Repeat, id: "recurring" },
  { icon: ShieldCheck, id: "retention" },
  { icon: Users, id: "jobs" },
  { icon: LineChart, id: "auditable" },
  { icon: Settings, id: "direct" },
  { icon: Gauge, id: "technology" },
  { icon: ShieldCheck, id: "control" },
  { icon: Briefcase, id: "capital" },
];

// Section 6 (how it works), the stat strip, the you-direct / we-handle split and the
// book-of-business panel are text only: see how, glance.stats, operations and contracts.book in the copy.

// ─── Section 8 — Investor fit ─────────────────────────────────────────────────
// TODO(client): add any additional investor-fit criteria you want surfaced (fit.likely.items in the copy).
// (See brief Section 8 / placeholder #5.)

// ─── Section 9 — FAQ ──────────────────────────────────────────────────────────
// TODO(client): finalize the "what does it sell" and producer-licensing answers
// (faq.items in the copy) once lines of business and the licensing structure are
// confirmed. (See brief placeholders #1 & #6.)

// ─── Presentation helpers (shared look for the three vertical pages) ─────────
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const ROW_LABEL = "text-[15px] font-medium leading-snug text-[color:var(--nd-ink)]";
const INLINE_LINK =
  "underline decoration-[color:var(--nd-line)] underline-offset-4 transition-colors hover:text-[color:var(--nd-ink)] hover:decoration-[color:var(--nd-ink)]";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <span className="nd-eyebrow">{children}</span>;
}

// Centered (or left-aligned) section intro: eyebrow pill, two-tone serif title, lead.
function SectionIntro({
  eyebrow,
  title,
  soft,
  titleTestId,
  align = "center",
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  soft?: React.ReactNode;
  titleTestId: string;
  align?: "center" | "left";
  children?: React.ReactNode;
}) {
  return (
    <div className={align === "center" ? "nd-center" : "flex flex-col items-start gap-4"}>
      <SectionEyebrow>{eyebrow}</SectionEyebrow>
      <h2 data-testid={titleTestId} className="nd-title">
        {title}
        {soft ? <span className="nd-soft">{soft}</span> : null}
      </h2>
      {children ? <p className="nd-lead">{children}</p> : null}
    </div>
  );
}

// Flat tile: small ink line icon, sans title, one short paragraph.
function Tile({
  testId,
  icon: Icon,
  title,
  desc,
  className = "",
}: {
  testId: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  className?: string;
}) {
  return (
    <div data-testid={testId} className={`nd-card p-6 md:p-7 ${className}`}>
      <Icon className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
      <h3 className={`mt-5 ${TILE_TITLE}`}>{title}</h3>
      <p className="nd-body mt-2">{desc}</p>
    </div>
  );
}

// Quiet qualifier under a hairline ("Why this matters for E-2", compliance notes).
function Note({
  testId,
  label,
  children,
}: {
  testId?: string;
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <div data-testid={testId} className="mx-auto mt-10 max-w-[760px] border-t border-[color:var(--nd-line)] pt-6">
      <p className="nd-body">
        {label ? <span className="font-medium text-[color:var(--nd-ink)]">{label} </span> : null}
        {children}
      </p>
    </div>
  );
}

// Small white "product UI" panel. Purely illustrative: generic rows + status chips.
function MockPanel({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  const t = useCopy(insuranceCopy);
  return (
    <div className="nd-panel w-full" aria-hidden="true">
      <div className="flex items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
        <span>{title}</span>
        <span>{t.illustrative}</span>
      </div>
      <ul className="mt-2 divide-y divide-[color:var(--nd-line)]">
        {rows.map(([label, chip]) => (
          <li key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
            <span className="min-w-0">{label}</span>
            <span className="nd-chip">{chip}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Canonical link (the active locale's URL, matching what the server injects) and FAQPage structured data
// (JSON-LD) in the active locale. Restores or removes both on unmount.
function useInsuranceStructuredData(faqs: InsuranceCopy["faq"]["items"]) {
  const canonicalUrl = `${SITE_URL}${useLocalizePath()(PAGE_PATH)}`;
  useEffect(() => {
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const createdCanonical = !canonical;
    const prevCanonical = canonical?.getAttribute("href") ?? null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", canonicalUrl);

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
  }, [canonicalUrl, faqs]);
}

export default function InsurancePage() {
  const t = useCopy(insuranceCopy);
  usePageMeta(insuranceMeta);
  useInsuranceStructuredData(t.faq.items);

  return (
    <div data-testid="page-insurance" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-insurance-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="insurance-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              {t.hero.title}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="insurance-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                {t.hero.seeHow} <span aria-hidden="true">→</span>
              </a>
              <Link href="/request-fdd" data-testid="button-insurance-hero-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              {t.hero.talkFirst.before}
              <Link href="/contact" data-testid="button-insurance-hero-call" className={INLINE_LINK}>
                {t.hero.talkFirst.link}
              </Link>
              {t.hero.talkFirst.after}
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — The business at a glance ── */}
      <section data-testid="section-insurance-glance" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.glance.eyebrow}
            titleTestId="insurance-glance-title"
            title={t.glance.title}
            soft={t.glance.soft}
          >
            {t.glance.lead}
          </SectionIntro>

          <div className="nd-stats mt-14">
            {t.glance.stats.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-3 mt-14">
            {GLANCE.map((g) => (
              <Tile
                key={g.id}
                testId={`card-insurance-glance-${g.id}`}
                icon={g.icon}
                title={t.glance.tiles[g.id].title}
                desc={t.glance.tiles[g.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts: where the revenue comes from ── */}
      <section data-testid="section-insurance-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.contracts.eyebrow}
            titleTestId="insurance-contracts-title"
            title={t.contracts.title}
            soft={t.contracts.soft}
          >
            {t.contracts.lead}
          </SectionIntro>

          {/* Upstream / downstream */}
          <div className="nd-bento nd-bento-2 mt-14">
            <div data-testid="card-insurance-upstream" className="nd-card">
              <span className="nd-step-tag">
                <span>01</span>
                {t.contracts.upstream.tag}
              </span>
              <h3 className="nd-subtitle mt-5">{t.contracts.upstream.title}</h3>
              <p className="nd-body mt-3">{t.contracts.upstream.body}</p>
            </div>

            <div data-testid="card-insurance-downstream" className="nd-card">
              <span className="nd-step-tag">
                <span>02</span>
                {t.contracts.downstream.tag}
              </span>
              <h3 className="nd-subtitle mt-5">{t.contracts.downstream.title}</h3>
              <p className="nd-body mt-3">{t.contracts.downstream.body}</p>
            </div>
          </div>

          {/* Commission components */}
          <div className="nd-bento nd-bento-3 mt-[6px]">
            {COMMISSIONS.map((c) => (
              <Tile
                key={c.id}
                testId={`card-insurance-commission-${c.id}`}
                icon={c.icon}
                title={t.contracts.commissions[c.id].title}
                desc={t.contracts.commissions[c.id].desc}
              />
            ))}
          </div>

          {/* The growth metric: the book of business */}
          <div
            data-testid="card-insurance-book"
            className="nd-card mt-[6px] grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12"
          >
            <div>
              <SectionEyebrow>{t.contracts.book.eyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.contracts.book.title}</h3>
              <p className="nd-body mt-3">{t.contracts.book.body}</p>
            </div>
            <MockPanel title={t.contracts.book.panelTitle} rows={t.contracts.book.panelRows} />
          </div>

          {/* Why this matters for E-2 */}
          <Note testId="insurance-contracts-e2-note" label={t.whyE2Label}>
            {t.contracts.e2Note}
          </Note>
        </div>
      </section>

      {/* ── SECTION 3 — You direct it, we implement it ── */}
      <section data-testid="section-insurance-operations" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.operations.eyebrow}
            titleTestId="insurance-operations-title"
            title={t.operations.title}
            soft={t.operations.soft}
          >
            {t.operations.lead}
          </SectionIntro>

          {/* Split tile: owner's role / New Dawn's role */}
          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>{t.operations.owner.eyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.operations.owner.title}</h3>
              <ul className="nd-check-list mt-5">
                {t.operations.owner.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>{t.operations.newDawn.eyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.operations.newDawn.title}</h3>
              <ul className="nd-check-list mt-5">
                {t.operations.newDawn.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-bento nd-bento-2 mt-[6px]">
            {OPERATIONS.map((o) => (
              <Tile
                key={o.id}
                testId={`card-insurance-operation-${o.id}`}
                icon={o.icon}
                title={t.operations.tiles[o.id].title}
                desc={t.operations.tiles[o.id].desc}
              />
            ))}

            {/* ★ Producer licensing — vertical-specific compliance note. */}
            {/* TODO(client): confirm exactly how the franchise handles state insurance
                producer / agency licensing (e.g. licensed producers on staff, operated
                under NDF's agency license, and/or the path for the owner to obtain
                licensing) and finalize this copy (operations.licensing) so it is accurate
                and compliant. (See brief placeholder #6 — this is the insurance parallel
                to the real-estate broker requirement on the Property Management page.) */}
            <div data-testid="insurance-licensing-note" className="nd-card p-6 md:col-span-2 md:p-7">
              <BadgeCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
              <h3 className={`mt-5 ${TILE_TITLE}`}>{t.operations.licensing.title}</h3>
              <p className="nd-body mt-2 max-w-[80ch]">{t.operations.licensing.body}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4 — How it creates jobs ── */}
      <section data-testid="section-insurance-jobs" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <SectionIntro
              align="left"
              eyebrow={t.jobs.eyebrow}
              titleTestId="insurance-jobs-title"
              title={t.jobs.title}
              soft={t.jobs.soft}
            >
              {t.jobs.lead}
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile
                  key={j.id}
                  testId={`card-insurance-job-${j.id}`}
                  icon={j.icon}
                  title={t.jobs.tiles[j.id].title}
                  desc={t.jobs.tiles[j.id].desc}
                />
              ))}
            </div>
          </div>

          <Note testId="insurance-jobs-e2-note" label={t.whyE2Label}>
            {t.jobs.e2Note}
          </Note>
        </div>
      </section>

      {/* ── SECTION 5 — Why insurance works for E-2 investors ── */}
      <section data-testid="section-insurance-why" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.why.eyebrow}
            titleTestId="insurance-why-title"
            title={t.why.title}
            soft={t.why.soft}
          >
            {t.why.lead.before}
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              {t.why.lead.link}
            </Link>
            {t.why.lead.after}
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {WHY.map((w) => (
              <Tile
                key={w.id}
                testId={`card-insurance-why-${w.id}`}
                icon={w.icon}
                title={t.why.tiles[w.id].title}
                desc={t.why.tiles[w.id].desc}
              />
            ))}
          </div>

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="insurance-why-compliance-note">{t.why.compliance}</Note>
        </div>
      </section>

      {/* ── SECTION 6 — How it works ── */}
      <section id="how-it-works" data-testid="section-insurance-how" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.how.eyebrow}
            titleTestId="insurance-how-title"
            title={t.how.title}
            soft={t.how.soft}
          />

          <ol className="nd-steps mt-14">
            {t.how.steps.map((s, i) => (
              <li
                key={i}
                data-testid={`card-insurance-step-${i + 1}`}
                className="nd-step bg-[color:var(--nd-tile)]"
              >
                <span className="nd-step-tag">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {s.tag}
                </span>
                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-10">
                  <div>
                    <h3 className={TILE_TITLE}>{s.title}</h3>
                    <p className="nd-body mt-2">{s.desc}</p>
                  </div>
                  <MockPanel title={s.panel.title} rows={s.panel.rows} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── SECTION 7 — Investment ── */}
      <section data-testid="section-insurance-investment" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.investment.eyebrow}
            titleTestId="insurance-investment-title"
            title={t.investment.title}
            soft={t.investment.soft}
          />

          <div className="nd-card-white mx-auto mt-14 max-w-[880px] py-2">
            <dl className="divide-y divide-[color:var(--nd-line)]">
              <div
                data-testid="card-insurance-investment-amount"
                className="grid items-baseline gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>{t.investment.amountLabel}</dt>
                <dd className="nd-stat-value">$225,000</dd>
              </div>
              <div
                data-testid="card-insurance-investment-includes"
                className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>{t.investment.coversLabel}</dt>
                <dd className="nd-body">{t.investment.coversBody}</dd>
              </div>
              <div className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8">
                <dt className={ROW_LABEL}>{t.investment.requirementLabel}</dt>
                <dd className="nd-body">{t.investment.requirementBody}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Is insurance the right vertical for you? ── */}
      <section data-testid="section-insurance-fit" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.fit.eyebrow}
            titleTestId="insurance-fit-title"
            title={t.fit.title}
            soft={t.fit.soft}
          />

          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>{t.fit.likely.eyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.fit.likely.title}</h3>
              <ul className="nd-check-list mt-5">
                {t.fit.likely.items.map((item, i) => (
                  <li key={i} data-testid={`insurance-fit-item-${i}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>{t.fit.notSure.eyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.fit.notSure.title}</h3>
              <p className="nd-body mt-5">{t.fit.notSure.body}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-insurance-faq" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.faq.eyebrow}
            titleTestId="insurance-faq-title"
            title={t.faq.title}
            soft={t.faq.soft}
          />

          <div className="mx-auto mt-12 max-w-[760px] border-t border-[color:var(--nd-line)]">
            <Accordion type="single" collapsible className="w-full">
              {t.faq.items.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`insurance-faq-item-${i}`}
                  className="border-b border-[color:var(--nd-line)]"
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
      <section data-testid="section-insurance-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>{t.cta.eyebrow}</SectionEyebrow>
            <h2 data-testid="insurance-cta-title" className="nd-title max-w-[820px]">
              {t.cta.title}
              <span className="nd-soft">{t.cta.soft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/request-fdd" data-testid="button-insurance-cta-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-insurance-cta-brochure"
              />
              <a
                data-testid="button-insurance-cta-call"
                href={`tel:${COMPANY.phoneTel}`}
                className="nd-btn nd-btn-ghost"
              >
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
            </div>

            <div className="mt-6 flex w-full max-w-[760px] flex-col items-center justify-center gap-x-8 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:flex-wrap">
              <a
                data-testid="link-insurance-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-insurance-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-insurance-email"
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
      <section data-testid="section-insurance-disclaimer" className="pb-14">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">{t.disclaimer.heading}</div>
          <p className="nd-fine mt-2 max-w-[92ch]">{t.disclaimer.body}</p>
        </div>
      </section>
    </div>
  );
}
