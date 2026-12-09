import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, Building2, Cpu, ShieldCheck, MapPin, Phone, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

// ─────────────────────────────────────────────────────────────────────────────
// Spanish (es) investor landing page — pilot locale.
//
// ⚠️  FIRST-PASS TRANSLATION — NEEDS NATIVE-SPEAKER REVIEW BEFORE PROMOTION.
// The copy below is a solid working draft of the English value proposition, but
// it should be reviewed by a native Spanish speaker (ideally one familiar with
// the E-2 investor audience) before this page is featured in outreach/ads.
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
  title: "New Dawn Franchising | Franquicias para inversionistas de la visa E-2",
  description:
    "Franquiciante multisectorial para inversionistas de la visa E-2. Elija entre tres franquicias de ingresos recurrentes —Administración de Propiedades, Telecomunicaciones (VoIP) o Seguros—. Usted dirige el negocio; nuestros equipos manejan las operaciones diarias. FDD disponible a solicitud.",
  canonical: `${SITE}/es`,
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
    title: "Administración de Propiedades",
    desc: "Ingresos recurrentes por honorarios de administración de alquileres. Nuestro equipo gestiona inquilinos, mantenimiento y cobros mientras usted supervisa el negocio.",
  },
  {
    icon: <Cpu className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Telecomunicaciones (VoIP)",
    desc: "Servicios de telefonía empresarial en la nube con facturación mensual recurrente. Una categoría en crecimiento con clientes comerciales de largo plazo.",
  },
  {
    icon: <ShieldCheck className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />,
    title: "Seguros",
    desc: "Una agencia de seguros con comisiones recurrentes por renovación. Construya una cartera de pólizas que genera ingresos año tras año.",
  },
];

const BENEFITS = [
  {
    title: "Modelo de ingresos recurrentes",
    desc: "Las tres franquicias se basan en ingresos mensuales o por renovación, no en ventas únicas.",
  },
  {
    title: "Nuestros equipos operan el negocio",
    desc: "Usted dirige la franquicia y controla sus finanzas; nuestros equipos se encargan de las operaciones diarias.",
  },
  {
    title: "Territorios protegidos",
    desc: "Opere en un territorio definido con el respaldo de nuestra tecnología y experiencia.",
  },
  {
    title: "FDD disponible a solicitud",
    desc: "El Documento de Divulgación de la Franquicia (FDD) está disponible cuando usted esté listo para revisarlo.",
  },
];

function useEsSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    const prevLang = document.documentElement.lang;
    document.title = SEO.title;
    document.documentElement.lang = "es";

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

    // canonical + hreflang alternates (pairs the EN home with this ES page)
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

export default function EsPage() {
  useEsSeo();

  return (
    <div data-testid="page-es" lang="es" className={TYPE.page}>
      {/* Hero */}
      <section data-testid="section-es-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className={TYPE.eyebrow}>
              Franquicias para inversionistas de la visa E-2
            </span>
            <h1 className={TYPE.display}>
              Sea dueño de una franquicia en EE. UU. con la visa E-2
            </h1>
            <p className={TYPE.lead}>
              <span translate="no">New Dawn Franchising</span> es un franquiciante multisectorial para
              inversionistas de la visa E-2. Elija entre tres franquicias de ingresos recurrentes
              —Administración de Propiedades, Telecomunicaciones (VoIP) o Seguros—. Usted dirige el
              negocio y controla sus finanzas; nuestros equipos manejan las operaciones diarias.
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-es-calendly"
                href={CALENDLY}
                target="_blank"
                rel="noopener noreferrer"
                className="nd-btn nd-btn-ghost"
              >
                Agendar una llamada
                <ArrowRight className="size-4" />
              </a>
              <Link href="/contact" data-testid="button-es-contact" className="nd-btn nd-btn-primary">
                Solicitar información
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className={TYPE.fine}>
              ¿Prefiere leer en inglés?{" "}
              <Link href="/" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]" translate="no">
                Ver el sitio en English
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Verticals */}
      <section data-testid="section-es-verticals" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              Tres franquicias.{" "}
              <span className="nd-soft">Un modelo de ingresos recurrentes.</span>
            </h2>
            <p className={TYPE.lead}>
              Elija el sector que mejor se adapte a sus objetivos como inversionista.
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
                    Solicitar información
                    <ArrowRight className="size-4 shrink-0" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section data-testid="section-es-benefits" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <h2 className={TYPE.title}>
              ¿Por qué <span translate="no">New Dawn Franchising</span>?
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
      <section data-testid="section-es-cta" className="nd-section pt-0">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 className={TYPE.title}>
              Hablemos sobre su camino con la visa E-2
            </h2>
            <p className={TYPE.lead}>
              Cuéntenos sobre sus objetivos y le explicaremos cómo funciona el modelo de franquicia.
              Atendemos a inversionistas de todo el mundo y hablamos español.
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-es-cta-contact" className="nd-btn nd-btn-primary">
                Solicitar información
                <ArrowRight className="size-4" />
              </Link>
              <a href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-outline">
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                Escríbanos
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
            Esta información es solo de carácter general y educativo; no es una oferta para vender
            una franquicia ni constituye asesoría legal, migratoria, fiscal o financiera. Una
            franquicia se ofrece y se vende únicamente mediante un Documento de Divulgación de la
            Franquicia (FDD). La elegibilidad y aprobación de la visa E-2 las determina únicamente
            el gobierno de EE. UU. y nunca están garantizadas. Consulte el aviso legal completo en
            nuestros{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]">
              Términos y Condiciones
            </Link>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
