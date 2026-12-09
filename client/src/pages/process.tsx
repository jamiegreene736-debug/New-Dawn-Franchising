import { motion, useReducedMotion } from "framer-motion";
import { BrochureDownload } from "@/components/brochure-download";
import { Link } from "wouter";

const STEPS = [
  {
    step: 1,
    tag: "Disclosure",
    title: "Franchise Disclosure Document (FDD)",
    desc: "We send you the FDD — the required legal document that outlines all the details of the franchise, including fees, obligations, and financial performance. You'll review this at your own pace.",
    detail: null,
  },
  {
    step: 2,
    tag: "Receipt",
    title: "Sign the FDD receipt",
    desc: "Once you've received the FDD, you'll sign a receipt electronically confirming you've received it. This starts the 14-day waiting period required by federal franchise law before you can sign any agreements.",
    detail: null,
  },
  {
    step: 3,
    tag: "Waiting period",
    title: "14-day waiting period",
    desc: "Federal law requires a minimum 14-day cooling-off period after you receive the FDD. This gives you time to review everything, consult with advisors, and ask us any questions before committing.",
    detail: "This is a federal requirement — no franchise can skip this step.",
  },
  {
    step: 4,
    tag: "Agreement",
    title: "Sign the franchise agreement",
    desc: "After the waiting period, we put together your franchise package. You'll sign the franchise agreement, which finalizes the purchase from a paperwork standpoint.",
    detail: "Once signed, the franchise purchase is complete on paper.",
  },
  {
    step: 5,
    tag: "Escrow",
    title: "Wire funds to escrow",
    desc: "You'll wire the investment funds to a designated escrow attorney's bank account. You can choose your own attorney to hold the funds or we can recommend one — the funds stay in escrow until your E-2 visa is approved.",
    detail: "Your funds are held safely in escrow and are not released until your visa is approved.",
  },
  {
    step: 6,
    tag: "Entity",
    title: "Form your business entity",
    desc: "You'll need to form a new legal entity (typically an LLC) that will own the franchise. This is the company that will operate the business and is part of your E-2 visa application.",
    detail: null,
  },
  {
    step: 7,
    tag: "License & insurance",
    title: "Operating license & insurance",
    desc: "We handle filing your operating license with the state and help you establish the required $1 million liability insurance policy that every franchise must carry.",
    detail: "$1M liability insurance is required for all franchisees.",
  },
  {
    step: 8,
    tag: "Training",
    title: "Franchise training",
    desc: "You'll complete the required franchise training program. Training is 2 weeks and done entirely online, so you can complete it from anywhere in the world.",
    detail: "2 weeks, fully online — no travel required.",
  },
  {
    step: 9,
    tag: "Operations",
    title: "Daily operations begin",
    desc: "Your franchise portfolio begins operating under the daily guidance of our territory area representative. They handle day-to-day operations under your direction while you maintain ownership and financial control.",
    detail: null,
  },
  {
    step: 10,
    tag: "Track record",
    title: "4 months of operations",
    desc: "The franchise operates for approximately 4 months to establish a track record. During this time, revenue flows in, expenses are paid, and job creation is demonstrated through 1099 contractor filings — all of which strengthens your E-2 visa application.",
    detail: "This operational history shows immigration authorities that your business is real and active.",
  },
  {
    step: 11,
    tag: "Business plan",
    title: "Business plan & E-2 application",
    desc: "You'll coordinate with Journey, our approved business plan writer, to draft your E-2 business plan. If you already have a business plan writer or immigration attorney, you're welcome to use them instead. The business plan, along with your operational records, becomes part of your E-2 visa petition.",
    detail: "Use our recommended professionals or bring your own — it's your choice.",
  },
  {
    step: 12,
    tag: "Fund release",
    title: "E-2 visa approval & fund release",
    desc: "Once your E-2 visa is approved, the escrow attorney releases the funds from escrow to our account. Your franchise is now fully operational, and you have your E-2 visa approved — you and your family can live and work in the United States.",
    detail: "Funds are only released after your visa is approved.",
  },
];

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function ProcessPage() {
  // Honor prefers-reduced-motion: render everything in place, with no reveal.
  const reduceMotion = useReducedMotion();

  return (
    <div data-testid="page-process" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-process-hero" className="nd-section">
        <div className="nd-container">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="nd-center"
          >
            <div className="nd-eyebrow">Step by step</div>
            <h1 data-testid="text-process-title" className="nd-display">
              From inquiry to your E-2 decision.{" "}
              <span className="nd-soft">Twelve steps, in the order they happen.</span>
            </h1>
            <p data-testid="text-process-subtitle" className="nd-lead">
              Here is what happens from the moment you decide to move forward. Every step is laid out so you know
              what to expect.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                See the E-2 process <Arrow />
              </Link>
              <Link href="/request-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── STEPS ── */}
      <section data-testid="section-timeline" className="nd-section-alt">
        <div className="nd-container">
          <h2 className="sr-only">The twelve steps</h2>
          <ol className="nd-steps mx-auto max-w-4xl">
            {STEPS.map((s) => (
              <motion.li
                key={s.step}
                data-testid={`step-${s.step}`}
                initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="nd-step"
              >
                <span className="nd-step-tag">
                  <span>{String(s.step).padStart(2, "0")} ·</span>
                  {s.tag}
                </span>

                <div className="min-w-0">
                  <h3 className="text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]">
                    {s.title}
                  </h3>
                  <p className="nd-body mt-2">{s.desc}</p>
                  {s.detail && (
                    <p className="mt-4 rounded-[12px] border border-[color:var(--nd-line)] px-4 py-3 text-[13.5px] leading-[1.45] text-[color:var(--nd-ink)]">
                      {s.detail}
                    </p>
                  )}
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section data-testid="section-process-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className="nd-title">
              Start with the FDD. <span className="nd-soft">Review it at your own pace.</span>
            </h2>
            <p className="nd-lead">
              Reach out and we&rsquo;ll send you the FDD so you can review everything. No pressure, no obligation.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <BrochureDownload kind="investor" variant="secondary" testId="button-process-brochure" />
              <Link href="/contact" data-testid="button-process-contact" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
