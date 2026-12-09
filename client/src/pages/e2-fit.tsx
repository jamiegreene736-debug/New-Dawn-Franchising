import { useState } from "react";
import { Link } from "wouter";

const TIMELINE_STEPS = [
  {
    id: "discovery",
    phase: "Phase 1",
    title: "Discovery & consultation",
    duration: "1–2 weeks",
    details: [
      "Schedule a call with our team to discuss the franchise opportunity",
      "Review the Franchise Disclosure Document (FDD) including Item 19 financial projections",
      "Evaluate territories and ask questions about the operating model",
      "Determine if the franchise is the right fit for your goals",
    ],
  },
  {
    id: "agreement",
    phase: "Phase 2",
    title: "Franchise agreement & investment",
    duration: "2–4 weeks",
    details: [
      "Sign the franchise agreement and complete your investment",
      "Business entity formation and bank account setup",
      "Engage Joorney or your chosen immigration firm for business plan preparation",
      "Onboarding begins: territory assignment and manager selection",
    ],
  },
  {
    id: "bizplan",
    phase: "Phase 3",
    title: "Business plan & visa preparation",
    duration: "4–6 weeks",
    details: [
      "Comprehensive E-2 business plan developed with your immigration attorney",
      "Gather supporting documents: financials, credentials, investment proof",
      "Franchise operations manual and training materials provided",
      "Attorney assembles and reviews the complete visa petition package",
    ],
  },
  {
    id: "filing",
    phase: "Phase 4",
    title: "E-2 visa filing & processing",
    duration: "2–4 months",
    details: [
      "Visa petition filed at the U.S. consulate or via change of status (if in the U.S.)",
      "Consular interview scheduled (if filing from abroad)",
      "Processing time varies by consulate — typically 2 to 4 months",
      "Premium processing may be available for change-of-status applicants",
    ],
  },
  {
    id: "approval",
    phase: "Phase 5",
    title: "Visa approval & launch",
    duration: "Immediate",
    details: [
      "E-2 visa approved — you're authorized to enter or remain in the U.S.",
      "Your territory-approved manager begins or continues day-to-day operations",
      "90-day contract replacement guarantee kicks in to protect your portfolio",
      "Oversee your business remotely while your franchise operates in El Paso, Texas",
    ],
  },
];

const VISA_TYPES = [
  {
    visa: "E-2 Treaty Investor",
    investment: "$100K–$300K+",
    processing: "2–4 months",
    duration: "2–5 years (renewable)",
    pathToGreen: "No direct path",
    spouseWork: "Yes",
    ownerControl: "Full control",
    highlight: true,
    id: "e2",
  },
  {
    visa: "EB-5 Immigrant Investor",
    investment: "$800K–$1.05M",
    processing: "18–36+ months",
    duration: "Permanent (green card)",
    pathToGreen: "Direct path",
    spouseWork: "Yes",
    ownerControl: "Varies (often passive)",
    highlight: false,
    id: "eb5",
  },
  {
    visa: "L-1 Intracompany Transfer",
    investment: "Existing company required",
    processing: "2–6 months",
    duration: "1–7 years",
    pathToGreen: "Possible via EB-1C",
    spouseWork: "Yes (L-2 EAD)",
    ownerControl: "Must have prior company",
    highlight: false,
    id: "l1",
  },
  {
    visa: "H-1B Specialty Occupation",
    investment: "None (employer-sponsored)",
    processing: "3–6 months + lottery",
    duration: "3 years (max 6)",
    pathToGreen: "Possible via employer",
    spouseWork: "Limited",
    ownerControl: "None (employee role)",
    highlight: false,
    id: "h1b",
  },
  {
    visa: "O-1 Extraordinary Ability",
    investment: "None",
    processing: "1–3 months",
    duration: "3 years (renewable)",
    pathToGreen: "Possible via EB-1A",
    spouseWork: "No",
    ownerControl: "Self-petitioned possible",
    highlight: false,
    id: "o1",
  },
  {
    visa: "E-1 Treaty Trader",
    investment: "Active trade required",
    processing: "2–4 months",
    duration: "2–5 years (renewable)",
    pathToGreen: "No direct path",
    spouseWork: "Yes",
    ownerControl: "Full control",
    highlight: false,
    id: "e1",
  },
];

