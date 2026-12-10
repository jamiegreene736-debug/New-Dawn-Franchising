import { ArrowRight, Phone } from "lucide-react";
import { Link } from "wouter";
import { useCopy, usePageMeta } from "@/i18n";
import { teamCopy, type TeamMemberId } from "@/i18n/pages/team";
import teamMeta from "@/i18n/pages/team/meta";

const COMPANY = {
  phone: "(346) 597-9994",
  phoneTel: "+13465979994",
};

// Role (badge), organization, bio and tags are copy, keyed by id (teamCopy.members); names stay untranslated.
type TeamMember = {
  id: TeamMemberId;
  name: string;
  initials: string;
  photo: string | null;
  linkedin: string | null;
  website: string | null;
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
    initials: "CP",
    photo: "/chris-von-pohlot-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/christoph-von-pohlot-7a328990",
    website: null,
    featured: true,
  },
];

const ADVISORS: TeamMember[] = [
  {
    id: "tom",
    name: "Tom Meister",
    initials: "TM",
    photo: "/tom-meister-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/eastbaytom/",
    website: "https://www.grizzlypeakventures.com",
  },
  {
    id: "kamal",
    name: "Kamal Obbad",
    initials: "KO",
    photo: "/kamal-obbad-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/kamal-obbad-5757597784",
    website: null,
  },
  {
    id: "zachary",
    name: "Zachary Bohlender",
    initials: "ZB",
    photo: "/zachary-bohlender-headshot.jpg",
    linkedin: "https://www.linkedin.com/in/zachary-bohlender/",
    website: "https://www.brightpoint.law",
  },
  {
    id: "dylan",
    name: "Dylan Delaney",
    initials: "DD",
    photo: "/dylan-headshot.png",
    linkedin: "https://www.linkedin.com/in/dylanmdelaney",
    website: null,
  },
  {
    id: "kevin",
    name: "Kevin Quinn",
    initials: "KQ",
    photo: "/kevin-quinn-headshot.jpg",
    linkedin: null,
    website: null,
  },
  {
    id: "jeffrey",
    name: "Jeffrey Tung",
    initials: "JT",
    photo: "/jeffrey-tung-headshot.jpg",
    linkedin: null,
    website: null,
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
  const t = useCopy(teamCopy);
  if (!member.website && !member.linkedin) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      {member.website && (
        <a href={member.website} target="_blank" rel="noopener noreferrer" className={META_LINK}>
          {t.website}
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
  const { tags } = useCopy(teamCopy).members[member.id];
  return (
    <ul className="flex list-none flex-wrap gap-1.5 p-0">
      {tags.map((tag) => (
        <li key={tag} className={"nd-chip" + (onTile ? " bg-white" : "")}>
          {tag}
        </li>
      ))}
    </ul>
  );
}

function MemberCard({ member, featured = false }: { member: TeamMember; featured?: boolean }) {
  const t = useCopy(teamCopy);
  const copy = t.members[member.id];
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
            <p className="mt-2 text-[15px] text-[color:var(--nd-ink-70)]">{copy.badge}</p>
            <p className="text-[15px] text-[color:var(--nd-ink-50)]">{copy.org}</p>
          </div>
          <p className="nd-body text-[16px] leading-[1.65]">{copy.bio}</p>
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
      <p className="mt-1 text-[14px] text-[color:var(--nd-ink-70)]">{copy.badge}</p>
      <p className="text-[14px] text-[color:var(--nd-ink-50)]">{copy.org}</p>

      <details className="group mt-4 border-y border-[color:var(--nd-line)]">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3 text-[14px] font-medium text-[color:var(--nd-ink)] [&::-webkit-details-marker]:hidden">
          {t.readBio}
          <span
            aria-hidden="true"
            className="text-[20px] font-light leading-none text-[color:var(--nd-ink-50)] transition-transform group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="grid gap-4 pb-5">
          <p className="nd-body text-[14.5px] leading-[1.65]">{copy.bio}</p>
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
  const t = useCopy(teamCopy);
  usePageMeta(teamMeta);
  return (
    <div data-testid="page-team" className="min-h-screen">
      <section data-testid="section-team-hero" className="nd-section">
        <div className="nd-container">
          <div className="nd-center">
            <span className="nd-eyebrow">{t.hero.eyebrow}</span>
            <h1 className="nd-display">
              {t.hero.title}{" "}
              <span className="nd-soft">{t.hero.titleSoft}</span>
            </h1>
            <p className="nd-lead">
              {t.hero.lead}
            </p>
          </div>
        </div>
      </section>

      <section data-testid="section-team-leadership" className="nd-section pt-0">
        <div className="nd-container">
          <div className="mb-10 grid items-end gap-5 md:mb-14 md:grid-cols-2 md:gap-16">
            <div className="flex flex-col items-start gap-4">
              <span className="nd-eyebrow">{t.leadership.eyebrow}</span>
              <h2 className="nd-title">{t.leadership.title}</h2>
            </div>
            <p className="nd-body text-[16px]">
              {t.leadership.body}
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
            <span className="nd-eyebrow">{t.advisors.eyebrow}</span>
            <h2 className="nd-title">{t.advisors.title}</h2>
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
              <span className="nd-eyebrow">{t.cta.eyebrow}</span>
              <h2 data-testid="team-cta-title" className="nd-title">
                {t.cta.title}{" "}
                <span className="nd-soft">{t.cta.titleSoft}</span>
              </h2>
              <p className="nd-lead">
                {t.cta.lead}
              </p>
              <div className="nd-actions mt-2 justify-center">
                <a data-testid="button-team-phone" href={`tel:${COMPANY.phoneTel}`} className="nd-btn nd-btn-ghost">
                  <Phone className="size-4" aria-hidden="true" />
                  {t.cta.call(COMPANY.phone)}
                </a>
                <Link href="/contact" data-testid="button-team-contact" className="nd-btn nd-btn-primary">
                  {t.cta.requestInfo}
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
