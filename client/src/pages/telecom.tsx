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

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
};

// ─── Section 1 — Core services ────────────────────────────────────────────────
const SERVICES = [
  {
    icon: Cloud,
    title: "Business VoIP / cloud phone systems (UCaaS)",
    desc: "Unified Communications as a Service: business phone, voicemail, mobile and desktop apps, and collaboration tools delivered over the internet on a per-seat subscription.",
    id: "ucaas",
  },
  {
    icon: Network,
    title: "SIP trunking & connectivity",
    desc: "The underlying voice capacity businesses use to make and receive calls, typically billed per concurrent call path plus usage.",
    id: "sip",
  },
  {
    icon: Headphones,
    title: "Contact center solutions (CCaaS)",
    desc: "Higher-value seats for companies that run inbound and outbound calling operations.",
    id: "ccaas",
  },
  {
    icon: MessageSquare,
    title: "Business messaging & digital fax",
    desc: "SMS / text, chat, and secure digital fax that integrate into existing workflows.",
    id: "messaging",
  },
];

// ─── Section 2 — Why recurring revenue matters to an investor ──────────────────
const REVENUE_REASONS = [
  {
    icon: Repeat,
    title: "Predictability",
    desc: "Unlike a restaurant or retail store that starts from zero every morning, a telecom book of business renews automatically. Revenue is contracted, not hoped for.",
    id: "predictability",
  },
  {
    icon: ShieldCheck,
    title: "Stickiness",
    desc: "Businesses rarely switch phone and communications providers casually — the switching friction is high, which supports strong customer retention.",
    id: "stickiness",
  },
  {
    icon: Layers,
    title: "Scalability",
    desc: "Adding the next customer costs far less than acquiring the first. Margins improve as the recurring base grows.",
    id: "scalability",
  },
  {
    icon: TrendingUp,
    title: "Compounding value",
    desc: "A company valued on recurring revenue becomes more valuable as that revenue base grows — which matters when you eventually want to demonstrate growth or exit.",
    id: "compounding",
  },
];

// ─── Section 3 — How the vertical maps to the E-2 requirements ─────────────────
const E2_FIT = [
  {
    icon: BadgeCheck,
    title: "Real and operating",
    desc: "This is an active services business with paying customers and live contracts from day one of operation — not an idle or speculative holding.",
    id: "real-operating",
  },
  {
    icon: Settings,
    title: "You develop and direct it",
    desc: "As owner and director you control hiring, customer strategy, vendor relationships, and growth, manage the bank account, and make the payments. New Dawn implements the day-to-day operations under your direction while you direct and develop the enterprise.",
    id: "develop-direct",
  },
  {
    icon: Briefcase,
    title: "Substantial investment",
    desc: "Your investment funds the operating company, its staffing, customer acquisition, and working capital — capital committed to a real, active enterprise.",
    id: "substantial",
  },
  {
    icon: Users,
    title: "Not marginal — it creates jobs",
    desc: "A recurring-revenue services business gives you a credible, scalable hiring story. Job creation and economic impact sit at the heart of a strong E-2 case.",
    id: "not-marginal",
  },
];

// ─── Section 4 — Roles a managed communications business creates ───────────────
const JOBS = [
  {
    icon: TrendingUp,
    title: "Sales & account development",
    desc: "Acquiring new business customers and growing the recurring book.",
    id: "sales",
  },
  {
    icon: Rocket,
    title: "Customer onboarding & implementation",
    desc: "Provisioning service and configuring systems for each new account.",
    id: "onboarding",
  },
  {
    icon: Headphones,
    title: "Technical support & customer success",
    desc: "The ongoing support that keeps recurring accounts renewing.",
    id: "support",
  },
  {
    icon: Briefcase,
    title: "Operations & administration",
    desc: "Billing, vendor management, and back-office functions.",
    id: "operations",
  },
];

