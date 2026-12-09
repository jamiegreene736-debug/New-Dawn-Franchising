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

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// ─── SEO / metadata (mirrors homepage style; no per-page meta framework exists,
// so we set it imperatively and clean up on unmount). ─────────────────────────
const SEO = {
  title:
    "What Makes New Dawn Different | E-2-Compliant Franchise Platform — Live Anywhere, Human-Run Operations | El Paso, TX",
  description:
    "New Dawn was engineered around E-2 visa requirements — own and direct a real U.S. business, live anywhere in the country, with day-to-day operations run by human teams and AI powering growth and oversight.",
  canonical: "https://www.newdawnfranchising.com/why-new-dawn",
  image: "https://www.newdawnfranchising.com/opengraph.jpg",
};

// ─── Three-pillar summary band ────────────────────────────────────────────────
const PILLARS = [
  {
    title: "Engineered for E-2 compliance",
    desc: "Built from the E-2 requirements up — own and direct, non-marginal, substantial and at-risk, renewal-ready.",
    href: "#e2-compliance",
    id: "compliance",
  },
  {
    title: "Oversee it remotely",
    desc: "New Dawn provides office space and implements the day-to-day operations under your direction, so you can oversee the business remotely.",
    href: "#live-anywhere",
    id: "anywhere",
  },
  {
    title: "Human operations, AI-powered growth",
    desc: "Day-to-day operations are 100% human. AI powers growth, analysis, documentation, and your oversight tools.",
    href: "#human-ai",
    id: "human-ai",
  },
];

// ─── Section 1 — Traditional E-2 business vs. New Dawn ────────────────────────
const COMPARISON = [
  {
    traditional: "Tied to one location — your life happens where the business is",
    newdawn: "Office space is provided; you can oversee the business remotely",
  },
  {
    traditional: "You work the counter / the shift yourself",
    newdawn: "You direct; New Dawn implements the day-to-day under your direction",
  },
  {
    traditional: "Thin margins; can look “marginal” to officers",
    newdawn: "Recurring revenue plus real U.S. jobs — a non-marginal profile",
  },
  {
    traditional: "Renewal record reconstructed under pressure years later",
    newdawn: "Auditable management trail built from day one",
  },
];

// ─── Section 2 — Engineered for E-2 compliance ────────────────────────────────
const E2_PRINCIPLES = [
  {
    title: "You own and direct — genuinely",
    desc: "You hold ownership control, manage the bank account, make the payments, and hold executive decision-making. You set direction, approve key decisions, supervise the team, and review performance through your owner dashboard — real direction, not a passive stake dressed up to look active. New Dawn implements the day-to-day operations under your direction.",
    id: "own-direct",
  },
  {
    title: "A real, non-marginal enterprise",
    desc: "Every vertical is a real operating business that generates recurring revenue — telecom residuals, property management fees, or insurance renewal commissions — and employs trained U.S. workers. Recurring revenue plus real jobs is the profile that speaks to non-marginality.",
    id: "non-marginal",
  },
  {
    title: "A substantial, at-risk investment",
    desc: "The franchise investment — starting at $225,000 — is structured to meet the E-2 substantiality requirement, with capital deployed into a real, operating enterprise rather than parked passively.",
    id: "substantial",
  },
  {
    title: "Renewal-ready by design",
    desc: "An E-2 visa must be renewed, and at renewal you must show the business is still real, active, and directed by you. Our model produces an auditable trail of your active management — documented decisions, reporting, and oversight — so the record is built from day one, not reconstructed under pressure.",
    id: "renewal-ready",
  },
];

// ─── Section 3 — Remote oversight (section id stays #live-anywhere) ────────────
const ANYWHERE = [
  {
    title: "Real executive oversight, remotely",
    desc: "Maintain ownership control and supervision remotely, supported by owner dashboards and reporting.",
    id: "oversight",
  },
  {
    title: "Office space is provided",
    desc: "New Dawn provides office space for the business. Your attorney reviews your location plans and E-2 responsibilities with you.",
    id: "choose",
  },
  {
    title: "Keep directing as it grows",
    desc: "Scale the business without being tied to a single storefront or shift schedule.",
    id: "grow",
  },
];

