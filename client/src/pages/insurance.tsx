import { useEffect } from "react";
import {
  BadgeCheck,
  Briefcase,
  ClipboardList,
  FileText,
  Gauge,
  Handshake,
  LineChart,
  MapPin,
  Phone,
  Repeat,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  UserCheck,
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
    "New Dawn Franchising | Insurance Franchise for E-2 Visa Investors — Recurring Commission Revenue | El Paso, TX",
  description:
    "E-2 visa insurance franchise. Own and direct a recurring-revenue insurance agency — you manage the bank account and make the payments — while New Dawn's licensed team implements the day-to-day operations under your direction. Investment from $225,000. FDD available upon request.",
  canonical: "https://www.newdawnfranchising.com/insurance",
  image: "https://www.newdawnfranchising.com/opengraph.jpg",
};

// ─── Section 1 — The business at a glance ─────────────────────────────────────
const GLANCE = [
  {
    icon: Repeat,
    title: "Recurring revenue, not one-time sales",
    desc: "Every policy your agency writes earns commission again at each renewal for as long as the client stays insured — income that compounds rather than restarting from zero each year.",
    id: "recurring",
  },
  {
    icon: ClipboardList,
    title: "Documented, supervised systems",
    desc: "Licensed producers, documented operating systems, compliant supervision, and owner-level reporting dashboards give the enterprise the structure that supports a credible E-2 business.",
    id: "systems",
  },
  {
    icon: ShieldCheck,
    title: "A sticky, high-retention book",
    desc: "High client retention produces predictable, compounding commission income year after year — a renewing book of business rather than seasonal swings.",
    id: "retention",
  },
];

// ─── Section 2 — The contracts: where the revenue comes from ──────────────────
// TODO(client): confirm lines of business, agency structure (independent multi-
// carrier vs. captive/branded), whether carriers are named, and the exact
// commission components (new-business %, renewal, contingent/bonus) against the
// FDD before publish. Page copy and the FDD must not contradict — keep generic
// until verified. (See brief Section 2 / placeholders #1–#3.)
const COMMISSIONS = [
  {
    icon: FileText,
    title: "New-business commission",
    desc: "Earned when a policy is first written — typically a percentage of first-year premium.",
    id: "new-business",
  },
  {
    icon: Repeat,
    title: "Recurring renewal commission",
    desc: "Earned each time the policy renews, for as long as the client stays insured. This is the compounding core of the model.",
    id: "renewal",
  },
  {
    icon: TrendingUp,
    title: "Contingent / bonus commissions",
    desc: "Where applicable, carriers may pay additional commissions based on volume or retention performance.",
    id: "contingent",
  },
];

// ─── Section 3 — You direct it, we implement it ─────────────────────────────────────
const OPERATIONS = [
  {
    icon: UserCheck,
    title: "Licensed local teams",
    desc: "Day-to-day execution — quoting, sales, account management, customer service, and policy processing — is handled by licensed producers and support staff in your market.",
    id: "teams",
  },
  {
    icon: Settings,
    title: "Proprietary technology",
    desc: "Quoting and sales workflows, client communication, policy servicing, renewals, marketing, and lead generation that run around the clock.",
    id: "technology",
  },
  {
    icon: Gauge,
    title: "Owner dashboards",
    desc: "Real-time visibility into policies in force, new business, renewals, retention, commission revenue, and staffing — the information you use to supervise and decide.",
    id: "dashboards",
  },
  {
    icon: Briefcase,
    title: "Compliant supervision & back-office",
    desc: "Coordinated carrier relationships, licensing compliance, and reporting so you keep executive control without being buried in daily minutiae.",
    id: "back-office",
  },
];

