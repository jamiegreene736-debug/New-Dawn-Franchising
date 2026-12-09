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
    "New Dawn Franchising | Property Management Franchise for E-2 Visa Investors — Long-Term Rentals | El Paso, TX",
  description:
    "E-2 visa property management franchise. Own and direct a recurring-revenue long-term rental management business — you manage the bank account and make the payments — while New Dawn implements the day-to-day operations under your direction. Investment from $225,000. FDD available upon request.",
  canonical: "https://www.newdawnfranchising.com/property-management",
  image: "https://www.newdawnfranchising.com/opengraph.jpg",
};

// ─── Section 1 — The business at a glance ─────────────────────────────────────
const GLANCE = [
  {
    icon: Repeat,
    title: "Recurring revenue, not one-time sales",
    desc: "Each property under management generates a monthly management fee for as long as the property owner stays a client — revenue that compounds rather than restarting from zero each month.",
    id: "recurring",
  },
  {
    icon: ClipboardList,
    title: "Documented operating systems",
    desc: "Local execution teams, documented SOPs, and owner-level reporting dashboards give the enterprise the structure, staffing, and supervisory control that support a credible E-2 business.",
    id: "systems",
  },
  {
    icon: ShieldCheck,
    title: "Long-term rental stability",
    desc: "Annual leases mean predictable monthly fees, established tenants, and steady cash flow — rather than the seasonal swings of short-term or vacation rentals.",
    id: "stability",
  },
];

// ─── Section 2 — The fees attached to the management agreement ────────────────
// TODO(client): confirm the exact fee basis (e.g. % of collected monthly rent),
// the leasing/placement fee, and any ancillary fees against the FDD before
// publish. Page copy and the FDD must not contradict — keep generic until
// verified. (See brief Section 2 / placeholders #1 & #2.)
const FEES = [
  {
    icon: Repeat,
    title: "Recurring management fee",
    desc: "Earned every month a property is under management — typically based on the collected monthly rent. This is the compounding core of the model.",
    id: "management-fee",
  },
  {
    icon: KeyRound,
    title: "Leasing / tenant-placement fee",
    desc: "Earned when a new tenant is placed in a managed property.",
    id: "leasing-fee",
  },
  {
    icon: Repeat,
    title: "Lease renewal fee",
    desc: "Earned, where applicable, when an existing tenant renews their lease.",
    id: "renewal-fee",
  },
  {
    icon: Wrench,
    title: "Ancillary fees",
    desc: "Additional fees such as maintenance coordination and application fees may apply, where offered.",
    id: "ancillary-fee",
  },
];

// ─── Section 3 — You direct it, we implement it ─────────────────────────────────────
const OPERATIONS = [
  {
    icon: Users,
    title: "Approved local teams",
    desc: "Day-to-day execution — leasing, tenant relations, rent collection, maintenance coordination, and inspections — is handled by approved operating teams in your market.",
    id: "teams",
  },
  {
    icon: Settings,
    title: "Proprietary technology",
    desc: "Leasing workflows, tenant and owner communication, rent collection, maintenance ticketing, marketing, and lead generation that run around the clock.",
    id: "technology",
  },
  {
    icon: Gauge,
    title: "Owner dashboards",
    desc: "Real-time visibility into doors under management, occupancy, rent collected, management-fee revenue, delinquencies, and staffing — the information you use to supervise and decide.",
    id: "dashboards",
  },
  {
    icon: FileText,
    title: "Client (property-owner) reporting",
    desc: "Your franchise delivers monthly owner statements to the property owners you serve — a standard industry expectation and a driver of client retention.",
    id: "reporting",
  },
  {
    icon: Briefcase,
    title: "Centralized back-office support",
    desc: "Coordinated compliance, accounting, and reporting so you keep executive control without being buried in daily minutiae.",
    id: "back-office",
  },
];

// ─── Section 4 — Roles a property management operation creates ────────────────
// TODO(client): confirm specific roles, headcount targets, and any field-
// inspector role against the FDD / business plan before publish. Do NOT publish
// invented job numbers — USCIS and the consular officer compare them to the
// actual plan. (See brief Section 4 / placeholder #3.)
const JOBS = [
  {
    icon: Building2,
    title: "Property / portfolio managers",
    desc: "Oversee the managed portfolio and the owner relationships behind it.",
    id: "portfolio-managers",
  },
  {
    icon: KeyRound,
    title: "Leasing agents",
    desc: "Market vacancies, screen applicants, and place qualified tenants.",
    id: "leasing-agents",
  },
  {
    icon: Wrench,
    title: "Maintenance coordinators",
    desc: "Triage and coordinate repairs and vendor work across managed properties.",
    id: "maintenance",
  },
  {
    icon: Briefcase,
    title: "Administrative & bookkeeping staff",
    desc: "Owner statements, rent reconciliation, and the day-to-day back office.",
    id: "admin",
  },
];

