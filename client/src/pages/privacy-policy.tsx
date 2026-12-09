import { Link } from "wouter";
import { useCopy, useFormatDate, usePageMeta } from "@/i18n";
import { useLocaleSwitchHref } from "@/components/language-switcher";
import { privacyPolicyCopy } from "@/i18n/pages/privacy-policy";
import privacyPolicyMeta from "@/i18n/pages/privacy-policy/meta";

// April 8, 2026, built from local parts so the date never shifts with the visitor's time zone.
const EFFECTIVE_DATE = new Date(2026, 3, 8);

export default function PrivacyPolicyPage() {
  const t = useCopy(privacyPolicyCopy);
  const formatDate = useFormatDate();
  const switchHref = useLocaleSwitchHref();
  usePageMeta(privacyPolicyMeta);
  const effectiveDate = formatDate(EFFECTIVE_DATE);
  const company = "New Dawn Franchising LLC";
  const address = "2601 N Zaragoza Rd, El Paso, TX 79938";
  const email = "franchising@newdawnfranchising.com";
  const phone = "(346) 597-9994";

  return (
    <div className="mx-auto w-full max-w-[728px] px-6 py-[clamp(56px,8vw,112px)]">
      {/* Translations only: the English version governs. */}
      {t.translationNotice ? (
        <p
          role="note"
          data-testid="text-privacy-translation-notice"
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
          <p className="mt-3">
            {t.intro.consent}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.collect.heading}</h2>
          <p className="mb-3">{t.collect.lead}</p>
          <ul className="list-disc space-y-2 pl-5 marker:text-[color:var(--nd-ink-50)]">
            {t.collect.items.map((item, i) => (
              <li key={i}><strong>{item.term}</strong>{item.text}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.use.heading}</h2>
          <p className="mb-3">{t.use.lead}</p>
          <ul className="list-disc space-y-2 pl-5 marker:text-[color:var(--nd-ink-50)]">
            {t.use.items.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
          <p className="mt-3">
            {t.use.noSale}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.partners.heading}</h2>
          <p>
            {t.partners.body}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.retention.heading}</h2>
          <p>
            {t.retention.body}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.thirdParty.heading}</h2>
          <p className="mb-3">
            {t.thirdParty.lead}
          </p>
          <ul className="list-disc space-y-2 pl-5 marker:text-[color:var(--nd-ink-50)]">
            <li><strong>{t.thirdParty.analytics.term}</strong>{t.thirdParty.analytics.before}<a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer" className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">policies.google.com/privacy</a>{t.thirdParty.analytics.after}</li>
            {t.thirdParty.items.map((item, i) => (
              <li key={i}><strong>{item.term}</strong>{item.text}</li>
            ))}
          </ul>
          <p className="mt-3">
            {t.thirdParty.confidentiality}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.international.heading}</h2>
          {t.international.paragraphs.map((text, i) => (
            <p key={i} className={i > 0 ? "mt-3" : undefined}>
              {text}
            </p>
          ))}
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.security.heading}</h2>
          <p>
            {t.security.body}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.rights.heading}</h2>
          <ul className="list-disc space-y-2 pl-5 marker:text-[color:var(--nd-ink-50)]">
            {t.rights.items.map((item, i) => (
              <li key={i}><strong>{item.term}</strong>{item.text}</li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.children.heading}</h2>
          <p>
            {t.children.body}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.changes.heading}</h2>
          <p>
            {t.changes.body}
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.contact.heading}</h2>
          <p>
            {t.contact.body}
          </p>
          <address className="mt-4 space-y-0.5 not-italic">
            <p className="font-medium text-[color:var(--nd-ink)]">{company}</p>
            <p>{address}</p>
            <p>
              <a href={`mailto:${email}`} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{email}</a>
            </p>
            <p>
              <a href="tel:+13465979994" className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{phone}</a>
            </p>
          </address>
        </section>

      </div>
    </div>
  );
}
