import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { partnerReviewCopy } from "@/i18n/pages/partner-review";
import partnerReviewMeta from "@/i18n/pages/partner-review/meta";

// Stable keys for the six review topics; their text comes from copy, in this order.
const TOPIC_IDS = ["costs", "owner", "evidence", "escrow", "immigration", "referral"];

const INLINE_LINK =
  "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

export default function PartnerReviewPage() {
  const t = useCopy(partnerReviewCopy);
  usePageMeta(partnerReviewMeta);
  const topics = TOPIC_IDS.map((id, i) => ({ id, ...t.topics[i] }));
  return (
    <div data-testid="partner-review" className="min-h-screen">
      <section className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <p className="nd-eyebrow">{t.eyebrow}</p>
            <h1 className="nd-display">
              {t.title} <span className="nd-soft">{t.titleSoft}</span>
            </h1>
            <p className="nd-lead">
              {t.lead}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <a href="#review-topics" className="nd-btn nd-btn-ghost">
                {t.seeTopics}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a href="#request-documents" className="nd-btn nd-btn-primary">
                {t.requestDocuments}
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="review-topics" className="nd-section-alt scroll-mt-20" aria-labelledby="review-topics-title">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.topicsEyebrow}</span>
            <h2 id="review-topics-title" className="nd-title">
              {t.topicsTitle}{" "}
              <span className="nd-soft">{t.topicsTitleSoft}</span>
            </h2>
          </div>
          <div className="nd-bento nd-bento-2 mt-10 md:mt-14">
            {topics.map(({ id, title, body }, i) => (
              <section className="nd-card flex flex-col items-start gap-3" key={id}>
                <span className="nd-step-tag">
                  <span>{String(i + 1).padStart(2, "0")}</span>
                </span>
                <h3 className="mt-1 text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]">
                  {title}
                </h3>
                <p className="nd-body">{body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section id="request-documents" className="nd-section scroll-mt-20">
        <div className="nd-container">
          <div className="nd-card">
            <div className="nd-center py-4 md:py-8">
              <span className="nd-eyebrow">{t.nextEyebrow}</span>
              <h2 className="nd-title">{t.nextTitle}</h2>
              <p className="nd-lead">
                {t.nextLead}
              </p>
              <div className="nd-actions mt-2 justify-center">
                <a
                  className="nd-btn nd-btn-primary"
                  href="mailto:dylan@newdawnfranchising.com?subject=Professional%20review%20materials"
                >
                  {t.emailDylan}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </div>
              <p className="nd-fine mt-2 text-[13.5px]">
                <Link href="/property-management" className={INLINE_LINK}>{t.propertyManagementLink}</Link> ·{" "}
                <Link href="/other-businesses" className={INLINE_LINK}>{t.otherBusinessesLink}</Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
