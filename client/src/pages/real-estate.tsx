import {
  Award,
  GraduationCap,
  Handshake,
  Megaphone,
  Phone,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { realEstateCopy } from "@/i18n/pages/real-estate";
import realEstateMeta from "@/i18n/pages/real-estate/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// All page text lives in client/src/i18n/pages/real-estate/. The lists below hold only the
// non-text data (ids, icons, step numbers) and fix the order; copy is looked up by id.

const PATHS = [
  { id: "become-agent", highlight: true },
  { id: "refer-leads", highlight: false },
] as const;

const BROKERAGE_BENEFITS = [
  { icon: Award, id: "experience" },
  { icon: Users, id: "agents" },
  { icon: GraduationCap, id: "licensing" },
  { icon: Megaphone, id: "marketing" },
  { icon: TrendingUp, id: "revenue" },
  { icon: Handshake, id: "referral-commission" },
] as const;

const HOW_IT_WORKS = [
  { step: "01", id: "step-choose" },
  { step: "02", id: "step-setup" },
  { step: "03", id: "step-portal" },
  { step: "04", id: "step-earn" },
] as const;

// ─── Presentation helpers ────────────────────────────────────────────────────
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const INLINE_LINK =
  "underline decoration-[color:var(--nd-line)] underline-offset-4 transition-colors hover:text-[color:var(--nd-ink)] hover:decoration-[color:var(--nd-ink)]";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <span className="nd-eyebrow">{children}</span>;
}

// Centered section intro: eyebrow pill, two-tone serif title, one-sentence lead.
function SectionIntro({
  eyebrow,
  title,
  soft,
  titleTestId,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  soft?: React.ReactNode;
  titleTestId: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="nd-center">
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
}: {
  testId: string;
  icon: LucideIcon;
  title: string;
  desc: string;
}) {
  return (
    <div data-testid={testId} className="nd-card p-6 md:p-7">
      <Icon className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
      <h3 className={`mt-5 ${TILE_TITLE}`}>{title}</h3>
      <p className="nd-body mt-2">{desc}</p>
    </div>
  );
}

// Small white "product UI" panel. Purely illustrative: generic rows + status chips.
function MockPanel({
  title,
  illustrative,
  rows,
}: {
  title: string;
  illustrative: string;
  rows: Array<{ label: string; chip: string }>;
}) {
  return (
    <div className="nd-panel w-full" aria-hidden="true">
      <div className="flex items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
        <span>{title}</span>
        <span>{illustrative}</span>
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

export default function RealEstatePage() {
  const t = useCopy(realEstateCopy);
  usePageMeta(realEstateMeta);

  return (
    <div data-testid="page-real-estate" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-re-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="re-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              {t.hero.title}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="re-hero-subtitle" className="nd-lead">
              {t.hero.subtitle.beforeNewDawn}
              <span translate="no">New Dawn</span>
              {t.hero.subtitle.beforeRealty}
              <span translate="no">Star Spangled Banner Realty</span>
              {t.hero.subtitle.beforeGroup}
              <span translate="no">New Dawn Franchising Group of Companies&trade;</span>
              {t.hero.subtitle.afterGroup}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                {t.hero.howItWorks} <span aria-hidden="true">→</span>
              </a>
              <Link href="/contact" data-testid="button-re-contact" className="nd-btn nd-btn-primary">
                {t.hero.contact} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              {t.hero.preferPhone}{" "}
              <a data-testid="button-re-call" href={`tel:${COMPANY.phoneTel}`} className={INLINE_LINK}>
                {t.call(COMPANY.phone)}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── TWO PATHS ── */}
      <section data-testid="section-re-paths" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.paths.eyebrow}
            titleTestId="re-paths-title"
            title={t.paths.title}
            soft={t.paths.titleSoft}
          >
            {t.paths.lead}
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {PATHS.map((path, i) => {
              const copy = t.paths.items[path.id];
              return (
                <div key={path.id} data-testid={`card-path-${path.id}`} className="nd-card flex flex-col items-start">
                  <span className="nd-step-tag">
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {copy.tag}
                  </span>
                  <h3 className="nd-subtitle mt-5">{copy.title}</h3>
                  <p className="nd-body mt-3">{copy.desc}</p>
                  {path.highlight && <span className="nd-chip mt-5">{t.paths.licensingChip}</span>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── BROKERAGE ── */}
      <section data-testid="section-re-brokerage" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.brokerage.eyebrow}
            titleTestId="re-brokerage-title"
            title={t.brokerage.title}
            soft={<span translate="no">{t.brokerage.titleSoft}</span>}
          >
            {t.brokerage.lead.beforeRealty}
            <span translate="no">Star Spangled Banner Realty</span>
            {t.brokerage.lead.afterRealty}
          </SectionIntro>

          <div className="nd-stats mt-14">
            {t.brokerage.stats.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-3 mt-14">
            {BROKERAGE_BENEFITS.map((b) => (
              <Tile
                key={b.id}
                testId={`card-brokerage-${b.id}`}
                icon={b.icon}
                title={t.brokerage.benefits[b.id].title}
                desc={t.brokerage.benefits[b.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" data-testid="section-re-how" className="nd-section-alt scroll-mt-20">
        <div className="nd-container">
          <SectionIntro eyebrow={t.how.eyebrow} titleTestId="re-how-title" title={t.how.title} soft={t.how.titleSoft} />

          <ol className="nd-steps mx-auto mt-14 max-w-[880px]">
            {HOW_IT_WORKS.map((s) => {
              const copy = t.how.steps[s.id];
              return (
                <li key={s.id} data-testid={s.id} className="nd-step">
                  <span className="nd-step-tag">
                    <span>{s.step}</span>
                    {copy.tag}
                  </span>
                  <div>
                    <h3 className={TILE_TITLE}>{copy.title}</h3>
                    <p className="nd-body mt-2">{copy.desc}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* ── MARKETING ACADEMY ── */}
      <section data-testid="section-re-marketing" className="nd-section pb-[6px]">
        <div className="nd-container">
          <div className="nd-card grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12">
            <div>
              <SectionEyebrow>{t.marketing.eyebrow}</SectionEyebrow>
              <h2 className="nd-title mt-5">
                {t.marketing.title}
                <span className="nd-soft">{t.marketing.titleSoft}</span>
              </h2>
              <p className="nd-body mt-4">{t.marketing.body}</p>
              <Link href="/marketing" data-testid="button-re-marketing" className="nd-btn nd-btn-outline mt-6">
                {t.marketing.cta} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <MockPanel
              title={t.marketing.panelTitle}
              illustrative={t.marketing.illustrative}
              rows={t.marketing.panelRows}
            />
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section data-testid="section-re-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>{t.cta.eyebrow}</SectionEyebrow>
            <h2 data-testid="re-cta-title" className="nd-title max-w-[820px]">
              {t.cta.title}
              <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/contact" data-testid="button-re-cta-contact" className="nd-btn nd-btn-primary">
                {t.cta.getStarted} <span aria-hidden="true">→</span>
              </Link>
              <a data-testid="button-re-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                {t.call(COMPANY.phone)}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