// ─── Section 5 — Why property management works for E-2 investors ──────────────
const WHY = [
  {
    icon: BadgeCheck,
    title: "You own and direct a real operating business",
    desc: "The foundation of a strong E-2 petition — a genuine, active enterprise under your direction.",
    id: "own-direct",
  },
  {
    icon: Repeat,
    title: "Recurring revenue, not one-time sales",
    desc: "Predictable monthly management fees that compound as your portfolio grows and clients renew.",
    id: "recurring",
  },
  {
    icon: Home,
    title: "Long-term rental stability",
    desc: "Annual leases mean steady cash flow and lower turnover than short-term rentals.",
    id: "stability",
  },
  {
    icon: Users,
    title: "Creates U.S. jobs",
    desc: "Helps demonstrate the enterprise is not marginal and contributes to the local economy.",
    id: "jobs",
  },
  {
    icon: LineChart,
    title: "Auditable management trail",
    desc: "Owner dashboards and reporting create a clean record of your active oversight, supporting visa renewals.",
    id: "auditable",
  },
  {
    icon: Settings,
    title: "You direct; local teams execute",
    desc: "New Dawn implements the day-to-day operations under your direction while you set strategy, approve key decisions, manage the bank account, make the payments, and supervise performance through your owner dashboard — executive control without the daily minutiae.",
    id: "direct",
  },
  {
    icon: Gauge,
    title: "Proprietary technology included",
    desc: "Built for E-2 investor oversight — not off-the-shelf software.",
    id: "technology",
  },
  {
    icon: ShieldCheck,
    title: "You hold financial control",
    desc: "You control the franchise's bank accounts, approve major expenditures, and direct hiring and strategy — the substantive 'develop and direct' role the E-2 visa requires.",
    id: "control",
  },
  {
    icon: Briefcase,
    title: "Structured to meet E-2 capital requirements",
    desc: "Franchise investment from $225,000, backed by in-house E-2 immigration, finance, real estate, and legal professionals.",
    id: "capital",
  },
];

// ─── Section 6 — How it works ─────────────────────────────────────────────────
const STEPS: Array<{
  tag: string;
  title: string;
  desc: string;
  panel: { title: string; rows: Array<[string, string]> };
}> = [
  {
    tag: "Invest",
    title: "Invest in your property management franchise",
    desc: "Acquire your New Dawn Property Management franchise starting at $225,000. The structured investment is designed to meet E-2 visa capital requirements and gives you a real, operating business.",
    panel: {
      title: "What it covers",
      rows: [
        ["Franchise license", "Covered"],
        ["Training", "Covered"],
        ["Technology platform access", "Covered"],
        ["Operational setup", "Covered"],
      ],
    },
  },
  {
    tag: "Apply",
    title: "Apply for your E-2 visa",
    desc: "Our partner immigration attorneys guide you through the application. You own and direct a legitimate U.S. property management enterprise — the foundation of your petition.",
    panel: {
      title: "E-2 application",
      rows: [
        ["Your role", "Owner and director"],
        ["Application guidance", "Partner attorneys"],
        ["Decision", "Consular officers and USCIS"],
      ],
    },
  },
  {
    tag: "Launch",
    title: "Local teams launch operations",
    desc: "Approved operating teams handle leasing, tenant relations, and maintenance while you oversee performance through your owner dashboard.",
    panel: {
      title: "Day-to-day",
      rows: [
        ["Leasing", "Local team"],
        ["Tenant relations", "Local team"],
        ["Maintenance", "Local team"],
        ["Performance oversight", "You"],
      ],
    },
  },
  {
    tag: "Grow",
    title: "Grow your portfolio",
    desc: "As your doors under management and recurring fee income grow, you scale the team, build equity, and maintain executive control.",
    panel: {
      title: "Owner dashboard",
      rows: [
        ["Doors under management", "Real-time"],
        ["Occupancy", "Real-time"],
        ["Rent collected", "Real-time"],
        ["Management-fee revenue", "Real-time"],
      ],
    },
  },
];

// ─── Section 8 — Investor fit ─────────────────────────────────────────────────
// TODO(client): add any additional investor-fit criteria you want surfaced.
// (See brief Section 8 / placeholder #4.)
const FIT = [
  "Want a recurring-revenue business with stable, compounding monthly income",
  "Are comfortable directing a local service operation with a hands-on team",
  "Value real estate as a familiar, tangible business category",
];

