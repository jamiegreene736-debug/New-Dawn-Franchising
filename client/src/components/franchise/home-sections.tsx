import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { DiscoveryCallLink } from "./discovery-call-link";
import { ReadMore } from "./read-more";
import { trackEvent } from "@/lib/analytics";
import { useCopy } from "@/i18n";
import { homeCopy, type HomeCopy } from "@/i18n/pages/home";
import { ATTORNEY_EMAIL_URL } from "@shared/partner-homepage";

// Names, roles and headshots mirror client/src/pages/team.tsx. Roles are keys into the copy.
const TEAM: readonly (readonly [string, keyof HomeCopy["team"]["roles"], string])[] = [
  ["Chris von Pohlot", "managingDirector", "/chris-von-pohlot-headshot.jpg"],
  ["Tom Meister", "foundingMember", "/tom-meister-headshot.jpg"],
  ["Kamal Obbad", "foundingMember", "/kamal-obbad-headshot.jpg"],
  ["Zachary Bohlender", "foundingMember", "/zachary-bohlender-headshot.jpg"],
  ["Dylan Delaney", "foundingMember", "/dylan-headshot.png"],
  ["Kevin Quinn", "technologicalInfrastructure", "/kevin-quinn-headshot.jpg"],
  ["Jeffrey Tung", "foundingMember", "/jeffrey-tung-headshot.jpg"],
];

export function HeroSection() {
  const t = useCopy(homeCopy).hero;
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
            {t.titleLead}{" "}
            <span className="nd-soft">{t.titleSoft}</span>
          </h1>
          <p className="nd-lead" data-testid="text-hero-subtitle">
            {t.subtitle}
          </p>
          {/* wrap-reverse: "Refer clients" sits left of the booking button, but when the row
              wraps on phones the booking button stays on top. */}
          <div
            className="nd-actions mt-3 flex-wrap-reverse justify-center"
            data-partner-hero
          >
            <Link
              className="nd-btn nd-btn-outline"
              href="/partners"
              data-testid="button-hero-brokers"
            >
              {t.referClients} <span aria-hidden="true">→</span>
            </Link>
            <DiscoveryCallLink placement="hero" testId="button-hero-booking" />
          </div>
        </div>
        <figure className="home-hero-figure mt-[clamp(40px,6vw,72px)]">
          <img
            src="/images/arrival-hero.png"
            width="1536"
            height="1024"
            fetchPriority="high"
            alt={t.imageAlt}
          />
        </figure>
      </div>
    </section>
  );
}

