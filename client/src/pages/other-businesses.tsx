import { Link } from "wouter";
import { DiscoveryCallLink } from "@/components/franchise/discovery-call-link";
import { useCopy, useLocalizePath, usePageMeta } from "@/i18n";
import { otherBusinessesCopy } from "@/i18n/pages/other-businesses";
import otherBusinessesMeta from "@/i18n/pages/other-businesses/meta";

// Text for each opportunity lives in the copy, keyed by id.
const opportunities = [{ id: "telecom" }, { id: "insurance" }] as const;

export default function OtherBusinessesPage() {
  const t = useCopy(otherBusinessesCopy);
  usePageMeta(otherBusinessesMeta);
  const localizePath = useLocalizePath();
  return (
    <div className="other-page" data-testid="page-other-businesses">
      <section className="nd-section pb-[clamp(32px,4vw,48px)]">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">{t.eyebrow}</div>
            <h1 className="nd-display">
              {t.titleLead}{" "}
              <span className="nd-soft">{t.titleSoft}</span>
            </h1>
            <p className="nd-lead">{t.lead}</p>
            <Link className="nd-btn nd-btn-ghost" href="/">
              <span aria-hidden="true">←</span> {t.back}
            </Link>
          </div>
        </div>
      </section>
      <section
        className="pb-[clamp(64px,9vw,128px)]"
        aria-label={t.verticalsLabel}
      >
        <div className="nd-container">
          <div className="nd-bento nd-bento-2">
            {opportunities.map((opportunity) => {
              const copy = t.opportunities[opportunity.id];
              return (
                <article
                  className="nd-card flex flex-col items-start gap-4"
                  key={opportunity.id}
                >
                  <div className="nd-eyebrow">{copy.label}</div>
                  <h2 className="nd-title">
                    {copy.titleLead}{" "}
                    <span className="nd-soft">{copy.titleSoft}</span>
                  </h2>
                  <p className="nd-body">{copy.description}</p>
                  <ul className="nd-check-list">
                    {copy.support.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <div className="nd-actions">
                    <DiscoveryCallLink placement={opportunity.id} />
                    <Link
                      className="nd-btn nd-btn-ghost"
                      href={`/${opportunity.id}`}
                    >
                      {copy.more} <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="nd-card mt-1.5 flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
            <div className="grid justify-items-start gap-3.5">
              <div className="nd-eyebrow">{t.leadOpportunity.eyebrow}</div>
              <h2 className="nd-title">
                {t.leadOpportunity.titleLead}{" "}
                <span className="nd-soft">{t.leadOpportunity.titleSoft}</span>
              </h2>
            </div>
            {/* A plain anchor, as in the site header: the router ignores a hash, so a
                <Link> would not scroll. localizePath("/") keeps the visitor's language. */}
            <a
              className="nd-btn nd-btn-primary"
              href={`${localizePath("/")}#opportunities`}
            >
              {t.leadOpportunity.cta} <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
