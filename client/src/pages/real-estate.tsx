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

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const PATHS = [
  {
    tag: "Agent",
    title: "Become a licensed real estate agent",
    desc: "Join our brokerage and get your real estate license with our support. You will have access to experienced mentors, marketing tools, and a proven system to start earning commissions on home sales in the El Paso area and beyond.",
    highlight: true,
    id: "become-agent",
  },
  {
    tag: "Referral",
    title: "Refer leads and earn commissions",
    desc: "Not interested in getting licensed? Simply refer buyers and sellers to our brokerage and earn a referral commission on every closed deal. Our marketing academy can help you find leads — you just send them our way.",
    highlight: false,
    id: "refer-leads",
  },
];

// Stat strip — facts repeated from the brokerage tiles below.
const BROKERAGE_STATS = [
  { value: "Over 10 years", label: "Of experience in the Texas real estate market" },
  { value: "Dozens", label: "Of experienced agents on the team" },
  { value: "Two paths", label: "Become a licensed agent, or refer leads" },
];

const BROKERAGE_BENEFITS = [
  {
    icon: Award,
    title: "Star Spangled Banner Realty",
    desc: "Our brokerage, Star Spangled Banner Realty, has over 10 years of experience in the Texas real estate market, with a proven track record of successful transactions.",
    id: "experience",
  },
  {
    icon: Users,
    title: "Dozens of experienced agents",
    desc: "Join a team of seasoned professionals who can mentor you, share strategies, and help you grow your real estate career from day one.",
    id: "agents",
  },
  {
    icon: GraduationCap,
    title: "Licensing support",
    desc: "Want to become a licensed agent? We provide guidance and support through the licensing process so you can get started as quickly as possible.",
    id: "licensing",
  },
  {
    icon: Megaphone,
    title: "Marketing academy access",
    desc: "Use the same powerful marketing academy included with your franchise to generate real estate leads — buyers and sellers in El Paso and surrounding areas.",
    id: "marketing",
  },
  {
    icon: TrendingUp,
    title: "Additional revenue stream",
    desc: "Real estate sales create a second income stream alongside your property management franchise. Diversify your earnings and grow your business.",
    id: "revenue",
  },
  {
    icon: Handshake,
    title: "Referral commissions",
    desc: "Even without a license, you earn a referral commission every time a lead you provide results in a closed transaction.",
    id: "referral-commission",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    tag: "Choose",
    title: "Choose your path",
    desc: "Decide if you want to become a licensed agent through our brokerage or simply refer leads for a commission.",
    id: "step-choose",
  },
  {
    step: "02",
    tag: "Set up",
    title: "Get set up",
    desc: "If you choose the agent path, we help you through the licensing process. If you choose referrals, you can start immediately.",
    id: "step-setup",
  },
  {
    step: "03",
    tag: "Market",
    title: "Use the marketing academy",
    desc: "Generate leads for buyers and sellers in the El Paso area and surrounding markets using your franchise marketing academy.",
    id: "step-portal",
  },
  {
    step: "04",
    tag: "Close or refer",
    title: "Close deals or refer leads",
    desc: "As an agent, handle transactions and earn full commissions. As a referral partner, send leads to our brokerage and earn a referral fee on every closed deal.",
    id: "step-earn",
  },
];