export function StatsSection() {
  const t = useCopy(homeCopy).stats;
  return (
    <section
      className="home-stats py-[clamp(40px,5vw,64px)]"
      aria-label={t.ariaLabel}
    >
      <div className="nd-container">
        <div
          className="nd-stats"
          data-testid="section-trust-strip"
        >
          <div>
            <div className="nd-stat-value">{t.approvalsValue}</div>{" "}
            <div className="nd-stat-label">{t.approvalsLabel}</div>
          </div>
          <div>
            <div className="nd-stat-value">{t.timelineValue}</div>{" "}
            <div className="nd-stat-label">{t.timelineLabel}</div>
          </div>
          <div>
            <div className="nd-stat-value">{t.rateValue}</div>{" "}
            <div className="nd-stat-label">{t.rateLabel}</div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function BusinessSection() {
  const t = useCopy(homeCopy).business;
  return (
    <section
      className="nd-section"
      id="opportunities"
      aria-labelledby="business-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 id="business-title" className="nd-title">
            {t.titleLead}{" "}
            <span className="nd-soft">{t.titleSoft}</span>
          </h2>
          <p className="nd-lead">{t.lead}</p>
        </div>
        <div
          className="buyer-benefits nd-bento nd-bento-2 section-content"
          data-testid="buyer-benefits"
        >
          {t.cards.map((card, i) => (
            <article className="nd-card" key={i}>
              <h3>{card.title}</h3>
              <p>{card.body}</p>
            </article>
          ))}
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
  const t = useCopy(homeCopy).how;
  const { flowRef, progressRef, line } = useStepsLine();
  return (
    <section
      className="nd-section-alt"
      id="how-it-works"
      aria-labelledby="how-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 id="how-title" className="nd-title">
            {t.titleLead}{" "}
            <span className="nd-soft">{t.titleSoft}</span>
          </h2>
        </div>
        <div className="how-flow section-content" ref={flowRef}>
          <StepsLine line={line} progressRef={progressRef} />
          <ol className="how-steps">
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>01</span> {t.conversation.tag}
              </span>
              <div className="how-copy">
                <h3>{t.conversation.title}</h3>
                <p>{t.conversation.body}</p>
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
                        <p className="how-well-note">{t.conversation.contactNote}</p>
                      </div>
                    </div>
                    <p className="how-well-title">{t.conversation.callTitle}</p>
                    <p className="how-well-note">{t.conversation.callNote}</p>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>02</span> {t.review.tag}
              </span>
              <div className="how-copy">
                <h3>{t.review.title}</h3>
                <p>{t.review.body}</p>
                <div className="how-well">
                  <div className="how-well-card">
                    <div className="flex items-center justify-between gap-3">
                      <p className="how-well-name">{t.review.docName}</p>
                      <span className="nd-chip">{t.review.chip}</span>
                    </div>
                    <p className="how-well-label">{t.review.checksLabel}</p>
                    <ul className="how-well-checks">
                      {t.review.checks.map((check) => (
                        <li key={check}>
                          {CHECK} {check}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </li>
            <li>
              <span className="nd-step-tag" data-step-pill>
                <span>03</span> {t.nextSteps.tag}
              </span>
              <div className="how-copy">
                <h3>{t.nextSteps.title}</h3>
                <p>{t.nextSteps.body}</p>
                <div className="how-well">
                  <div className="how-well-card">
                    <div className="flex items-center justify-between gap-3">
                      <p className="how-well-name">{t.nextSteps.attorney}</p>
                      <span className="nd-chip">{t.nextSteps.chip}</span>
                    </div>
                    <p className="how-well-title">{t.nextSteps.decision}</p>
                    <p className="how-well-note">{t.nextSteps.note}</p>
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
  const t = useCopy(homeCopy).questions;
  return (
    <section
      className="nd-section"
      id="questions"
      aria-labelledby="questions-title"
    >
      <div className="nd-container grid gap-x-12 gap-y-10 min-[900px]:grid-cols-2">
        <div className="grid content-start justify-items-start gap-4">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 id="questions-title" className="nd-title">
            {t.title}
          </h2>
        </div>
        <div className="nd-faq">
          <ReadMore id="owner-details" title={t.owner.title}>
            <div className="faq-body grid max-w-none gap-x-10 gap-y-5 md:grid-cols-2">
              <div>
                <h3>{t.owner.leadHeading}</h3>
                {t.owner.leadParagraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
              <div>
                <h3>{t.owner.supportHeading}</h3>
                <p>{t.owner.supportBody}</p>
              </div>
            </div>
          </ReadMore>
          <ReadMore id="how" title={t.process.title}>
            <div className="faq-body">
              <ol>
                {t.process.steps.map((step, i) => (
                  <li key={i}>
                    <strong>{step.lead}</strong> {step.body}
                  </li>
                ))}
              </ol>
            </div>
          </ReadMore>
          <ReadMore id="investment" title={t.investment.title}>
            <div className="faq-body">
              {t.investment.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              <Link href="/request-fdd">{t.investment.link}</Link>
            </div>
          </ReadMore>
          <ReadMore id="referral-details" title={t.referral.title}>
            <div className="faq-body">
              {t.referral.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </ReadMore>
          <ReadMore id="team-details" title={t.team.title}>
            <div className="faq-body">
              {t.team.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              <Link href="/team">{t.team.link}</Link>
            </div>
          </ReadMore>
          <ReadMore id="eligibility-details" title={t.eligibility.title}>
            <div className="faq-body">
              {t.eligibility.paragraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
              <a
                href="https://travel.state.gov/content/travel/en/us-visas/employment/treaty-trader-investor-visa-e.html"
                target="_blank"
                rel="noopener"
              >
                {t.eligibility.link} ↗
              </a>
            </div>
          </ReadMore>
        </div>
      </div>
    </section>
  );
}

export function TeamSection() {
  const t = useCopy(homeCopy).team;
  return (
    <section className="nd-section-alt" aria-labelledby="team-title">
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 id="team-title" className="nd-title">
            {t.titleLead}{" "}
            <span className="nd-soft">{t.titleSoft}</span>
          </h2>
          <p className="nd-lead">{t.lead}</p>
        </div>
        <ul className="team-strip section-content">
          {TEAM.map(([name, role, photo]) => (
            <li key={name}>
              <Link className="block rounded-2xl" href="/team">
                <img src={photo} alt="" loading="lazy" />
                <span className="mt-3 block px-0.5 text-sm font-medium leading-snug text-[color:var(--nd-ink)]">
                  {name}
                </span>{" "}
                <span className="mt-0.5 block px-0.5 text-[12.5px] leading-snug text-[color:var(--nd-ink-50)]">
                  {t.roles[role]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex justify-center">
          <Link className="nd-btn nd-btn-ghost" href="/team">
            {t.cta} <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export function ProfessionalPathsSection() {
  const t = useCopy(homeCopy).professionals;
  return (
    <section
      className="nd-section pb-[clamp(48px,6vw,80px)]"
      aria-labelledby="professionals-title"
    >
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 id="professionals-title" className="nd-title">
            {t.titleLead}{" "}
            <span className="nd-soft">{t.titleSoft}</span>
          </h2>
          <p className="nd-lead">{t.lead}</p>
        </div>
        <div className="nd-bento nd-bento-2 partner-paths section-content">
          <article
            className="nd-card partner-card"
            id="attorneys"
            aria-labelledby="attorney-title"
          >
            <div className="nd-eyebrow">{t.attorney.eyebrow}</div>
            <h3 id="attorney-title" className="nd-subtitle">
              {t.attorney.title}
            </h3>
            <p className="nd-body">{t.attorney.body}</p>
            <ul className="nd-check-list">
              {t.attorney.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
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
              {t.attorney.cta} <span aria-hidden="true">→</span>
            </a>
            <p className="nd-fine">{t.attorney.fine}</p>
          </article>
          <article
            className="nd-card partner-card"
            id="brokers"
            aria-labelledby="broker-title"
          >
            <div className="nd-eyebrow">{t.broker.eyebrow}</div>
            <h3 id="broker-title" className="nd-subtitle">
              {t.broker.title}
            </h3>
            <p className="nd-body">{t.broker.body}</p>
            <ul className="nd-check-list">
              {t.broker.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
            <Link className="nd-btn nd-btn-primary mt-2" href="/partners">
              {t.broker.cta} <span aria-hidden="true">→</span>
            </Link>
            <p className="nd-fine">{t.broker.fine}</p>
          </article>
        </div>
      </div>
    </section>
  );
}

export function DiscoverySection() {
  const t = useCopy(homeCopy).discovery;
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
            <div className="nd-eyebrow">{t.eyebrow}</div>
            <h2 id="contact-title" className="nd-title">
              {t.titleLead}{" "}
              <span className="nd-soft">{t.titleSoft}</span>
            </h2>
            <p className="nd-body">{t.body}</p>
            <ul className="nd-check-list">
              {t.checks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ul>
            <p className="nd-fine">{t.fine}</p>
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
                  {t.dylanRole}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="nd-chip">{t.callChip}</span>
              <span className="nd-chip">{t.durationChip}</span>
            </div>
            <h3 className="nd-subtitle">
              {t.callTitleLead}{" "}
              <span className="nd-soft">{t.callTitleSoft}</span>
            </h3>
            <p className="nd-body">{t.callBody}</p>
            <DiscoveryCallLink
              placement="dylan"
              testId="button-dylan-calendly"
            />
            <small className="nd-fine">{t.calendlyNote}</small>
          </div>
        </div>
      </div>
    </section>
  );
}
