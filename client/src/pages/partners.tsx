import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { BROKER_EMAIL_URL } from "@shared/partner-homepage";
import { DiscoveryCallLink } from "@/components/franchise/discovery-call-link";
import {
  CHECK,
  StepsLine,
  useStepsLine,
} from "@/components/franchise/home-sections";
import { trackEvent } from "@/lib/analytics";
import { useCopy, useLocalizePath, usePageMeta } from "@/i18n";
import { partnersCopy } from "@/i18n/pages/partners";
import partnersMeta from "@/i18n/pages/partners/meta";

const INLINE_LINK =
  "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

export default function PartnersPage() {
  const t = useCopy(partnersCopy);
  usePageMeta(partnersMeta);
  const localizePath = useLocalizePath();
  const { flowRef, progressRef, line } = useStepsLine();
  return (
    <div data-testid="page-partners" className="franchise-site">
      <section
        className="pb-[clamp(48px,6vw,80px)] pt-[clamp(48px,8vw,104px)]"
        data-testid="section-partners-hero"
      >
        <div className="nd-container">
          <div className="nd-center max-w-[800px]">
            <p className="nd-eyebrow">{t.hero.eyebrow}</p>
            <h1 data-testid="partners-title" className="nd-display">
              {t.hero.titleLead}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="partners-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a
                className="nd-btn nd-btn-primary order-2"
                href={BROKER_EMAIL_URL}
                data-testid="broker-terms-inquiry"
                onClick={() =>
                  trackEvent("partner_inquiry_click", {
                    audience: "broker",
                    method: "email",
                  })
                }
              >
                {t.hero.requestTerms}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a className="nd-btn nd-btn-ghost" href="#broker-conversation">
                {t.hero.talkFirst}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <p className="nd-fine mt-1 text-[13.5px]">
              {t.hero.alreadyPartner}{" "}
              {/* The broker portal is English-only: "~" keeps it at /brokers inside /es. */}
              <Link className={INLINE_LINK} href="~/brokers">
                {t.hero.portalLink}
              </Link>
            </p>
          </div>
        </div>
      </section>

      <section
        className="nd-section pt-[clamp(40px,5vw,64px)]"
        aria-labelledby="broker-offer-title"
      >
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.offer.eyebrow}</div>
            <h2 id="broker-offer-title" className="nd-title">
              {t.offer.titleLead}{" "}
              <span className="nd-soft">{t.offer.titleSoft}</span>
            </h2>
          </div>
          <div className="buyer-benefits nd-bento nd-bento-3 section-content">
            {t.offer.cards.map((card, i) => (
              <article className="nd-card" key={i}>
                <h3>{card.title}</h3>
                <p>{card.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="nd-section pt-0" aria-labelledby="broker-fit-title">
        <div className="nd-container grid gap-x-12 gap-y-8 min-[900px]:grid-cols-2">
          <div className="grid content-start justify-items-start gap-4">
            <div className="nd-eyebrow">{t.fit.eyebrow}</div>
            <h2 id="broker-fit-title" className="nd-title">
              {t.fit.title}
            </h2>
          </div>
          <div>
            <ul className="broker-fit">
              {t.fit.items.map((item) => (
                <li key={item}>
                  {CHECK} {item}
                </li>
              ))}
            </ul>
            <p className="nd-fine mt-5">{t.fit.fine}</p>
          </div>
        </div>
      </section>

      <section className="nd-section-alt" aria-labelledby="broker-process-title">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.process.eyebrow}</div>
            <h2 id="broker-process-title" className="nd-title">
              {t.process.titleLead}{" "}
              <span className="nd-soft">{t.process.titleSoft}</span>
            </h2>
          </div>
          <div className="how-flow section-content" ref={flowRef}>
            <StepsLine line={line} progressRef={progressRef} />
            <ol className="how-steps">
              <li>
                <span className="nd-step-tag" data-step-pill>
                  <span>01</span> {t.process.terms.tag}
                </span>
                <div className="how-copy">
                  <h3>{t.process.terms.title}</h3>
                  <p>{t.process.terms.body}</p>
                  <div className="how-well">
                    <div className="how-well-card">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="how-well-name">{t.process.terms.cardName}</p>
                        <span className="nd-chip">{t.process.terms.chip}</span>
                      </div>
                      <p className="how-well-label">{t.process.terms.checksLabel}</p>
                      <ul className="how-well-checks">
                        {t.process.terms.checks.map((check) => (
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
                  <span>02</span> {t.process.disclosure.tag}
                </span>
                <div className="how-copy">
                  <h3>{t.process.disclosure.title}</h3>
                  <p>{t.process.disclosure.body}</p>
                  <div className="how-well">
                    <div className="how-well-card">
                      <p className="how-well-label">{t.process.disclosure.exampleLabel}</p>
                      <p className="how-well-title">{t.process.disclosure.example}</p>
                      <p className="how-well-note">{t.process.disclosure.exampleNote}</p>
                    </div>
                  </div>
                </div>
              </li>
              <li>
                <span className="nd-step-tag" data-step-pill>
                  <span>03</span> {t.process.introduction.tag}
                </span>
                <div className="how-copy">
                  <h3>{t.process.introduction.title}</h3>
                  <p>{t.process.introduction.body}</p>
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
                          <p className="how-well-note">
                            {t.process.introduction.dylanRole}
                          </p>
                        </div>
                      </div>
                      <p className="how-well-title">
                        {t.process.introduction.callTitle}
                      </p>
                      <p className="how-well-note">
                        {t.process.introduction.callNote}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            </ol>
          </div>
          <p className="nd-fine mx-auto mt-[clamp(36px,5vw,64px)] max-w-[72ch] text-center">
            {t.process.fine}
          </p>
        </div>
      </section>

      <section
        id="broker-conversation"
        className="nd-section"
        aria-labelledby="broker-call-title"
      >
        <div className="nd-container">
          <div className="nd-card grid items-center gap-8 p-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] min-[900px]:gap-14">
            <div className="grid justify-items-start gap-[18px]">
              <div className="nd-eyebrow">{t.call.eyebrow}</div>
              <h2 id="broker-call-title" className="nd-title">
                {t.call.titleLead}{" "}
                <span className="nd-soft">{t.call.titleSoft}</span>
              </h2>
              <p className="nd-body">{t.call.body}</p>
              <ul className="nd-check-list">
                {t.call.checks.map((check) => (
                  <li key={check}>{check}</li>
                ))}
              </ul>
              <p className="nd-fine">{t.call.fine}</p>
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
                    {t.call.dylanRole}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="nd-chip">{t.call.callChip}</span>
                <span className="nd-chip">{t.call.durationChip}</span>
              </div>
              <p className="nd-body">{t.call.callBody}</p>
              <DiscoveryCallLink placement="broker" label={t.call.bookLabel} />
              <small className="nd-fine">{t.call.calendlyNote}</small>
            </div>
          </div>
          <p className="nd-fine mt-6 text-center text-[13.5px]">
            {t.attorneyNote.before}
            {/* A plain anchor, as in the site header: the router ignores a hash, so a
                <Link> would not scroll. localizePath("/") keeps the visitor's language. */}
            <a className={INLINE_LINK} href={`${localizePath("/")}#attorneys`}>
              {t.attorneyNote.link}
            </a>
            {t.attorneyNote.after}
          </p>
        </div>
      </section>

      <section data-testid="section-partners-disclaimer">
        <div className="nd-container pb-16">
          <hr className="nd-divider" />
          <p className="nd-fine mt-6 max-w-[96ch]">{t.disclaimer}</p>
        </div>
      </section>
    </div>
  );
}