// Generic illustration for the marketing-academy tile — no real data.
const CAMPAIGN_PANEL: Array<[string, string]> = [
  ["Email drip campaign", "Running"],
  ["PPC ads", "Running"],
  ["Social media", "Scheduled"],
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
function MockPanel({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <div className="nd-panel w-full" aria-hidden="true">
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

export default function RealEstatePage() {
  return (
    <div data-testid="page-real-estate" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-re-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>For franchise owners</SectionEyebrow>
            <h1 data-testid="re-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              Real estate sales, through our brokerage.
              <span className="nd-soft">Become a licensed agent, or refer leads.</span>
            </h1>
            <p data-testid="re-hero-subtitle" className="nd-lead">
              As a <span translate="no">New Dawn</span> franchise owner, you can earn additional income through real
              estate sales with <span translate="no">Star Spangled Banner Realty</span> — the brokerage arm of the{" "}
              <span translate="no">New Dawn Franchising Group of Companies&trade;</span>. Become a licensed agent or
              simply refer buyer and seller leads and earn a commission on every closed deal.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                See how it works <span aria-hidden="true">→</span>
              </a>
              <Link href="/contact" data-testid="button-re-contact" className="nd-btn nd-btn-primary">
                Contact our team <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              Prefer the phone?{" "}
              <a data-testid="button-re-call" href={`tel:${COMPANY.phoneTel}`} className={INLINE_LINK}>
                Call {COMPANY.phone}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── TWO PATHS ── */}
      <section data-testid="section-re-paths" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Two paths"
            titleTestId="re-paths-title"
            title="Choose how you take part."
            soft="Get licensed, or refer leads."
          >
            Whether you want to become a licensed agent or simply refer leads, there is a path that fits your goals.
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {PATHS.map((path, i) => (
              <div key={path.id} data-testid={`card-path-${path.id}`} className="nd-card flex flex-col items-start">
                <span className="nd-step-tag">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {path.tag}
                </span>
                <h3 className="nd-subtitle mt-5">{path.title}</h3>
                <p className="nd-body mt-3">{path.desc}</p>
                {path.highlight && <span className="nd-chip mt-5">We help you get licensed</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BROKERAGE ── */}
      <section data-testid="section-re-brokerage" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Our brokerage"
            titleTestId="re-brokerage-title"
            title="Join an established brokerage."
            soft={<span translate="no">Star Spangled Banner Realty.</span>}
          >
            <span translate="no">Star Spangled Banner Realty</span> brings over a decade of experience, dozens of
            experienced agents, and the proprietary tools you need to succeed in Texas real estate.
          </SectionIntro>

          <div className="nd-stats mt-14">
            {BROKERAGE_STATS.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-3 mt-14">
            {BROKERAGE_BENEFITS.map((b) => (
              <Tile key={b.id} testId={`card-brokerage-${b.id}`} icon={b.icon} title={b.title} desc={b.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section id="how-it-works" data-testid="section-re-how" className="nd-section-alt scroll-mt-20">
        <div className="nd-container">
          <SectionIntro eyebrow="Getting started" titleTestId="re-how-title" title="How it works," soft="on either path." />

          <ol className="nd-steps mx-auto mt-14 max-w-[880px]">
            {HOW_IT_WORKS.map((s) => (
              <li key={s.id} data-testid={s.id} className="nd-step">
                <span className="nd-step-tag">
                  <span>{s.step}</span>
                  {s.tag}
                </span>
                <div>
                  <h3 className={TILE_TITLE}>{s.title}</h3>
                  <p className="nd-body mt-2">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── MARKETING ACADEMY ── */}
      <section data-testid="section-re-marketing" className="nd-section pb-[6px]">
        <div className="nd-container">
          <div className="nd-card grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12">
            <div>
              <SectionEyebrow>Marketing academy</SectionEyebrow>
              <h2 className="nd-title mt-5">
                Your marketing academy
                <span className="nd-soft">works for real estate too.</span>
              </h2>
              <p className="nd-body mt-4">
                The same franchise marketing academy that helps you find property management clients can also generate
                leads for people looking to buy or sell homes in El Paso and the surrounding areas. Use email drip
                campaigns, PPC ads, social media, and more to find motivated buyers and sellers — all from the same
                dashboard.
              </p>
              <Link href="/marketing" data-testid="button-re-marketing" className="nd-btn nd-btn-outline mt-6">
                Explore the marketing academy <span aria-hidden="true">→</span>
              </Link>
            </div>
            <MockPanel title="Campaigns" rows={CAMPAIGN_PANEL} />
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section data-testid="section-re-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>Next step</SectionEyebrow>
            <h2 data-testid="re-cta-title" className="nd-title max-w-[820px]">
              Add real estate to your franchise.
              <span className="nd-soft">As an agent, or by referring leads.</span>
            </h2>
            <p className="nd-lead">
              Whether you want to become an agent or refer leads for a commission, our team will help you get started.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/contact" data-testid="button-re-cta-contact" className="nd-btn nd-btn-primary">
                Get started <span aria-hidden="true">→</span>
              </Link>
              <a data-testid="button-re-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
