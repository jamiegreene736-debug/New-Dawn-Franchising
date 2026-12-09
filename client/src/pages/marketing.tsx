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

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const CHANNELS = [
  {
    icon: Search,
    title: "Homeowner data scraping",
    desc: "Source potential clients by scraping data for homeowners within your designated territory. Build targeted lead lists from your portal.",
    id: "scraping",
  },
  {
    icon: Mail,
    title: "Automated email drip campaigns",
    desc: "Launch cold email drip campaigns that nurture homeowner leads over time with automated follow-ups, all managed from your portal.",
    id: "email-drip",
  },
  {
    icon: MessageSquare,
    title: "SMS & text outreach",
    desc: "Reach homeowners directly via automated text campaigns. Personalized messaging at scale with full tracking and compliance built in.",
    id: "sms",
  },
  {
    icon: Share2,
    title: "Social media AI content",
    desc: "Our AI generates and posts engaging content on Facebook, X (Twitter), and YouTube — keeping your brand active and visible with minimal effort from you.",
    id: "social",
  },
  {
    icon: Printer,
    title: "Physical mailers",
    desc: "Coordinate physical direct-mail campaigns targeting homeowners in your territory. The portal manages design, printing, and distribution.",
    id: "mailers",
  },
  {
    icon: MousePointerClick,
    title: "Pay-per-click advertising",
    desc: "Run targeted PPC campaigns to reach both homeowners and real estate agents. Optimized bidding and targeting handled through the portal.",
    id: "ppc",
  },
];

// `panel` rows are generic illustrations — no real data.
const FEATURES: Array<{
  icon: LucideIcon;
  title: string;
  desc: string;
  id: string;
  panel?: { title: string; rows: Array<[string, string]> };
}> = [
  {
    icon: Bot,
    title: "Intelligent campaign recommendations",
    desc: "The portal actively suggests new campaigns to launch and recommends optimizations to improve your existing campaigns based on real performance data.",
    id: "ai-recs",
    panel: {
      title: "Recommendations",
      rows: [
        ["Launch a new campaign", "Suggested"],
        ["Optimize an existing campaign", "Suggested"],
        ["Email drip campaign", "Running"],
      ],
    },
  },
  {
    icon: BarChart3,
    title: "Full analytics dashboard",
    desc: "Track every lead, campaign, and conversion. See exactly what's working and where to invest more — all in one place.",
    id: "analytics",
    panel: {
      title: "Dashboard",
      rows: [
        ["Leads", "Tracked"],
        ["Campaigns", "Tracked"],
        ["Conversions", "Tracked"],
      ],
    },
  },
  {
    icon: Smartphone,
    title: "Apple app for on-the-go",
    desc: "Review leads, respond to inquiries, and manage campaigns on the go with our dedicated Apple app.",
    id: "mobile-app",
  },
  {
    icon: Users,
    title: "Real estate agent referral program",
    desc: "Agents earn a referral fee for every homeowner they send your way. Everything is tracked and managed inside your portal automatically.",
    id: "agent-referral",
  },
  {
    icon: Zap,
    title: "AI + human touch",
    desc: "We don't just automate — we blend AI efficiency with experienced marketing professionals who ensure quality and strategy at every step.",
    id: "ai-human",
  },
  {
    icon: Megaphone,
    title: "24/7 strategy support",
    desc: "Our team is available around the clock to advise on campaign strategies, troubleshoot issues, and help you plan your next move.",
    id: "support-247",
  },
];

const STEPS = [
  {
    step: "01",
    tag: "Log in",
    title: "Log in to your marketing academy",
    desc: "Access your dashboard through the website login or the Apple app.",
    id: "step-login",
  },
  {
    step: "02",
    tag: "Choose",
    title: "Choose your campaign",
    desc: "Pick from email drips, SMS, social media, mailers, PPC, or agent referrals — or let the AI recommend the best mix for your territory.",
    id: "step-choose",
  },
  {
    step: "03",
    tag: "Launch",
    title: "Launch & automate",
    desc: "Set your campaigns live. The AI handles scheduling, follow-ups, and content generation while you focus on your business.",
    id: "step-launch",
  },
  {
    step: "04",
    tag: "Track",
    title: "Track & optimize",
    desc: "Monitor leads, conversions, and ROI in real time. The portal suggests tweaks to maximize your results.",
    id: "step-track",
  },
  {
    step: "05",
    tag: "Close",
    title: "Close new contracts",
    desc: "Convert inbound leads into signed property management contracts with support from our team whenever you need it.",
    id: "step-close",
  },
];

