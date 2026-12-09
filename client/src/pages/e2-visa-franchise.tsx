import { Building2, Cpu, Globe, Layers, ShieldCheck, UserCheck, Wallet } from "lucide-react";
import { Link } from "wouter";

const VERTICALS = [
  {
    icon: Building2,
    title: "Property Management",
    desc: "Long-term rental management operations with local execution teams and owner-level reporting.",
    id: "property-management",
    href: "/property-management",
  },
  {
    icon: Cpu,
    title: "Telecom",
    desc: "Recurring-service telecom operations supported by centralized systems, sales workflows, and oversight dashboards.",
    id: "telecom",
    href: "/telecom",
  },
  {
    icon: ShieldCheck,
    title: "Insurance",
    desc: "Insurance-sector franchise operations designed around compliant supervision, client service, and recurring revenue.",
    id: "insurance",
    href: "/insurance",
  },
];

const E2_REQUIREMENTS = [
  {
    icon: Wallet,
    title: "A substantial investment",
    desc: "Franchise investment starts at $225,000 — a structured amount sized to meet the E-2 substantiality test.",
    id: "substantial",
  },
  {
    icon: ShieldCheck,
    title: "Capital genuinely at risk",
    desc: "Your investment funds a real, operating U.S. business, satisfying the E-2 “at-risk” requirement.",
    id: "at-risk",
  },
  {
    icon: UserCheck,
    title: "You direct and develop it",
    desc: "You own the franchise, manage the bank account, make the payments, approve hiring, and make the key decisions. New Dawn implements the day-to-day operations under your direction.",
    id: "direct",
  },
  {
    icon: Layers,
    title: "More than a marginal enterprise",
    desc: "All three verticals are recurring-revenue businesses built to generate real, ongoing activity — not passive holdings.",
    id: "marginal",
  },
  {
    icon: Globe,
    title: "Open to treaty nationals",
    desc: "The E-2 visa is available to nationals of 80+ treaty countries. We help you confirm your eligibility.",
    id: "treaty",
  },
];

const FAQ = [
  {
    q: "What does “a franchisor built for the E-2 visa” mean?",
    a: "Most franchises are general-purpose businesses that happen to qualify for the E-2 visa. New Dawn Franchising was designed from the ground up around the E-2 requirements — a substantial, at-risk investment in a real operating business that you own and direct, structured for owner oversight and clean documentation.",
    id: "what",
  },
  {
    q: "Which franchise verticals does New Dawn offer?",
    a: "Three recurring-revenue industries chosen for E-2 fit: Property Management, Telecom, and Insurance. You select the one that best matches your goals during the discovery process.",
    id: "verticals",
  },
  {
    q: "How much do I need to invest?",
    a: "Franchise investment starts at $225,000, structured to meet the E-2 substantial-investment requirement. Financing options are available.",
    id: "invest",
  },
  {
    q: "Who directs the business — the franchisee or New Dawn?",
    a: "The franchisee directs the business. You control the bank account, make all payments, approve hiring and major decisions, and set strategy. New Dawn implements the day-to-day operations under your direction and reports to you; it does not own, control, or direct your business.",
    id: "who-directs",
  },
  {
    q: "Do I have to run the business day-to-day?",
    a: "No. Each vertical is structured so you are the business director and decision-maker. You keep ownership control, manage the bank account, and make the payments while New Dawn's trained local team implements the day-to-day work under your direction.",
    id: "director-led",
  },
  {
    q: "Can I oversee the business remotely?",
    a: "New Dawn is headquartered in El Paso, Texas. Qualified E-2 owners can maintain executive oversight of the franchise remotely. Review your location plans and E-2 responsibilities with your attorney.",
    id: "live",
  },
];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const TILE_ICON = "size-[18px] text-[color:var(--nd-ink)]";