// ─── At a glance — stat strip (facts repeated from the sections below) ───────
const STATS = [
  { value: "From $225,000", label: "Franchise investment" },
  {
    value: "Monthly",
    label: "A management fee for each property under management, for as long as the owner stays a client",
  },
  { value: "Annual leases", label: "Long-term rentals with established tenants — not short-term or vacation rentals" },
];

// ─── You direct / we handle — the split shown above the operations tiles ─────
const YOU_DIRECT = [
  "Set direction and strategy",
  "Approve key decisions and major expenditures",
  "Manage the bank account and make the payments",
  "Direct hiring",
  "Supervise performance through your owner dashboard",
];

const WE_HANDLE = [
  "Leasing and tenant relations",
  "Rent collection",
  "Maintenance coordination and inspections",
  "Coordinated compliance, accounting, and reporting",
];

// Generic illustration for the "doors under management" tile — no real data.
const DOORS_PANEL: Array<[string, string]> = [
  ["Unit 1", "Under management"],
  ["Unit 2", "Under management"],
  ["Unit 3", "Tenant placed"],
  ["Unit 4", "Lease renewed"],
];

// ─── Section 9 — FAQ ──────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "What does the Property Management franchise actually do?",
    a: "It manages residential long-term rentals on behalf of property owners — handling leasing, rent collection, tenant relations, maintenance coordination, and owner reporting — under ongoing management agreements.",
  },
  {
    q: "Where does the recurring revenue come from?",
    a: "Each property owner signs a management agreement. The franchise earns a recurring monthly management fee for every property under management, plus leasing fees when tenants are placed, so revenue builds as the portfolio grows and clients renew.",
  },
  {
    q: "Do I have to run the day-to-day myself?",
    a: "No. You are the owner and director. New Dawn implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.",
  },
  {
    q: "Is this long-term rentals or short-term/vacation rentals?",
    a: "Long-term rentals — annual leases with established tenants. This provides steadier monthly income and lower turnover than short-term or vacation rentals.",
  },
  {
    q: "How does this support my E-2 visa?",
    a: "It's a real, operating business that you own and direct, generates recurring revenue, and employs U.S. workers — characteristics that support a credible E-2 petition and produce an auditable record for renewals. New Dawn does not provide legal or immigration advice or guarantee any visa outcome.",
  },
  {
    q: "Do I have to live in El Paso?",
    a: "No. New Dawn is headquartered in El Paso, Texas, but qualified E-2 owners can live elsewhere in the United States while maintaining executive oversight.",
  },
  {
    q: "How much do I invest?",
    a: "Property Management franchise investment starts at $225,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.",
  },
];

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

