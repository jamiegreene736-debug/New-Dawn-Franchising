import { useEffect } from "react";
import { Link } from "wouter";
import { ArrowRight, ClipboardList, Mail, MapPin, Phone, Repeat, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

// ─────────────────────────────────────────────────────────────────────────────
// Spanish (es) equivalent of the Property Management page — LATAM Spanish.
//
// ⚠️  Traducción de primera mano — requiere revisión de un hablante nativo antes
// de promocionarla en campañas/anuncios.
// ─────────────────────────────────────────────────────────────────────────────

const SITE = "https://www.newdawnfranchising.com";

const COMPANY = {
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const SEO = {
  title:
    "New Dawn Franchising | Franquicia de Administración de Propiedades para inversionistas de la visa E-2",
  description:
    "Franquicia de administración de propiedades para la visa E-2. Usted es dueño y dirige un negocio de ingresos recurrentes por alquileres de largo plazo, mientras nuestros equipos locales manejan las operaciones diarias. Inversión desde $225,000.",
  canonical: `${SITE}/es/property-management`,
};

const GLANCE = [
  {
    icon: Repeat,
    title: "Ingresos recurrentes, no ventas únicas",
    desc: "Cada propiedad bajo administración genera un honorario mensual mientras el propietario siga siendo cliente — ingresos que se acumulan en lugar de reiniciar desde cero cada mes.",
    id: "recurrentes",
  },
  {
    icon: ClipboardList,
    title: "Sistemas operativos documentados",
    desc: "Equipos locales de ejecución, procedimientos documentados y paneles de reportería para el dueño dan al negocio la estructura, el personal y el control de supervisión que respaldan un caso E-2 creíble.",
    id: "sistemas",
  },
  {
    icon: ShieldCheck,
    title: "Estabilidad del alquiler a largo plazo",
    desc: "Los contratos anuales significan honorarios mensuales predecibles, inquilinos establecidos y flujo de caja constante — en lugar de las fluctuaciones de los alquileres vacacionales o de corto plazo.",
    id: "estabilidad",
  },
];

const WHY = [
  {
    title: "Control de las cuentas bancarias",
    desc: "Usted controla las cuentas bancarias de la franquicia y aprueba los gastos importantes — el control financiero sustantivo que exige la visa E-2.",
    id: "control",
  },
  {
    title: "Decisiones clave bajo su dirección",
    desc: "Usted fija la estrategia, aprueba las decisiones importantes y supervisa el desempeño a través de su panel de dueño. Es un rol directivo real, no pasivo.",
    id: "decisiones",
  },
  {
    title: "Crea empleos en EE. UU.",
    desc: "El negocio emplea personal en Estados Unidos a medida que crece la cartera — lo que ayuda a demostrar que la empresa no es marginal.",
    id: "empleos",
  },
  {
    title: "Usted supervisa; nuestros equipos ejecutan",
    desc: "Equipos locales aprobados manejan la operación diaria mientras usted mantiene la propiedad, la supervisión y el control ejecutivo del negocio.",
    id: "supervisa",
  },
];

const FAQS = [
  {
    q: "¿Qué hace la franquicia de Administración de Propiedades?",
    a: "Administra alquileres residenciales de largo plazo en nombre de los propietarios — gestionando contratos, cobro de rentas, relación con inquilinos, coordinación de mantenimiento y reportería al propietario — bajo acuerdos de administración continuos.",
  },
  {
    q: "¿Tengo que manejar la operación diaria yo mismo?",
    a: "No. Usted es el dueño y director. Equipos locales aprobados manejan la ejecución diaria mientras usted conserva el control de la propiedad, la supervisión de las cuentas bancarias y la supervisión ejecutiva a través de su panel de dueño.",
  },
  {
    q: "¿Cómo respalda esto mi visa E-2?",
    a: "Es un negocio real y en operación que usted posee y dirige, genera ingresos recurrentes y emplea trabajadores en EE. UU. — características que respaldan un caso E-2 creíble. New Dawn Franchising no brinda asesoría legal ni migratoria y no garantiza ningún resultado de visa.",
  },
  {
    q: "¿Cuánto se invierte?",
    a: "La inversión en la franquicia de Administración de Propiedades comienza desde $225,000. La visa E-2 no tiene un mínimo legal fijo, pero la inversión debe ser sustancial en relación con el costo total del negocio.",
  },
];

function useEsPmSeo() {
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

    // canonical + hreflang alternates (pairs the EN property-management page with this ES page)
    const addLink = (rel: string, href: string, hreflang?: string) => {
      const link = document.createElement("link");
      link.setAttribute("rel", rel);
      link.setAttribute("href", href);
      if (hreflang) link.setAttribute("hreflang", hreflang);
      document.head.appendChild(link);
      created.push(link);
    };
    addLink("canonical", SEO.canonical);
    addLink("alternate", `${SITE}/property-management`, "en");
    addLink("alternate", `${SITE}/es/property-management`, "es");
    addLink("alternate", `${SITE}/property-management`, "x-default");

    return () => {
      document.title = prevTitle;
      document.documentElement.lang = prevLang;
      created.forEach((el) => el.remove());
    };
  }, []);
}