// Generic illustration of the owner / New Dawn split described in the "direct" tile.
const ROLE_ROWS = [
  { label: "Bank account", who: "You" },
  { label: "Payments", who: "You" },
  { label: "Hiring approvals", who: "You" },
  { label: "Key decisions", who: "You" },
  { label: "Day-to-day operations", who: "New Dawn, under your direction" },
];

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function E2VisaFranchisePage() {
  return (
    <div data-testid="page-e2-visa-franchise" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2vf-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[800px]">
            <div className="nd-eyebrow">E-2 Visa Franchise</div>
            <h1 data-testid="e2vf-title" className="nd-display">
              The franchisor built for the E-2 visa.{" "}
              <span className="nd-soft">Own and direct a real U.S. business.</span>
            </h1>
            <p className="nd-lead">
              New Dawn Franchising is a multi-vertical franchisor designed for E-2 Treaty Investor Visa investors.
              Choose one of three recurring-revenue franchises: Property Management, Telecom, or Insurance. You manage
              the bank account, make the payments, and make the key decisions. New Dawn implements the day-to-day
              operations under your direction.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e2-fit" data-testid="button-e2vf-why" className="nd-btn nd-btn-ghost">
                Why the E-2 visa? <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2vf-cta" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── BUILT FOR THE E-2 REQUIREMENTS ── */}
      <section data-testid="section-e2vf-builtfor" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Built for E-2</div>
            <h2 className="nd-title">
              Designed around the E-2 requirements.{" "}
              <span className="nd-soft">Structure, operating model and technology.</span>
            </h2>
            <p className="nd-lead">
              Our legal structure, operating model, and proprietary technology all reflect what a credible E-2 petition
              needs — so you start from a strong foundation. (This is informational only, not legal or immigration advice.)
            </p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-6">
            {E2_REQUIREMENTS.map((item) => {
              const Icon = item.icon;
              const isDirect = item.id === "direct";
              return (
                <div
                  key={item.id}
                  data-testid={`card-e2req-${item.id}`}
                  className={
                    "nd-card " +
                    (isDirect ? "grid items-center gap-8 md:col-span-6 md:grid-cols-2 md:gap-12" : "md:col-span-3")
                  }
                >
                  <div>
                    <Icon className={TILE_ICON} strokeWidth={1.5} aria-hidden="true" />
                    <h3 className={TILE_TITLE + " mt-5"}>{item.title}</h3>
                    <p className="nd-body mt-2">{item.desc}</p>
                  </div>

                  {isDirect && (
                    <div className="nd-panel" aria-hidden="true">
                      <div className="pb-2 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
                        Who does what
                      </div>
                      {ROLE_ROWS.map((row) => (
                        <div
                          key={row.label}
                          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[color:var(--nd-line)] py-[9px]"
                        >
                          <span>{row.label}</span>
                          <span className="nd-chip">{row.who}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── VERTICALS ── */}
      <section data-testid="section-e2vf-verticals" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Three verticals</div>
            <h2 className="nd-title">
              Choose your franchise vertical. <span className="nd-soft">Three recurring-revenue industries.</span>
            </h2>
            <p className="nd-lead">
              We selected three industries that lend themselves to recurring revenue, documented operating systems,
              supervisory control, staffing, and renewal-ready reporting — traits that support a credible E-2 business.
            </p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            {VERTICALS.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.id} data-testid={`card-vertical-${v.id}`} className="nd-card flex flex-col">
                  <Icon className={TILE_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <h3 className={TILE_TITLE + " mt-5"}>{v.title}</h3>
                  <p className="nd-body mt-2">{v.desc}</p>
                  <div className="mt-auto pt-6">
                    <Link href={v.href} data-testid={`link-vertical-${v.id}`} className="nd-btn nd-btn-ghost">
                      Explore {v.title} <Arrow />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section data-testid="section-e2vf-faq" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">FAQ</div>
            <h2 className="nd-title">
              Common questions. <span className="nd-soft">Plain answers.</span>
            </h2>
          </div>

          <div className="nd-faq mx-auto mt-12 max-w-3xl">
            {FAQ.map((item) => (
              <details key={item.id} data-testid={`card-faq-${item.id}`}>
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section data-testid="section-e2vf-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className="nd-title">
              Compare the three verticals. <span className="nd-soft">Start with the FDD.</span>
            </h2>
            <p className="nd-lead">
              Request the Franchise Disclosure Document and schedule an intro call. We&rsquo;ll help you compare the three
              verticals and find the strongest fit for your E-2 strategy.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                See the E-2 process <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2vf-cta-bottom" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
