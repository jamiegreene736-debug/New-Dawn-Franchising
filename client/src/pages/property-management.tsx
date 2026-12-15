import { RENTAL_PRICE } from "@shared/franchise-pricing";
import { useEffect } from "react";
import {
  BadgeCheck,
  Briefcase,
  Building2,
  ClipboardList,
  FileText,
  Gauge,
  Home,
  KeyRound,
  LineChart,
  MapPin,
  Phone,
  Repeat,
  Settings,
  ShieldCheck,
  Users,
  Wrench,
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
import { propertyManagementCopy, type PropertyManagementCopy } from "@/i18n/pages/property-management";
import propertyManagementMeta from "@/i18n/pages/property-management/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const SITE_URL = "https://www.newdawnfranchising.com";

// Same in every language (USD as written).
const INVESTMENT_FROM = "$" + RENTAL_PRICE.toLocaleString("en-US");

// Icons and ids for the tile grids. Their text lives in the copy, keyed by the same id.

// ─── Section 1 — The business at a glance ─────────────────────────────────────
const GLANCE = [
  { icon: Repeat, id: "recurring" },
  { icon: ClipboardList, id: "systems" },
  { icon: ShieldCheck, id: "stability" },
] as const satisfies ReadonlyArray<{ icon: LucideIcon; id: keyof PropertyManagementCopy["glance"]["tiles"] }>;

// ─── Section 2 — The fees attached to the management agreement ────────────────
// TODO(client): confirm the exact fee basis (e.g. % of collected monthly rent),
// the leasing/placement fee, and any ancillary fees against the FDD before
// publish. Page copy and the FDD must not contradict — keep generic until
// verified. (See brief Section 2 / placeholders #1 & #2.)
const FEES = [
  { icon: Repeat, id: "management-fee" },
  { icon: KeyRound, id: "leasing-fee" },
  { icon: Repeat, id: "renewal-fee" },
  { icon: Wrench, id: "ancillary-fee" },
] as const satisfies ReadonlyArray<{ icon: LucideIcon; id: keyof PropertyManagementCopy["contracts"]["fees"] }>;

// ─── Section 3 — You direct it, we implement it ─────────────────────────────────────
const OPERATIONS = [
  { icon: Users, id: "teams" },
  { icon: Settings, id: "technology" },
  { icon: Gauge, id: "dashboards" },
  { icon: FileText, id: "reporting" },
  { icon: Briefcase, id: "back-office" },
] as const satisfies ReadonlyArray<{ icon: LucideIcon; id: keyof PropertyManagementCopy["operations"]["tiles"] }>;

// ─── Section 4 — Roles a property management operation creates ────────────────
// TODO(client): confirm specific roles, headcount targets, and any field-
// inspector role against the FDD / business plan before publish. Do NOT publish
// invented job numbers — USCIS and the consular officer compare them to the
// actual plan. (See brief Section 4 / placeholder #3.)
const JOBS = [
  { icon: Building2, id: "portfolio-managers" },
  { icon: KeyRound, id: "leasing-agents" },
  { icon: Wrench, id: "maintenance" },
  { icon: Briefcase, id: "admin" },
] as const satisfies ReadonlyArray<{ icon: LucideIcon; id: keyof PropertyManagementCopy["jobs"]["tiles"] }>;

// ─── Section 5 — Why property management works for E-2 investors ──────────────
const WHY = [
  { icon: BadgeCheck, id: "own-direct" },
  { icon: Repeat, id: "recurring" },
  { icon: Home, id: "stability" },
  { icon: Users, id: "jobs" },
  { icon: LineChart, id: "auditable" },
  { icon: Settings, id: "direct" },
  { icon: Gauge, id: "technology" },
  { icon: ShieldCheck, id: "control" },
  { icon: Briefcase, id: "capital" },
] as const satisfies ReadonlyArray<{ icon: LucideIcon; id: keyof PropertyManagementCopy["why"]["tiles"] }>;

// ─── Section 8 — Investor fit ─────────────────────────────────────────────────
// TODO(client): add any additional investor-fit criteria you want surfaced.
// (See brief Section 8 / placeholder #4.)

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
function MockPanel({ title, rows }: { title: string; rows: ReadonlyArray<{ label: string; chip: string }> }) {
  const t = useCopy(propertyManagementCopy);
  return (
    <div className="nd-panel w-full" aria-hidden="true">
      <div className="flex items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
        <span>{title}</span>
        <span>{t.illustrative}</span>
      </div>
      <ul className="mt-2 divide-y divide-[color:var(--nd-line)]">
        {rows.map(({ label, chip }) => (
          <li key={label} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5">
            <span className="min-w-0">{label}</span>
            <span className="nd-chip">{chip}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Title, description and social tags come from usePageMeta. This adds the canonical
// link (this locale's URL) and the FAQPage structured data in the page's language,
// restoring both on unmount.
function usePropertyManagementSeo(faqs: PropertyManagementCopy["faq"]["items"]) {
  usePageMeta(propertyManagementMeta);
  const canonicalHref = `${SITE_URL}${useLocalizePath()("/property-management")}`;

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

export default function PropertyManagementPage() {
  const t = useCopy(propertyManagementCopy);
  usePropertyManagementSeo(t.faq.items);

  return (
    <div data-testid="page-property-management" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-pm-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="pm-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              {t.hero.title}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="pm-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                {t.hero.seeHow} <span aria-hidden="true">→</span>
              </a>
              <Link href="/request-fdd" data-testid="button-pm-hero-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              {t.hero.talkFirst}{" "}
              <Link href="/contact" data-testid="button-pm-hero-call" className={INLINE_LINK}>
                {t.hero.scheduleCall}
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — The business at a glance ── */}
      <section data-testid="section-pm-glance" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.glance.eyebrow}
            titleTestId="pm-glance-title"
            title={t.glance.title}
            soft={t.glance.titleSoft}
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
                testId={`card-pm-glance-${g.id}`}
                icon={g.icon}
                title={t.glance.tiles[g.id].title}
                desc={t.glance.tiles[g.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts: where the revenue comes from ── */}
      <section data-testid="section-pm-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.contracts.eyebrow}
            titleTestId="pm-contracts-title"
            title={t.contracts.title}
            soft={t.contracts.titleSoft}
          >
            {t.contracts.lead}
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {FEES.map((f) => (
              <Tile
                key={f.id}
                testId={`card-pm-fee-${f.id}`}
                icon={f.icon}
                title={t.contracts.fees[f.id].title}
                desc={t.contracts.fees[f.id].desc}
              />
            ))}

            {/* The growth metric: doors under management */}
            <div
              data-testid="card-pm-doors"
              className="nd-card grid items-center gap-8 md:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12"
            >
              <div>
                <SectionEyebrow>{t.contracts.doors.eyebrow}</SectionEyebrow>
                <h3 className="nd-subtitle mt-5">{t.contracts.doors.title}</h3>
                <p className="nd-body mt-3">{t.contracts.doors.body}</p>
              </div>
              <MockPanel title={t.contracts.doors.panelTitle} rows={t.contracts.doors.panelRows} />
            </div>
          </div>

          {/* Why this matters for E-2 */}
          <Note testId="pm-contracts-e2-note" label={t.whyE2Label}>
            {t.contracts.e2Note}
          </Note>
        </div>
      </section>

      {/* ── SECTION 3 — You direct it, we implement it ── */}
      <section data-testid="section-pm-operations" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.operations.eyebrow}
            titleTestId="pm-operations-title"
            title={t.operations.title}
            soft={t.operations.titleSoft}
          >
            {t.operations.lead}
          </SectionIntro>

          {/* Split tile: owner's role / New Dawn's role */}
          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>{t.operations.ownerEyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.operations.ownerTitle}</h3>
              <ul className="nd-check-list mt-5">
                {t.operations.youDirect.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>{t.operations.newDawnEyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.operations.newDawnTitle}</h3>
              <ul className="nd-check-list mt-5">
                {t.operations.weHandle.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-bento nd-bento-3 mt-[6px]">
            {OPERATIONS.map((o) => (
              <Tile
                key={o.id}
                testId={`card-pm-operation-${o.id}`}
                icon={o.icon}
                title={t.operations.tiles[o.id].title}
                desc={t.operations.tiles[o.id].desc}
              />
            ))}

            {/* ★ Real estate licensing — vertical-specific compliance note. */}
            {/* TODO(client): confirm exactly how the franchise handles state real-estate
                broker licensing for residential property management (e.g. operated under
                NDF's in-house licensing, a designated broker per market, or franchisee-
                held licensing) and finalize this copy so it is accurate and compliant.
                (See brief placeholder #6 — this is specific to Property Management.) */}
            <div data-testid="pm-licensing-note" className="nd-card p-6 md:p-7">
              <BadgeCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
              <h3 className={`mt-5 ${TILE_TITLE}`}>{t.operations.licensingTitle}</h3>
              <p className="nd-body mt-2">{t.operations.licensingBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4 — How it creates jobs ── */}
      <section data-testid="section-pm-jobs" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <SectionIntro
              align="left"
              eyebrow={t.jobs.eyebrow}
              titleTestId="pm-jobs-title"
              title={t.jobs.title}
              soft={t.jobs.titleSoft}
            >
              {t.jobs.lead}
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile
                  key={j.id}
                  testId={`card-pm-job-${j.id}`}
                  icon={j.icon}
                  title={t.jobs.tiles[j.id].title}
                  desc={t.jobs.tiles[j.id].desc}
                />
              ))}
            </div>
          </div>

          <Note testId="pm-jobs-e2-note" label={t.whyE2Label}>
            {t.jobs.e2Note}
          </Note>
        </div>
      </section>

      {/* ── SECTION 5 — Why property management works for E-2 investors ── */}
      <section data-testid="section-pm-why" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.why.eyebrow}
            titleTestId="pm-why-title"
            title={t.why.title}
            soft={t.why.titleSoft}
          >
            {t.why.leadBefore}
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              {t.why.leadLink}
            </Link>
            {t.why.leadAfter}
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {WHY.map((w) => (
              <Tile
                key={w.id}
                testId={`card-pm-why-${w.id}`}
                icon={w.icon}
                title={t.why.tiles[w.id].title}
                desc={t.why.tiles[w.id].desc}
              />
            ))}
          </div>

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="pm-why-compliance-note">{t.why.complianceNote}</Note>
        </div>
      </section>

      {/* ── SECTION 6 — How it works ── */}
      <section id="how-it-works" data-testid="section-pm-how" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.how.eyebrow}
            titleTestId="pm-how-title"
            title={t.how.title}
            soft={t.how.titleSoft}
          />

          <ol className="nd-steps mt-14">
            {t.how.steps.map((s, i) => (
              <li
                key={s.tag}
                data-testid={`card-pm-step-${i + 1}`}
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
                  <MockPanel title={s.panelTitle} rows={s.panelRows} />
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── SECTION 7 — Investment ── */}
      <section data-testid="section-pm-investment" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.investment.eyebrow}
            titleTestId="pm-investment-title"
            title={t.investment.title}
            soft={t.investment.titleSoft}
          />

          <div className="nd-card-white mx-auto mt-14 max-w-[880px] py-2">
            <dl className="divide-y divide-[color:var(--nd-line)]">
              <div
                data-testid="card-pm-investment-amount"
                className="grid items-baseline gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>{t.investment.amountLabel}</dt>
                <dd className="nd-stat-value">{INVESTMENT_FROM}</dd>
              </div>
              <div
                data-testid="card-pm-investment-includes"
                className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>{t.investment.coversLabel}</dt>
                <dd className="nd-body">{t.investment.coversBody}</dd>
              </div>
              <div className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8">
                <dt className={ROW_LABEL}>{t.investment.e2Label}</dt>
                <dd className="nd-body">{t.investment.e2Body}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Is property management the right vertical for you? ── */}
      <section data-testid="section-pm-fit" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.fit.eyebrow}
            titleTestId="pm-fit-title"
            title={t.fit.title}
            soft={t.fit.titleSoft}
          />

          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>{t.fit.likelyEyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.fit.likelyTitle}</h3>
              <ul className="nd-check-list mt-5">
                {t.fit.items.map((item, i) => (
                  <li key={i} data-testid={`pm-fit-item-${i}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>{t.fit.otherEyebrow}</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">{t.fit.otherTitle}</h3>
              <p className="nd-body mt-5">{t.fit.otherBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-pm-faq" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.faq.eyebrow}
            titleTestId="pm-faq-title"
            title={t.faq.title}
            soft={t.faq.titleSoft}
          />

          <div className="mx-auto mt-12 max-w-[760px] border-t border-[color:var(--nd-line)]">
            <Accordion type="single" collapsible className="w-full">
              {t.faq.items.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`pm-faq-item-${i}`}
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
      <section data-testid="section-pm-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>{t.cta.eyebrow}</SectionEyebrow>
            <h2 data-testid="pm-cta-title" className="nd-title max-w-[820px]">
              {t.cta.title}
              <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/request-fdd" data-testid="button-pm-cta-fdd" className="nd-btn nd-btn-primary">
                {t.requestFdd} <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-pm-cta-brochure"
              />
              <a data-testid="button-pm-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
            </div>

            <div className="mt-6 flex w-full max-w-[760px] flex-col items-center justify-center gap-x-8 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:flex-wrap">
              <a
                data-testid="link-pm-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-pm-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-pm-email"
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
      <section data-testid="section-pm-disclaimer" className="pb-14">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">{t.disclaimer.heading}</div>
          <p className="nd-fine mt-2 max-w-[92ch]">{t.disclaimer.body}</p>
        </div>
      </section>
    </div>
  );
}
