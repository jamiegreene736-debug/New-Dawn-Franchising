import { ArrowRight, Phone } from "lucide-react";
import { Link } from "wouter";

const COMPANY = {
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
};

type TeamMember = {
  id: string;
  name: string;
  badge: string;
  org: string;
  initials: string;
  photo: string | null;
  linkedin: string | null;
  website: { label: string; url: string } | null;
  bio: string;
  tags: string[];
  featured?: boolean;
};

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
    </svg>
  );
}

const LEADERSHIP: TeamMember[] = [
  {
    id: "chris",
    name: "Chris von Pohlot",
    badge: "Managing Director",
    org: "Obtuse Ventures · Altbanc",
    initials: "CP",
    photo: "/chris-von-pohlot-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/christoph-von-pohlot-7a328990",
    website: null,
    bio: "Chris is a Columbia University–educated fintech entrepreneur with deep roots in alternative financing, real estate acquisitions, and venture investment. As the founder of Altbanc, he built an alternative lending platform helping hundreds of small and medium-sized businesses refinance high-cost merchant cash advance debt — a model directly applicable to the capital-efficient franchise ecosystem New Dawn is building. His background spans acquisitions and asset management at The Bascom Group and financial analysis at Eastdil Secured, giving him a rare combination of real estate and capital markets expertise.",
    tags: ["Alternative Finance", "Venture Investment", "Real Estate", "Capital Markets", "SMB Lending"],
    featured: true,
  },
];

const ADVISORS: TeamMember[] = [
  {
    id: "tom",
    name: "Tom Meister",
    badge: "Founding Member",
    org: "Grizzly Peak Ventures · Brightpoint Law",
    initials: "TM",
    photo: "/tom-meister-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/eastbaytom/",
    website: { label: "Website", url: "https://www.grizzlypeakventures.com" },
    bio: "Tom is an entrepreneur, investor, and attorney operating at the intersection of capital markets and financial technology. After beginning his career at Wilson Sonsini and Goodwin Procter, he took on executive roles at three venture-backed online lenders — including Funding Circle, NepFin, and Zilch, two of which achieved unicorn status. Today he leads Grizzly Peak Ventures, a fintech and specialty finance venture studio, and co-founded Brightpoint Law, LLP. His skills in venture capital and strategic planning are invaluable for structuring investments and ensuring financial stability for the franchise network.",
    tags: ["Fintech", "Specialty Finance", "Venture Studio", "Corporate Law"],
  },
  {
    id: "kamal",
    name: "Kamal Obbad",
    badge: "Founding Member",
    org: "Nebula Genomics · Forbes 30 Under 30",
    initials: "KO",
    photo: "/kamal-obbad-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/kamal-obbad-5757597784",
    website: null,
    bio: "Kamal is a Harvard graduate and Gates-Cambridge Scholar who co-founded Nebula Genomics, a genomic data platform backed by Khosla Ventures, Arch Venture Partners, and Mayfield. Previously a product manager at Google within Google Research and ChromeOS, he was recognized as a Forbes 30 Under 30 honoree in Healthcare. His track record of building and scaling data-driven technology ventures brings investor credibility and technological sophistication to New Dawn's operational infrastructure.",
    tags: ["Biotech & Data", "Google", "Forbes 30U30", "Venture-Backed Founder"],
  },
  {
    id: "zachary",
    name: "Zachary Bohlender",
    badge: "Founding Member",
    org: "Brightpoint Law · Charta Ventures",
    initials: "ZB",
    photo: "/zachary-bohlender-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/zachary-bohlender/",
    website: { label: "Website", url: "https://www.brightpoint.law" },
    bio: "Zachary is a UC Berkeley–trained attorney and entrepreneur with a career spanning Wilson Sonsini Goodrich & Rosati (M&A for Twitter, Astex), entertainment law at King Holmes Paterno & Soriano, and the founding of two ventures — Charta Ventures, a legal-tech platform for creators, and Brightpoint Law, LLP. His dual expertise in transactional law and company formation gives New Dawn access to best-in-class legal structuring for franchise disclosure documents, franchise agreements, and multi-state compliance.",
    tags: ["Franchise Law", "M&A / Corporate", "IP & Compliance", "Legal Tech"],
  },
  {
    id: "dylan",
    name: "Dylan Delaney",
    badge: "Founding Member",
    org: "Investor · Texas Markets",
    initials: "DD",
    photo: "/dylan-headshot.png",
    linkedin: "https://www.linkedin.com/in/dylanmdelaney",
    website: null,
    bio: "Dylan brings boots-on-the-ground experience in Texas's high-growth business markets, with a career spanning Houston and Austin across sales, business development, and investment. His firsthand exposure to the Texas SMB landscape — one of New Dawn's primary target markets for E-2 Visa franchisee placement — gives him an operational lens that complements the financial and legal expertise of the broader investor group.",
    tags: ["Texas Markets", "Business Development", "SMB Operations"],
  },
  {
    id: "kevin",
    name: "Kevin Quinn",
    badge: "Technological Infrastructure",
    org: "Google · Nebula Genomics",
    initials: "KQ",
    photo: "/kevin-quinn-headshot.jpg",
    linkedin: null,
    website: null,
    bio: "Kevin leads technological infrastructure strategy for New Dawn. A University of Washington Master of Engineering graduate, former Product Manager at Google, and co-founder/CTO of Nebula Genomics, he brings senior product and systems architecture experience to the dashboards, automation, and operational tooling that support New Dawn franchise owners.",
    tags: ["Google", "Systems Architecture", "Product Leadership", "Nebula Genomics"],
  },
  {
    id: "jeffrey",
    name: "Jeffrey Tung",
    badge: "Founding Member",
    org: "SMB Operations · Private Equity",
    initials: "JT",
    photo: "/jeffrey-tung-headshot.jpg",
    linkedin: null,
    website: null,
    bio: "Jeffrey is a private equity operator and Co-Founder & Partner at CPS Capital, where he works with small and medium-sized businesses on growth, execution, and operating discipline. His background across private equity, board oversight, and management-team partnerships strengthens New Dawn's ability to standardize local execution while franchise owners maintain executive and supervisory control of their enterprise.",
    tags: ["SMB Operations", "Private Equity", "Board Oversight", "Operational Scale"],
  },
];

