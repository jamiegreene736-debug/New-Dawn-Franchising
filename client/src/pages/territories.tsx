import { Link } from "wouter";
import { useLocale, usePageMeta } from "@/i18n";
import { models } from "@/i18n/models";
import territoriesMeta from "@/i18n/pages/territories/meta";
import { ModelComparison } from "./franchise-models";

export default function TerritoriesPage() {
  usePageMeta(territoriesMeta);
  const t = models[useLocale()];
  return (
    <div data-testid="page-territories">
      <section className="nd-section-alt">
        <div className="nd-container nd-center">
          <h1 className="nd-display">El Paso, Texas</h1>
          <p className="nd-lead">{t.area}</p>
          <Link href="/contact" className="nd-btn nd-btn-primary">{t.talk}</Link>
        </div>
      </section>
      <ModelComparison />
    </div>
  );
}
