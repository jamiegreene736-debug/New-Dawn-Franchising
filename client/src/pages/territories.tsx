import { useEffect } from "react";
import { MapPin, Phone } from "lucide-react";
import { Link } from "wouter";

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
    "Where You Operate | Territories & Nationwide Verticals | New Dawn Franchising",
  description:
    "Each New Dawn vertical has its own footprint: Property Management runs in defined local territories (El Paso, TX), while Telecom and Insurance are recurring-revenue businesses that serve clients across the United States. Investment from $225,000.",
  canonical: "https://www.newdawnfranchising.com/territories",
  image: "https://www.newdawnfranchising.com/opengraph.jpg",
};

// ─── The three verticals and how their geography works ────────────────────────
const VERTICALS = [
  {
    id: "property-management",
    eyebrow: "Local territory model",
    title: "Property Management",
    scope: "El Paso, Texas — defined territories",
    desc: "Property management is an on-the-ground service business — you manage physical homes, coordinate local vendors, and serve property owners in a specific market. It runs in defined geographic territories, and our operations are established in El Paso, Texas with 300+ active management contracts in the network.",
    points: [
      "Tied to a metro: leasing, inspections, and maintenance happen on location.",
      "Defined territories create focus, accountability, and consistent operations.",
      "Established El Paso operation with 300+ contracts already under management.",
    ],
    href: "/property-management",
  },
  {
    id: "telecom",
    eyebrow: "Nationwide model",
    title: "Telecom (VoIP)",
    scope: "Serves customers across the United States",
    desc: "Telecom is a recurring-subscription business delivered over the internet and phone networks — it is not tied to a storefront or a single metro. Customers can be located anywhere in the U.S., so the market is national rather than a fixed territory. You direct the business; centralized systems and teams handle provisioning, billing, and support.",
    points: [
      "No geographic territory — subscribers can be anywhere in the country.",
      "Service is delivered remotely, so growth isn't capped by one city's size.",
      "Recurring monthly subscriptions build a nationwide book of revenue.",
    ],
    href: "/telecom",
  },
  {
    id: "insurance",
    eyebrow: "Nationwide model",
    title: "Insurance",
    scope: "A book of business across the country",
    desc: "Insurance is a renewal-driven business built on a book of clients and recurring premiums. Like telecom, it isn't confined to a single metro — you build a nationwide book of business, subject to applicable state licensing. Licensed staff handle regulated activity under proper supervision while you direct the operation.",
    points: [
      "Not boxed into one market — clients are served across the country.",
      "Renewals recur year after year regardless of where clients live.",
      "Operates under applicable state licensing, handled within the model.",
    ],
    href: "/insurance",
  },
];

// Shared type styles for this page (the theme owns colors, fonts and tiles).
const TILE_TITLE = "text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]";
const INLINE_LINK = "underline underline-offset-2 transition-colors hover:text-[color:var(--nd-ink)]";

function Arrow() {
  return <span aria-hidden="true">→</span>;
}

// Set/replace a <meta> tag by name or property; returns a cleanup that restores
// the previous value (or removes the tag if we created it).
function setMetaTag(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  const created = !el;
  const previous = el?.getAttribute("content") ?? null;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
  return () => {
    if (created) el?.remove();
    else if (previous !== null) el?.setAttribute("content", previous);
  };
}

function useTerritoriesSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = SEO.title;

    const cleanups: Array<() => void> = [];
    cleanups.push(setMetaTag('meta[name="description"]', "name", "description", SEO.description));
    cleanups.push(setMetaTag('meta[property="og:title"]', "property", "og:title", SEO.title));
    cleanups.push(setMetaTag('meta[property="og:description"]', "property", "og:description", SEO.description));
    cleanups.push(setMetaTag('meta[name="twitter:title"]', "name", "twitter:title", SEO.title));
    cleanups.push(setMetaTag('meta[name="twitter:description"]', "name", "twitter:description", SEO.description));

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const createdCanonical = !canonical;
    const prevCanonical = canonical?.getAttribute("href") ?? null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", SEO.canonical);

    return () => {
      document.title = prevTitle;
      cleanups.forEach((fn) => fn());
      if (createdCanonical) canonical?.remove();
      else if (prevCanonical !== null) canonical?.setAttribute("href", prevCanonical);
    };
  }, []);
}