// ─── Section 4 — Humans do / AI does ──────────────────────────────────────────
const HUMANS_DO = [
  "Serve customers, place tenants, service policies, and sign telecom subscribers",
  "Answer the phone and solve problems in real time",
  "Build the relationships that drive retention and compound recurring revenue",
  "Fill real U.S. jobs — central to a non-marginal, active enterprise",
];

const AI_DOES = [
  "Growth — marketing, lead generation, and sales support that run around the clock",
  "Analysis — surfacing trends, performance, and opportunities across the business",
  "Documentation & reporting — capturing the auditable management trail for renewals",
  "Owner oversight — real-time, executive-level dashboards you can use remotely",
];

// ─── Section 7 — FAQ ──────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "How is this different from just buying a business and hiring an attorney?",
    a: "We started from the E-2 requirements and built the business model around them — ownership and direction, recurring revenue, real U.S. jobs, and a documented management trail for renewals. The result is a business designed to be owned and directed by an E-2 investor, not a generic business retrofitted to fit.",
  },
  {
    q: "Does using local teams make my investment “passive”? Would that hurt my E-2?",
    a: "No — and this is the key distinction. You genuinely own and direct the business: ownership control, bank-account authority, key decisions, and supervision are yours. Local teams execute; you direct. The owner dashboards and reporting are built to document exactly that active direction. Your immigration attorney advises on your specific petition.",
  },
  {
    q: "Is AI running my business?",
    a: "No. Day-to-day operations are handled entirely by trained human team members. AI is used for growth (marketing, lead generation), analysis, documentation, reporting, and your oversight dashboards — never to run daily operations.",
  },
  {
    q: "Can I oversee the business remotely?",
    a: "New Dawn is headquartered in El Paso, Texas, and office space is provided. Qualified E-2 owners can maintain executive oversight of the franchise remotely. Your attorney reviews your location plans and E-2 responsibilities with you.",
  },
  {
    q: "What happens at renewal?",
    a: "Because your active management is documented as you go, the record you need at renewal — showing the business is real, active, and directed by you — is being built from day one. New Dawn does not guarantee any visa outcome; renewal decisions rest with the U.S. government.",
  },
];

// ─── Illustrative mock panels (generic labels only — no real data) ────────────
const OWNER_ROWS = [
  { label: "Bank account", status: "Owner" },
  { label: "Payments", status: "Owner" },
  { label: "Key decisions", status: "Owner" },
  { label: "Day-to-day operations", status: "New Dawn team" },
];

const TRAIL_ROWS = [
  { label: "Decision documented", status: "Logged" },
  { label: "Performance report reviewed", status: "Logged" },
  { label: "Oversight review", status: "Logged" },
];

const DASHBOARD_ROWS = [
  { label: "Performance report", status: "Ready to review" },
  { label: "Payment approval", status: "Awaiting you" },
  { label: "Hiring decision", status: "Awaiting you" },
];

const DISCIPLINES = [
  { icon: ShieldCheck, label: "E-2 visa processing" },
  { icon: LineChart, label: "Private equity & finance" },
  { icon: Handshake, label: "Franchise operations" },
  { icon: Bot, label: "Technology & product" },
  { icon: FileText, label: "Corporate law" },
  { icon: Building2, label: "Real estate" },
];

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

// Set/replace a <meta> tag by name or property; returns a cleanup that restores
// the previous value (or removes the tag if we created it).
function setMetaTag(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  const created = !el;
  const previous = el?.getAttribute("content") ?? null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
  return () => {
    if (created) el?.remove();
    else if (previous !== null) el?.setAttribute("content", previous);
  };
}

function useWhyNewDawnSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = SEO.title;

    const cleanups: Array<() => void> = [];
    cleanups.push(setMetaTag('meta[name="description"]', "name", "description", SEO.description));
    cleanups.push(setMetaTag('meta[property="og:title"]', "property", "og:title", SEO.title));
    cleanups.push(setMetaTag('meta[property="og:description"]', "property", "og:description", SEO.description));
    cleanups.push(setMetaTag('meta[name="twitter:title"]', "name", "twitter:title", SEO.title));
    cleanups.push(setMetaTag('meta[name="twitter:description"]', "name", "twitter:description", SEO.description));

    // Canonical link
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const createdCanonical = !canonical;
    const prevCanonical = canonical?.getAttribute("href") ?? null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", SEO.canonical);

    // FAQPage structured data (JSON-LD)
    const ld = document.createElement("script");
    ld.type = "application/ld+json";
    ld.text = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
    document.head.appendChild(ld);

    return () => {
      document.title = prevTitle;
      cleanups.forEach((fn) => fn());
      if (createdCanonical) canonical?.remove();
      else if (prevCanonical !== null) canonical?.setAttribute("href", prevCanonical);
      ld.remove();
    };
  }, []);
}

