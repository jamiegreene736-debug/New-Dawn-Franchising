import { DiscoveryCallLink } from "@/components/franchise/discovery-call-link";
import { ArrowRight, Building2, Users, Waves } from "lucide-react";
import { Link } from "wouter";
import { useLocale, usePageMeta } from "@/i18n";
import { models } from "@/i18n/models";
import poolMeta from "@/i18n/pages/pool-service/meta";
import eb5Meta from "@/i18n/pages/eb-5/meta";

const options = [
  { key: "property", href: "/property-management", Icon: Building2 },
  { key: "pool", href: "/pool-service", Icon: Waves },
  { key: "eb5", href: "/eb-5", Icon: Users },
] as const;

export function ModelComparison({ standalone = false }: { standalone?: boolean }) {
  const t = models[useLocale()];
  const Heading = standalone ? "h1" : "h2";
  return (
    <section className="nd-section" id="models" aria-labelledby="models-heading">
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{t.compare}</div>
          <Heading className="nd-title" id="models-heading">{t.question}</Heading>
        </div>
        <div className="mt-10 grid gap-5 lg:grid-cols-3">
          {options.map(({ key, href, Icon }) => (
            <Link key={key} href={href} className="nd-card group flex min-w-0 flex-col gap-4 p-6 transition-shadow hover:shadow-lg">
              <div className="flex items-center justify-between gap-3">
                <Icon size={26} aria-hidden="true" />
                <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
              </div>
              <div className="nd-eyebrow">{t[key].role}</div>
              <h3 className="text-2xl font-medium tracking-tight">{t[key].name}</h3>
              <p className="leading-relaxed">{t[key].summary}</p>
            </Link>
          ))}
        </div>
        {standalone && <Actions />}
      </div>
    </section>
  );
}

function Actions() {
  const t = models[useLocale()];
  return (
    <div className="nd-actions mt-8 flex-wrap justify-center">
      <DiscoveryCallLink placement="models" />
      <Link className="nd-btn nd-btn-outline" href="/request-fdd">{t.fdd}</Link>
    </div>
  );
}

function ModelPage({ model }: { model: "pool" | "eb5" }) {
  const t = models[useLocale()];
  const item = t[model];
  usePageMeta(model === "pool" ? poolMeta : eb5Meta);
  return (
    <section className="nd-section" data-testid={`page-${model}`}>
      <div className="nd-container">
        <div className="nd-center">
          <div className="nd-eyebrow">{item.role}</div>
          <h1 className="nd-display">{item.name}</h1>
          <p className="nd-lead">{item.summary}</p>
        </div>
        <div className="nd-card mx-auto mt-10 max-w-3xl p-6 leading-relaxed md:p-10">
          <h2 className="mb-4 text-3xl font-medium tracking-tight">
            {model === "pool" ? "$130,000 + $25,000" : "El Paso, TX"}
          </h2>
          <p>{item.detail}</p>
        </div>
        <Actions />
        <div className="mt-8 text-center">
          <Link href="/other-businesses" className="underline underline-offset-4">{t.compare}</Link>
        </div>
      </div>
    </section>
  );
}

export function PoolServicePage() {
  return <ModelPage model="pool" />;
}

export function Eb5Page() {
  return <ModelPage model="eb5" />;
}