// ─── Section 5 — Franchise support ────────────────────────────────────────────
// TODO(client): confirm these against the actual New Dawn telecom support package /
// FDD Item 11 obligations before publish. Page copy and the FDD must not contradict.
const SUPPORT = [
  {
    icon: FileText,
    title: "Established operating playbook & SOPs",
    desc: "A documented way of running the business so you can operate with confidence from day one.",
    id: "playbook",
  },
  {
    icon: Server,
    title: "Vendor & infrastructure relationships",
    desc: "Enterprise-grade carrier infrastructure through New Dawn's vendor relationships — so you don't build a carrier from scratch.",
    id: "infrastructure",
  },
  {
    icon: GraduationCap,
    title: "Onboarding, training & ongoing support",
    desc: "Structured onboarding and continued operational support as your customer base grows.",
    id: "training",
  },
  {
    icon: Megaphone,
    title: "Marketing & customer-acquisition support",
    desc: "Tools and guidance to help you find and win business customers in your market.",
    id: "marketing",
  },
  {
    icon: LineChart,
    title: "Back-office, systems & CRM tooling",
    desc: "Proprietary technology for pipeline, reporting, and the day-to-day operating cadence.",
    id: "systems",
  },
];

// ─── At a glance — stat strip (facts repeated from the contracts section) ────
const STATS = [
  { value: "Per seat", label: "Subscriptions are usually priced per user / seat, as monthly recurring revenue" },
  { value: "Monthly or multi-year", label: "The terms on which businesses subscribe to your communications services" },
  { value: "Two agreements", label: "End-customer service contracts, plus channel & reseller relationships" },
];