// ─── Section 4 — Roles an insurance agency creates ────────────────────────────
// TODO(client): confirm specific roles, headcount targets, and licensing makeup
// against the FDD / business plan before publish. Do NOT publish invented job
// numbers — USCIS and the consular officer compare them to the actual plan.
// (See brief Section 4 / placeholder #4.)
const JOBS = [
  {
    icon: UserCheck,
    title: "Licensed insurance producers / agents",
    desc: "Quote, sell, and advise clients — the regulated, revenue-generating front line.",
    id: "producers",
  },
  {
    icon: Handshake,
    title: "Account managers",
    desc: "Own client relationships and drive the renewals that compound the book.",
    id: "account-managers",
  },
  {
    icon: Users,
    title: "Customer service representatives",
    desc: "Policy servicing and day-to-day client support that keeps retention high.",
    id: "service",
  },
  {
    icon: Briefcase,
    title: "Administrative & processing staff",
    desc: "Policy processing, documentation, and the day-to-day back office.",
    id: "admin",
  },
];

// ─── Section 5 — Why insurance works for E-2 investors ────────────────────────
const WHY = [
  {
    icon: BadgeCheck,
    title: "You own and direct a real operating business",
    desc: "The foundation of a strong E-2 petition — a genuine, active, regulated enterprise under your direction.",
    id: "own-direct",
  },
  {
    icon: Repeat,
    title: "Recurring revenue, not one-time sales",
    desc: "Renewal commissions that compound as your book of business grows and retains.",
    id: "recurring",
  },
  {
    icon: ShieldCheck,
    title: "Sticky, high-retention income",
    desc: "Once written, a well-serviced policy renews year after year.",
    id: "retention",
  },
  {
    icon: Users,
    title: "Creates U.S. jobs",
    desc: "Including licensed producers — helps demonstrate the enterprise is not marginal and contributes to the local economy.",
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
    title: "You direct; licensed teams execute",
    desc: "Licensed local teams handle the regulated, day-to-day execution while you set strategy, approve key decisions, and supervise performance through your owner dashboard — executive control without the daily minutiae.",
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
    desc: "You control the agency's bank accounts, approve major expenditures, and direct hiring and strategy — the substantive 'develop and direct' role the E-2 visa requires.",
    id: "control",
  },
  {
    icon: Briefcase,
    title: "Structured to meet E-2 capital requirements",
    desc: "Franchise investment from $225,000, backed by in-house E-2 immigration, finance, and legal professionals.",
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
    title: "Invest in your insurance franchise",
    desc: "Acquire your New Dawn Insurance franchise starting at $225,000. The structured investment is designed to meet E-2 visa capital requirements and gives you a real, operating business.",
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
    desc: "Our partner immigration attorneys guide you through the application. You own and direct a legitimate U.S. insurance agency — the foundation of your petition.",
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
    desc: "Approved, licensed operating teams handle quoting, sales, and policy servicing while you oversee performance through your owner dashboard.",
    panel: {
      title: "Day-to-day",
      rows: [
        ["Quoting", "Licensed team"],
        ["Sales", "Licensed team"],
        ["Policy servicing", "Licensed team"],
        ["Performance oversight", "You"],
      ],
    },
  },
  {
    tag: "Grow",
    title: "Grow your book of business",
    desc: "As your policies in force and renewal commission income grow, you scale the team, build equity, and maintain executive control.",
    panel: {
      title: "Owner dashboard",
      rows: [
        ["Policies in force", "Real-time"],
        ["New business", "Real-time"],
        ["Renewals", "Real-time"],
        ["Commission revenue", "Real-time"],
      ],
    },
  },
];

// ─── Section 8 — Investor fit ─────────────────────────────────────────────────
// TODO(client): add any additional investor-fit criteria you want surfaced.
// (See brief Section 8 / placeholder #5.)
const FIT = [
  "Want a recurring-revenue business with sticky, high-retention income",
  "Are comfortable directing a sales-and-service operation with a licensed team",
  "Value a regulated, established business category with durable demand",
];