// Sans, medium-weight title used inside tiles and list rows (h3 is serif by default).
const ITEM_TITLE =
  "font-sans text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";

// Hairline that stays visible on the gray surfaces (the theme's --nd-line is tuned for white).
const LINE_ON_GRAY = "border-[color:var(--nd-ink)]/10";

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="nd-eyebrow">
      <span>{children}</span>
    </span>
  );
}

export default function EsPropertyManagementPage() {
  useEsPmSeo();

  return (
    <div data-testid="page-es-property-management" lang="es" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-es-pm-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center max-w-[860px]">
            <SectionEyebrow>
              Uno de los tres sectores de <span translate="no">New Dawn</span>
            </SectionEyebrow>
            <h1 data-testid="es-pm-hero-title" className="nd-display text-[clamp(34px,4.6vw,54px)]">
              Administración de Propiedades:{" "}
              <span className="nd-soft">
                ingresos recurrentes que usted dirige, operaciones que nosotros manejamos
              </span>
            </h1>
            <p data-testid="es-pm-hero-subtitle" className="nd-lead">
              Un negocio real y en operación de administración de propiedades en EE. UU., construido en torno a
              contratos de alquiler de largo plazo — estructurado para que usted sea dueño y dirija la empresa mientras
              los equipos locales de <span translate="no">New Dawn</span> se encargan de la ejecución diaria, tal como lo
              requiere la visa E-2.
            </p>
            <div className="nd-actions mt-4 justify-center">
              <a
                data-testid="button-es-pm-hero-call"
                href={`tel:${COMPANY.phoneTel}`}
                className="nd-btn nd-btn-ghost"
              >
                <Phone className="size-4" />
                {COMPANY.phone}
              </a>
              <Link href="/contact" data-testid="button-es-pm-hero-contact" className="nd-btn nd-btn-primary">
                Solicitar información
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <p className="nd-fine">
              ¿Prefiere leer en inglés?{" "}
              <Link
                href="/property-management"
                className="underline underline-offset-2 hover:text-[color:var(--nd-ink)]"
                translate="no"
              >
                View in English
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 1 — El negocio a simple vista ── */}
      <section data-testid="section-es-pm-glance" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>El negocio a simple vista</SectionEyebrow>
            <h2 data-testid="es-pm-glance-title" className="nd-title">
              Administración de alquileres de largo plazo,{" "}
              <span className="nd-soft">basada en ingresos recurrentes</span>
            </h2>
            <p className="nd-lead">
              La franquicia de Administración de Propiedades de <span translate="no">New Dawn</span> administra
              propiedades residenciales en alquiler en nombre de los propietarios, bajo acuerdos de administración
              continuos — gestionando contratos, cobro de rentas, relación con inquilinos, coordinación de
              mantenimiento y reportería. Es una empresa genuina y en operación, con sistemas documentados, personal y
              control de supervisión.
            </p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12">
            {GLANCE.map((g) => (
              <article key={g.id} data-testid={`card-es-pm-glance-${g.id}`} className="nd-card">
                <g.icon className="size-[18px] text-[color:var(--nd-ink)]" strokeWidth={1.5} />
                <h3 className={cn(ITEM_TITLE, "mt-6")}>{g.title}</h3>
                <p className="nd-body mt-2">{g.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 2 — Usted dirige; nuestros equipos operan ── */}
      <section data-testid="section-es-pm-direct" className="nd-section">
        <div className="nd-container">
          <div className="nd-bento nd-bento-2">
            <div className="nd-card flex flex-col items-start gap-4">
              <SectionEyebrow>Usted dirige; nuestros equipos operan</SectionEyebrow>
              <h2 data-testid="es-pm-direct-title" className="nd-title">
                Usted dirige el negocio;{" "}
                <span className="nd-soft">nuestros equipos manejan las operaciones</span>
              </h2>
              <p className="nd-lead">
                Usted es el dueño y director. Mantiene la propiedad de la empresa, el control de las cuentas bancarias y
                las decisiones clave, supervisa el desempeño y aprueba los gastos importantes. Los equipos locales
                aprobados ejecutan el trabajo diario — pero usted conserva el control ejecutivo del negocio. Es un rol
                directivo real y sustantivo, no pasivo.
              </p>
            </div>

            <div className="nd-card flex items-center">
              <div className="nd-panel w-full p-6 md:p-8">
                <ul className="nd-check-list gap-5">
                  {WHY.map((w) => (
                    <li
                      key={w.id}
                      data-testid={`card-es-pm-why-${w.id}`}
                      className="border-b border-[color:var(--nd-line)] pb-5 last:border-b-0 last:pb-0"
                    >
                      <h3 className={ITEM_TITLE}>{w.title}</h3>
                      <p className="nd-body mt-1.5">{w.desc}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 3 — Por qué encaja con la visa E-2 ── */}
      <section data-testid="section-es-pm-e2" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Un buen ajuste para la visa E-2</SectionEyebrow>
            <h2 data-testid="es-pm-e2-title" className="nd-title">
              Por qué la administración de propiedades encaja con la visa E-2
            </h2>
            <p className="nd-lead">
              El sector se alinea con lo que la visa E-2 realmente requiere: un negocio real, en operación, dirigido por
              su dueño, que sea sustancial y no marginal. Los ingresos recurrentes por contratos y los empleos en EE.
              UU. respaldan el caso, y producen un registro auditable de actividad continua para las renovaciones.
            </p>
          </div>

          <div data-testid="es-pm-e2-note" className="nd-card-white mx-auto mt-12 flex max-w-3xl items-start gap-4">
            <ShieldCheck className="mt-0.5 size-[18px] shrink-0 text-[color:var(--nd-ink)]" strokeWidth={1.5} />
            <p className="nd-body">
              Adquirir una franquicia no garantiza la aprobación de la visa E-2. La elegibilidad y la aprobación las
              determinan únicamente los oficiales consulares de EE. UU. y USCIS, con base en cada petición individual.
              El sector está estructurado para respaldar — nunca para garantizar — un caso E-2 sólido.
            </p>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 4 — Inversión ── */}
      <section data-testid="section-es-pm-investment" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Inversión</SectionEyebrow>
            <h2 data-testid="es-pm-investment-title" className="nd-title">
              Una inversión sustancial y en riesgo{" "}
              <span className="nd-soft">— estructurada para la E-2</span>
            </h2>
          </div>

          <dl className="nd-card-white mx-auto mt-12 max-w-4xl py-2 md:py-3">
            <div
              data-testid="card-es-pm-investment-amount"
              className="grid gap-2 border-b border-[color:var(--nd-line)] py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-baseline md:gap-10"
            >
              <dt className="text-[15px] font-medium text-[color:var(--nd-ink)]">Inversión en la franquicia desde</dt>
              <dd className="nd-stat-value">$225,000</dd>
            </div>
            <div
              data-testid="card-es-pm-investment-includes"
              className="grid gap-2 py-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10"
            >
              <dt className="text-[15px] font-medium text-[color:var(--nd-ink)]">Qué cubre</dt>
              <dd className="nd-body">
                Su licencia de franquicia, la capacitación, el acceso a la plataforma tecnológica y la configuración
                operativa. Hay opciones de financiamiento disponibles a través de socios de crédito afiliados. Los
                detalles completos se entregan en el Documento de Divulgación de la Franquicia (FDD).
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* ── SECCIÓN 5 — FAQ ── */}
      <section data-testid="section-es-pm-faq" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <SectionEyebrow>Preguntas frecuentes</SectionEyebrow>
            <h2 data-testid="es-pm-faq-title" className="nd-title">
              Administración de Propiedades,{" "}
              <span className="nd-soft">respondida</span>
            </h2>
          </div>

          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className={cn("w-full border-t", LINE_ON_GRAY)}>
              {FAQS.map((f, i) => (
                <AccordionItem
                  key={i}
                  value={`faq-${i}`}
                  data-testid={`es-pm-faq-item-${i}`}
                  className={LINE_ON_GRAY}
                >
                  <AccordionTrigger className="group gap-6 py-[22px] text-left font-sans text-[17px] font-medium tracking-[-0.012em] text-[color:var(--nd-ink)] hover:no-underline [&>svg]:hidden">
                    <span>{f.q}</span>
                    <span
                      aria-hidden="true"
                      className="shrink-0 text-[22px] font-light leading-none text-[color:var(--nd-ink-50)] transition-transform duration-200 group-data-[state=open]:rotate-45"
                    >
                      +
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="max-w-[68ch] pb-6 text-[15px] leading-[1.65] text-[color:var(--nd-ink-70)]">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* ── SECCIÓN 6 — CTA ── */}
      <section data-testid="section-es-pm-cta" className="nd-section pb-12 md:pb-16">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:pt-16">
            <h2 data-testid="es-pm-cta-title" className="nd-title max-w-3xl">
              Dirija un negocio de administración de propiedades de ingresos recurrentes en EE. UU.
            </h2>
            <p className="nd-lead">
              Solicite información y agende una llamada para ver si el sector de Administración de Propiedades encaja con
              sus objetivos de la visa E-2. Atendemos a inversionistas de todo el mundo y hablamos español.
            </p>
            <div className="nd-actions mt-4 justify-center gap-x-2.5">
              <Link href="/contact" data-testid="button-es-pm-cta-contact" className="nd-btn nd-btn-primary">
                Solicitar información
                <ArrowRight className="size-4" />
              </Link>
              <a data-testid="button-es-pm-cta-email" href={`mailto:${COMPANY.email}`} className="nd-btn nd-btn-outline">
                <Mail className="size-4" />
                Escríbanos
              </a>
            </div>

            <div
              className={cn(
                "mt-8 flex w-full flex-col items-center justify-center gap-x-8 gap-y-2 border-t pt-6 text-[13.5px] text-[color:var(--nd-ink-70)] sm:flex-row",
                LINE_ON_GRAY,
              )}
            >
              <a
                data-testid="link-es-pm-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-es-pm-phone"
                href={`tel:${COMPANY.phoneTel}`}
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <Phone className="size-4 shrink-0" />
                {COMPANY.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ── Aviso legal de letra pequeña ── */}
      <section data-testid="section-es-pm-disclaimer" className="pb-16 md:pb-24">
        <div className="nd-container">
          <hr className="nd-divider" />
          <div className="mt-6 text-[11px] font-medium uppercase tracking-[0.09em] text-[color:var(--nd-ink-50)]">
            Aviso importante
          </div>
          <p className="nd-fine mt-2 max-w-4xl">
            Esta página es solo de carácter informativo y educativo; no es una oferta para vender ni la solicitud de
            una oferta para comprar una franquicia, ni constituye asesoría legal o migratoria. Las franquicias se
            ofrecen únicamente mediante un Documento de Divulgación de la Franquicia (FDD) conforme a la Regla de
            Franquicias de la FTC y la ley estatal aplicable, y solo en estados donde{" "}
            <span translate="no">New Dawn Franchising</span> esté registrada, exenta o autorizada.{" "}
            <span translate="no">New Dawn Franchising</span> no brinda asesoría legal ni migratoria y no garantiza la
            aprobación de ninguna visa E-2 ni resultado financiero alguno. La elegibilidad y aprobación de la visa E-2
            las determinan únicamente los oficiales consulares del Departamento de Estado de EE. UU. y USCIS. Los
            inversionistas deben consultar a sus propios asesores legales, migratorios y financieros independientes.
          </p>
        </div>
      </section>
    </div>
  );
}
