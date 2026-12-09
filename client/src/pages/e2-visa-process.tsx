import { useEffect } from "react";
import { MapPin, Phone } from "lucide-react";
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

// ─── SEO / metadata (mirrors property-management.tsx; no per-page meta framework
// exists, so we set it imperatively and clean up on unmount). ──────────────────
const SEO = {
  title:
    "The E-2 Visa Process, Explained | Treaty Countries, Investment & Timeline | New Dawn Franchising",
  description:
    "An in-depth walkthrough of the E-2 treaty investor visa process: treaty countries, the substantial at-risk investment, the own-and-direct requirement, marginality, typical timeline, and how a New Dawn franchise (from $225,000) provides a real operating business to own and direct.",
  canonical: "https://www.newdawnfranchising.com/e-2-visa-process",
  image: "https://www.newdawnfranchising.com/opengraph.jpg",
};

// ─── Treaty country examples (illustrative only — list changes over time) ──────
const TREATY_EXAMPLES = [
  "Mexico",
  "Canada",
  "Germany",
  "Japan",
  "South Korea",
  "Spain",
  "Italy",
  "Turkey",
  "Israel",
  "Argentina",
  "Colombia",
  "United Kingdom",
  "France",
];

// ─── Timeline steps ───────────────────────────────────────────────────────────
const TIMELINE = [
  {
    title: "Discovery & vertical selection",
    desc: "We compare Property Management, Telecom, and Insurance against your goals, market, and E-2 strategy, and confirm your treaty-country eligibility path with your attorney.",
  },
  {
    title: "Franchise agreement & investment",
    desc: "You sign your franchise agreement and place your structured investment from $225,000, irrevocably committing capital to a real operating business.",
  },
  {
    title: "Business plan",
    desc: "Your immigration attorney, supported by the operating model and financials, prepares the E-2 business plan that documents jobs, projections, and your directing role.",
  },
  {
    title: "File the E-2 petition",
    desc: "Your attorney files the E-2 application — either a consular DS-160 package abroad or, where applicable, a change of status with USCIS.",
  },
  {
    title: "Consular interview / adjudication",
    desc: "A U.S. consular officer (or USCIS) reviews the petition and conducts the interview. Approval is decided solely by the U.S. government — it is never guaranteed.",
  },
  {
    title: "Launch & renew",
    desc: "Once admitted, you direct the business — managing the bank account, making the payments, and making the key decisions — while New Dawn implements the day-to-day operations under your direction. The E-2 is renewable in two- to five-year increments as long as the enterprise continues to qualify.",
  },
];

// ─── FAQ ──────────────────────────────────────────────────────────────────────
const FAQS = [
  {
    q: "Which countries are eligible for the E-2 visa?",
    a: "The E-2 is available to nationals of countries that maintain a qualifying treaty of commerce and navigation with the United States — more than 80 countries. Examples include Mexico, Canada, Germany, Japan, South Korea, Spain, Italy, Turkey, Israel, Argentina, Colombia, the United Kingdom, and France. The official list changes over time, so confirm your eligibility with a licensed immigration attorney.",
  },
  {
    q: "How long does an E-2 visa last?",
    a: "The E-2 is a nonimmigrant status that can be renewed indefinitely as long as the business continues to qualify. Visas are typically issued in two- to five-year increments depending on your country of nationality and the reciprocity schedule.",
  },
  {
    q: "Can my spouse and children come with me?",
    a: "Yes. Your spouse and unmarried children under 21 can generally accompany you as dependents. Spouses of E-2 investors are typically eligible for work authorization in the United States; children under 21 are dependents and may attend school.",
  },
  {
    q: "How much do I need to invest?",
    a: "The E-2 has no fixed legal minimum. The investment must be substantial relative to the total cost of the business and must be irrevocably committed and at commercial risk. New Dawn's franchise investment starts at $225,000 and is structured to fund a real, operating enterprise.",
  },
  {
    q: "Does buying a franchise guarantee the E-2 visa?",
    a: "No. Purchasing a franchise never guarantees a visa. Eligibility and approval are determined solely by U.S. Department of State consular officers and USCIS based on each individual petition. A New Dawn franchise is structured to support a strong, credible case — never to guarantee an outcome.",
  },
  {
    q: "Can the E-2 lead to a green card?",
    a: "The E-2 itself is a nonimmigrant visa and does not directly grant permanent residence. Some investors later pursue a separate pathway such as the EB-5 immigrant investor program, but that is a distinct process with its own requirements and is not guaranteed. Discuss any long-term immigration strategy with your own licensed attorney.",
  },
];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const INLINE_LINK = "underline underline-offset-2 transition-colors hover:text-[color:var(--nd-ink)]";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="nd-eyebrow text-center">{children}</div>;
}