export default function TerritoriesPage() {
  useTerritoriesSeo();

  return (
    <div data-testid="page-territories" className="min-h-screen">
      {/* ── HERO ── */}
      <section data-testid="section-territories-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Territories</div>
            <h1 data-testid="territories-title" className="nd-display">
              Where you operate. <span className="nd-soft">Each vertical has its own footprint.</span>
            </h1>
            <p data-testid="territories-subtitle" className="nd-lead">
              Property Management is a local, on-the-ground business that runs in defined territories, currently El
              Paso, Texas. Telecom and Insurance are recurring-revenue businesses that aren&rsquo;t tied to one city.
              They serve clients across the entire United States.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <Link href="/contact" data-testid="button-territories-hero-call" className="nd-btn nd-btn-ghost">
                Schedule an intro call <Arrow />
              </Link>
              <Link href="/request-fdd" data-testid="button-territories-hero-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Two geographic models, at a glance ── */}
      <section data-testid="section-territories-models" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">Two models</div>
            <h2 data-testid="territories-models-title" className="nd-title">
              One is local. <span className="nd-soft">Two are nationwide.</span>
            </h2>
            <p className="nd-lead">
              The market for property management is a place: physical homes in a defined metro. The market for telecom
              and insurance is the whole country: recurring subscriptions and policies that don&rsquo;t depend on where
              an office sits.
            </p>
          </div>

          <div className="nd-card mt-12">
            <div className="nd-stats">
              {VERTICALS.map((v) => (
                <div key={v.id}>
                  <div className="nd-stat-value">{v.id === "property-management" ? "Local" : "Nationwide"}</div>
                  <div className="nd-stat-label">
                    <span className="font-medium text-[color:var(--nd-ink)]">{v.title}</span>
                    <br />
                    {v.scope}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="nd-bento nd-bento-2 mt-[6px]">
            <div data-testid="card-model-local" className="nd-card">
              <h3 className={TILE_TITLE}>Local territory — Property Management</h3>
              <p className="nd-body mt-2">
                Run in a defined geographic area where the homes physically are. Operations are established in El
                Paso, Texas with 300+ active management contracts.
              </p>
            </div>
            <div data-testid="card-model-national" className="nd-card">
              <h3 className={TILE_TITLE}>Nationwide — Telecom &amp; Insurance</h3>
              <p className="nd-body mt-2">
                Recurring-revenue businesses delivered remotely. Customers and policyholders can be anywhere in the
                U.S., so the market is the whole country — not a single metro.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Per-vertical detail ── */}
      <section data-testid="section-territories-verticals" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">By vertical</div>
            <h2 data-testid="territories-verticals-title" className="nd-title">
              Where each business operates. <span className="nd-soft">Vertical by vertical.</span>
            </h2>
          </div>

          <div className="nd-bento mt-12 lg:grid-cols-3">
            {VERTICALS.map((v) => (
              <div key={v.id} data-testid={`card-territory-${v.id}`} className="nd-card flex flex-col">
                <span className="nd-chip bg-white">{v.eyebrow}</span>
                <h3 className="nd-subtitle mt-5">{v.title}</h3>
                <p className="mt-1 text-[14px] leading-[1.45] text-[color:var(--nd-ink-50)]">{v.scope}</p>
                <p className="nd-body mt-4">{v.desc}</p>
                <ul className="nd-check-list mt-5 text-[14px]">
                  {v.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
                <div className="mt-auto pt-6">
                  <Link href={v.href} data-testid={`button-territory-${v.id}`} className="nd-btn nd-btn-ghost">
                    Explore {v.title} <Arrow />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Owner direction and the E-2 ── */}
      <section data-testid="section-territories-e2" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-card-white grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12">
            <div>
              <div className="nd-eyebrow">E-2 owners</div>
              <h2 className="nd-title mt-4">
                Wherever it operates, <span className="nd-soft">you direct it.</span>
              </h2>
            </div>
            <p className="nd-body md:pt-1">
              New Dawn is headquartered in El Paso, Texas, and the Property Management operation runs there.
              Qualified E-2 owners can oversee the business remotely while maintaining ownership, financial control,
              and executive oversight. Telecom and Insurance add nationwide reach. Your attorney reviews your location
              plans and E-2 responsibilities with you. Learn how this fits the visa on our{" "}
              <Link href="/e-2-visa-process" className={INLINE_LINK}>
                E-2 visa process
              </Link>{" "}
              page.
            </p>
          </div>
        </div>
      </section>

      {/* ── CTA / contact ── */}
      <section data-testid="section-territories-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card flex flex-col items-center gap-4 text-center md:py-16">
            <h2 data-testid="territories-cta-title" className="nd-title">
              Local or nationwide. <span className="nd-soft">We&rsquo;ll walk you through which fits.</span>
            </h2>
            <p className="nd-lead">
              Tell us your goals and timeline and we&rsquo;ll walk you through whether a local Property Management
              territory or a nationwide Telecom or Insurance business is the better fit — then send the FDD.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a
                data-testid="button-territories-cta-call"
                href={`tel:${COMPANY.phoneTel}`}
                className="nd-btn nd-btn-outline"
              >
                <Phone className="size-4" aria-hidden="true" />
                Call {COMPANY.phone}
              </a>
              <Link href="/request-fdd" data-testid="button-territories-cta-fdd" className="nd-btn nd-btn-primary">
                Request the FDD <Arrow />
              </Link>
            </div>

            <div className="mt-6 flex w-full flex-col items-center gap-x-6 gap-y-2 border-t border-[color:var(--nd-line)] pt-6 text-[14px] text-[color:var(--nd-ink-70)] md:flex-row md:justify-center">
              <a
                data-testid="link-territories-address"
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[color:var(--nd-ink)]"
              >
                <MapPin className="size-4 shrink-0" aria-hidden="true" />
                {COMPANY.addressFull}
              </a>
              <a
                data-testid="link-territories-email"
                href={`mailto:${COMPANY.email}`}
                className="break-all transition-colors hover:text-[color:var(--nd-ink)]"
              >
                {COMPANY.email}
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
