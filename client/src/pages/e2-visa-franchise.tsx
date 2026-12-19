import { Building2, Waves, Globe, Layers, ShieldCheck, UserCheck, Wallet } from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { e2VisaFranchiseCopy, type E2VisaFranchiseCopy } from "@/i18n/pages/e2-visa-franchise";
import e2VisaFranchiseMeta from "@/i18n/pages/e2-visa-franchise/meta";

// Order, ids (React keys and data-testids), icons and links live here; the text is in the copy, keyed by id.
type Copy = E2VisaFranchiseCopy;

const VERTICALS = [
  { icon: Building2, id: "property-management", href: "/property-management" },
  { icon: Waves, id: "poolService", href: "/pool-service" },
  { icon: ShieldCheck, id: "eb5", href: "/eb-5" },
] as const satisfies ReadonlyArray<{ icon: unknown; id: keyof Copy["verticals"]["items"]; href: string }>;

const E2_REQUIREMENTS = [
  { icon: Wallet, id: "substantial" },
  { icon: ShieldCheck, id: "at-risk" },
  { icon: UserCheck, id: "direct" },
  { icon: Layers, id: "marginal" },
  { icon: Globe, id: "treaty" },
] as const satisfies ReadonlyArray<{ icon: unknown; id: keyof Copy["builtFor"]["requirements"] }>;

const FAQ = ["what", "verticals", "invest", "who-directs", "director-led", "live"] as const satisfies ReadonlyArray<
  keyof Copy["faq"]["items"]
>;

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const TILE_ICON = "size-[18px] text-[color:var(--nd-ink)]";

// Generic illustration of the owner / New Dawn split described in the "direct" tile.
const ROLE_ROWS = ["bank", "payments", "hiring", "decisions", "operations"] as const satisfies ReadonlyArray<
  keyof Copy["builtFor"]["roles"]["rows"]
>;

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function E2VisaFranchisePage() {
  const t = useCopy(e2VisaFranchiseCopy);
  usePageMeta(e2VisaFranchiseMeta);
  return (
    <div data-testid="page-e2-visa-franchise" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-e2vf-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[800px]">
            <div className="nd-eyebrow">{t.hero.eyebrow}</div>
            <h1 data-testid="e2vf-title" className="nd-display">
              {t.hero.title}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p className="nd-lead">{t.hero.lead}</p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e2-fit" data-testid="button-e2vf-why" className="nd-btn nd-btn-ghost">
                {t.hero.why} <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2vf-cta" className="nd-btn nd-btn-primary">
                {t.hero.fdd} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── BUILT FOR THE E-2 REQUIREMENTS ── */}
      <section data-testid="section-e2vf-builtfor" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.builtFor.eyebrow}</div>
            <h2 className="nd-title">
              {t.builtFor.title}{" "}
              <span className="nd-soft">{t.builtFor.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.builtFor.lead}</p>
          </div>

          <div className="nd-bento mt-12 md:grid-cols-6">
            {E2_REQUIREMENTS.map(({ icon, id }) => {
              const item = { icon, id, ...t.builtFor.requirements[id] };
              const Icon = item.icon;
              const isDirect = item.id === "direct";
              return (
                <div
                  key={item.id}
                  data-testid={`card-e2req-${item.id}`}
                  className={
                    "nd-card " +
                    (isDirect ? "grid items-center gap-8 md:col-span-6 md:grid-cols-2 md:gap-12" : "md:col-span-3")
                  }
                >
                  <div>
                    <Icon className={TILE_ICON} strokeWidth={1.5} aria-hidden="true" />
                    <h3 className={TILE_TITLE + " mt-5"}>{item.title}</h3>
                    <p className="nd-body mt-2">{item.desc}</p>
                  </div>

                  {isDirect && (
                    <div className="nd-panel" aria-hidden="true">
                      <div className="pb-2 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
                        {t.builtFor.roles.heading}
                      </div>
                      {ROLE_ROWS.map((id) => (
                        <div
                          key={id}
                          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[color:var(--nd-line)] py-[9px]"
                        >
                          <span>{t.builtFor.roles.rows[id].label}</span>
                          <span className="nd-chip">{t.builtFor.roles.rows[id].who}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── VERTICALS ── */}
      <section data-testid="section-e2vf-verticals" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.verticals.eyebrow}</div>
            <h2 className="nd-title">
              {t.verticals.title} <span className="nd-soft">{t.verticals.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.verticals.lead}</p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            {VERTICALS.map(({ icon, id, href }) => {
              const v = { icon, id, href, ...t.verticals.items[id] };
              const Icon = v.icon;
              return (
                <div key={v.id} data-testid={`card-vertical-${v.id}`} className="nd-card flex flex-col">
                  <Icon className={TILE_ICON} strokeWidth={1.5} aria-hidden="true" />
                  <h3 className={TILE_TITLE + " mt-5"}>{v.title}</h3>
                  <p className="nd-body mt-2">{v.desc}</p>
                  <div className="mt-auto pt-6">
                    <Link href={v.href} data-testid={`link-vertical-${v.id}`} className="nd-btn nd-btn-ghost">
                      {v.explore} <Arrow />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section data-testid="section-e2vf-faq" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.faq.eyebrow}</div>
            <h2 className="nd-title">
              {t.faq.title} <span className="nd-soft">{t.faq.titleSoft}</span>
            </h2>
          </div>

          <div className="nd-faq mx-auto mt-12 max-w-3xl">
            {FAQ.map((id) => (
              <details key={id} data-testid={`card-faq-${id}`}>
                <summary>{t.faq.items[id].q}</summary>
                <p>{t.faq.items[id].a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── CLOSING CTA ── */}
      <section data-testid="section-e2vf-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className="nd-title">
              {t.cta.title} <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/e-2-visa-process" className="nd-btn nd-btn-ghost">
                {t.cta.process} <Arrow />
              </Link>
              <Link href="/contact" data-testid="button-e2vf-cta-bottom" className="nd-btn nd-btn-primary">
                {t.cta.fdd} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