const WHY_E2 = [
  {
    title: "Lower capital threshold than EB-5",
    desc: "E-2 investments typically start around $100K–$300K, compared to $800K–$1M+ required for EB-5. This makes business ownership accessible without tying up the majority of your wealth.",
    id: "capital",
  },
  {
    title: "You own and control the business",
    desc: "Unlike H-1B or L-1 visas where you work for someone else, the E-2 lets you be the business owner. You direct operations, manage finances, and make strategic decisions.",
    id: "control",
  },
  {
    title: "Fast processing, no lottery",
    desc: "E-2 applications are typically processed in 2–4 months with no annual cap or lottery system — unlike the H-1B, which has a random selection process and limited spots.",
    id: "speed",
  },
  {
    title: "Indefinitely renewable",
    desc: "As long as your business is active and meets E-2 requirements, the visa can be renewed indefinitely in 2–5 year increments, giving you long-term stability without a fixed end date.",
    id: "renewable",
  },
  {
    title: "Your spouse can work in the U.S.",
    desc: "E-2 dependent spouses receive automatic work authorization, allowing your family to build careers and income in the U.S. from day one — a benefit not available with many other visa types.",
    id: "spouse",
  },
];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const TABLE_HEAD =
  "whitespace-nowrap px-5 py-4 text-left text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]";

const FIT_GOOD = [
  { t: "Want operational control without daily work", id: "g1" },
  { t: "Prefer a service business with clear systems", id: "g2" },
  { t: "Value transparency, reporting, and oversight", id: "g3" },
  { t: "Want a focused Texas market model", id: "g4" },
];

