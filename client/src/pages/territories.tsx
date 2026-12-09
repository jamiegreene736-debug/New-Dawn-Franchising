import { MapPin, Phone } from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { territoriesCopy, type TerritoryVerticalKey } from "@/i18n/pages/territories";
import territoriesMeta from "@/i18n/pages/territories/meta";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// ─── The three verticals and how their geography works ────────────────────────
// Text (eyebrow, title, scope, description, points) is copy, keyed by `key`.
const VERTICALS: { id: string; key: TerritoryVerticalKey; href: string }[] = [
  { id: "property-management", key: "propertyManagement", href: "/property-management" },
  { id: "telecom", key: "telecom", href: "/telecom" },
  { id: "insurance", key: "insurance", href: "/insurance" },
];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const INLINE_LINK = "underline underline-offset-2 transition-colors hover:text-[color:var(--nd-ink)]";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

export default function TerritoriesPage() {
  const t = useCopy(territoriesCopy);
  // Title, description and social tags; the server sets the canonical URL and hreflang alternates.
  usePageMeta(territoriesMeta);

  return (
    <div data-testid="page-territories" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-territories-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.hero.eyebrow}</div>
            <h1 data-testid="territories-title" className="nd-display">
              {t.hero.title} <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="territories-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-territories-hero-call" className="nd-btn nd-btn-ghost">
                {t.hero.call} <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-territories-hero-fdd" className="nd-btn nd-btn-primary">
                {t.hero.requestFdd} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Two geographic models, at a glance ── */}
      <section data-testid="section-territories-models" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.models.eyebrow}</div>
            <h2 data-testid="territories-models-title" className="nd-title">
              {t.models.title} <span className="nd-soft">{t.models.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.models.lead}</p>
          </div>

          <div className="nd-card mt-12">
            <div className="nd-stats">
              {VERTICALS.map((v) => (
                <div key={v.id}>
                  <div className="nd-stat-value">
                    {v.id === "property-management" ? t.models.local : t.models.nationwide}
                  </div>
                  <div className="nd-stat-label">
                    <span className="font-medium text-[color:var(--nd-ink)]">{t.verticals[v.key].title}</span>
                    <br />
                    {t.verticals[v.key].scope}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="nd-bento nd-bento-2 mt-[6px]">
            <div data-testid="card-model-local" className="nd-card">
              <h3 className={TILE_TITLE}>{t.models.localTitle}</h3>
              <p className="nd-body mt-2">{t.models.localBody}</p>
            </div>
            <div data-testid="card-model-national" className="nd-card">
              <h3 className={TILE_TITLE}>{t.models.nationalTitle}</h3>
              <p className="nd-body mt-2">{t.models.nationalBody}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Per-vertical detail ── */}
      <section data-testid="section-territories-verticals" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.byVertical.eyebrow}</div>
            <h2 data-testid="territories-verticals-title" className="nd-title">
              {t.byVertical.title} <span className="nd-soft">{t.byVertical.titleSoft}</span>
            </h2>
          </div>

          <div className="nd-bento mt-12 lg:grid-cols-3">
            {VERTICALS.map((v) => {
              const copy = t.verticals[v.key];
              return (
                <div key={v.id} data-testid={`card-territory-${v.id}`} className="nd-card flex flex-col">
                  <span className="nd-chip bg-white">{copy.eyebrow}</span>
                  <h3 className="nd-subtitle mt-5">{copy.title}</h3>
                  <p className="mt-1 text-[14px] leading-[1.45] text-[color:var(--nd-ink-50)]">{copy.scope}</p>
                  <p className="nd-body mt-4">{copy.desc}</p>
                  <ul className="nd-check-list mt-5 text-[14px]">
                    {copy.points.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-6">
                    <Link href={v.href} data-testid={`button-territory-${v.id}`} className="nd-btn nd-btn-ghost">
                      {copy.explore} <Arrow />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Owner direction and the E-2 ── */}
      <section data-testid="section-territories-e2" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-card-white grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
            <div>
              <div className="nd-eyebrow">{t.e2.eyebrow}</div>
              <h2 className="nd-title mt-4">
                {t.e2.title} <span className="nd-soft">{t.e2.titleSoft}</span>
              </h2>
            </div>
            <p className="nd-body md:pt-1">
              {t.e2.bodyBefore}
              <Link href="/e-2-visa-process" className={INLINE_LINK}>
                {t.e2.bodyLink}
              </Link>
              {t.e2.bodyAfter}
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA / contact ── */}
      <section data-testid="section-territories-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 data-testid="territories-cta-title" className="nd-title">
              {t.cta.title} <span className="nd-soft">{t.cta.titleSoft}</span>
            </h2>
            <p className="nd-lead">{t.cta.lead}</p>
            <div className="nd-actions mt-3 justify-center">
              <a
                data-testid="button-territories-cta-call"
                href={`tel:${COMPANY.phoneTel}`}
                className="nd-btn nd-btn-outline"
              >
                <Phone className="size-4" aria-hidden="true" />
                {t.cta.call(COMPANY.phone)}
              </a>
              <Link href="/request-fdd" data-testid="button-territories-cta-fdd" className="nd-btn nd-btn-primary">
                {t.cta.requestFdd} <Arrow />
              </Link>
            </div>

            <div className="mt-6 flex w-full flex-col items-center gap-x-6 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:justify-center">
              <a
                data-testid="link-territories-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-territories-email"
                href={`mailto:${COMPANY.email}`}
                className="break-all transition-colors hover:text-[color:var(--nd-ink)]"
              >
                {COMPANY.email}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
