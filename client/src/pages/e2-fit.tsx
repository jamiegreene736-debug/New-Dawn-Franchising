import { useState } from "react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { e2FitCopy, type E2FitCopy } from "@/i18n/pages/e2-fit";
import e2FitMeta from "@/i18n/pages/e2-fit/meta";

// Order, ids (React keys and data-testids) and flags live here; the text is in the copy, keyed by id.
const TIMELINE_STEPS = ["discovery", "agreement", "bizplan", "filing", "approval"] as const satisfies ReadonlyArray<
  keyof E2FitCopy["timeline"]["steps"]
>;

const VISA_TYPES = [
  { id: "e2", highlight: true },
  { id: "eb5", highlight: false },
  { id: "l1", highlight: false },
  { id: "h1b", highlight: false },
  { id: "o1", highlight: false },
  { id: "e1", highlight: false },
] as const satisfies ReadonlyArray<{ id: keyof E2FitCopy["comparison"]["rows"]; highlight: boolean }>;

const WHY_E2 = ["capital", "control", "speed", "renewable", "spouse"] as const satisfies ReadonlyArray<
  keyof E2FitCopy["why"]["items"]
>;

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const TABLE_HEAD =
  "whitespace-nowrap px-5 py-4 text-left text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]";

const FIT_GOOD = ["g1", "g2", "g3", "g4"] as const satisfies ReadonlyArray<keyof E2FitCopy["fit"]["good"]>;

const FIT_NOT = ["n1", "n2", "n3", "n4"] as const satisfies ReadonlyArray<keyof E2FitCopy["fit"]["not"]>;

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

