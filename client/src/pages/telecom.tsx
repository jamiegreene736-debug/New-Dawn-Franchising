import {
  BadgeCheck,
  Briefcase,
  Cloud,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  LineChart,
  Megaphone,
  MessageSquare,
  Network,
  Phone,
  Repeat,
  Rocket,
  Server,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { BrochureDownload } from "@/components/brochure-download";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { telecomCopy, type TelecomCopy } from "@/i18n/pages/telecom";
import telecomMeta from "@/i18n/pages/telecom/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
};

// Icons and ids only: the text for each tile lives in the copy, keyed by the same id.
type Item<K> = { icon: LucideIcon; id: K };

// ─── Section 1 — Core services ────────────────────────────────────────────────
const SERVICES: Item<keyof TelecomCopy["services"]>[] = [
  { icon: Cloud, id: "ucaas" },
  { icon: Network, id: "sip" },
  { icon: Headphones, id: "ccaas" },
  { icon: MessageSquare, id: "messaging" },
];

// ─── Section 2 — Why recurring revenue matters to an investor ──────────────────
const REVENUE_REASONS: Item<keyof TelecomCopy["revenueReasons"]>[] = [
  { icon: Repeat, id: "predictability" },
  { icon: ShieldCheck, id: "stickiness" },
  { icon: Layers, id: "scalability" },
  { icon: TrendingUp, id: "compounding" },
];

// ─── Section 3 — How the vertical maps to the E-2 requirements ─────────────────
const E2_FIT: Item<keyof TelecomCopy["e2Fit"]>[] = [
  { icon: BadgeCheck, id: "real-operating" },
  { icon: Settings, id: "develop-direct" },
  { icon: Briefcase, id: "substantial" },
  { icon: Users, id: "not-marginal" },
];

// ─── Section 4 — Roles a managed communications business creates ───────────────
const JOBS: Item<keyof TelecomCopy["jobRoles"]>[] = [
  { icon: TrendingUp, id: "sales" },
  { icon: Rocket, id: "onboarding" },
  { icon: Headphones, id: "support" },
  { icon: Briefcase, id: "operations" },
];

// ─── Section 5 — Franchise support ────────────────────────────────────────────
// TODO(client): confirm these against the actual New Dawn telecom support package /
// FDD Item 11 obligations before publish. Page copy and the FDD must not contradict.
const SUPPORT: Item<keyof TelecomCopy["supportItems"]>[] = [
  { icon: FileText, id: "playbook" },
  { icon: Server, id: "infrastructure" },
  { icon: GraduationCap, id: "training" },
  { icon: Megaphone, id: "marketing" },
  { icon: LineChart, id: "systems" },
];

// The at-a-glance stat strip (facts repeated from the contracts section) and the
// "who provides what" illustration are text only, so they live entirely in the copy.

