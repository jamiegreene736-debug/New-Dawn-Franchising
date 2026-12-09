import { Link } from "wouter";
import { useCopy, useFormatDate, usePageMeta } from "@/i18n";
import { useLocaleSwitchHref } from "@/components/language-switcher";
import { termsCopy } from "@/i18n/pages/terms";
import termsMeta from "@/i18n/pages/terms/meta";

// April 8, 2026, built from local parts so the date never shifts with the visitor's time zone.
const EFFECTIVE_DATE = new Date(2026, 3, 8);

export default function TermsPage() {
  const t = useCopy(termsCopy);
  const formatDate = useFormatDate();
  const switchHref = useLocaleSwitchHref();
  usePageMeta(termsMeta);
  const effectiveDate = formatDate(EFFECTIVE_DATE);
  const company = "New Dawn Franchising LLC";
  const address = "2601 N Zaragoza Rd, El Paso, TX 79938";
  const email = "franchising@newdawnfranchising.com";

  return (
    <div className="mx-auto w-full max-w-[728px] px-6 py-[clamp(56px,8vw,112px)]">
      {/* Translations only: the English version governs. */}
      {t.translationNotice ? (
        <p
          role="note"
          data-testid="text-terms-translation-notice"
          className="mb-8 rounded-[14px] border border-[color:var(--nd-line)] px-4 py-3 text-[14px] leading-[1.6] text-[color:var(--nd-ink-70)]"
        >
          {t.translationNotice}
          <Link href={switchHref("en")} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">
            {t.readInEnglish}
          </Link>
        </p>
      ) : null}
      <h1 className="text-[clamp(34px,4.6vw,52px)]">{t.title}</h1>
      <p className="mt-4 mb-10 text-[15px] leading-[1.6] text-[color:var(--nd-ink-50)]">{t.effectiveDate(effectiveDate)}</p>

      <div className="border-t border-[color:var(--nd-line)] divide-y divide-[color:var(--nd-line)] text-[15.5px] leading-[1.7] text-[color:var(--nd-ink-70)] [&>section]:py-8 [&_strong]:font-medium [&_strong]:text-[color:var(--nd-ink)]">

        <section>
          <p>
            {t.intro.before}<strong>newdawnfranchising.com</strong>{t.intro.after}
          </p>
        </section>

        {t.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{section.heading}</h2>
            {section.paragraphs.map((text, i) => (
              <p key={i} className={i > 0 ? "mt-3" : undefined}>
                {text}
              </p>
            ))}
          </section>
        ))}

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.contact.heading}</h2>
          <p>{t.contact.body}</p>
          <address className="mt-4 space-y-0.5 not-italic">
            <p className="font-medium text-[color:var(--nd-ink)]">{company}</p>
            <p>{address}</p>
            <p>
              <a href={`mailto:${email}`} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{email}</a>
            </p>
          </address>
        </section>

      </div>
    </div>
  );
}