const NAME = "font-medium tracking-[-0.012em] text-[color:var(--nd-ink)]";
const META_LINK =
  "inline-flex items-center gap-1.5 text-[13px] font-medium text-[color:var(--nd-ink-70)] underline-offset-4 transition-colors hover:text-[color:var(--nd-ink)] hover:underline";

function Portrait({ member, onTile = false }: { member: TeamMember; onTile?: boolean }) {
  return (
    <div
      className={
        "relative aspect-[4/5] w-full overflow-hidden rounded-2xl " +
        (onTile ? "bg-white" : "bg-[color:var(--nd-tile)]")
      }
    >
      {member.photo ? (
        <img
          src={member.photo}
          alt={member.name}
          loading="lazy"
          className="h-full w-full object-cover object-top grayscale"
          onError={(e) => {
            const target = e.currentTarget;
            target.style.display = "none";
            const sibling = target.nextElementSibling as HTMLElement;
            if (sibling) sibling.style.display = "flex";
          }}
        />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center text-[color:var(--nd-ink-50)]"
        style={{ display: member.photo ? "none" : "flex" }}
      >
        <span className="font-serif text-6xl font-light">{member.initials}</span>
      </div>
    </div>
  );
}

function MemberLinks({ member }: { member: TeamMember }) {
  if (!member.website && !member.linkedin) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {member.website && (
        <a href={member.website.url} target="_blank" rel="noopener noreferrer" className={META_LINK}>
          {member.website.label}
        </a>
      )}
      {member.linkedin && (
        <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className={META_LINK}>
          <LinkedInIcon className="size-3.5" />
          LinkedIn
        </a>
      )}
    </div>
  );
}

function MemberTags({ member, onTile = false }: { member: TeamMember; onTile?: boolean }) {
  return (
    <ul className="flex list-none flex-wrap gap-1.5 p-0">
      {member.tags.map((tag) => (
        <li key={tag} className={"nd-chip" + (onTile ? " bg-white" : "")}>
          {tag}
        </li>
      ))}
    </ul>
  );
}

function MemberCard({ member, featured = false }: { member: TeamMember; featured?: boolean }) {
  if (featured) {
    return (
      <article
        data-testid={`card-team-${member.id}`}
        className="nd-card grid items-start gap-8 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] md:gap-12"
      >
        <div className="mx-auto w-full max-w-[300px] md:max-w-none">
          <Portrait member={member} onTile />
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <div>
            <h3 className={"text-[24px] leading-tight " + NAME}>{member.name}</h3>
            <p className="mt-2 text-[15px] text-[color:var(--nd-ink-70)]">{member.badge}</p>
            <p className="text-[15px] text-[color:var(--nd-ink-50)]">{member.org}</p>
          </div>
          <p className="nd-body text-[16px] leading-[1.65]">{member.bio}</p>
          <MemberTags member={member} onTile />
          <MemberLinks member={member} />
        </div>
      </article>
    );
  }

  return (
    <article data-testid={`card-team-${member.id}`} className="flex min-w-0 flex-col">
      <Portrait member={member} onTile />
      <h3 className={"mt-4 text-[17px] leading-snug " + NAME}>{member.name}</h3>
      <p className="mt-1 text-[14px] text-[color:var(--nd-ink-70)]">{member.badge}</p>
      <p className="text-[14px] text-[color:var(--nd-ink-50)]">{member.org}</p>

      <details className="group mt-4 border-y border-[color:var(--nd-line)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-[14px] font-medium text-[color:var(--nd-ink)] [&::-webkit-details-marker]:hidden">
          Read bio
          <span
            aria-hidden="true"
            className="text-[20px] font-light leading-none text-[color:var(--nd-ink-50)] transition-transform group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="grid gap-4 pb-5">
          <p className="nd-body text-[14.5px] leading-[1.65]">{member.bio}</p>
          <MemberTags member={member} onTile />
        </div>
      </details>

      <div className="mt-3">
        <MemberLinks member={member} />
      </div>
    </article>
  );
}

export default function TeamPage() {
  return (
    <div data-testid="page-team" className="min-h-screen">
      <section data-testid="section-team-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">Meet the team</span>
            <h1 className="nd-display">
              The people behind New Dawn.{" "}
              <span className="nd-soft">Know who you're working with.</span>
            </h1>
            <p className="nd-lead">
              A multi-vertical franchise platform built for E-2 Treaty Investor Visa applicants, with operating models
              across Property Management, Telecom, and Insurance.
            </p>
          </div>
        </div>
      </section>

      <section data-testid="section-team-leadership" className="nd-section pt-0">
        <div className="nd-container">
          <div className="mb-10 grid items-end gap-5 md:mb-14 md:grid-cols-2 md:gap-16">
            <div className="flex flex-col items-start gap-4">
              <span className="nd-eyebrow">Leadership</span>
              <h2 className="nd-title">Leadership and founding partners</h2>
            </div>
            <p className="nd-body text-[16px]">
              Our leadership team brings deep expertise in recurring-revenue operations, U.S. franchise law, technology
              infrastructure, capital markets, and E-2 visa business compliance. New Dawn was built for investors who
              need a real operating enterprise with clear executive oversight and professional day-to-day execution.
            </p>
          </div>
          <div className="grid gap-6">
            {LEADERSHIP.map((m) => (
              <MemberCard key={m.id} member={m} featured={m.featured} />
            ))}
          </div>
        </div>
      </section>

      <section data-testid="section-team-advisors" className="nd-section-alt">
        <div className="nd-container">
          <div className="mb-10 flex flex-col items-start gap-4 md:mb-14">
            <span className="nd-eyebrow">Advisors</span>
            <h2 className="nd-title">Strategic investors and advisors</h2>
          </div>
          <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {ADVISORS.map((m) => (
              <MemberCard key={m.id} member={m} />
            ))}
          </div>
        </div>
      </section>

      <section data-testid="section-team-cta" className="nd-section">
        <div className="nd-container">
          <div className="nd-card">
            <div className="nd-center py-4 md:py-8">
              <span className="nd-eyebrow">Next step</span>
              <h2 data-testid="team-cta-title" className="nd-title">
                Talk to the team.{" "}
                <span className="nd-soft">We'll tell you plainly if it isn't a fit.</span>
              </h2>
              <p className="nd-lead">
                Our team is here to answer your questions and help you explore whether New Dawn is the right fit.
              </p>
              <div className="nd-actions mt-2 justify-center">
                <a data-testid="button-team-phone" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                  <Phone className="size-4" aria-hidden="true" />
                  Call {COMPANY.phone}
                </a>
                <Link href="/contact" data-testid="button-team-contact" className="nd-btn nd-btn-primary">
                  Request information
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