function Arrow() {
  return <span aria-hidden="true">→</span>;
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

function useE2VisaProcessSeo() {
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


export default function E2VisaProcessPage() {
  useE2VisaProcessSeo();

  return (
    <div data-testid="page-e2-visa-process" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[820px]">
            <div className="nd-eyebrow text-center">For treaty investors exploring the United States</div>
            <h1 data-testid="e2-hero-title" className="nd-display">
              The E-2 Treaty Investor Visa Process,{" "}
              <span className="nd-soft">Step by Step</span>
            </h1>
            <p data-testid="e2-hero-subtitle" className="nd-lead">
              A clear, in-depth walkthrough of how the E-2 visa works — treaty countries, the substantial
              at-risk investment, the own-and-direct requirement, marginality, and a typical timeline — and how a
              New Dawn franchise (from $225,000) gives you a real, operating U.S. business to own and direct.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-e2-hero-call" className="nd-btn nd-btn-ghost">
                Schedule an Intro Call
                <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-e2-hero-fdd" className="nd-btn nd-btn-primary">
                Request the FDD
                <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 2 — What is the E-2 visa ── */}
      <section data-testid="section-e2-what" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>The basics</SectionEyebrow>
            <h2 data-testid="e2-what-title" className="nd-title">
              What is the E-2 visa?
            </h2>
            <p className="nd-lead">
              The E-2 is a nonimmigrant treaty investor visa that lets a national of a treaty country come to the
              United States to develop and direct a business in which they have invested a substantial amount of
              capital. It is renewable as long as the business continues to qualify. Spouses are typically eligible
              for work authorization, and unmarried children under 21 can accompany the investor as dependents.
            </p>
            <p className="nd-lead">
              New Dawn Franchising is a registered franchisor offering three recurring-revenue verticals —{" "}
              <Link href="/property-management" className={INLINE_LINK}>
                Property Management
              </Link>
              ,{" "}
              <Link href="/telecom" className={INLINE_LINK}>
                Telecom
              </Link>
              , and{" "}
              <Link href="/insurance" className={INLINE_LINK}>
                Insurance
              </Link>{" "}
              — each designed to be a genuine operating business an investor can own and direct.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 3 — Treaty countries ── */}
      <section data-testid="section-e2-treaty" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Who qualifies by nationality</SectionEyebrow>
            <h2 data-testid="e2-treaty-title" className="nd-title">
              Treaty countries
            </h2>
            <p className="nd-lead">
              The E-2 is open to nationals of more than 80 countries that maintain a qualifying treaty of commerce
              and navigation with the United States. Examples include the countries below — but the official list
              changes over time, so always confirm your eligibility with a licensed immigration attorney.
            </p>
          </div>

          <ul className="mx-auto mt-12 grid max-w-3xl grid-cols-2 gap-x-8 sm:grid-cols-3 md:grid-cols-4">
            {TREATY_EXAMPLES.map((c) => (
              <li
                key={c}
                data-testid={`chip-e2-treaty-${c.toLowerCase().replace(/\s+/g, "-")}`}
                className="border-t border-[color:var(--nd-line)] py-3 text-[15px] text-[color:var(--nd-ink)]"
              >
                {c}
              </li>
            ))}
          </ul>

          <p className="nd-fine mx-auto mt-8 max-w-2xl text-center">
            Examples include — and are not limited to — the nations above. Inclusion here is illustrative and does
            not confirm current eligibility for any individual; treaty status and reciprocity terms change.
          </p>
        </div>
      </section>

      {/* ── SECTION 4 — Substantial & at-risk investment ── */}
      <section data-testid="section-e2-investment" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Requirement #1</SectionEyebrow>
            <h2 data-testid="e2-investment-title" className="nd-title">
              The substantial &amp; at-risk investment requirement
            </h2>
            <p className="nd-lead">
              The E-2 requires a substantial investment. There is no fixed legal minimum — instead, &ldquo;substantial&rdquo;
              is judged proportionally to the total cost of establishing or purchasing the business. The capital must
              also be irrevocably committed and genuinely at commercial risk. A properly structured purchase
              contingent on E-2 visa approval can use escrow; your independent attorney should review the
              commitment, release and refund terms. This does not remove the risk of business losses.
            </p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            <div data-testid="card-e2-investment-amount" className="nd-card flex flex-col justify-between gap-10">
              <div className="nd-stat-value">$225,000</div>
              <div className="nd-stat-label">Franchise investment from</div>
            </div>
            <div data-testid="card-e2-investment-explain" className="nd-card md:col-span-2">
              <h3 className={TILE_TITLE}>A real business, not a deposit</h3>
              <p className="nd-body mt-3">
                A New Dawn franchise investment from $225,000 funds a genuine operating enterprise — license, training,
                technology, and operational setup — so the capital is committed to building and running a real business
                rather than sitting idle. Full details, including any financing options, are provided in the{" "}
                <Link href="/request-fdd" className={INLINE_LINK}>
                  Franchise Disclosure Document
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 5 — Own and direct ── */}
      <section data-testid="section-e2-own-direct" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Requirement #2</SectionEyebrow>
            <h2 data-testid="e2-own-direct-title" className="nd-title">
              The &ldquo;own and direct&rdquo; requirement
            </h2>
            <p className="nd-lead">
              An E-2 investor must own at least 50% of the enterprise and must develop and direct it. This is a real,
              substantive role — not a passive investment. You hold ownership and control, make the key decisions, and
              are responsible for the direction of the business.
            </p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-direct-you" className="nd-card">
              <h3 className={TILE_TITLE}>What you direct</h3>
              <ul className="nd-check-list mt-4">
                <li>Majority ownership and control of the company</li>
                <li>Control of the business bank accounts and finances</li>
                <li>Key decisions, budgets, and strategic direction</li>
                <li>Hiring, supervision, and review of performance reporting</li>
              </ul>
            </div>
            <div data-testid="card-e2-direct-teams" className="nd-card">
              <h3 className={TILE_TITLE}>What New Dawn implements</h3>
              <p className="nd-body mt-4">
                New Dawn implements the day-to-day operations under your direction while you keep substantive
                control. You are not a passive owner — you actively direct the enterprise, manage the bank account, make
                the payments, oversee the people doing the daily work, and review the numbers. That directing role is exactly what the E-2 &ldquo;develop and direct&rdquo;
                standard is built around, and it produces an auditable record that supports renewals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 6 — Marginality ── */}
      <section data-testid="section-e2-marginality" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Requirement #3</SectionEyebrow>
            <h2 data-testid="e2-marginality-title" className="nd-title">
              The &ldquo;more than marginal&rdquo; requirement
            </h2>
            <p className="nd-lead">
              An E-2 business must do more than earn a minimal living for the investor and their family. It should have
              the present or future capacity to generate more than that — typically by creating jobs and contributing to
              the U.S. economy. Recurring-revenue verticals that employ U.S. workers directly address this standard.
            </p>
          </div>

          <div data-testid="e2-marginality-note" className="nd-card mx-auto mt-12 max-w-3xl">
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">Why New Dawn fits:</span> Each vertical builds recurring
              revenue and is staffed to operate as a real business that employs people in the United States. That
              combination — compounding income plus U.S. job creation — is what addresses the marginality test.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 7 — Typical timeline ── */}
      <section data-testid="section-e2-timeline" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>From discovery to admission</SectionEyebrow>
            <h2 data-testid="e2-timeline-title" className="nd-title">
              A typical E-2 timeline
            </h2>
            <p className="nd-lead">
              Every case is different, but the path generally moves through the steps below. From start to consular
              approval, the process commonly takes roughly four to eight months, varying by country and consulate. Once
              approved, the E-2 is renewable in two- to five-year increments.
            </p>
          </div>

          <ol className="nd-steps mx-auto mt-12 max-w-4xl">
            {TIMELINE.map((s, i) => (
              <li
                key={i}
                data-testid={`card-e2-timeline-${i + 1}`}
                className="nd-step bg-[color:var(--nd-tile)] md:grid-cols-[72px_minmax(0,1fr)]"
              >
                <span className="nd-step-tag" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <h3 className={TILE_TITLE}>{s.title}</h3>
                  <p className="nd-body mt-2">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>

          <div data-testid="e2-timeline-note" className="nd-card-white mx-auto mt-[6px] max-w-4xl">
            <p className="nd-body">
              Timelines are estimates only. Actual processing depends on your nationality, the specific consulate or
              USCIS workload, and the completeness of your petition. Your attorney sets realistic expectations for your
              situation.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECTION 8 — Role of partner immigration attorneys ── */}
      <section data-testid="section-e2-attorneys" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Who does what</SectionEyebrow>
            <h2 data-testid="e2-attorneys-title" className="nd-title">
              The role of partner immigration attorneys
            </h2>
            <p className="nd-lead">
              New Dawn works with partner and independent immigration attorneys who prepare and file the E-2 petition.
              New Dawn is a franchisor, not a law firm, and does not provide legal or immigration advice. Investors
              retain their own licensed counsel, who is responsible for the petition and for advising on eligibility.
            </p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-attorney-newdawn" className="nd-card">
              <h3 className="nd-subtitle">New Dawn provides the business</h3>
              <p className="nd-body mt-3">
                A real, operating franchise to own and direct, the operating model, technology, and the financials and
                documentation your attorney needs to build a credible business plan.
              </p>
            </div>
            <div data-testid="card-e2-attorney-counsel" className="nd-card">
              <h3 className="nd-subtitle">Your attorney provides the law</h3>
              <p className="nd-body mt-3">
                Independent legal advice, eligibility assessment, petition preparation, and filing. The attorney-client
                relationship is between you and your counsel — not New Dawn.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECTION 9 — FAQ ── */}
      <section data-testid="section-e2-faq" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Frequently asked questions</SectionEyebrow>
            <h2 data-testid="e2-faq-title" className="nd-title">
              The E-2 process, answered
            </h2>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full border-t border-[color:var(--nd-line)]">
              {FAQS.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`e2-faq-item-${i}`}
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

      {/* ── SECTION 10 — CTA / contact ── */}
      <section data-testid="section-e2-cta" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 data-testid="e2-cta-title" className="nd-title max-w-[640px]">
              Own and Direct a Real U.S. Business{" "}
              <span className="nd-soft">Built for the E-2 Visa</span>
            </h2>
            <p className="nd-lead">
              Request the FDD and schedule an intro call to see how a New Dawn franchise — across{" "}
              <Link href="/property-management" className={INLINE_LINK}>
                Property Management
              </Link>
              ,{" "}
              <Link href="/telecom" className={INLINE_LINK}>
                Telecom
              </Link>
              , or{" "}
              <Link href="/insurance" className={INLINE_LINK}>
                Insurance
              </Link>{" "}
              — fits your E-2 strategy.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a data-testid="button-e2-cta-call" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
              <Link href="/request-fdd" data-testid="button-e2-cta-fdd" className="nd-btn nd-btn-primary">
                Request the FDD
                <Arrow />
              </Link>
            </div>

            <div className="mt-6 flex w-full flex-col items-center gap-x-6 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:justify-center">
              <a
                data-testid="link-e2-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-e2-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.phone}
              </a>
              <a
                data-testid="link-e2-email"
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
      <section data-testid="section-e2-disclaimer" className="border-t border-[color:var(--nd-line)]">
        <div className="nd-container py-10">
          <div className="max-w-4xl">
            <div className="text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
              Important disclaimer
            </div>
            <p className="nd-fine mt-2">
              This page is for informational purposes only and is not an offer to sell or the solicitation of an offer
              to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance
              with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is
              registered, exempt, or otherwise authorized. New Dawn Franchising is a franchisor, not a law firm, does not
              provide legal or immigration advice, and does not guarantee any E-2 visa approval or any financial result.
              E-2 eligibility and approval are determined solely by U.S. Department of State consular officers and USCIS.
              Treaty country lists and immigration law change over time. Prospective investors should retain their own
              licensed U.S. immigration attorney and independent legal, immigration, and financial advisors.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
