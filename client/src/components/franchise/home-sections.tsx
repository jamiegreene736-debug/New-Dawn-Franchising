import { useEffect, useRef, useState } from "react";
import { DiscoveryCallLink } from "./discovery-call-link";
import { ReadMore } from "./read-more";
import { trackEvent } from "@/lib/analytics";
import { ATTORNEY_EMAIL_URL } from "@shared/partner-homepage";

// Names, roles and headshots mirror client/src/pages/team.tsx.
const TEAM = [
  ["Chris von Pohlot", "Managing Director", "/chris-von-pohlot-headshot.jpg"],
  ["Tom Meister", "Founding Member", "/tom-meister-headshot.jpg"],
  ["Kamal Obbad", "Founding Member", "/kamal-obbad-headshot.jpg"],
  ["Zachary Bohlender", "Founding Member", "/zachary-bohlender-headshot.jpg"],
  ["Dylan Delaney", "Founding Member", "/dylan-headshot.png"],
  ["Kevin Quinn", "Technological Infrastructure", "/kevin-quinn-headshot.jpg"],
  ["Jeffrey Tung", "Founding Member", "/jeffrey-tung-headshot.jpg"],
] as const;

export function HeroSection() {
  return (
    <section
      className="pb-[clamp(40px,5vw,64px)] pt-[clamp(48px,8vw,104px)]"
      data-testid="section-hero"
      aria-labelledby="hero-title"
    >
      <div className="nd-container">
        <div className="nd-center max-w-[800px]">
          <h1
            id="hero-title"
            className="nd-display"
            data-testid="text-hero-title"
          >
            Immigration through{" "}
            <span className="nd-soft">business ownership.</span>
          </h1>
          <p className="nd-lead" data-testid="text-hero-subtitle">
            We help simplify the E-2 visa journey through a U.S. property
            management franchise. Our local team handles the day-to-day, while
            you own the business and control its key decisions.
          </p>
          {/* wrap-reverse: "Refer clients" sits left of the booking button, but when the row
              wraps on phones the booking button stays on top. */}
          <div
            className="nd-actions mt-3 flex-wrap-reverse justify-center"
            data-partner-hero
          >
            <a
              className="nd-btn nd-btn-outline"
              href="/partners"
              data-testid="button-hero-brokers"
            >
              Refer clients <span aria-hidden="true">→</span>
            </a>
            <DiscoveryCallLink placement="hero" testId="button-hero-booking" />
          </div>
        </div>
        <figure className="home-hero-figure mt-[clamp(40px,6vw,72px)]">
          <img
            src="/images/arrival-hero.png"
            width="1536"
            height="1024"
            fetchPriority="high"
            alt="Concept image of the Statue of Liberty, New York skyline, and an American flag at sunrise"
          />
        </figure>
      </div>
    </section>
  );
}

