import {
  ArrowRight,
  Banknote,
  BookOpen,
  Building,
  Building2,
  Cpu,
  Flag,
  Gavel,
  Handshake,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { aboutCopy } from "@/i18n/pages/about";
import aboutMeta from "@/i18n/pages/about/meta";

const COMPANY = {
  name: "New Dawn Franchising LLC",
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

// Role titles are copy (leadership.roles); names stay untranslated.
const LEADERS = [
  { name: "Chris Von Pohlot", role: "managingDirector", id: "cvp" },
  { name: "Tom Meister", role: "advisorFoundingMember", id: "tm" },
  { name: "Kamal Obbad", role: "advisorFoundingMember", id: "ko" },
  { name: "Zachary Bohlender", role: "advisorFoundingMember", id: "zb" },
  { name: "Dylan Delaney", role: "advisorFoundingMember", id: "dd" },
  { name: "Kevin Hatch", role: "advisorFoundingMember", id: "kh" },
] as const;

const ICON = "size-[18px]";

function Tile({
  icon,
  title,
  desc,
  testId,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
  testId: string;
}) {
  return (
    <div data-testid={testId} className="nd-card flex flex-col gap-3">
      <span aria-hidden="true" className="text-[color:var(--nd-ink)]">
        {icon}
      </span>
      <h3 className="text-[17px] font-medium leading-snug tracking-[-0.012em] text-[color:var(--nd-ink)]">{title}</h3>
      <p className="nd-body">{desc}</p>
    </div>
  );
}

export default function AboutPage() {
  const t = useCopy(aboutCopy);
  usePageMeta(aboutMeta);
  return (
    <div data-testid="page-about" className="min-h-screen">
      <section data-testid="section-about-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.hero.eyebrow}</span>
            <h1 data-testid="about-title" className="nd-display">
              {t.hero.title}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p data-testid="about-subtitle" className="nd-lead">
              {t.hero.subtitle}
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/team" data-testid="button-about-hero-team" className="nd-btn nd-btn-ghost">
                {t.hero.meetTeam}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" data-testid="button-about-hero-contact" className="nd-btn nd-btn-primary">
                {t.hero.requestInfo}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <h2 className="sr-only">{t.values.heading}</h2>
          <div className="nd-bento nd-bento-3 mt-14 md:mt-20">
            <Tile
              testId="card-about-1"
              icon={<Flag className={ICON} strokeWidth={1.5} />}
              title={t.values.items[0].title}
              desc={t.values.items[0].desc}
            />
            <Tile
              testId="card-about-2"
              icon={<ShieldCheck className={ICON} strokeWidth={1.5} />}
              title={t.values.items[1].title}
              desc={t.values.items[1].desc}
            />
            <Tile
              testId="card-about-3"
              icon={<Building2 className={ICON} strokeWidth={1.5} />}
              title={t.values.items[2].title}
              desc={t.values.items[2].desc}
            />
          </div>
        </div>
      </section>

      <section data-testid="section-about-group" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.group.eyebrow}</span>
            <h2 data-testid="about-group-title" className="nd-title">
              {t.group.titleBefore}
              <span translate="no">New Dawn Franchising Group of Companies&trade;</span>
              {t.group.titleAfter}{" "}
              <span className="nd-soft">{t.group.titleSoft}</span>
            </h2>
            <p className="nd-lead">
              {t.group.leadBefore}
              <span translate="no">New Dawn Franchising</span>
              {t.group.leadMiddle}
              <span translate="no">New Dawn Franchising Group of Companies&trade;</span>
              {t.group.leadAfter}
            </p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12 md:mt-16">
            <Tile
              testId="card-about-group-re"
              icon={<Building className={ICON} strokeWidth={1.5} />}
              title={t.group.items[0].title}
              desc={t.group.items[0].desc}
            />
            <Tile
              testId="card-about-group-fin"
              icon={<Banknote className={ICON} strokeWidth={1.5} />}
              title={t.group.items[1].title}
              desc={t.group.items[1].desc}
            />
            <Tile
              testId="card-about-group-law"
              icon={<Gavel className={ICON} strokeWidth={1.5} />}
              title={t.group.items[2].title}
              desc={t.group.items[2].desc}
            />
            <Tile
              testId="card-about-group-ai"
              icon={<Cpu className={ICON} strokeWidth={1.5} />}
              title={t.group.items[3].title}
              desc={t.group.items[3].desc}
            />
          </div>

          <div className="nd-actions mt-10 justify-center">
            <Link href="/team" data-testid="button-about-team" className="nd-btn nd-btn-primary">
              {t.group.meetTeam}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section data-testid="section-about-leadership" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.leadership.eyebrow}</span>
            <h2 data-testid="about-leadership-title" className="nd-title">
              {t.leadership.title}{" "}
              <span className="nd-soft">{t.leadership.titleSoft}</span>
            </h2>
            <p className="nd-lead">
              {t.leadership.lead}
            </p>
          </div>

          <ul className="mx-auto mt-12 grid max-w-[880px] list-none border-t border-[color:var(--nd-line)] p-0 sm:grid-cols-2 sm:gap-x-10 md:mt-16">
            {LEADERS.map((p) => (
              <li key={p.id} className="border-b border-[color:var(--nd-line)]">
                <Link
                  href="/team"
                  data-testid={`card-about-leader-${p.id}`}
                  className="group flex items-center justify-between gap-4 py-4"
                >
                  <span className="min-w-0">
                    <span
                      className="block text-[16px] font-medium tracking-[-0.012em] text-[color:var(--nd-ink)]"
                      translate="no"
                    >
                      {p.name}
                    </span>
                    <span className="mt-0.5 block text-[14px] text-[color:var(--nd-ink-70)]">{t.leadership.roles[p.role]}</span>
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-[color:var(--nd-ink-50)] transition-transform group-hover:translate-x-0.5 group-hover:text-[color:var(--nd-ink)]"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>

          <div data-testid="about-hq" className="nd-card mx-auto mt-8 flex max-w-[880px] items-start gap-3 p-5 md:p-6">
            <MapPin className="mt-[3px] size-[18px] shrink-0 text-[color:var(--nd-ink)]" strokeWidth={1.5} aria-hidden="true" />
            <p className="nd-body">
              <span className="font-medium text-[color:var(--nd-ink)]">{t.leadership.hqStrong}</span>
              {t.leadership.hqBefore}
              <a
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[color:var(--nd-ink)]"
              >
                {COMPANY.addressFull}
              </a>
              {t.leadership.hqAfter}
            </p>
          </div>

          <div className="nd-actions mt-8 justify-center">
            <Link href="/team" data-testid="button-about-leadership-team" className="nd-btn nd-btn-ghost">
              {t.leadership.fullTeam}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section data-testid="section-business-plans" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.businessPlans.eyebrow}</span>
            <h2 data-testid="bizplan-title" className="nd-title">
              {t.businessPlans.title}{" "}
              <span className="nd-soft">{t.businessPlans.titleSoft}</span>
            </h2>
            <p className="nd-lead">
              {t.businessPlans.lead}
            </p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12 md:mt-16">
            <Tile
              testId="card-bizplan-joorney"
              icon={<Handshake className={ICON} strokeWidth={1.5} />}
              title={t.businessPlans.items[0].title}
              desc={t.businessPlans.items[0].desc}
            />
            <Tile
              testId="card-bizplan-network"
              icon={<BookOpen className={ICON} strokeWidth={1.5} />}
              title={t.businessPlans.items[1].title}
              desc={t.businessPlans.items[1].desc}
            />
            <Tile
              testId="card-bizplan-support"
              icon={<ShieldCheck className={ICON} strokeWidth={1.5} />}
              title={t.businessPlans.items[2].title}
              desc={t.businessPlans.items[2].desc}
            />
          </div>
        </div>
      </section>

      <section data-testid="section-about-detail" className="nd-section">
        <div className="nd-container">
          <div className="nd-bento nd-bento-2">
            <div data-testid="card-about-oversight" className="nd-card flex flex-col items-start gap-4">
              <span className="nd-eyebrow">{t.oversight.eyebrow}</span>
              <h2 className="nd-title">
                {t.oversight.title}{" "}
                <span className="nd-soft">{t.oversight.titleSoft}</span>
              </h2>
              <p className="nd-body">
                {t.oversight.body}
              </p>
            </div>

            <div data-testid="card-about-next" className="nd-card flex flex-col items-start gap-4">
              <span className="nd-eyebrow">{t.next.eyebrow}</span>
              <h2 className="nd-title">
                {t.next.title}{" "}
                <span className="nd-soft">{t.next.titleSoft}</span>
              </h2>
              <p className="nd-body">
                {t.next.body}
              </p>
              <div className="nd-actions mt-auto pt-2">
                <Link href="/contact" data-testid="button-about-contact" className="nd-btn nd-btn-primary">
                  {t.next.requestInfo}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                  data-testid="button-about-email"
                  href={`mailto:${COMPANY.email}?subject=About%20New%20Dawn%20-%20Inquiry`}
                  className="nd-btn nd-btn-ghost"
                >
                  {t.next.email}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
