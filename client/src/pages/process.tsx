import { motion, useReducedMotion } from "framer-motion";
import { BrochureDownload } from "@/components/brochure-download";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { processCopy } from "@/i18n/pages/process";
import processMeta from "@/i18n/pages/process/meta";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function ProcessPage() {
  const t = useCopy(processCopy);
  usePageMeta(processMeta);
  // Honor prefers-reduced-motion: render everything in place, with no reveal.
  const reduceMotion = useReducedMotion();
  // The twelve steps in order; a step's number is its position.
  const steps = t.steps.map((s, i) => ({ ...s, step: i + 1 }));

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
            <div className="nd-eyebrow">{t.hero.eyebrow}</div>
            <h1 data-testid="text-process-title" className="nd-display">
              {t.hero.title}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="text-process-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                {t.hero.e2Process} <Arrow />
              </Link>
              <Link href="/request-fdd" className="nd-btn nd-btn-primary">
                {t.hero.requestFdd} <Arrow />
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── STEPS ── */}
      <section data-testid="section-timeline" className="nd-section-alt">
        <div className="nd-container">
          <h2 className="sr-only">{t.stepsHeading}</h2>
          <ol className="nd-steps mx-auto max-w-4xl">
            {steps.map((s) => (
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
              {t.cta.title} <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">
              {t.cta.lead}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <BrochureDownload kind="investor" variant="secondary" testId="button-process-brochure" />
              <Link href="/contact" data-testid="button-process-contact" className="nd-btn nd-btn-primary">
                {t.cta.requestFdd} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
