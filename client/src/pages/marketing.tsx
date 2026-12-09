import {
  BarChart3,
  Bot,
  Mail,
  Megaphone,
  MessageSquare,
  MousePointerClick,
  Printer,
  Search,
  Share2,
  Smartphone,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { marketingCopy, type MarketingCopy } from "@/i18n/pages/marketing";
import marketingMeta from "@/i18n/pages/marketing/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// Icons, ids and step numbers only: the text for each tile and step lives in the
// copy, keyed by the same id.
type PanelCopy = { title: string; rows: Array<{ label: string; chip: string }> };

const CHANNELS: Array<{ icon: LucideIcon; id: keyof MarketingCopy["channels"] }> = [
  { icon: Search, id: "scraping" },
  { icon: Mail, id: "email-drip" },
  { icon: MessageSquare, id: "sms" },
  { icon: Share2, id: "social" },
  { icon: Printer, id: "mailers" },
  { icon: MousePointerClick, id: "ppc" },
];

// `panel` names one of the illustrative mock panels in the copy (generic rows, no real data).
const FEATURES: Array<{
  icon: LucideIcon;
  id: keyof MarketingCopy["featureItems"];
  panel?: keyof MarketingCopy["panels"];
}> = [
  { icon: Bot, id: "ai-recs", panel: "recommendations" },
  { icon: BarChart3, id: "analytics", panel: "dashboard" },
  { icon: Smartphone, id: "mobile-app" },
  { icon: Users, id: "agent-referral" },
  { icon: Zap, id: "ai-human" },
  { icon: Megaphone, id: "support-247" },
];

const STEPS: Array<{ step: string; id: keyof MarketingCopy["steps"] }> = [
  { step: "01", id: "step-login" },
  { step: "02", id: "step-choose" },
  { step: "03", id: "step-launch" },
  { step: "04", id: "step-track" },
  { step: "05", id: "step-close" },
];

const REAL_ESTATE_FEATURES: Array<{ icon: LucideIcon; id: keyof MarketingCopy["realEstateItems"] }> = [
  { icon: Search, id: "re-find" },
  { icon: Mail, id: "re-drip" },
  { icon: MousePointerClick, id: "re-ppc" },
];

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

// Small white "product UI" panel. Purely illustrative: generic rows + status chips.
function MockPanel({ title, rows }: PanelCopy) {
  const t = useCopy(marketingCopy);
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

// Flat tile: small ink line icon, sans title, one short paragraph, optional mock panel.
function Tile({
  testId,
  icon: Icon,
  title,
  desc,
  panel,
  className = "",
}: {
  testId: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  panel?: PanelCopy;
  className?: string;
}) {
  return (
    <div data-testid={testId} className={`nd-card flex flex-col p-6 md:p-7 ${className}`}>
      <Icon className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
      <h3 className={`mt-5 ${TILE_TITLE}`}>{title}</h3>
      <p className="nd-body mt-2">{desc}</p>
      {panel ? (
        <div className="mt-auto pt-7">
          <MockPanel title={panel.title} rows={panel.rows} />
        </div>
      ) : null}
    </div>
  );
}

export default function MarketingPage() {
  const t = useCopy(marketingCopy);
  usePageMeta(marketingMeta);
  return (
    <div data-testid="page-marketing" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-marketing-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="marketing-hero-title" className="nd-display">
              {t.hero.title}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="marketing-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-2 justify-center">
              {/* In-page anchor: a plain <a>, since the router ignores a hash-only change. */}
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                {t.hero.howCta} <span aria-hidden="true">→</span>
              </a>
              <Link href="/login?portal=franchisee" data-testid="button-marketing-login" className="nd-btn nd-btn-primary">
                {t.hero.loginCta} <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              {t.hero.phonePrompt}{" "}
              <a data-testid="button-marketing-contact" href={`tel:${COMPANY.phoneTel}`} className={INLINE_LINK}>
                {t.hero.call(COMPANY.phone)}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── THE PORTAL ── */}
      <section data-testid="section-marketing-portal" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.portal.eyebrow}
            titleTestId="marketing-portal-title"
            title={t.portal.title}
            soft={t.portal.titleSoft}
          >
            {t.portal.lead}
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {CHANNELS.map((ch) => (
              <Tile
                key={ch.id}
                testId={`card-channel-${ch.id}`}
                icon={ch.icon}
                title={t.channels[ch.id].title}
                desc={t.channels[ch.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section data-testid="section-marketing-features" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.features.eyebrow}
            titleTestId="marketing-features-title"
            title={t.features.title}
            soft={t.features.titleSoft}
          >
            {t.features.lead}
          </SectionIntro>

          <div className="nd-bento mt-14 md:grid-cols-4">
            {FEATURES.map((f) => (
              <Tile
                key={f.id}
                testId={`card-feature-${f.id}`}
                icon={f.icon}
                title={t.featureItems[f.id].title}
                desc={t.featureItems[f.id].desc}
                panel={f.panel ? t.panels[f.panel] : undefined}
                className={f.panel ? "md:col-span-2" : "md:col-span-2 lg:col-span-1"}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" data-testid="section-marketing-how" className="nd-section-alt scroll-mt-20">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.how.eyebrow}
            titleTestId="marketing-how-title"
            title={t.how.title}
            soft={t.how.titleSoft}
          />

          <ol className="nd-steps mx-auto mt-14 max-w-[880px]">
            {STEPS.map((s) => (
              <li key={s.id} data-testid={s.id} className="nd-step">
                <span className="nd-step-tag">
                  <span>{s.step}</span>
                  {t.steps[s.id].tag}
                </span>
                <div>
                  <h3 className={TILE_TITLE}>{t.steps[s.id].title}</h3>
                  <p className="nd-body mt-2">{t.steps[s.id].desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── REAL ESTATE LEADS ── */}
      <section data-testid="section-marketing-real-estate" className="nd-section pb-[6px]">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.realEstate.eyebrow}
            titleTestId="marketing-re-title"
            title={t.realEstate.title}
            soft={t.realEstate.titleSoft}
          >
            {t.realEstate.lead}
          </SectionIntro>

          <div className="nd-actions mt-6 justify-center">
            <Link href="/real-estate" data-testid="button-marketing-re-link" className="nd-btn nd-btn-ghost">
              {t.realEstate.cta} <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            {REAL_ESTATE_FEATURES.map((f) => (
              <Tile
                key={f.id}
                testId={`card-re-${f.id}`}
                icon={f.icon}
                title={t.realEstateItems[f.id].title}
                desc={t.realEstateItems[f.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section data-testid="section-marketing-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>{t.cta.eyebrow}</SectionEyebrow>
            <h2 data-testid="marketing-cta-title" className="nd-title max-w-[820px]">
              {t.cta.title}
              <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/login?portal=franchisee" data-testid="button-marketing-cta-login" className="nd-btn nd-btn-primary">
                {t.cta.login} <span aria-hidden="true">→</span>
              </Link>
              <Link href="/contact" data-testid="button-marketing-cta-contact" className="nd-btn nd-btn-ghost">
                {t.cta.walkthrough} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