// ─── At a glance — stat strip (facts repeated from the sections below) ───────
const STATS = [
  { value: "From $225,000", label: "Franchise investment" },
  {
    value: "Every renewal",
    label: "Each policy earns commission again at each renewal, for as long as the client stays insured",
  },
  { value: "Licensed team", label: "The regulated activities are performed by licensed producers" },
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
  "Quoting and sales",
  "Account management and customer service",
  "Policy processing",
  "Carrier relationships, licensing compliance, and reporting",
];

// Generic illustration for the "book of business" tile — no real data.
const BOOK_PANEL: Array<[string, string]> = [
  ["Policy 1", "In force"],
  ["Policy 2", "Renewed"],
  ["Policy 3", "In force"],
  ["Policy 4", "New business"],
];

// ─── Section 9 — FAQ ──────────────────────────────────────────────────────────
// TODO(client): finalize the "what does it sell" and producer-licensing answers
// once lines of business and the licensing structure are confirmed. (See brief
// placeholders #1 & #6.)
const FAQS = [
  {
    q: "What does the Insurance franchise actually sell?",
    a: "The agency sells and services insurance policies on behalf of established carriers under New Dawn's agency appointments. The specific lines of business are detailed during discovery and in the Franchise Disclosure Document.",
  },
  {
    q: "Where does the recurring revenue come from?",
    a: "Each policy earns a commission when written and a renewal commission every time it renews. Because well-serviced policies retain at high rates, the book of business produces compounding annual income as it grows.",
  },
  {
    q: "Do I have to be a licensed insurance agent myself?",
    a: "Insurance is a regulated, licensed business, and the regulated activities are performed by licensed producers. You direct the business and supervise performance; licensed team members carry the producer licensing. New Dawn structures each agency so operations are conducted in compliance with applicable state licensing requirements.",
  },
  {
    q: "Do I have to run the day-to-day myself?",
    a: "No. You are the owner and director. New Dawn's licensed local team implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.",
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
    a: "Insurance franchise investment starts at $225,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.",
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

function useInsuranceSeo() {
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

export default function InsurancePage() {
  useInsuranceSeo();

  return (
    <div data-testid="page-insurance" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-insurance-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[920px] gap-6">
            <SectionEyebrow>Insurance</SectionEyebrow>
            <h1 data-testid="insurance-hero-title" className="nd-display text-[length:clamp(38px,5.2vw,60px)]">
              A recurring-revenue insurance agency.
              <span className="nd-soft">You direct it. Our licensed team implements it.</span>
            </h1>
            <p data-testid="insurance-hero-subtitle" className="nd-lead">
              A real, operating U.S. insurance agency built around a renewing book of business. It is structured so
              you own and direct the enterprise, managing the bank account, making the payments, and making the key
              decisions, while New Dawn's licensed team implements the day-to-day operations under your direction,
              exactly as the E-2 visa requires.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#how-it-works" className="nd-btn nd-btn-ghost">
                See how it works <span aria-hidden="true">→</span>
              </a>
              <Link href="/request-fdd" data-testid="button-insurance-hero-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <span aria-hidden="true">→</span>
              </Link>
            </div>
            <p className="nd-fine">
              Prefer to talk first?{" "}
              <Link href="/contact" data-testid="button-insurance-hero-call" className={INLINE_LINK}>
                Schedule an intro call
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 1 — The business at a glance ── */}
      <section data-testid="section-insurance-glance" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="At a glance"
            titleTestId="insurance-glance-title"
            title="An insurance agency."
            soft="Built on recurring commission revenue."
          >
            The New Dawn Insurance franchise operates as an insurance agency — selling and servicing policies on
            behalf of established carriers and earning commission revenue on the policies it places and keeps in
            force. It is a genuine operating enterprise with documented systems, licensed staffing, supervisory
            control, and renewal-ready reporting.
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
              <Tile key={g.id} testId={`card-insurance-glance-${g.id}`} icon={g.icon} title={g.title} desc={g.desc} />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — The contracts: where the revenue comes from ── */}
      <section data-testid="section-insurance-contracts" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Revenue"
            titleTestId="insurance-contracts-title"
            title="Two layers of contracts,"
            soft="working together."
          >
            The Insurance vertical earns money through carrier appointments upstream and client policies downstream —
            the combination that turns each sale into compounding, renewable income.
          </SectionIntro>

          {/* Upstream / downstream */}
          <div className="nd-bento nd-bento-2 mt-14">
            <div data-testid="card-insurance-upstream" className="nd-card">
              <span className="nd-step-tag">
                <span>01</span>
                Upstream
              </span>
              <h3 className="nd-subtitle mt-5">Carrier appointments</h3>
              <p className="nd-body mt-3">
                New Dawn maintains the agency relationships and carrier appointments that allow the franchise to
                represent and sell insurance products. Your franchise sells under these established appointments — so
                you start with credible products and competitive options rather than building carrier relationships
                from scratch.
              </p>
            </div>

            <div data-testid="card-insurance-downstream" className="nd-card">
              <span className="nd-step-tag">
                <span>02</span>
                Downstream
              </span>
              <h3 className="nd-subtitle mt-5">Client policies</h3>
              <p className="nd-body mt-3">
                Each policy your agency writes generates commission revenue — at issue and again at every renewal — for
                as long as the client stays insured.
              </p>
            </div>
          </div>

          {/* Commission components */}
          <div className="nd-bento nd-bento-3 mt-[6px]">
            {COMMISSIONS.map((c) => (
              <Tile
                key={c.id}
                testId={`card-insurance-commission-${c.id}`}
                icon={c.icon}
                title={c.title}
                desc={c.desc}
              />
            ))}
          </div>

          {/* The growth metric: the book of business */}
          <div
            data-testid="card-insurance-book"
            className="nd-card mt-[6px] grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,340px)] md:gap-12"
          >
            <div>
              <SectionEyebrow>The growth metric</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">The book of business</h3>
              <p className="nd-body mt-3">
                In insurance, the asset that builds value is the &ldquo;book of business&rdquo; — the policies in
                force and the clients behind them. Because renewal commissions recur and high retention compounds,
                the agency builds a base of predictable annual income that grows as the book grows, rather than
                restarting from zero each year. Retention rate is the key driver of value.
              </p>
            </div>
            <MockPanel title="Book of business" rows={BOOK_PANEL} />
          </div>

          {/* Why this matters for E-2 */}
          <Note testId="insurance-contracts-e2-note" label="Why this matters for E-2:">
            Recurring commission revenue across a renewing book of business demonstrates that the enterprise is real,
            active, and capable of generating more than a marginal living — and it produces a clean, auditable record
            of ongoing business activity that supports visa renewals.
          </Note>
        </div>
      </section>

      {/* ── SECTION 3 — You direct it, we implement it ── */}
      <section data-testid="section-insurance-operations" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Who does what"
            titleTestId="insurance-operations-title"
            title="You direct the business."
            soft="New Dawn's licensed team implements the day-to-day operations."
          >
            You are the owner and director. New Dawn implements the day-to-day operations under your direction so you
            maintain executive control without being buried in daily minutiae. You set direction, review performance,
            approve key decisions, manage the bank account, and make the payments while the licensed team implements
            the regulated, day-to-day work. This is the &ldquo;own and direct&rdquo; structure the E-2 visa is built
            around. New Dawn does not own, control, or direct your business.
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
              <h3 className="nd-subtitle mt-5">Our licensed team handles, under your direction</h3>
              <ul className="nd-check-list mt-5">
                {WE_HANDLE.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="nd-bento nd-bento-2 mt-[6px]">
            {OPERATIONS.map((o) => (
              <Tile
                key={o.id}
                testId={`card-insurance-operation-${o.id}`}
                icon={o.icon}
                title={o.title}
                desc={o.desc}
              />
            ))}

            {/* ★ Producer licensing — vertical-specific compliance note. */}
            {/* TODO(client): confirm exactly how the franchise handles state insurance
                producer / agency licensing (e.g. licensed producers on staff, operated
                under NDF's agency license, and/or the path for the owner to obtain
                licensing) and finalize this copy so it is accurate and compliant.
                (See brief placeholder #6 — this is the insurance parallel to the
                real-estate broker requirement on the Property Management page.) */}
            <div data-testid="insurance-licensing-note" className="nd-card p-6 md:col-span-2 md:p-7">
              <BadgeCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.6} aria-hidden="true" />
              <h3 className={`mt-5 ${TILE_TITLE}`}>Licensing handled for you.</h3>
              <p className="nd-body mt-2 max-w-[80ch]">
                Insurance sales are state-regulated and performed by licensed producers. New Dawn structures each
                agency so the regulated activities are carried out under appropriate producer and agency licensing —
                so you can focus on directing the business.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 4 — How it creates jobs ── */}
      <section data-testid="section-insurance-jobs" className="nd-section">
        <div className="nd-container">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
            <SectionIntro
              align="left"
              eyebrow="U.S. jobs"
              titleTestId="insurance-jobs-title"
              title="How the business creates American jobs."
              soft="As the book of business grows, the team grows with it."
            >
              A New Dawn Insurance franchise is staffed to operate as a real, regulated business, which means it
              employs people in the United States. As the book of business grows, the team grows with it. A typical
              operation supports roles such as:
            </SectionIntro>

            <div className="nd-bento content-start sm:grid-cols-2">
              {JOBS.map((j) => (
                <Tile key={j.id} testId={`card-insurance-job-${j.id}`} icon={j.icon} title={j.title} desc={j.desc} />
              ))}
            </div>
          </div>

          <Note testId="insurance-jobs-e2-note" label="Why this matters for E-2:">
            One of the central E-2 requirements is that the business not be &ldquo;marginal&rdquo; — it must do more
            than provide a minimal living for the investor's family. An insurance agency that employs U.S. workers
            (including licensed producers) and generates recurring commission revenue directly addresses this,
            contributing to the local economy and demonstrating the enterprise's real economic impact.
          </Note>
        </div>
      </section>

      {/* ── SECTION 5 — Why insurance works for E-2 investors ── */}
      <section data-testid="section-insurance-why" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="E-2 fit"
            titleTestId="insurance-why-title"
            title="Why insurance works for E-2 investors."
            soft="A real, operating, owner-directed business."
          >
            The vertical maps to what{" "}
            <Link href="/e-2-visa-process" className={INLINE_LINK}>
              the E-2 visa process
            </Link>{" "}
            actually requires — a real, operating, owner-directed business that is substantial and not marginal. Backed
            by in-house E-2 immigration, finance, and legal professionals, and part of the New Dawn Franchising Group of
            Companies&trade;.
          </SectionIntro>

          <div className="nd-bento nd-bento-3 mt-14">
            {WHY.map((w) => (
              <Tile key={w.id} testId={`card-insurance-why-${w.id}`} icon={w.icon} title={w.title} desc={w.desc} />
            ))}
          </div>

          {/* Compliance callout — approval is never guaranteed (DOS / USCIS decide). */}
          <Note testId="insurance-why-compliance-note">
            Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by
            U.S. consular officers and USCIS based on each individual petition. The Insurance vertical is structured
            to support — never to guarantee — a strong E-2 case.
          </Note>
        </div>
      </section>

      {/* ── SECTION 6 — How it works ── */}
      <section id="how-it-works" data-testid="section-insurance-how" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <SectionIntro
            eyebrow="How it works"
            titleTestId="insurance-how-title"
            title="From investment"
            soft="to a growing book of business."
          />

          <ol className="nd-steps mt-14">
            {STEPS.map((s, i) => (
              <li
                key={s.tag}
                data-testid={`card-insurance-step-${i + 1}`}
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
      <section data-testid="section-insurance-investment" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Investment"
            titleTestId="insurance-investment-title"
            title="A substantial, at-risk investment."
            soft="Structured for E-2."
          />

          <div className="nd-card-white mx-auto mt-14 max-w-[880px] py-2">
            <dl className="divide-y divide-[color:var(--nd-line)]">
              <div
                data-testid="card-insurance-investment-amount"
                className="grid items-baseline gap-2 py-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8"
              >
                <dt className={ROW_LABEL}>Franchise investment from</dt>
                <dd className="nd-stat-value">$225,000</dd>
              </div>
              <div
                data-testid="card-insurance-investment-includes"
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
                  The E-2 visa requires a substantial, at-risk investment in a U.S. business. The Insurance vertical is
                  structured specifically to meet this requirement. Full details are provided in the Franchise Disclosure
                  Document (FDD).
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Is insurance the right vertical for you? ── */}
      <section data-testid="section-insurance-fit" className="nd-section">
        <div className="nd-container">
          <SectionIntro
            eyebrow="Fit"
            titleTestId="insurance-fit-title"
            title="Is this the right vertical for you?"
            soft="We compare all three during discovery."
          />

          <div className="nd-bento nd-bento-2 mt-14">
            <div className="nd-card">
              <SectionEyebrow>A likely fit</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">Insurance tends to fit investors who&hellip;</h3>
              <ul className="nd-check-list mt-5">
                {FIT.map((item, i) => (
                  <li key={i} data-testid={`insurance-fit-item-${i}`}>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="nd-card">
              <SectionEyebrow>One of three New Dawn verticals</SectionEyebrow>
              <h3 className="nd-subtitle mt-5">Not sure yet?</h3>
              <p className="nd-body mt-5">
                During discovery, we compare Insurance against Property Management and Telecom based on your goals,
                market fit, investment preferences, and E-2 strategy, and walk you through the strongest fit.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-insurance-faq" className="nd-section-alt">
        <div className="nd-container">
          <SectionIntro eyebrow="FAQ" titleTestId="insurance-faq-title" title="Insurance," soft="answered." />

          <div className="mx-auto mt-12 max-w-[760px] border-t border-[color:var(--nd-line)]">
            <Accordion type="single" collapsible className="w-full">
              {FAQS.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`insurance-faq-item-${i}`}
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
      <section data-testid="section-insurance-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-5 py-12 text-center md:py-16">
            <SectionEyebrow>Next step</SectionEyebrow>
            <h2 data-testid="insurance-cta-title" className="nd-title max-w-[820px]">
              Direct a recurring-revenue insurance agency in the U.S.
              <span className="nd-soft">Start with the FDD and an intro call.</span>
            </h2>
            <p className="nd-lead">
              Request the FDD and schedule an intro call to see whether the Insurance vertical fits your E-2 goals.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/request-fdd" data-testid="button-insurance-cta-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <span aria-hidden="true">→</span>
              </Link>
              <BrochureDownload
                kind="investor"
                variant="outline"
                className="min-h-[42px] px-5 text-[15px]"
                testId="button-insurance-cta-brochure"
              />
              <a
                data-testid="button-insurance-cta-call"
                href={`tel:${COMPANY.phoneTel}`}
                className="nd-btn nd-btn-ghost"
              >
                <Phone className="size-4" strokeWidth={1.6} aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
            </div>

            <div className="mt-6 flex w-full max-w-[760px] flex-col items-center justify-center gap-x-8 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:flex-wrap">
              <a
                data-testid="link-insurance-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-insurance-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-insurance-email"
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
      <section data-testid="section-insurance-disclaimer" className="pb-14">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="nd-fine mt-6 font-medium uppercase tracking-[0.09em]">Important disclaimer</div>
          <p className="nd-fine mt-2 max-w-[92ch]">
            This page is for informational purposes only and is not an offer to sell or the solicitation of an offer
            to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance
            with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is
            registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal, immigration, or
            insurance advice and does not guarantee any E-2 visa approval or any financial result. Insurance products
            are offered only through appropriately licensed entities and producers. Prospective investors should
            consult independent legal, immigration, and financial advisors.
          </p>
        </div>
      </section>
    </div>
  );
}