// Generic illustration for the "not building a network" tile — no real data.
const FOCUS_PANEL: Array<[string, string]> = [
  ["Carrier infrastructure", "Vendor relationships"],
  ["Customer acquisition", "Your company"],
  ["Onboarding and support", "Your company"],
  ["Recurring accounts", "Your company"],
];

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
  rows: Array<[string, string]>;
  className?: string;
}) {
  return (
    <div className={`nd-panel w-full ${className}`} aria-hidden="true">
      <div className="flex items-center justify-between gap-3 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
        <span>{title}</span>
        <span>Illustrative</span>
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

export default function TelecomPage() {
  return (
    <div data-testid="page-telecom" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-telecom-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>Telecom</SectionEyebrow>
            <h1 data-testid="telecom-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              A recurring-revenue business communications company.
              <span className="nd-soft">Yours to own and direct in the U.S.</span>
            </h1>
            <p data-testid="telecom-hero-subtitle" className="nd-lead">
              Cloud-based voice, messaging, and connectivity services that businesses pay for every month —
              operated under your direction, built on enterprise-grade infrastructure, and structured to support a
              strong E-2 Treaty Investor petition.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/e2-fit" data-testid="button-telecom-hero-e2" className="nd-btn nd-btn-ghost">
                See how the E-2 pathway works <span aria-hidden="true">→</span>
              </Link>
              <Link href="/contact" data-testid="button-telecom-hero-contact" className="nd-btn nd-btn-primary">
                Speak with our team <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — What this business actually is ── */}
      <section data-testid="section-telecom-what" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="At a glance"
            titleTestId="telecom-what-title"
            title="Managed cloud communications"
            soft="for U.S. businesses."
          >
            The New Dawn telecom franchise works in the communications services that businesses cannot operate
            without. As the owner-operator, your company delivers managed cloud communications to small and mid-sized
            businesses across the United States.
          </SectionIntro>

          <div className="nd-stats mt-14">
            {STATS.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-2 mt-14">
            {SERVICES.map((s) => (
              <Tile key={s.id} testId={`card-telecom-service-${s.id}`} icon={s.icon} title={s.title} desc={s.desc} />
            ))}

            <div className="nd-card grid items-center gap-8 md:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12">
              <div>
                <SectionEyebrow>Infrastructure</SectionEyebrow>
                <h3 className="nd-subtitle mt-5">You are not building a phone network from scratch.</h3>
                <p className="nd-body mt-3">
                  The business operates on{" "}
                  {/* TODO(client): confirm the exact platform / wholesale / white-label relationship and only
                      name a third party (e.g. a specific carrier/platform partner) once it is approved in writing.
                      Until then keep the generic language below. — see brief Section 1. */}
                  enterprise-grade carrier infrastructure provided through New Dawn's vendor relationships — so your
                  company can focus on what creates value locally: acquiring business customers, onboarding and
                  supporting them, and growing a book of recurring accounts.
                </p>
              </div>
              <MockPanel title="Who provides what" rows={FOCUS_PANEL} className="border border-[color:var(--nd-line)]" />
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts / recurring revenue ── */}
      <section data-testid="section-telecom-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Revenue"
            titleTestId="telecom-contracts-title"
            title="A contract-based,"
            soft="recurring-revenue business."
          >
            That single fact is what makes telecom attractive both as an investment and as the foundation of an E-2
            petition. Your company holds two complementary types of agreements.
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            <div data-testid="card-telecom-contract-end-customer" className="nd-card">
              <span className="nd-step-tag">
                <span>01</span>
                End customers
              </span>
              <h3 className="nd-subtitle mt-5">End-customer service contracts</h3>
              <p className="nd-body mt-3">
                Businesses subscribe to your communications services on monthly or multi-year terms. Each account is a
                recurring revenue stream:
              </p>
              <ul className="nd-check-list mt-4">
                <li>
                  <span className="font-medium text-[color:var(--nd-ink)]">Subscription component</span> — predictable
                  monthly recurring revenue (MRR), usually priced per user / seat.
                </li>
                <li>
                  <span className="font-medium text-[color:var(--nd-ink)]">Usage component</span> — additional revenue
                  from call volume, overage, and add-on services layered on top of the base subscription.
                </li>
              </ul>
            </div>

            <div data-testid="card-telecom-contract-channel" className="nd-card">
              <span className="nd-step-tag">
                <span>02</span>
                Channel
              </span>
              <h3 className="nd-subtitle mt-5">Channel &amp; reseller relationships</h3>
              <p className="nd-body mt-3">
                A portion of the business can be grown through Managed Service Providers (MSPs) and resellers who carry
                the end-customer relationship while your company supplies the underlying service — an efficient way to
                scale without proportionally scaling your own sales headcount.
              </p>
            </div>
          </div>

          {/* TODO(client, only if verified): representative pricing ranges, target ARPU, or typical
              contract length may be inserted here. If published, the numbers must be defensible.
              Until verified, the section stays qualitative — see brief Section 2. */}

          <h3 className="nd-subtitle mt-16 text-center">Why this structure matters to an investor</h3>
          <div className="nd-bento nd-bento-2 mt-8">
            {REVENUE_REASONS.map((r) => (
              <Tile key={r.id} testId={`card-telecom-revenue-${r.id}`} icon={r.icon} title={r.title} desc={r.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Strong fit for E-2 ── */}
      <section data-testid="section-telecom-e2-fit" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="E-2 fit"
            titleTestId="telecom-e2-title"
            title="Built around what"
            soft="the E-2 visa actually requires."
          >
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              The E-2 visa process
            </Link>{" "}
            requires more than money. It requires a business that is real and operating, an investment that is
            substantial and at risk, an investor who will develop and direct the enterprise, and a business that is not
            marginal — one with the capacity to generate more than a minimal living, typically by creating jobs and
            economic impact. The telecom vertical maps to each of these.
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {E2_FIT.map((f) => (
              <Tile key={f.id} testId={`card-telecom-e2-${f.id}`} icon={f.icon} title={f.title} desc={f.desc} />
            ))}
          </div>

          {/* TODO(client): confirm the exact division of control between the franchisee and New Dawn so the
              petition clearly shows the investor "directs and develops" (USCIS scrutinizes franchisor control),
              and reference the package investment figure consistent with your FDD where appropriate. */}

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="telecom-e2-compliance-note">
            Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by
            U.S. consular officers and USCIS based on each individual petition. The telecom vertical is structured to
            support — never to guarantee — a strong E-2 case.
          </Note>
        </div>
      </section>

      {/* ── SECTION 4 — How the business creates U.S. jobs ── */}
      <section data-testid="section-telecom-jobs" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <SectionIntro
              align="left"
              eyebrow="U.S. jobs"
              titleTestId="telecom-jobs-title"
              title="How the business creates American jobs."
              soft="Headcount grows with the customer base."
            >
              E-2 petitions succeed in large part on the strength of their job-creation and economic-impact story. A
              managed communications business creates real, ongoing American roles as it grows its customer base.
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile key={j.id} testId={`card-telecom-job-${j.id}`} icon={j.icon} title={j.title} desc={j.desc} />
              ))}
            </div>
          </div>

          <Note>
            Because the business is recurring and scalable, headcount grows with the customer base — giving your
            petition a defensible, multi-year hiring trajectory rather than a one-time spike.
          </Note>
          {/* TODO(client): insert your projected hiring plan / headcount-by-year figures from your business plan
              and financial model. They must be realistic and supportable — do NOT publish invented job numbers,
              as USCIS and the consular officer will compare them to your actual plan. — see brief Section 4. */}
        </div>
      </section>

      {/* ── SECTION 5 — How New Dawn supports you ── */}
      <section data-testid="section-telecom-support" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Support"
            titleTestId="telecom-support-title"
            title="You are not doing this alone."
            soft="Even if you are new to the U.S. market and to telecom."
          >
            New Dawn provides the franchise framework that lets an investor — including one new to the U.S. market and
            to telecom — operate with confidence.
          </SectionIntro>

          <div className="nd-bento mt-14 md:grid-cols-6">
            {SUPPORT.map((s, i) => (
              <Tile
                key={s.id}
                testId={`card-telecom-support-${s.id}`}
                icon={s.icon}
                title={s.title}
                desc={s.desc}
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
            <SectionEyebrow>Next step</SectionEyebrow>
            <h2 data-testid="telecom-cta-title" className="nd-title max-w-[820px]">
              Build a real U.S. business.
              <span className="nd-soft">And a real U.S. immigration foundation.</span>
            </h2>
            <p className="nd-lead">
              The telecom vertical combines a durable, recurring-revenue business model with the job-creating,
              owner-directed profile that supports a strong E-2 Treaty Investor petition. Talk with our team about
              whether it's the right fit for you.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/contact" data-testid="button-telecom-cta-contact" className="nd-btn nd-btn-primary">
                Schedule a consultation <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-telecom-cta-brochure"
              />
              <a data-testid="button-telecom-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Page-level fine-print disclaimer (in addition to the site-wide footer disclaimer) ── */}
      <section data-testid="section-telecom-disclaimer" className="pb-14">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">Important disclaimer</div>
          <p className="nd-fine mt-2 max-w-[92ch]">
            This page is for informational purposes only and is not legal or immigration advice. New Dawn Franchising
            is not a law firm and does not provide legal or immigration services. Eligibility for and approval of an
            E-2 Treaty Investor visa is determined solely by the U.S. Department of State and/or U.S. Citizenship and
            Immigration Services based on each applicant's individual circumstances; no outcome is guaranteed.
            Prospective franchisees should consult independent qualified immigration counsel. This is not a franchise
            offering. A franchise offering is made only by Franchise Disclosure Document. Financial and operational
            results vary; nothing herein is a guarantee of revenue, profit, employment levels, or business success.
          </p>
        </div>
      </section>
    </div>
  );
}
