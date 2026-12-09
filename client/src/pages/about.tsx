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

const COMPANY = {
  name: "New Dawn Franchising LLC",
  email: "franchising@newdawnfranchising.com",
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
  addressFull: "2601 N Zaragoza Rd, El Paso, TX 79938",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=2601+N+Zaragoza+Rd+El+Paso+TX+79938",
};

const LEADERS = [
  { name: "Chris Von Pohlot", title: "Managing Director", id: "cvp" },
  { name: "Tom Meister", title: "Advisor · Founding Member", id: "tm" },
  { name: "Kamal Obbad", title: "Advisor · Founding Member", id: "ko" },
  { name: "Zachary Bohlender", title: "Advisor · Founding Member", id: "zb" },
  { name: "Dylan Delaney", title: "Advisor · Founding Member", id: "dd" },
  { name: "Kevin Hatch", title: "Advisor · Founding Member", id: "kh" },
];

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
  return (
    <div data-testid="page-about" className="min-h-screen">
      <section data-testid="section-about-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">About New Dawn</span>
            <h1 data-testid="about-title" className="nd-display">
              A franchise built for the E-2 investor.{" "}
              <span className="nd-soft">Structured, compliant and professionally operated.</span>
            </h1>
            <p data-testid="about-subtitle" className="nd-lead">
              The first franchise designed specifically for the E-2 Visa investor. You own and direct the business and
              can oversee it remotely, while our team handles the day-to-day work under your direction.
            </p>
            <div className="nd-actions mt-2 justify-center">
              <Link href="/team" data-testid="button-about-hero-team" className="nd-btn nd-btn-ghost">
                Meet the team
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" data-testid="button-about-hero-contact" className="nd-btn nd-btn-primary">
                Request information
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <h2 className="sr-only">What we stand for</h2>
          <div className="nd-bento nd-bento-3 mt-14 md:mt-20">
            <Tile
              testId="card-about-1"
              icon={<Flag className={ICON} strokeWidth={1.5} />}
              title="A new horizon in America"
              desc="Our brand is about forward motion — building an American future with structure, professionalism, and confidence."
            />
            <Tile
              testId="card-about-2"
              icon={<ShieldCheck className={ICON} strokeWidth={1.5} />}
              title="Trust-first operations"
              desc="This is a high-accountability service business. We aim to make expectations and roles clear from day one."
            />
            <Tile
              testId="card-about-3"
              icon={<Building2 className={ICON} strokeWidth={1.5} />}
              title="Texas focus"
              desc="We concentrate on single-family long-term rentals in Texas and the operational systems required to manage them well."
            />
          </div>
        </div>
      </section>

      <section data-testid="section-about-group" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Our organization</span>
            <h2 data-testid="about-group-title" className="nd-title">
              The <span translate="no">New Dawn Franchising Group of Companies&trade;</span>{" "}
              <span className="nd-soft">Real estate, financing, law and technology.</span>
            </h2>
            <p className="nd-lead">
              <span translate="no">New Dawn Franchising</span> is not a standalone venture. It is part of the{" "}
              <span translate="no">New Dawn Franchising Group of Companies&trade;</span> — an established organization
              with large, experienced teams across real estate, financing, and law, each with over a decade of proven
              success. All supported by proprietary technology built in-house.
            </p>
          </div>

          <div className="nd-bento nd-bento-2 mt-12 md:mt-16">
            <Tile
              testId="card-about-group-re"
              icon={<Building className={ICON} strokeWidth={1.5} />}
              title="Star Spangled Banner Realty"
              desc="An established brokerage with dozens of agents and over a decade of expertise across El Paso and beyond."
            />
            <Tile
              testId="card-about-group-fin"
              icon={<Banknote className={ICON} strokeWidth={1.5} />}
              title="Financing — 10+ years"
              desc="A large financing department helping investors and buyers navigate options, secure competitive terms, and close with confidence."
            />
            <Tile
              testId="card-about-group-law"
              icon={<Gavel className={ICON} strokeWidth={1.5} />}
              title="Legal — 10+ years"
              desc="Experienced legal professionals covering real estate law, franchise compliance, and business structuring."
            />
            <Tile
              testId="card-about-group-ai"
              icon={<Cpu className={ICON} strokeWidth={1.5} />}
              title="Proprietary AI technology"
              desc="AI agents power our marketing, operations, and franchise management — all built on proprietary software developed in-house."
            />
          </div>

          <div className="nd-actions mt-10 justify-center">
            <Link href="/team" data-testid="button-about-team" className="nd-btn nd-btn-primary">
              Meet the team and divisions
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section data-testid="section-about-leadership" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Leadership</span>
            <h2 data-testid="about-leadership-title" className="nd-title">
              The people behind New Dawn.{" "}
              <span className="nd-soft">You should know who you're working with.</span>
            </h2>
            <p className="nd-lead">
              You're considering wiring six figures and relocating your family. Our leadership and founding members
              bring proven experience across franchising, real estate, financing, and law, and direct a real operating
              organization headquartered in El Paso, Texas.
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
                    <span className="mt-0.5 block text-[14px] text-[color:var(--nd-ink-70)]">{p.title}</span>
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
              <span className="font-medium text-[color:var(--nd-ink)]">Headquartered in El Paso, Texas.</span> Our
              offices are at{" "}
              <a
                href={COMPANY.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:text-[color:var(--nd-ink)]"
              >
                {COMPANY.addressFull}
              </a>
              . Qualified E-2 owners direct their franchise from here or from elsewhere in the United States.
            </p>
          </div>

          <div className="nd-actions mt-8 justify-center">
            <Link href="/team" data-testid="button-about-leadership-team" className="nd-btn nd-btn-ghost">
              See the full team and divisions
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section data-testid="section-business-plans" className="nd-section-alt">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Business plans</span>
            <h2 data-testid="bizplan-title" className="nd-title">
              We help you get your business plan right.{" "}
              <span className="nd-soft">With writers who know E-2 applications.</span>
            </h2>
            <p className="nd-lead">
              A strong business plan is essential for your E-2 visa application. We work closely with experienced
              immigration business plan writers to make sure yours is thorough, professional, and USCIS-ready.
            </p>
          </div>

          <div className="nd-bento nd-bento-3 mt-12 md:mt-16">
            <Tile
              testId="card-bizplan-joorney"
              icon={<Handshake className={ICON} strokeWidth={1.5} />}
              title="Joorney Business Plans"
              desc="We work closely with Joorney, one of the leading immigration business plan writing firms. They've helped thousands of E-2 investors with USCIS-ready plans across 180+ industries and 65+ countries."
            />
            <Tile
              testId="card-bizplan-network"
              icon={<BookOpen className={ICON} strokeWidth={1.5} />}
              title="Trusted plan writers"
              desc="In addition to Joorney, we partner with other experienced business plan writers who specialize in E-2 visa applications and franchise models. We'll connect you with the right fit for your situation."
            />
            <Tile
              testId="card-bizplan-support"
              icon={<ShieldCheck className={ICON} strokeWidth={1.5} />}
              title="Guided through the process"
              desc="You won't navigate this alone. Our team coordinates with your business plan writer, immigration attorney, and other professionals to ensure everything aligns for a strong application."
            />
          </div>
        </div>
      </section>

      <section data-testid="section-about-detail" className="nd-section">
        <div className="nd-container">
          <div className="nd-bento nd-bento-2">
            <div data-testid="card-about-oversight" className="nd-card flex flex-col items-start gap-4">
              <span className="nd-eyebrow">Owner control</span>
              <h2 className="nd-title">
                You direct the business.{" "}
                <span className="nd-soft">We handle the day-to-day under your direction.</span>
              </h2>
              <p className="nd-body">
                You direct the business and control its finances — ownership, the bank account, the payments, and the
                key decisions stay with you, while New Dawn implements the day-to-day operations under your direction.
                That substantive directing role is exactly what the E-2 visa is built around.
              </p>
            </div>

            <div data-testid="card-about-next" className="nd-card flex flex-col items-start gap-4">
              <span className="nd-eyebrow">Next steps</span>
              <h2 className="nd-title">
                Ask for the overview deck.{" "}
                <span className="nd-soft">Then a quick call to see if it fits.</span>
              </h2>
              <p className="nd-body">
                If you'd like our overview deck and a quick call to see if the model fits your goals, reach out by
                email or use our contact form.
              </p>
              <div className="nd-actions mt-auto pt-2">
                <Link href="/contact" data-testid="button-about-contact" className="nd-btn nd-btn-primary">
                  Request information
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                  data-testid="button-about-email"
                  href={`mailto:${COMPANY.email}?subject=About%20New%20Dawn%20-%20Inquiry`}
                  className="nd-btn nd-btn-ghost"
                >
                  Email us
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