function TimelineSection() {
  const t = useCopy(e2FitCopy).timeline;
  const [activeStep, setActiveStep] = useState(0);

  return (
    <section data-testid="section-timeline" className="nd-section-alt">
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.eyebrow}</div>
          <h2 data-testid="timeline-title" className="nd-title">
            {t.title} <span className="nd-soft">{t.titleSoft}</span>
          </h2>
          <p className="nd-lead">{t.lead}</p>
        </div>

        <ol className="nd-steps mx-auto mt-12 max-w-4xl">
          {TIMELINE_STEPS.map((id, i) => {
            const step = { id, ...t.steps[id] };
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
                          {t.previous}
                        </button>
                        {activeStep < TIMELINE_STEPS.length - 1 ? (
                          <button
                            type="button"
                            data-testid="button-timeline-next"
                            onClick={() => setActiveStep(activeStep + 1)}
                            className="nd-btn nd-btn-ghost text-[14px] text-[color:var(--nd-ink)]"
                          >
                            {t.next} <Arrow />
                          </button>
                        ) : (
                          <Link href="/contact" className="nd-btn nd-btn-ghost text-[14px] text-[color:var(--nd-ink)]">
                            {t.contact} <Arrow />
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

        <p className="nd-fine mx-auto mt-8 max-w-3xl text-center">{t.note}</p>
      </div>
    </section>
  );
}

export default function E2FitPage() {
  const t = useCopy(e2FitCopy);
  usePageMeta(e2FitMeta);
  return (
    <div data-testid="page-e2-fit" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.hero.eyebrow}</div>
            <h1 data-testid="e2-title" className="nd-display">
              {t.hero.title} <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="e2-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                {t.hero.process} <Arrow />
              </Link>
              <Link href="/request-fdd" className="nd-btn nd-btn-primary">
                {t.hero.fdd} <Arrow />
              </Link>
            </div>
          </div>

          <div className="nd-bento nd-bento-3 mt-14 md:mt-20">
            <div data-testid="card-e2-1" className="nd-card">
              <p className={TILE_TITLE}>{t.hero.cards.control.title}</p>
              <p className="nd-body mt-2">{t.hero.cards.control.body}</p>
            </div>

            <div data-testid="card-e2-2" className="nd-card">
              <p className={TILE_TITLE}>{t.hero.cards.roles.title}</p>
              <p className="nd-body mt-2">{t.hero.cards.roles.body}</p>
            </div>

            <div data-testid="card-e2-3" className="nd-card">
              <p className={TILE_TITLE}>{t.hero.cards.portfolio.title}</p>
              <p className="nd-body mt-2">{t.hero.cards.portfolio.body}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── VISA COMPARISON ── */}
      <section data-testid="section-visa-comparison" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.comparison.eyebrow}</div>
            <h2 data-testid="visa-table-title" className="nd-title">
              {t.comparison.title} <span className="nd-soft">{t.comparison.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.comparison.lead}</p>
          </div>

          <div className="nd-card-white mt-12 overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table data-testid="table-visa-comparison" className="w-full min-w-[860px] border-collapse text-[14px] leading-snug">
                <thead>
                  <tr>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.visa}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.investment}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.processing}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.duration}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.pathToGreen}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.spouseWork}</th>
                    <th scope="col" className={TABLE_HEAD}>{t.comparison.columns.ownerControl}</th>
                  </tr>
                </thead>
                <tbody>
                  {VISA_TYPES.map(({ id, highlight }) => {
                    const v = { id, highlight, ...t.comparison.rows[id] };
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
          <p className="nd-fine mt-3 text-center md:hidden">{t.comparison.scrollHint}</p>
        </div>
      </section>

      {/* ── FIVE REASONS ── */}
      <section data-testid="section-why-e2" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.why.eyebrow}</div>
            <h2 data-testid="why-e2-title" className="nd-title">
              {t.why.title} <span className="nd-soft">{t.why.titleSoft}</span>
            </h2>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-6">
            {WHY_E2.map((id, i) => (
              <div
                key={id}
                data-testid={`card-why-e2-${id}`}
                className={"nd-card " + (i < 3 ? "md:col-span-2" : "md:col-span-3")}
              >
                <span className="nd-step-tag" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className={TILE_TITLE + " mt-6"}>{t.why.items[id].title}</h3>
                <p className="nd-body mt-2">{t.why.items[id].desc}</p>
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
            <div className="nd-eyebrow">{t.advantages.eyebrow}</div>
            <h2 data-testid="advantages-title" className="nd-title">
              {t.advantages.title} <span className="nd-soft">{t.advantages.titleSoft}</span>
            </h2>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            <div data-testid="card-adv-live" className="nd-card">
              <h3 className={TILE_TITLE}>{t.advantages.remote.title}</h3>
              <p className="nd-body mt-2">{t.advantages.remote.body}</p>
            </div>

            <div data-testid="card-adv-guarantee" className="nd-card">
              <h3 className={TILE_TITLE}>{t.advantages.guarantee.title}</h3>
              <p className="nd-body mt-2">{t.advantages.guarantee.body}</p>
            </div>

            <div data-testid="card-adv-eb5" className="nd-card">
              <h3 className={TILE_TITLE}>{t.advantages.eb5.title}</h3>
              <p className="nd-body mt-2">{t.advantages.eb5.body}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── FIT / NOT A FIT ── */}
      <section data-testid="section-e2-checklist" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.fit.eyebrow}</div>
            <h2 className="nd-title">
              {t.fit.title} <span className="nd-soft">{t.fit.titleSoft}</span>
            </h2>
          </div>

          <div className="nd-bento nd-bento-2 mt-12">
            <div data-testid="card-e2-good" className="nd-card">
              <h3 className={TILE_TITLE}>{t.fit.goodTitle}</h3>
              <ul className="nd-check-list mt-5">
                {FIT_GOOD.map((id) => (
                  <li key={id} data-testid={`row-e2-good-${id}`}>
                    {t.fit.good[id]}
                  </li>
                ))}
              </ul>
            </div>

            <div data-testid="card-e2-not" className="nd-card">
              <h3 className={TILE_TITLE}>{t.fit.notTitle}</h3>
              <ul className="mt-5 grid gap-[10px] text-[15px] leading-[1.5] text-[color:var(--nd-ink-70)]">
                {FIT_NOT.map((id) => (
                  <li key={id} data-testid={`row-e2-not-${id}`} className="relative pl-[26px]">
                    <span
                      aria-hidden="true"
                      className="absolute left-[2px] top-[0.72em] h-px w-[11px] bg-[color:var(--nd-ink-50)]"
                    />
                    {t.fit.not[id]}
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
              {t.cta.title} <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e2-visa-franchise" className="nd-btn nd-btn-ghost">
                {t.cta.franchise} <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2-cta" className="nd-btn nd-btn-primary">
                {t.cta.fdd} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