export function StatsSection() {
  return (
    <section
      className="home-stats py-[clamp(40px,5vw,64px)]"
      aria-label="At a glance"
    >
      <div className="nd-container">
        <div
          className="nd-stats"
          data-testid="section-trust-strip"
        >
          <div>
            <div className="nd-stat-value">70+</div>{" "}
            <div className="nd-stat-label">
              E-2 visa approvals supported by our team
            </div>
          </div>
          <div>
            <div className="nd-stat-value">4–8 months</div>{" "}
            <div className="nd-stat-label">Typical timeline</div>
          </div>
          <div>
            <div className="nd-stat-value">98%</div>{" "}
            <div className="nd-stat-label">of petitions approved</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BusinessSection() {
  return (
    <section
      className="nd-section"
      id="opportunities"
      aria-labelledby="business-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">THE FRANCHISE</div>
          <h2 id="business-title" className="nd-title">
            You direct.{" "}
            <span className="nd-soft">We handle the daily work.</span>
          </h2>
          <p className="nd-lead">
            A business built around recurring property management fees. Here
            is what comes with it.
          </p>
        </div>
        <div
          className="buyer-benefits nd-bento nd-bento-2 section-content"
          data-testid="buyer-benefits"
        >
          <article className="nd-card">
            <h3>Funds in escrow. Full refund if not approved.</h3>
            <p>
              All franchise investment funds are held in escrow pending E-2
              approval. If approval is not granted, they are refunded in full
              under the written escrow agreement.
            </p>
          </article>
          <article className="nd-card">
            <h3>Office space provided. Room to be flexible.</h3>
            <p>
              We provide office space and local operating support so you can
              oversee your business remotely. Your attorney reviews your
              location plans and E-2 responsibilities with you.
            </p>
          </article>
          <article className="nd-card">
            <h3>A real business creating U.S. jobs.</h3>
            <p>
              We help build your operating team, supporting U.S. job creation
              through leasing, property coordination and back-office roles.
              Staffing reflects your business plan and operating needs.
            </p>
          </article>
          <article className="nd-card">
            <h3>Training, visibility and ongoing support.</h3>
            <p>
              Online training and owner dashboards help you lead with
              confidence. Business reports document your active oversight and
              give your attorney records to review for applications and
              renewals.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export const CHECK = (
  <svg viewBox="0 0 16 16" className="size-4 flex-none" aria-hidden="true">
    <circle cx="8" cy="8" r="8" fill="currentColor" opacity="0.1" />
    <path
      d="M4.8 8.3l2.1 2.1 4.3-4.6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Draws the thin line that winds from one step pill to the next, and fills it
 * in with the sunrise gradient as the section scrolls past. Desktop only: on a
 * phone the steps stack in one column and the line is left out.
 */
export function useStepsLine() {
  const flowRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<SVGPathElement>(null);
  const [line, setLine] = useState<{ w: number; h: number; d: string } | null>(
    null,
  );

  useEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;

    const measure = () => {
      const box = flow.getBoundingClientRect();
      const pills = Array.from(
        flow.querySelectorAll<HTMLElement>("[data-step-pill]"),
      );
      if (pills.length < 2 || window.innerWidth < 768) return setLine(null);
      const points = pills.map((pill) => {
        const r = pill.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
      });
      let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
      for (let i = 1; i < points.length; i++) {
        const [x0, y0] = points[i - 1];
        const [x1, y1] = points[i];
        const mid = ((y0 + y1) / 2).toFixed(1);
        d += ` C ${x0.toFixed(1)} ${mid} ${x1.toFixed(1)} ${mid} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      }
      setLine({ w: box.width, h: box.height, d });
    };

    let frame = 0;
    const paint = () => {
      frame = 0;
      const path = progressRef.current;
      if (!path) return;
      const box = flow.getBoundingClientRect();
      const done = (window.innerHeight * 0.62 - box.top) / box.height;
      path.style.strokeDasharray = `${Math.min(1, Math.max(0, done))} 1`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(paint);
    };

    measure();
    const observer = new ResizeObserver(() => {
      measure();
      onScroll();
    });
    observer.observe(flow);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Paint once the path exists (first measure, or after a resize).
  useEffect(() => {
    window.dispatchEvent(new Event("scroll"));
  }, [line]);

  return { flowRef, progressRef, line };
}

/** The winding line itself; pair it with useStepsLine on a `.how-flow` wrapper. */
export function StepsLine({
  line,
  progressRef,
}: Pick<ReturnType<typeof useStepsLine>, "line" | "progressRef">) {
  if (!line) return null;
  return (
    <svg
      className="how-line"
      viewBox={`0 0 ${line.w} ${line.h}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="how-line-sun"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2={line.h}
        >
          <stop offset="0" stopColor="#fbc65a" />
          <stop offset="1" stopColor="#f0703a" />
        </linearGradient>
      </defs>
      <path d={line.d} stroke="rgba(19,18,17,0.2)" strokeWidth="1.5" />
      <path
        ref={progressRef}
        d={line.d}
        pathLength={1}
        stroke="url(#how-line-sun)"
        strokeWidth="1.5"
        strokeLinecap="round"
        style={{ strokeDasharray: "0 1" }}
      />
    </svg>
  );
}

export function HowItWorksSection() {
  const { flowRef, progressRef, line } = useStepsLine();
  return (
    <section
      className="nd-section-alt"
      id="how-it-works"
      aria-labelledby="how-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">HOW IT WORKS</div>
          <h2 id="how-title" className="nd-title">
            Three steps.{" "}
            <span className="nd-soft">One informed decision.</span>
          </h2>
        </div>
        <div className="how-flow section-content" ref={flowRef}>
          <StepsLine line={line} progressRef={progressRef} />
          <ol className="how-steps">
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>01</span> Conversation
              </span>
              <div className="how-copy">
                <h3>Explore the business.</h3>
                <p>
                  Discuss your goals, owner responsibilities and available
                  territories with our team.
                </p>
                <div className="how-well">
                  <div className="how-well-card">
                    <div className="flex items-center gap-3">
                      <img
                        className="size-10 rounded-full object-cover object-top grayscale"
                        src="/dylan-headshot.png"
                        loading="lazy"
                        alt=""
                        width="40"
                        height="40"
                      />
                      <div>
                        <p className="how-well-name">Dylan Delaney</p>
                        <p className="how-well-note">Your contact at New Dawn</p>
                      </div>
                    </div>
                    <p className="how-well-title">
                      Discovery call · 30 minutes
                    </p>
                    <p className="how-well-note">
                      Choose a time that suits you.
                    </p>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>02</span> Review
              </span>
              <div className="how-copy">
                <h3>Review the details.</h3>
                <p>Read the current FDD and agreements with your advisers.</p>
                <div className="how-well">
                  <div className="how-well-card">
                    <div className="flex items-center justify-between gap-3">
                      <p className="how-well-name">
                        Franchise Disclosure Document
                      </p>
                      <span className="nd-chip">Current</span>
                    </div>
                    <p className="how-well-label">What to understand</p>
                    <ul className="how-well-checks">
                      <li>{CHECK} Full investment</li>
                      <li>{CHECK} Services</li>
                      <li>{CHECK} Your obligations</li>
                      <li>{CHECK} Escrow terms</li>
                    </ul>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>03</span> Next steps
              </span>
              <div className="how-copy">
                <h3>Plan your next steps.</h3>
                <p>
                  Your independently retained attorney assesses your E-2
                  eligibility and handles legal advice and applications.
                </p>
                <div className="how-well">
                  <div className="how-well-card">
                    <div className="flex items-center justify-between gap-3">
                      <p className="how-well-name">Your attorney</p>
                      <span className="nd-chip">Independent</span>
                    </div>
                    <p className="how-well-title">The decision is yours.</p>
                    <p className="how-well-note">
                      New Dawn is a franchisor, not a law firm.
                    </p>
                  </div>
                </div>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}

export function QuestionsSection() {
  return (
    <section
      className="nd-section"
      id="questions"
      aria-labelledby="questions-title"
    >
      <div className="nd-container grid gap-x-12 gap-y-10 min-[900px]:grid-cols-2">
        <div className="grid content-start justify-items-start gap-4">
          <div className="nd-eyebrow">THE DETAILS</div>
          <h2 id="questions-title" className="nd-title">
            FAQ
          </h2>
        </div>
        <div className="nd-faq">
          <ReadMore
            id="owner-details"
            title="The owner’s role and our operating support"
          >
            <div className="faq-body grid max-w-none gap-x-10 gap-y-5 md:grid-cols-2">
              <div>
                <h3>You lead the business.</h3>
                <p>
                  The owner sets strategy, controls the business bank account,
                  approves budgets and oversees the team. This is an actively
                  directed business.
                </p>
                <p>
                  Remote oversight gives you flexibility without giving up
                  those responsibilities. Discuss the office arrangement,
                  territory and your proposed location with our team and your
                  attorney.
                </p>
              </div>
              <div>
                <h3>Our team supports daily work.</h3>
                <p>
                  Local teams handle daily operations under your direction.
                  Online training, owner dashboards and reporting help you
                  monitor the business and document decisions. The current FDD
                  and agreements define the services and responsibilities.
                </p>
              </div>
            </div>
          </ReadMore>
          <ReadMore
            id="how"
            title="From first conversation to an informed decision"
          >
            <div className="faq-body">
              <ol>
                <li>
                  <strong>Explore the business.</strong> Discuss your goals,
                  owner responsibilities and available territories with our
                  team.
                </li>
                <li>
                  <strong>Review the details.</strong> Read the current FDD and
                  agreements with your advisers. Understand the full
                  investment, services and obligations.
                </li>
                <li>
                  <strong>Plan your next steps.</strong> Your independently
                  retained attorney assesses your E-2 eligibility and handles
                  legal advice and applications.
                </li>
              </ol>
            </div>
          </ReadMore>
          <ReadMore
            id="investment"
            title="Escrow, the full refund and investment details"
          >
            <div className="faq-body">
              <p>
                All franchise investment funds stay in escrow pending your E-2
                visa approval. If approval is not granted, those funds are
                refunded in full. Review the written escrow agreement with your
                independent attorney before transferring funds, including who
                holds them and how release or refund works.
              </p>
              <p>
                Confirm the full investment, initial and ongoing fees, working
                capital and operating responsibilities in the current Franchise
                Disclosure Document and written agreements.
              </p>
              <p>
                Ask our team for a written breakdown of your proposed package
                and any separate professional fees. Review any financial
                performance representation in Item 19; no earnings or return is
                guaranteed.
              </p>
              <p>
                The business earns recurring monthly management fees from
                rental property owners, with leasing and renewal fees where
                applicable. Actual revenue depends on management agreements and
                business performance. The visa-contingent refund does not
                protect against business losses after funds are released.
              </p>
              <a href="/request-fdd">Review the FDD request information</a>
            </div>
          </ReadMore>
          <ReadMore id="referral-details" title="If a broker introduced you">
            <div className="faq-body">
              <p>
                New Dawn may compensate participating brokers when a referred
                client completes a qualifying franchise purchase. Ask your
                broker who pays them and how their compensation is calculated.
              </p>
              <p>
                You decide whether the business fits your goals. Review the
                recommendation, all fees and services, and your proposed
                investment with your own advisers. Ask our team to explain your
                written pricing and any referral-related charges before you
                commit.
              </p>
            </div>
          </ReadMore>
          <ReadMore id="team-details" title="Meet the people behind New Dawn">
            <div className="faq-body">
              <p>
                Our team brings experience in business operations, real estate,
                finance and technology, with operating roots in El Paso, Texas.
                Dylan Delaney is your contact for franchise conversations, the
                FDD and next steps.
              </p>
              <p>
                Our team has supported investors through more than 70 E-2 visa
                approvals. That experience belongs to the team; it is not a
                promise about any individual application. U.S. authorities make
                all visa decisions.
              </p>
              <a href="/team">Meet the full team</a>
            </div>
          </ReadMore>
          <ReadMore
            id="eligibility-details"
            title="E-2 eligibility and independent legal advice"
          >
            <div className="faq-body">
              <p>
                E-2 requirements include treaty-country nationality, a
                substantial investment in a real operating enterprise, and
                developing and directing that business. The client’s
                independently retained attorney assesses all applicable
                criteria.
              </p>
              <p>
                Franchise ownership does not guarantee visa eligibility or
                approval. New Dawn provides franchise information and
                operational support, not legal or immigration advice. Attorney
                collaboration remains subject to the attorney’s professional
                obligations and applicable jurisdiction’s rules.
              </p>
              <a
                href="https://travel.state.gov/content/travel/en/us-visas/employment/treaty-trader-investor-visa-e.html"
                target="_blank"
                rel="noopener"
              >
                About the E-2 visa ↗
              </a>
            </div>
          </ReadMore>
        </div>
      </div>
    </section>
  );
}

export function TeamSection() {
  return (
    <section className="nd-section-alt" aria-labelledby="team-title">
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">MEET THE TEAM</div>
          <h2 id="team-title" className="nd-title">
            The people behind New Dawn.{" "}
            <span className="nd-soft">
              Operations, real estate, finance and technology.
            </span>
          </h2>
          <p className="nd-lead">
            Dylan Delaney is your contact for franchise conversations, the FDD
            and next steps.
          </p>
        </div>
        <ul className="team-strip section-content">
          {TEAM.map(([name, role, photo]) => (
            <li key={name}>
              <a className="block rounded-2xl" href="/team">
                <img src={photo} alt="" loading="lazy" />
                <span className="mt-3 block px-0.5 text-sm font-medium leading-snug text-[color:var(--nd-ink)]">
                  {name}
                </span>{" "}
                <span className="mt-0.5 block px-0.5 text-[12.5px] leading-snug text-[color:var(--nd-ink-50)]">
                  {role}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex justify-center">
          <a className="nd-btn nd-btn-ghost" href="/team">
            Meet the full team <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

export function ProfessionalPathsSection() {
  return (
    <section
      className="nd-section pb-[clamp(48px,6vw,80px)]"
      aria-labelledby="professionals-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">ATTORNEYS &amp; BROKERS</div>
          <h2 id="professionals-title" className="nd-title">
            Your client needs a business.{" "}
            <span className="nd-soft">That’s the part we do.</span>
          </h2>
          <p className="nd-lead">
            We work with attorneys and brokers on different terms. In both, the
            client decides.
          </p>
        </div>
        <div className="nd-bento nd-bento-2 partner-paths section-content">
          <article
            className="nd-card partner-card"
            id="attorneys"
            aria-labelledby="attorney-title"
          >
            <div className="nd-eyebrow">FOR IMMIGRATION ATTORNEYS</div>
            <h3 id="attorney-title" className="nd-subtitle">
              A business option for your E-2 clients.
            </h3>
            <p className="nd-body">
              Some E-2 clients have the funds and the treaty passport but no
              business to invest in. We franchise a property management
              business they can own and direct. Whether it fits is your call.
            </p>
            <ul className="nd-check-list">
              <li>
                Investment held in escrow and refunded in full if the visa is
                not approved
              </li>
              <li>
                Operating, staffing and ownership records to review for
                applications and renewals
              </li>
              <li>
                Join your client’s calls and read the FDD before they sign
              </li>
            </ul>
            <a
              className="nd-btn nd-btn-primary mt-2"
              href={ATTORNEY_EMAIL_URL}
              onClick={() =>
                trackEvent("partner_inquiry_click", {
                  audience: "attorney",
                  method: "email",
                })
              }
            >
              Email our team <span aria-hidden="true">→</span>
            </a>
            <p className="nd-fine">
              This attorney pathway does not offer referral compensation. We
              don’t pay attorneys and we don’t give legal advice.
            </p>
          </article>
          <article
            className="nd-card partner-card"
            id="brokers"
            aria-labelledby="broker-title"
          >
            <div className="nd-eyebrow">FOR BROKERS</div>
            <h3 id="broker-title" className="nd-subtitle">
              Refer clients who need an E-2 business.
            </h3>
            <p className="nd-body">
              Introduce the client and we take it from there: the calls, the
              FDD and their questions. We pay participating brokers a referral
              fee under a written agreement you see before your first
              introduction.
            </p>
            <ul className="nd-check-list">
              <li>
                Your client’s funds stay in escrow, with a full refund if the
                visa is not approved
              </li>
              <li>
                Your client directs the business and our local team handles
                the day-to-day
              </li>
              <li>
                You tell your client how you are paid before the introduction
              </li>
            </ul>
            <a className="nd-btn nd-btn-primary mt-2" href="/partners">
              See how referrals work <span aria-hidden="true">→</span>
            </a>
            <p className="nd-fine">
              Referral fees are paid only under the written agreement.
              Eligibility and any licensing requirements apply.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}

export function DiscoverySection() {
  return (
    <section
      className="nd-section pt-0"
      id="contact"
      data-testid="section-meet-dylan"
      aria-labelledby="contact-title"
    >
      <div className="nd-container">
        <div className="nd-card grid items-center gap-8 p-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] min-[900px]:gap-14">
          <div className="grid justify-items-start gap-[18px]">
            <div className="nd-eyebrow">GET STARTED</div>
            <h2 id="contact-title" className="nd-title">
              Let’s talk about{" "}
              <span className="nd-soft">your next chapter.</span>
            </h2>
            <p className="nd-body">
              Get your questions answered. Discuss the business, operating
              support and whether a New Dawn franchise fits your plans. Your
              broker or attorney is welcome to join with your permission.
            </p>
            <ul className="nd-check-list">
              <li>The business and your responsibilities as owner</li>
              <li>Escrow, the full refund terms and the FDD</li>
              <li>Office space, staffing and ongoing support</li>
            </ul>
            <p className="nd-fine">
              Please keep initial inquiries free of sensitive personal or
              client information.
            </p>
          </div>
          <div className="nd-panel call-card grid justify-items-start gap-4 rounded-[20px] p-[clamp(22px,2.6vw,32px)]">
            <div className="flex items-center gap-3">
              <img
                className="size-14 rounded-full object-cover object-top grayscale"
                src="/dylan-headshot.png"
                loading="lazy"
                alt="Dylan Delaney"
                width="56"
                height="56"
              />
              <div>
                <strong className="block text-[15px] font-medium">
                  Dylan Delaney
                </strong>
                <span className="block text-[13px] text-[color:var(--nd-ink-70)]">
                  Director of Franchise Development
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="nd-chip">Discovery call</span>
              <span className="nd-chip">30 minutes</span>
            </div>
            <h3 className="nd-subtitle">
              A conversation.{" "}
              <span className="nd-soft">A clearer next step.</span>
            </h3>
            <p className="nd-body">
              Choose a time on Dylan’s calendar. Bring your questions.
            </p>
            <DiscoveryCallLink
              placement="dylan"
              testId="button-dylan-calendly"
            />
            <small className="nd-fine">Opens Calendly to select a time.</small>
          </div>
        </div>
      </div>
    </section>
  );
}