const REAL_ESTATE_FEATURES = [
  {
    icon: Search,
    title: "Find buyers & sellers",
    desc: "Use the same lead generation tools to find people looking to buy or sell homes in El Paso and surrounding areas.",
    id: "re-find",
  },
  {
    icon: Mail,
    title: "Real estate drip campaigns",
    desc: "Launch automated email and text campaigns targeted at potential home buyers and sellers in your market.",
    id: "re-drip",
  },
  {
    icon: MousePointerClick,
    title: "PPC for real estate",
    desc: "Run pay-per-click campaigns targeting home buyers and sellers. The portal handles targeting and optimization.",
    id: "re-ppc",
  },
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
  panel?: { title: string; rows: Array<[string, string]> };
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
  return (
    <div data-testid="page-marketing" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-marketing-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>Included with your franchise</SectionEyebrow>
            <h1 data-testid="marketing-hero-title" className="nd-display">
              Your marketing engine.
              <span className="nd-soft">Built for New Dawn franchisees.</span>
            </h1>
            <p data-testid="marketing-hero-subtitle" className="nd-lead">
              A marketing department in one portal, powered by proprietary technology built exclusively for New Dawn
              franchisees. Our systems automate campaigns, generate content, and optimize your outreach — with a human
              touch — so you can grow your property management portfolio without becoming a marketing expert.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                See how it works <span aria-hidden="true">→</span>
              </a>
              <Link href="/login?portal=franchisee" data-testid="button-marketing-login" className="nd-btn nd-btn-primary">
                Open the marketing academy <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              Prefer the phone?{" "}
              <a data-testid="button-marketing-contact" href={`tel:${COMPANY.phoneTel}`} className={INLINE_LINK}>
                Call {COMPANY.phone}
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* ── THE PORTAL ── */}
      <section data-testid="section-marketing-portal" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="The portal"
            titleTestId="marketing-portal-title"
            title="One portal."
            soft="Every marketing channel."
          >
            Your proprietary franchise marketing academy is your command center for growing your business. Our
            technology works across every channel — from email campaigns to social media content — and is built
            exclusively for New Dawn franchisees. Access it through the login page or the Apple app — everything syncs
            in real time.
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {CHANNELS.map((ch) => (
              <Tile key={ch.id} testId={`card-channel-${ch.id}`} icon={ch.icon} title={ch.title} desc={ch.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section data-testid="section-marketing-features" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Built for you"
            titleTestId="marketing-features-title"
            title="More than software."
            soft="A full marketing team."
          >
            The portal doesn't just give you tools — it gives you intelligence, strategy, and support around the clock.
          </SectionIntro>

          <div className="nd-bento mt-14 md:grid-cols-4">
            {FEATURES.map((f) => (
              <Tile
                key={f.id}
                testId={`card-feature-${f.id}`}
                icon={f.icon}
                title={f.title}
                desc={f.desc}
                panel={f.panel}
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
            eyebrow="How it works"
            titleTestId="marketing-how-title"
            title="From portal"
            soft="to signed contract."
          />

          <ol className="nd-steps mx-auto mt-14 max-w-[880px]">
            {STEPS.map((s) => (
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

      {/* ── REAL ESTATE LEADS ── */}
      <section data-testid="section-marketing-real-estate" className="nd-section pb-[6px]">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Real estate sales"
            titleTestId="marketing-re-title"
            title="Generate real estate leads too."
            soft="The same academy, for buyers and sellers."
          >
            The same marketing academy works for finding buyers and sellers — not just property management clients. You
            can earn additional income through our brokerage.
          </SectionIntro>

          <div className="nd-actions mt-6 justify-center">
            <Link href="/real-estate" data-testid="button-marketing-re-link" className="nd-btn nd-btn-ghost">
              Learn about real estate sales <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            {REAL_ESTATE_FEATURES.map((f) => (
              <Tile key={f.id} testId={`card-re-${f.id}`} icon={f.icon} title={f.title} desc={f.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section data-testid="section-marketing-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>Next step</SectionEyebrow>
            <h2 data-testid="marketing-cta-title" className="nd-title max-w-[820px]">
              See it in action.
              <span className="nd-soft">Log in, or ask us for a walkthrough.</span>
            </h2>
            <p className="nd-lead">
              The marketing academy is included with every franchise. Log in to explore, or contact us for a
              walkthrough.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/login?portal=franchisee" data-testid="button-marketing-cta-login" className="nd-btn nd-btn-primary">
                Log in to the portal <span aria-hidden="true">→</span>
              </Link>
              <Link href="/contact" data-testid="button-marketing-cta-contact" className="nd-btn nd-btn-ghost">
                Request a walkthrough <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
