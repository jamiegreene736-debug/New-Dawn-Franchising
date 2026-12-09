import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// French (fr) investor landing page.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// Solid working draft of the English value proposition; have a native French
// speaker (ideally familiar with the E-2 investor audience) review before this
// page is featured in outreach/ads.
// ─────────────────────────────────────────────────────────────────────────────

const SITE = "https://www.newdawnfranchising.com";
const CALENDLY = "https://calendly.com/dylan-newdawnfranchising";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const SEO = {
  title: "New Dawn Franchising | Franchises pour les investisseurs du visa E-2",
  description:
    "Franchiseur multisectoriel pour les investisseurs du visa E-2. Choisissez parmi trois franchises à revenus récurrents — Gestion immobilière, Télécommunications (VoIP) ou Assurance. Vous dirigez l'entreprise ; nos équipes gèrent les opérations quotidiennes. FDD disponible sur demande.",
  canonical: `${SITE}/fr`,
};

// Type classes for this locale. The six locale pages (es, fr, zh, ja, ko, tr)
// share one JSX template — only the strings and this block differ, so keep the
// markup below in lockstep across all six. Latin-script pages use the theme
// helpers as they are; zh/ja/ko tune size, weight, tracking and leading here.
const TYPE = {
  page: "min-h-screen",
  eyebrow: "nd-eyebrow",
  display: "nd-display",
  title: "nd-title",
  itemTitle: "font-sans text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]",
  lead: "nd-lead",
  body: "nd-body",
  fine: "nd-fine",
};

const VERTICALS = [
  {
    icon: <Building2 className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Gestion immobilière",
    desc: "Revenus récurrents issus des honoraires de gestion locative. Notre équipe gère les locataires, l'entretien et les encaissements pendant que vous supervisez l'entreprise.",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Télécommunications (VoIP)",
    desc: "Services de téléphonie d'entreprise dans le cloud avec facturation mensuelle récurrente. Une catégorie en croissance, avec des clients commerciaux de long terme.",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Assurance",
    desc: "Une agence d'assurance avec des commissions de renouvellement récurrentes. Constituez un portefeuille de polices qui génère des revenus année après année.",
  },
];

const BENEFITS = [
  {
    title: "Modèle de revenus récurrents",
    desc: "Les trois franchises reposent sur des revenus mensuels ou de renouvellement, et non sur des ventes ponctuelles.",
  },
  {
    title: "Nos équipes gèrent l'entreprise",
    desc: "Vous dirigez la franchise et contrôlez vos finances ; nos équipes s'occupent des opérations quotidiennes.",
  },
  {
    title: "Territoires protégés",
    desc: "Exploitez un territoire défini, soutenu par notre technologie et notre expérience.",
  },
  {
    title: "FDD disponible sur demande",
    desc: "Le Document d'information sur la franchise (FDD) est disponible lorsque vous êtes prêt à l'examiner.",
  },
];

function useFrSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "fr";

    const created: HTMLElement[] = [];

    const setMeta = (selector: string, attr: string, key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
        created.push(el);
      }
      el.setAttribute("content", content);
    };
    setMeta('meta[name="description"]', "name", "description", SEO.description);

    const addLink = (rel: string, href: string, hreflang?: string) => {
      const link = document.createElement("link");
      link.setAttribute("rel", rel);
      link.setAttribute("href", href);
      if (hreflang) link.setAttribute("hreflang", hreflang);
      document.head.appendChild(link);
      created.push(link);
    };
    addLink("canonical", SEO.canonical);
    addLink("alternate", `${SITE}/`, "en");
    addLink("alternate", `${SITE}/es`, "es");
    addLink("alternate", `${SITE}/fr`, "fr");
    addLink("alternate", `${SITE}/zh`, "zh");
    addLink("alternate", `${SITE}/ja`, "ja");
    addLink("alternate", `${SITE}/ko`, "ko");
    addLink("alternate", `${SITE}/tr`, "tr");
    addLink("alternate", `${SITE}/`, "x-default");

    return () => {
      document.title = prevTitle;
      document.documentElement.lang = prevLang;
      created.forEach((el) => el.remove());
    };
  }, []);
}

export default function FrPage() {
  useFrSeo();

  return (
    <div data-testid="page-fr" lang="fr" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-fr-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              Franchises pour les investisseurs du visa E-2
            </span>
            <h1 className={TYPE.display}>
              Devenez propriétaire d'une franchise aux États-Unis avec le visa E-2
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span> est un franchiseur multisectoriel pour
              les investisseurs du visa E-2. Choisissez parmi trois franchises à revenus récurrents
              — Gestion immobilière, Télécommunications (VoIP) ou Assurance. Vous dirigez l'entreprise
              et contrôlez vos finances ; nos équipes gèrent les opérations quotidiennes.
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-fr-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                Planifier un appel
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-fr-contact" className="nd-btn nd-btn-primary">
                Demander des informations
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              Vous préférez lire en anglais ?{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                Voir le site en English
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-fr-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              Trois franchises.{" "}
              <span className="nd-soft">Un modèle de revenus récurrents.</span>
            </h2>
            <p className={TYPE.lead}>
              Choisissez le secteur qui correspond le mieux à vos objectifs d'investisseur.
            </p>
          </div>
          <div className="nd-bento nd-bento-3 mt-12">
            {VERTICALS.map((v) => (
              <article key={v.title} className="nd-card flex flex-col">
                {v.icon}
                <h3 className={cn(TYPE.itemTitle, "mt-6")}>{v.title}</h3>
                <p className={cn(TYPE.body, "mt-2")}>{v.desc}</p>
                <div className="mt-auto pt-6">
                  <Link href="/contact" className="nd-btn nd-btn-ghost justify-start whitespace-normal text-left leading-snug">
                    Demander des informations
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-fr-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              Pourquoi <span translate="no">New Dawn Franchising</span> ?
            </h2>
          </div>
          <ul className="nd-check-list mx-auto mt-12 max-w-4xl gap-x-14 gap-y-6 md:grid-cols-2">
            {BENEFITS.map((b) => (
              <li key={b.title} className="border-b border-[color:var(--nd-line)] pb-6">
                <h3 className={TYPE.itemTitle}>{b.title}</h3>
                <p className={cn(TYPE.body, "mt-1.5")}>{b.desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section data-testid="section-fr-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              Parlons de votre parcours avec le visa E-2
            </h2>
            <p className={TYPE.lead}>
              Parlez-nous de vos objectifs et nous vous expliquerons le fonctionnement du modèle de
              franchise. Nous accompagnons des investisseurs du monde entier et nous parlons français.
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-fr-cta-contact" className="nd-btn nd-btn-primary">
                Demander des informations
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                Écrivez-nous
              </a>
            </div>
            <a
              href={COMPANY.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="nd-fine mt-2 inline-flex items-center gap-1.5 hover:text-[color:var(--nd-ink)]"
            >
              <MapPin className="size-3.5 shrink-0" />
              {COMPANY.addressFull}
            </a>
          </div>

          <hr className="nd-divider mt-12" />
          <p className={cn(TYPE.fine, "mt-6 max-w-3xl")}>
            Ces informations sont fournies à titre général et éducatif uniquement ; elles ne
            constituent pas une offre de vente d'une franchise ni un conseil juridique,
            d'immigration, fiscal ou financier. Une franchise est proposée et vendue uniquement au
            moyen d'un Document d'information sur la franchise (FDD). L'admissibilité et l'approbation
            du visa E-2 relèvent uniquement du gouvernement des États-Unis et ne sont jamais
            garanties. Consultez l'avis juridique complet dans nos{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              Conditions générales
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
