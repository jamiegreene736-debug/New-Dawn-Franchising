import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { useLocaleSwitchHref } from "@/components/language-switcher";
import { legalCopy } from "@/i18n/pages/legal";
import legalMeta from "@/i18n/pages/legal/meta";

const COMPANY = {
  name: "New Dawn Franchising LLC",
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
};

export default function LegalPage() {
  const t = useCopy(legalCopy);
  const switchHref = useLocaleSwitchHref();
  usePageMeta(legalMeta);

  return (
    <div data-testid="page-legal" className="mx-auto w-full max-w-[728px] px-6 py-[clamp(56px,8vw,112px)]">
      {/* Translations only: the English version governs. */}
      {t.translationNotice ? (
        <p
          role="note"
          data-testid="text-legal-translation-notice"
          className="mb-8 rounded-[14px] border border-[color:var(--nd-line)] px-4 py-3 text-[14px] leading-[1.6] text-[color:var(--nd-ink-70)]"
        >
          {t.translationNotice}
          <Link href={switchHref("en")} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">
            {t.readInEnglish}
          </Link>
        </p>
      ) : null}
      <h1 data-testid="legal-title" className="text-[clamp(34px,4.6vw,52px)]">
        {t.title}
      </h1>
      <p className="mt-4 mb-10 text-[15px] leading-[1.6] text-[color:var(--nd-ink-50)]">
        {t.intro}
      </p>

      <div className="border-t border-[color:var(--nd-line)] divide-y divide-[color:var(--nd-line)] text-[15.5px] leading-[1.7] text-[color:var(--nd-ink-70)] [&>section]:py-8 [&_strong]:font-medium [&_strong]:text-[color:var(--nd-ink)]">
        <section data-testid="section-legal-franchise">
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.franchise.heading}</h2>
          {t.franchise.paragraphs.map((text, i) => (
            <p key={i} className={i > 0 ? "mt-3" : undefined}>
              {text}
            </p>
          ))}
        </section>

        <section data-testid="section-legal-immigration">
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.immigration.heading}</h2>
          {t.immigration.paragraphs.map((text, i) => (
            <p key={i} className={i > 0 ? "mt-3" : undefined}>
              {text}
            </p>
          ))}
        </section>

        <section data-testid="section-legal-marketing">
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.marketing.heading}</h2>
          {t.marketing.paragraphs.map((text, i) => (
            <p key={i} className={i > 0 ? "mt-3" : undefined}>
              {text}
            </p>
          ))}
        </section>

        <section data-testid="section-legal-contact">
          <h2 className="mb-3 text-[17px] font-sans! font-medium! leading-snug! tracking-[-0.012em]!">{t.contact.heading}</h2>
          <p>
            {t.contact.requestFdd.before}
            <Link href="/request-fdd" className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">
              {t.contact.requestFdd.link}
            </Link>
            {t.contact.requestFdd.after}
          </p>
          <address className="mt-4 space-y-0.5 not-italic">
            <p className="font-medium text-[color:var(--nd-ink)]">{COMPANY.name}</p>
            <p>{COMPANY.addressFull}</p>
            <p>
              <a href={`mailto:${COMPANY.email}`} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{COMPANY.email}</a>
            </p>
            <p>
              <a href={`tel:${COMPANY.phoneTel}`} className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{COMPANY.phone}</a>
            </p>
          </address>
          <p className="mt-6">
            {t.contact.seeAlso.before}
            <Link href="/terms" className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{t.contact.seeAlso.terms}</Link>
            {t.contact.seeAlso.between}
            <Link href="/privacy-policy" className="text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]">{t.contact.seeAlso.privacy}</Link>
            {t.contact.seeAlso.after}
          </p>
        </section>
      </div>
    </div>
  );
}