export default function WhyNewDawnPage() {
  useWhyNewDawnSeo();

  return (
    <div data-testid="page-why-new-dawn" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-wnd-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Why New Dawn</SectionEyebrow>
            <h1 data-testid="wnd-hero-title" className="nd-display">
              Built for the E-2 visa, <span className="nd-soft">from the ground up.</span>
            </h1>
            <p data-testid="wnd-hero-subtitle" className="nd-lead">
              Most E-2 investors are handed a business and left to figure out the visa. We did it the other way
              around. New Dawn was built around what the E-2 visa requires, so you can own and direct a real U.S.
              business, oversee it remotely, and build a clean record of active ownership from day one.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-wnd-hero-call" className="nd-btn nd-btn-ghost">
                Schedule an intro call <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-wnd-hero-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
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
                <span className={TILE_TITLE}>{p.title}</span>
                <span className="nd-body mt-2 block">{p.desc}</span>
                <span className="mt-auto block pt-6 text-[14px] font-medium text-[color:var(--nd-ink-70)] transition-colors group-hover:text-[color:var(--nd-ink)]">
                  Read more <Arrow />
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
            <SectionEyebrow>The problem</SectionEyebrow>
            <h2 data-testid="wnd-problem-title" className="nd-title">
              The E-2 trade-off <span className="nd-soft">most investors are forced to make.</span>
            </h2>
            <p className="nd-lead">
              For an E-2 investor, the business isn&rsquo;t just an investment — it&rsquo;s the foundation of your
              family&rsquo;s life in the United States. Yet most options force a hard trade-off.
            </p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-wnd-problem-traditional" className="nd-card">
              <h3 className={TILE_TITLE}>Buy a traditional small business</h3>
              <p className="nd-body mt-2">
                A restaurant, a convenience store, a car wash — and you&rsquo;re often tied to one location, working long
                hours in a role you didn&rsquo;t choose, with thin margins and a business that can look &ldquo;marginal&rdquo;
                to immigration officers.
              </p>
            </div>
            <div data-testid="card-wnd-problem-passive" className="nd-card">
              <h3 className={TILE_TITLE}>Buy a passive investment</h3>
              <p className="nd-body mt-2">
                And you risk failing the most basic E-2 test of all: the visa requires you to develop and direct a real,
                active enterprise. Passive money doesn&rsquo;t qualify.
              </p>
            </div>
          </div>

          {/* Comparison block */}
          <div className="nd-card-white mt-[6px] overflow-hidden p-0">
            <div className="grid grid-cols-2">
              <div className={MICRO_LABEL + " flex items-center gap-2 px-5 py-4 md:px-8"}>
                <X className="size-3.5 shrink-0" aria-hidden="true" />
                Traditional E-2 business
              </div>
              <div className={MICRO_LABEL + " flex items-center gap-2 border-l border-[color:var(--nd-line)] px-5 py-4 md:px-8"}>
                <Check className="size-3.5 shrink-0 text-[color:var(--nd-ink)]" aria-hidden="true" />
                New Dawn
              </div>
            </div>
            {COMPARISON.map((row, i) => (
              <div
                key={i}
                data-testid={`wnd-comparison-row-${i}`}
                className="grid grid-cols-2 border-t border-[color:var(--nd-line)] text-[14px] leading-[1.5] md:text-[15px]"
              >
                <div className="px-5 py-4 text-[color:var(--nd-ink-70)] md:px-8">{row.traditional}</div>
                <div className="border-l border-[color:var(--nd-line)] px-5 py-4 font-medium text-[color:var(--nd-ink)] md:px-8">
                  {row.newdawn}
                </div>
              </div>
            ))}
          </div>

          <p className="nd-body mx-auto mt-10 max-w-3xl text-center">
            The result is a market full of compromises — and a renewal process that catches many owners off guard years
            later, when they&rsquo;re asked to prove the business is real, active, and genuinely theirs to run. New Dawn was
            built to remove that trade-off. We started from the E-2 requirements and designed the business model around
            them — not the reverse.
          </p>
        </div>
      </section>

      {/* ── SECTION 2 — Engineered for E-2 compliance ── */}
      <section id="e2-compliance" data-testid="section-wnd-compliance" className="nd-section scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>E-2 compliance</SectionEyebrow>
            <h2 data-testid="wnd-compliance-title" className="nd-title">
              Compliance as the blueprint, <span className="nd-soft">not an afterthought.</span>
            </h2>
            <p className="nd-lead">
              The E-2 visa rests on a few core principles. We built the platform so each one is addressed by design.
              New Dawn does not provide legal or immigration advice; this describes how the model is structured. Your
              immigration attorney determines what your specific petition requires.
            </p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-2">
            {E2_PRINCIPLES.map((p) => {
              const rows = p.id === "own-direct" ? OWNER_ROWS : p.id === "renewal-ready" ? TRAIL_ROWS : null;
              return (
                <div
                  key={p.id}
                  data-testid={`card-wnd-e2-${p.id}`}
                  className={
                    "nd-card " + (rows ? "grid items-center gap-8 md:col-span-2 md:grid-cols-2 md:gap-12" : "")
                  }
                >
                  <div>
                    <h3 className={TILE_TITLE}>{p.title}</h3>
                    <p className="nd-body mt-2">{p.desc}</p>
                  </div>
                  {rows && (
                    <MockPanel title={p.id === "own-direct" ? "Who does what" : "Management trail"} rows={rows} />
                  )}
                </div>
              );
            })}
          </div>

          {/* "Short version" pull-quote */}
          <div data-testid="wnd-compliance-pullquote" className="nd-card-white mt-[6px]">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">The short version:</span> Own and direct, non-marginal,
              substantial and at-risk, renewal-ready. We didn&rsquo;t bolt compliance on at the end — it&rsquo;s the blueprint.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Remote oversight (id kept: other pages link to #live-anywhere) ── */}
      <section id="live-anywhere" data-testid="section-wnd-anywhere" className="nd-section-alt scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Remote oversight</SectionEyebrow>
            <h2 data-testid="wnd-anywhere-title" className="nd-title">
              Direct the business. <span className="nd-soft">Oversee it remotely.</span>
            </h2>
            <p className="nd-lead">
              New Dawn implements the on-the-ground, day-to-day operations under your direction, and you direct the
              business through executive oversight. We&rsquo;re headquartered in El Paso, Texas, and office space is
              provided. Qualified E-2 owners can oversee the business remotely while maintaining ownership control and
              executive supervision. Your attorney reviews your location plans and E-2 responsibilities with you.
            </p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-2">
            {ANYWHERE.map((a) => {
              const isOversight = a.id === "oversight";
              return (
                <div
                  key={a.id}
                  data-testid={`card-wnd-anywhere-${a.id}`}
                  className={
                    "nd-card " + (isOversight ? "grid items-center gap-8 md:col-span-2 md:grid-cols-2 md:gap-12" : "")
                  }
                >
                  <div>
                    <h3 className={TILE_TITLE}>{a.title}</h3>
                    <p className="nd-body mt-2">{a.desc}</p>
                  </div>
                  {isOversight && <MockPanel title="Owner dashboard" rows={DASHBOARD_ROWS} />}
                </div>
              );
            })}
          </div>

          <p className="nd-body mx-auto mt-10 max-w-3xl text-center">
            This is the difference between{" "}
            <span className="font-medium text-[color:var(--nd-ink)]">buying a job in a fixed location</span> and{" "}
            <span className="font-medium text-[color:var(--nd-ink)]">directing a business you can oversee remotely.</span>
          </p>
        </div>
      </section>

      {/* ── SECTION 4 — Human-run operations, AI-powered growth ── */}
      <section id="human-ai" data-testid="section-wnd-human-ai" className="nd-section scroll-mt-24">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>People and AI</SectionEyebrow>
            <h2 data-testid="wnd-human-ai-title" className="nd-title">
              People do the daily work. <span className="nd-soft">AI helps you grow and direct it.</span>
            </h2>
            <p className="nd-lead">
              We&rsquo;re clear about where AI belongs in our model and where it doesn&rsquo;t. Day-to-day operations are
              100% human. AI powers the layer around operations that helps you grow and show you&rsquo;re directing the
              business.
            </p>
          </div>

          {/* Two-column "Humans do / AI does" */}
          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-wnd-humans-do" className="nd-card">
              <h3 className="nd-subtitle">Humans do</h3>
              <p className={MICRO_LABEL + " mt-3"}>Day-to-day operations — 100% human</p>
              <ul className="nd-check-list mt-5">
                {HUMANS_DO.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div data-testid="card-wnd-ai-does" className="nd-card">
              <h3 className="nd-subtitle">AI does</h3>
              <p className={MICRO_LABEL + " mt-3"}>Growth, oversight &amp; documentation — never daily operations</p>
              <ul className="nd-check-list mt-5">
                {AI_DOES.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-card-white mt-[6px]">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">Why the combination matters:</span> Human operations give
              you the credibility, service quality, and real jobs that make the business genuine. AI gives you the
              scale, insight, and documentation that make it easy to grow and to demonstrate your active direction.
              Most models pick one or the other — we deliberately separated them so each does what it&rsquo;s best at.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 5 — Backed by an experienced, in-house team ── */}
      <section data-testid="section-wnd-team" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>The team</SectionEyebrow>
            <h2 data-testid="wnd-team-title" className="nd-title">
              Not a listing service. <span className="nd-soft">A team that stays.</span>
            </h2>
            <p className="nd-lead">
              New Dawn isn&rsquo;t a listing service that hands you a business and disappears. Our team and partners bring
              decades of combined experience across E-2 visa processing, private equity, franchise operations,
              technology product development, corporate law, finance, and real estate. That experience is grounded in
              risk management, fiduciary responsibility, and long-term operational excellence, and it&rsquo;s why serious
              advisors are comfortable introducing New Dawn to their clients.
            </p>
            {/* TODO(client): name key team members / credentials here if you want to
                surface them, consistent with the team/leadership page. (Placeholder #1) */}
            <div className="nd-actions justify-center">
              <Link href="/team" data-testid="button-wnd-team" className="nd-btn nd-btn-ghost">
                Meet the team <Arrow />
              </Link>
            </div>
          </div>

          <div className="nd-bento mt-12 sm:grid-cols-2 lg:grid-cols-3">
            {DISCIPLINES.map((d, i) => (
              <div
                key={i}
                data-testid={`card-wnd-discipline-${i}`}
                className="nd-card flex items-center gap-3 px-6 py-5"
              >
                <d.icon className="size-4 shrink-0 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
                <span className="text-[15px] font-medium text-[color:var(--nd-ink)]">{d.label}</span>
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
              <div className="nd-eyebrow">Owner control</div>
              <h2 className="nd-title mt-4">
                You stay in control. <span className="nd-soft">Backed by the Group of Companies.</span>
              </h2>
            </div>
            <p className="nd-body md:pt-1">
              You hold ownership control, bank-account authority, and final say over major decisions, hiring, and
              strategy from day one. Behind that control stands the New Dawn Franchising Group of Companies&trade; —
              in-house E-2 immigration, finance, legal, real estate, and operations teams who support the business
              you direct, so you are never left to figure it out alone.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 7 — FAQ ── */}
      <section data-testid="section-wnd-faq" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>FAQ</SectionEyebrow>
            <h2 data-testid="wnd-faq-title" className="nd-title">
              The New Dawn difference, <span className="nd-soft">answered.</span>
            </h2>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full border-t border-[color:var(--nd-line)]">
              {FAQS.map((f, i) => (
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
              A platform built around <span className="nd-soft">your E-2 goals.</span>
            </h2>
            <p className="nd-lead">
              Request the FDD and schedule an intro call to see how the New Dawn model fits your family&rsquo;s plans.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a data-testid="button-wnd-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
              <BrochureDownload kind="investor" variant="outline" testId="button-wnd-cta-brochure" />
              <Link href="/request-fdd" data-testid="button-wnd-cta-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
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
            <div className={MICRO_LABEL}>Important disclaimer</div>
            <p className="nd-fine mt-2">
              This page is for informational purposes only and is not an offer to sell or the solicitation of an offer
              to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance
              with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is
              registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal or immigration
              advice and does not guarantee any E-2 visa approval or any financial result. Prospective investors should
              consult independent legal, immigration, and financial advisors.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
