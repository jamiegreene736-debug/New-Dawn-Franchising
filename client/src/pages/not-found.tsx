import { Link } from "wouter";
import { ArrowRight } from "lucide-react";
import { useCopy, usePageMeta } from "@/i18n";
import { notFoundCopy } from "@/i18n/pages/not-found";
import notFoundMeta from "@/i18n/pages/not-found/meta";

export default function NotFound() {
  const t = useCopy(notFoundCopy);
  usePageMeta(notFoundMeta);
  return (
    <div data-testid="page-not-found" className="nd-container nd-section">
      <div className="nd-center py-8 md:py-16">
        <span data-testid="text-404" className="nd-eyebrow">
          {t.eyebrow}
        </span>
        <h1 data-testid="text-404-title" className="nd-display">
          {t.title} <span className="nd-soft">{t.titleSoft}</span>
        </h1>
        <p data-testid="text-404-subtitle" className="nd-lead">
          {t.subtitle}
        </p>
        <div className="nd-actions mt-2 justify-center">
          {/* Relative: inside /es this goes to /es, the Spanish home page. */}
          <Link href="/" data-testid="button-404-home" className="nd-btn nd-btn-primary">
            {t.backHome}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