function usePropertyManagementSeo() {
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

export default function PropertyManagementPage() {
  usePropertyManagementSeo();

  return (
    <div data-testid="page-property-management" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-pm-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>Property management</SectionEyebrow>
            <h1 data-testid="pm-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              Recurring-revenue property management.
              <span className="nd-soft">You direct it. We implement it.</span>
            </h1>
            <p data-testid="pm-hero-subtitle" className="nd-lead">
              A real, operating U.S. property management business built around long-term rental contracts. It is
              structured so you own and direct the enterprise — managing the bank account, making the payments, and
              making the key decisions — while New Dawn implements the day-to-day operations under your direction,
              exactly as the E-2 visa requires.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                See how it works <span aria-hidden="true">→</span>
              </a>
              <Link href="/request-fdd" data-testid="button-pm-hero-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              Prefer to talk first?{" "}
              <Link href="/contact" data-testid="button-pm-hero-call" className={INLINE_LINK}>
                Schedule an intro call
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — The business at a glance ── */}
      <section data-testid="section-pm-glance" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="At a glance"
            titleTestId="pm-glance-title"
            title="Long-term rental management."
            soft="Built on recurring revenue."
          >
            The New Dawn Property Management franchise manages residential rental properties on behalf of property
            owners under ongoing management agreements — handling leasing, rent collection, tenant relations,
            maintenance coordination, and owner reporting. It is a genuine operating enterprise with documented
            systems, staffing, supervisory control, and renewal-ready reporting.
          </SectionIntro>

          <div className="nd-stats mt-14">
            {STATS.map((s) => (
              <div key={s.value}>
                <div className="nd-stat-value">{s.value}</div>
                <div className="nd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="nd-bento nd-bento-3 mt-14">
            {GLANCE.map((g) => (
              <Tile key={g.id} testId={`card-pm-glance-${g.id}`} icon={g.icon} title={g.title} desc={g.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts: where the revenue comes from ── */}
      <section data-testid="section-pm-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Revenue"
            titleTestId="pm-contracts-title"
            title="The contracts behind the recurring revenue."
            soft="One agreement, several fees."
          >
            Each property owner signs an ongoing property management agreement appointing your franchise to manage
            their rental. This is the engine of the business and the source of recurring revenue — and it carries
            several fees.
          </SectionIntro>

          <div className="nd-bento nd-bento-2 mt-14">
            {FEES.map((f) => (
              <Tile key={f.id} testId={`card-pm-fee-${f.id}`} icon={f.icon} title={f.title} desc={f.desc} />
            ))}

            {/* The growth metric: doors under management */}
            <div
              data-testid="card-pm-doors"
              className="nd-card grid items-center gap-8 md:col-span-2 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12"
            >
              <div>
                <SectionEyebrow>The growth metric</SectionEyebrow>
                <h3 className="nd-subtitle mt-5">Doors under management</h3>
                <p className="nd-body mt-3">
                  In property management, the asset that builds value is the number of &ldquo;doors&rdquo; (units)
                  under management. Each door added increases recurring monthly fee income, so the business compounds
                  as the portfolio grows and clients renew — rather than restarting from zero each month.
                </p>
              </div>
              <MockPanel title="Portfolio" rows={DOORS_PANEL} />
            </div>
          </div>

          {/* Why this matters for E-2 */}
          <Note testId="pm-contracts-e2-note" label="Why this matters for E-2:">
            Recurring contractual revenue across a portfolio of managed properties demonstrates that the enterprise is
            real, active, and capable of generating more than a marginal living — and it produces a clean, auditable
            record of ongoing business activity that supports visa renewals.
          </Note>
        </div>
      </section>

      {/* ── SECTION 3 — You direct it, we implement it ── */}
      <section data-testid="section-pm-operations" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Who does what"
            titleTestId="pm-operations-title"
            title="You direct the business."
            soft="New Dawn implements the day-to-day operations."
          >
            You are the owner and director. New Dawn implements the day-to-day operations under your direction so you
            maintain executive control without being buried in daily minutiae. You set direction, review performance,
            approve key decisions, manage the bank account, and make the payments — the &ldquo;own and direct&rdquo;
            structure the E-2 visa is built around. New Dawn does not own, control, or direct your business.
          </SectionIntro>

          {/* Split tile: owner's role / New Dawn's role */}
          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>Owner</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">You direct</h3>
              <ul className="nd-check-list mt-5">
                {YOU_DIRECT.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>New Dawn</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">We handle, under your direction</h3>
              <ul className="nd-check-list mt-5">
                {WE_HANDLE.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-bento nd-bento-3 mt-[6px]">
            {OPERATIONS.map((o) => (
              <Tile key={o.id} testId={`card-pm-operation-${o.id}`} icon={o.icon} title={o.title} desc={o.desc} />
            ))}

            {/* ★ Real estate licensing — vertical-specific compliance note. */}
            {/* TODO(client): confirm exactly how the franchise handles state real-estate
                broker licensing for residential property management (e.g. operated under
                NDF's in-house licensing, a designated broker per market, or franchisee-
                held licensing) and finalize this copy so it is accurate and compliant.
                (See brief placeholder #6 — this is specific to Property Management.) */}
            <div data-testid="pm-licensing-note" className="nd-card p-6 md:p-7">
              <BadgeCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
              <h3 className={`mt-5 ${TILE_TITLE}`}>Licensing handled for you.</h3>
              <p className="nd-body mt-2">
                In many U.S. states, residential property management is performed under a licensed real estate broker.
                New Dawn structures each market so operations are conducted in compliance with applicable state
                licensing requirements — so you can focus on directing the business.
              </p>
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
              eyebrow="U.S. jobs"
              titleTestId="pm-jobs-title"
              title="How the business creates American jobs."
              soft="As the portfolio grows, the team grows with it."
            >
              A New Dawn Property Management franchise is staffed to operate as a real business, which means it employs
              people in the United States. As the portfolio of doors under management grows, the team grows with it. A
              typical operation supports roles such as:
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile key={j.id} testId={`card-pm-job-${j.id}`} icon={j.icon} title={j.title} desc={j.desc} />
              ))}
            </div>
          </div>

          <Note testId="pm-jobs-e2-note" label="Why this matters for E-2:">
            One of the central E-2 requirements is that the business not be &ldquo;marginal&rdquo; — it must do more
            than provide a minimal living for the investor's family. A property management operation that employs U.S.
            workers and generates recurring revenue directly addresses this, contributing to the local economy and
            demonstrating the enterprise's real economic impact.
          </Note>
        </div>
      </section>

      {/* ── SECTION 5 — Why property management works for E-2 investors ── */}
      <section data-testid="section-pm-why" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="E-2 fit"
            titleTestId="pm-why-title"
            title="Why property management works for E-2 investors."
            soft="A real, operating, owner-directed business."
          >
            The vertical maps to what{" "}
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              the E-2 visa process
            </Link>{" "}
            actually requires — a real, operating, owner-directed business that is substantial and not marginal. Backed
            by in-house E-2 immigration, finance, real estate, and legal professionals, and part of the New Dawn
            Franchising Group of Companies&trade;.
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {WHY.map((w) => (
              <Tile key={w.id} testId={`card-pm-why-${w.id}`} icon={w.icon} title={w.title} desc={w.desc} />
            ))}
          </div>

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="pm-why-compliance-note">
            Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by
            U.S. consular officers and USCIS based on each individual petition. The Property Management vertical is
            structured to support — never to guarantee — a strong E-2 case.
          </Note>
        </div>
      </section>

      {/* ── SECTION 6 — How it works ── */}
      <section id="how-it-works" data-testid="section-pm-how" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <SectionIntro
            eyebrow="How it works"
            titleTestId="pm-how-title"
            title="From investment"
            soft="to a growing portfolio."
          />

          <ol className="nd-steps mt-14">
            {STEPS.map((s, i) => (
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
                  <MockPanel title={s.panel.title} rows={s.panel.rows} />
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
            eyebrow="Investment"
            titleTestId="pm-investment-title"
            title="A substantial, at-risk investment."
            soft="Structured for E-2."
          />

          <div className="nd-card-white mx-auto mt-14 max-w-[880px] py-2">
            <dl className="divide-y divide-[color:var(--nd-line)]">
              <div
                data-testid="card-pm-investment-amount"
                className="grid items-baseline gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>Franchise investment from</dt>
                <dd className="nd-stat-value">$225,000</dd>
              </div>
              <div
                data-testid="card-pm-investment-includes"
                className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>What it covers</dt>
                <dd className="nd-body">
                  Your franchise license, training, technology platform access, and operational setup. Financing options
                  are available through affiliated lending partners.
                </dd>
              </div>
              <div className="grid gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8">
                <dt className={ROW_LABEL}>E-2 requirement</dt>
                <dd className="nd-body">
                  The E-2 visa requires a substantial, at-risk investment in a U.S. business. The Property Management
                  vertical is structured specifically to meet this requirement. Full details are provided in the
                  Franchise Disclosure Document (FDD).
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Is property management the right vertical for you? ── */}
      <section data-testid="section-pm-fit" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Fit"
            titleTestId="pm-fit-title"
            title="Is this the right vertical for you?"
            soft="We compare all three during discovery."
          />

          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>A likely fit</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">Property Management tends to fit investors who&hellip;</h3>
              <ul className="nd-check-list mt-5">
                {FIT.map((item, i) => (
                  <li key={i} data-testid={`pm-fit-item-${i}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>One of three New Dawn verticals</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">Not sure yet?</h3>
              <p className="nd-body mt-5">
                During discovery, we compare Property Management against Telecom and Insurance based on your goals,
                market fit, investment preferences, and E-2 strategy, and walk you through the strongest fit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-pm-faq" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="FAQ"
            titleTestId="pm-faq-title"
            title="Property management,"
            soft="answered."
          />

          <div className="mx-auto mt-12 max-w-[760px] border-t border-[color:var(--nd-line)]">
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((f, i) => (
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
            <SectionEyebrow>Next step</SectionEyebrow>
            <h2 data-testid="pm-cta-title" className="nd-title max-w-[820px]">
              Direct a recurring-revenue property management business in the U.S.
              <span className="nd-soft">Start with the FDD and an intro call.</span>
            </h2>
            <p className="nd-lead">
              Request the FDD and schedule an intro call to see whether the Property Management vertical fits your E-2
              goals.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/request-fdd" data-testid="button-pm-cta-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-pm-cta-brochure"
              />
              <a data-testid="button-pm-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                Call {COMPANY.phone}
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
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">Important disclaimer</div>
          <p className="nd-fine mt-2 max-w-[92ch]">
            This page is for informational purposes only and is not an offer to sell or the solicitation of an offer
            to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance
            with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is
            registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal or immigration
            advice and does not guarantee any E-2 visa approval or any financial result. Prospective investors should
            consult independent legal, immigration, and financial advisors.
          </p>
        </div>
      </section>
    </div>
  );
}