const FIT_NOT = [
  { t: "Want a passive investment with zero oversight", id: "n1" },
  { t: "Prefer short-term rentals or multi-family only", id: "n2" },
  { t: "Are looking for legal/visa representation", id: "n3" },
  { t: "Want a purely remote, no-US presence model", id: "n4" },
];

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function TimelineSection() {
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section data-testid="section-timeline" className="nd-section-alt">
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">Your journey</div>
          <h2 data-testid="timeline-title" className="nd-title">
            The E-2 application timeline. <span className="nd-soft">Five phases, in order.</span>
          </h2>
          <p className="nd-lead">
            Here is what to expect at each stage, from your first call onward. Select a phase to see the details.
          </p>
        </div>

        <ol className="nd-steps mx-auto mt-12 max-w-4xl">
          {TIMELINE_STEPS.map((step, i) => {
            const isActive = i === activeStep;
            const panelId = `timeline-panel-${step.id}`;
            return (
              <li
                key={step.id}
                data-testid={isActive ? `card-timeline-detail-${step.id}` : undefined}
                className="nd-step"
              >
                <span className="nd-step-tag">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {step.duration}
                </span>

                <div className="min-w-0">
                  <button
                    type="button"
                    data-testid={`button-timeline-${step.id}`}
                    onClick={() => setActiveStep(i)}
                    aria-expanded={isActive}
                    aria-controls={isActive ? panelId : undefined}
                    className="flex w-full cursor-pointer items-start justify-between gap-6 text-left"
                  >
                    <span className={TILE_TITLE}>{step.title}</span>
                    <span
                      aria-hidden="true"
                      className={
                        "shrink-0 text-[22px] font-light leading-none text-[color:var(--nd-ink-50)] transition-transform duration-200 " +
                        (isActive ? "rotate-45" : "")
                      }
                    >
                      +
                    </span>
                  </button>

                  {isActive && (
                    <div id={panelId}>
                      <ul className="nd-check-list mt-5">
                        {step.details.map((detail, j) => (
                          <li key={j} data-testid={`text-timeline-detail-${j}`}>
                            {detail}
                          </li>
                        ))}
                      </ul>

                      <div className="mt-6 flex items-center justify-between gap-4 border-t border-[color:var(--nd-line)] pt-4">
                        <button
                          type="button"
                          data-testid="button-timeline-prev"
                          onClick={() => setActiveStep(Math.max(0, activeStep - 1))}
                          disabled={activeStep === 0}
                          className="nd-btn nd-btn-ghost text-[14px] disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          Previous step
                        </button>
                        {activeStep < TIMELINE_STEPS.length - 1 ? (
                          <button
                            type="button"
                            data-testid="button-timeline-next"
                            onClick={() => setActiveStep(activeStep + 1)}
                            className="nd-btn nd-btn-ghost text-[14px] text-[color:var(--nd-ink)]"
                          >
                            Next step <Arrow />
                          </button>
                        ) : (
                          <Link href="/contact" className="nd-btn nd-btn-ghost text-[14px] text-[color:var(--nd-ink)]">
                            Contact our team <Arrow />
                          </Link>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>

        <p className="nd-fine mx-auto mt-8 max-w-3xl text-center">
          Estimated total timeline: 4–7 months from initial consultation to visa approval. Timelines vary based on consulate and individual circumstances. This is informational only — not legal or immigration advice.
        </p>
      </div>
    </section>
  );
}

export default function E2FitPage() {
  return (
    <div data-testid="page-e2-fit" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">The E-2 visa</div>
            <h1 data-testid="e2-title" className="nd-display">
              Why E-2? <span className="nd-soft">A practical path to owning a U.S. business.</span>
            </h1>
            <p data-testid="e2-subtitle" className="nd-lead">
              Here is how the E-2 Treaty Investor visa compares with other U.S. visas, and why it suits franchise
              investors.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                See the E-2 process <Arrow />
              </Link>
              <Link href="/request-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>

          <div className="nd-bento nd-bento-3 mt-14 md:mt-20">
            <div data-testid="card-e2-1" className="nd-card">
              <p className={TILE_TITLE}>Owner control</p>
              <p className="nd-body mt-2">
                You retain business oversight and financial control while operations are executed by an approved territory representative.
              </p>
            </div>

            <div data-testid="card-e2-2" className="nd-card">
              <p className={TILE_TITLE}>Clear operating roles</p>
              <p className="nd-body mt-2">
                Structured responsibilities help reduce confusion: owners manage oversight; the territory rep manages execution.
              </p>
            </div>

            <div data-testid="card-e2-3" className="nd-card">
              <p className={TILE_TITLE}>Portfolio operations</p>
              <p className="nd-body mt-2">
                The franchise centers on long-term rental management contracts for single-family homes in Texas.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── VISA COMPARISON ── */}
      <section data-testid="section-visa-comparison" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Visa comparison</div>
            <h2 data-testid="visa-table-title" className="nd-title">
              How the E-2 compares. <span className="nd-soft">Six common visas, side by side.</span>
            </h2>
            <p className="nd-lead">
              A side-by-side look at the most common U.S. investor and work visas. This is informational only — consult an immigration attorney for your specific situation.
            </p>
          </div>

          <div className="nd-card-white mt-12 overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table data-testid="table-visa-comparison" className="w-full min-w-[860px] border-collapse text-[14px] leading-snug">
                <thead>
                  <tr>
                    <th scope="col" className={TABLE_HEAD}>Visa type</th>
                    <th scope="col" className={TABLE_HEAD}>Investment</th>
                    <th scope="col" className={TABLE_HEAD}>Processing</th>
                    <th scope="col" className={TABLE_HEAD}>Duration</th>
                    <th scope="col" className={TABLE_HEAD}>Green card path</th>
                    <th scope="col" className={TABLE_HEAD}>Spouse work</th>
                    <th scope="col" className={TABLE_HEAD}>Owner control</th>
                  </tr>
                </thead>
                <tbody>
                  {VISA_TYPES.map((v) => {
                    const cell =
                      "px-5 py-4 align-top " +
                      (v.highlight ? "text-[color:var(--nd-ink)]" : "text-[color:var(--nd-ink-70)]");
                    return (
                      <tr key={v.id} data-testid={`row-visa-${v.id}`} className="border-t border-[color:var(--nd-line)]">
                        <th scope="row" className="px-5 py-4 text-left align-top font-medium text-[color:var(--nd-ink)]">
                          {v.visa}
                        </th>
                        <td className={cell}>{v.investment}</td>
                        <td className={cell}>{v.processing}</td>
                        <td className={cell}>{v.duration}</td>
                        <td className={cell}>{v.pathToGreen}</td>
                        <td className={cell}>{v.spouseWork}</td>
                        <td className={cell}>{v.ownerControl}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="nd-fine mt-3 text-center md:hidden">Scroll sideways to see every column.</p>
        </div>
      </section>

      {/* ── FIVE REASONS ── */}
      <section data-testid="section-why-e2" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">The E-2 advantage</div>
            <h2 data-testid="why-e2-title" className="nd-title">
              Five reasons the E-2 stands out. <span className="nd-soft">Capital, control, speed, renewal and family.</span>
            </h2>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-6">
            {WHY_E2.map((item, i) => (
              <div
                key={item.id}
                data-testid={`card-why-e2-${item.id}`}
                className={"nd-card " + (i < 3 ? "md:col-span-2" : "md:col-span-3")}
              >
                <span className="nd-step-tag" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className={TILE_TITLE + " mt-6"}>{item.title}</h3>
                <p className="nd-body mt-2">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <TimelineSection />

      {/* ── NEW DAWN ADVANTAGES ── */}
      <section data-testid="section-e2-advantages" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">New Dawn advantages</div>
            <h2 data-testid="advantages-title" className="nd-title">
              What New Dawn adds. <span className="nd-soft">Three things beyond the visa itself.</span>
            </h2>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            <div data-testid="card-adv-live" className="nd-card">
              <h3 className={TILE_TITLE}>Oversee your business remotely</h3>
              <p className="nd-body mt-2">
                Your franchise operates in Texas. No relocation to your territory is required — you can oversee the business remotely. Review your location plans and E-2 responsibilities with your attorney.
              </p>
            </div>

            <div data-testid="card-adv-guarantee" className="nd-card">
              <h3 className={TILE_TITLE}>90-day contract replacement guarantee</h3>
              <p className="nd-body mt-2">
                The highest risk of losing contracts is when you first acquire the franchise. We replace any lost contracts — for any reason — with new ones at no cost during the first 90 days. If your E-2 visa is declined, we replace your money.
              </p>
            </div>

            <div data-testid="card-adv-eb5" className="nd-card">
              <h3 className={TILE_TITLE}>E-2 to EB-5 pathway</h3>
              <p className="nd-body mt-2">
                Your E-2 franchise can be a stepping stone to permanent residency. As your business grows and meets EB-5 thresholds, you can transition to a green card — often on an accelerated timeline compared to starting from scratch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FIT / NOT A FIT ── */}
      <section data-testid="section-e2-checklist" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Fit check</div>
            <h2 className="nd-title">
              Is this a fit? <span className="nd-soft">We&rsquo;ll tell you plainly if it isn&rsquo;t.</span>
            </h2>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-good" className="nd-card">
              <h3 className={TILE_TITLE}>This can be a fit if you…</h3>
              <ul className="nd-check-list mt-5">
                {FIT_GOOD.map((x) => (
                  <li key={x.id} data-testid={`row-e2-good-${x.id}`}>
                    {x.t}
                  </li>
                ))}
              </ul>
            </div>

            <div data-testid="card-e2-not" className="nd-card">
              <h3 className={TILE_TITLE}>This may not be a fit if you…</h3>
              <ul className="mt-5 grid gap-[10px] text-[15px] leading-[1.5] text-[color:var(--nd-ink-70)]">
                {FIT_NOT.map((x) => (
                  <li key={x.id} data-testid={`row-e2-not-${x.id}`} className="relative pl-[26px]">
                    <span
                      aria-hidden="true"
                      className="absolute left-[2px] top-[0.72em] h-px w-[11px] bg-[color:var(--nd-ink-50)]"
                    />
                    {x.t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section data-testid="section-e2-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className="nd-title">
              Want to see the numbers? <span className="nd-soft">Start with the FDD.</span>
            </h2>
            <p className="nd-lead">
              Request our FDD to review Item 19 — detailed financial projections showing expected revenue and expenses — and schedule a call with our team.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e2-visa-franchise" className="nd-btn nd-btn-ghost">
                See the E-2 franchise <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2-cta" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
