import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";

const topics = [
  ["Investment and ongoing costs", "Request the current FDD and review Items 5–7 for fees, estimated initial investment and additional capital. Confirm territory-specific costs and working-capital assumptions in writing."],
  ["Owner responsibilities", "Compare the franchise agreement and operating requirements with the proposed owner's actual authority, time commitment, staffing and local licensing needs. Evaluate the business as an operating investment."],
  ["Operating and financial evidence", "Review any financial performance representations in the current FDD Item 19, their scope and assumptions. Ask for supporting records and speak with current and former franchisees identified in Item 20."],
  ["Escrow and exit terms", "Request the actual agreements, release and refund conditions, exclusions, deadlines, counterparties and funding obligations. Evaluate any proposed buyback on its written conditions and counterparty capacity."],
  ["Immigration suitability", "Independent immigration counsel should assess treaty nationality, lawful funds, investment commitment, control and the proposed operating plan for the individual applicant. A franchise purchase does not establish visa eligibility or assure approval."],
  ["Referral arrangements", "Request written eligibility, disclosure, compensation and payment-trigger terms separately. Counsel and other regulated professionals should assess applicable conflict and professional rules before entering an arrangement."],
];

const INLINE_LINK =
  "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

export default function PartnerReviewPage() {
  useEffect(() => { const previous = document.title; document.title = "Professional review guide | New Dawn Franchising"; return () => { document.title = previous; }; }, []);
  return (
    <div data-testid="partner-review" className="min-h-screen">
      <section className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <p className="nd-eyebrow">For attorneys and referral partners</p>
            <h1 className="nd-display">
              Evaluate New Dawn <span className="nd-soft">for a client.</span>
            </h1>
            <p className="nd-lead">
              Use this review guide to decide what information you need before considering a referral. It is a starting
              point for diligence; the current disclosure documents and signed agreements contain the terms.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#review-topics" className="nd-btn nd-btn-ghost">
                See what to review
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a href="#request-documents" className="nd-btn nd-btn-primary">
                Request documents
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="review-topics" className="nd-section-alt scroll-mt-20" aria-labelledby="review-topics-title">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Diligence</span>
            <h2 id="review-topics-title" className="nd-title">
              Six areas to review.{" "}
              <span className="nd-soft">Ask for each one in writing.</span>
            </h2>
          </div>
          <div className="nd-bento nd-bento-2 mt-10 md:mt-14">
            {topics.map(([title, body], i) => (
              <section className="nd-card flex flex-col items-start gap-3" key={title}>
                <span className="nd-step-tag">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <h3 className="mt-1 text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]">
                  {title}
                </h3>
                <p className="nd-body">{body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section id="request-documents" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <div className="nd-card">
            <div className="nd-center py-4 md:py-8">
              <span className="nd-eyebrow">Next step</span>
              <h2 className="nd-title">Request documents for professional review</h2>
              <p className="nd-lead">
                Email Dylan with your firm, role and the materials you want to review. You do not need to provide a
                client's identity, citizenship or investment timeline to start this conversation.
              </p>
              <div className="nd-actions mt-2 justify-center">
                <a
                  className="nd-btn nd-btn-primary"
                  href="mailto:dylan@newdawnfranchising.com?subject=Professional%20review%20materials"
                >
                  Email Dylan
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </div>
              <p className="nd-fine mt-2 text-[13.5px]">
                <Link href="/property-management" className={INLINE_LINK}>Property management overview</Link> ·{" "}
                <Link href="/other-businesses" className={INLINE_LINK}>Other business options</Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