// ─── Presentation helpers (shared look for the three vertical pages) ─────────
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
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
function MockPanel({
  title,
  rows,
  className = "",
}: {
  title: string;
  rows: Array<{ label: string; chip: string }>;
  className?: string;
}) {
  const t = useCopy(telecomCopy);
  return (
    <div className={`nd-panel w-full ${className}`} aria-hidden="true">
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

export default function TelecomPage() {
  const t = useCopy(telecomCopy);
  usePageMeta(telecomMeta);
  return (
    <div data-testid="page-telecom" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-telecom-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>{t.hero.eyebrow}</SectionEyebrow>
            <h1 data-testid="telecom-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              {t.hero.title}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="telecom-hero-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/e2-fit" data-testid="button-telecom-hero-e2" className="nd-btn nd-btn-ghost">
                {t.hero.e2Cta} <span aria-hidden="true">→</span>
              </Link>
              <Link href="/contact" data-testid="button-telecom-hero-contact" className="nd-btn nd-btn-primary">
                {t.hero.contactCta} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — What this business actually is ── */}
      <section data-testid="section-telecom-what" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.what.eyebrow}
            titleTestId="telecom-what-title"
            title={t.what.title}
            soft={t.what.titleSoft}
          >
            {t.what.lead}
          </SectionIntro>

          <div className="nd-stats mt-14">
            {t.stats.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-2 mt-14">
            {SERVICES.map((s) => (
              <Tile
                key={s.id}
                testId={`card-telecom-service-${s.id}`}
                icon={s.icon}
                title={t.services[s.id].title}
                desc={t.services[s.id].desc}
              />
            ))}

            <div className="nd-card grid items-center gap-8 md:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12">
              <div>
                <SectionEyebrow>{t.infrastructure.eyebrow}</SectionEyebrow>
                <h3 className="nd-subtitle mt-5">{t.infrastructure.title}</h3>
                <p className="nd-body mt-3">
                  {/* TODO(client): confirm the exact platform / wholesale / white-label relationship and only
                      name a third party (e.g. a specific carrier/platform partner) once it is approved in writing.
                      Until then keep the generic language in the copy (every locale). — see brief Section 1. */}
                  {t.infrastructure.body}
                </p>
              </div>
              <MockPanel
                title={t.infrastructure.panelTitle}
                rows={t.infrastructure.panelRows}
                className="border border-[color:var(--nd-line)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts / recurring revenue ── */}
      <section data-testid="section-telecom-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.contracts.eyebrow}
            titleTestId="telecom-contracts-title"
            title={t.contracts.title}
            soft={t.contracts.titleSoft}
          >
            {t.contracts.lead}
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            <div data-testid="card-telecom-contract-end-customer" className="nd-card">
              <span className="nd-step-tag">
                <span>01</span>
                {t.contracts.endCustomer.tag}
              </span>
              <h3 className="nd-subtitle mt-5">{t.contracts.endCustomer.title}</h3>
              <p className="nd-body mt-3">{t.contracts.endCustomer.body}</p>
              <ul className="nd-check-list mt-4">
                <li>
                  <span className="font-medium text-[color:var(--nd-ink)]">
                    {t.contracts.endCustomer.subscriptionLabel}
                  </span>
                  {t.contracts.endCustomer.subscriptionText}
                </li>
                <li>
                  <span className="font-medium text-[color:var(--nd-ink)]">{t.contracts.endCustomer.usageLabel}</span>
                  {t.contracts.endCustomer.usageText}
                </li>
              </ul>
            </div>

            <div data-testid="card-telecom-contract-channel" className="nd-card">
              <span className="nd-step-tag">
                <span>02</span>
                {t.contracts.channel.tag}
              </span>
              <h3 className="nd-subtitle mt-5">{t.contracts.channel.title}</h3>
              <p className="nd-body mt-3">{t.contracts.channel.body}</p>
            </div>
          </div>

          {/* TODO(client, only if verified): representative pricing ranges, target ARPU, or typical
              contract length may be inserted here. If published, the numbers must be defensible.
              Until verified, the section stays qualitative — see brief Section 2. */}

          <h3 className="nd-subtitle mt-16 text-center">{t.contracts.investorTitle}</h3>
          <div className="nd-bento nd-bento-2 mt-8">
            {REVENUE_REASONS.map((r) => (
              <Tile
                key={r.id}
                testId={`card-telecom-revenue-${r.id}`}
                icon={r.icon}
                title={t.revenueReasons[r.id].title}
                desc={t.revenueReasons[r.id].desc}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Strong fit for E-2 ── */}
      <section data-testid="section-telecom-e2-fit" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.e2.eyebrow}
            titleTestId="telecom-e2-title"
            title={t.e2.title}
            soft={t.e2.titleSoft}
          >
            {t.e2.leadBefore}
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              {t.e2.leadLink}
            </Link>
            {t.e2.leadAfter}
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {E2_FIT.map((f) => (
              <Tile
                key={f.id}
                testId={`card-telecom-e2-${f.id}`}
                icon={f.icon}
                title={t.e2Fit[f.id].title}
                desc={t.e2Fit[f.id].desc}
              />
            ))}
          </div>

          {/* TODO(client): confirm the exact division of control between the franchisee and New Dawn so the
              petition clearly shows the investor "directs and develops" (USCIS scrutinizes franchisor control),
              and reference the package investment figure consistent with your FDD where appropriate. */}

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="telecom-e2-compliance-note">{t.e2.complianceNote}</Note>
        </div>
      </section>

      {/* ── SECTION 4 — How the business creates U.S. jobs ── */}
      <section data-testid="section-telecom-jobs" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <SectionIntro
              align="left"
              eyebrow={t.jobs.eyebrow}
              titleTestId="telecom-jobs-title"
              title={t.jobs.title}
              soft={t.jobs.titleSoft}
            >
              {t.jobs.lead}
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile
                  key={j.id}
                  testId={`card-telecom-job-${j.id}`}
                  icon={j.icon}
                  title={t.jobRoles[j.id].title}
                  desc={t.jobRoles[j.id].desc}
                />
              ))}
            </div>
          </div>

          <Note>{t.jobs.note}</Note>
          {/* TODO(client): insert your projected hiring plan / headcount-by-year figures from your business plan
              and financial model. They must be realistic and supportable — do NOT publish invented job numbers,
              as USCIS and the consular officer will compare them to your actual plan. — see brief Section 4. */}
        </div>
      </section>

      {/* ── SECTION 5 — How New Dawn supports you ── */}
      <section data-testid="section-telecom-support" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow={t.support.eyebrow}
            titleTestId="telecom-support-title"
            title={t.support.title}
            soft={t.support.titleSoft}
          >
            {t.support.lead}
          </SectionIntro>

          <div className="nd-bento mt-14 md:grid-cols-6">
            {SUPPORT.map((s, i) => (
              <Tile
                key={s.id}
                testId={`card-telecom-support-${s.id}`}
                icon={s.icon}
                title={t.supportItems[s.id].title}
                desc={t.supportItems[s.id].desc}
                className={i < 2 ? "md:col-span-3" : "md:col-span-2"}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 6 — Closing CTA ── */}
      <section data-testid="section-telecom-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>{t.cta.eyebrow}</SectionEyebrow>
            <h2 data-testid="telecom-cta-title" className="nd-title max-w-[820px]">
              {t.cta.title}
              <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/contact" data-testid="button-telecom-cta-contact" className="nd-btn nd-btn-primary">
                {t.cta.consult} <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-telecom-cta-brochure"
              />
              <a data-testid="button-telecom-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Page-level fine-print disclaimer (in addition to the site-wide footer disclaimer) ── */}
      <section data-testid="section-telecom-disclaimer" className="pb-14">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">{t.disclaimer.title}</div>
          <p className="nd-fine mt-2 max-w-[92ch]">{t.disclaimer.body}</p>
        </div>
      </section>
    </div>
  );
}
