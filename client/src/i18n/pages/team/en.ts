// English copy for the Team page. The source of truth: every translation is typed against this object.
// People's names, photos and links stay in the page; their roles, bios and tags are copy, keyed by member id.
const en = {
  hero: {
    eyebrow: "Meet the team",
    title: "The people behind New Dawn.",
    titleSoft: "Know who you're working with.",
    lead: "A multi-vertical franchise platform built for E-2 Treaty Investor Visa applicants, with operating models across Property Management, Telecom, and Insurance.",
  },
  leadership: {
    eyebrow: "Leadership",
    title: "Leadership and founding partners",
    body: "Our leadership team brings deep expertise in recurring-revenue operations, U.S. franchise law, technology infrastructure, capital markets, and E-2 visa business compliance. New Dawn was built for investors who need a real operating enterprise with clear executive oversight and professional day-to-day execution.",
  },
  advisors: {
    eyebrow: "Advisors",
    title: "Strategic investors and advisors",
  },
  readBio: "Read bio",
  website: "Website",
  members: {
    chris: {
      badge: "Managing Director",
      org: "Obtuse Ventures · Altbanc",
      bio: "Chris is a Columbia University–educated fintech entrepreneur with deep roots in alternative financing, real estate acquisitions, and venture investment. As the founder of Altbanc, he built an alternative lending platform helping hundreds of small and medium-sized businesses refinance high-cost merchant cash advance debt — a model directly applicable to the capital-efficient franchise ecosystem New Dawn is building. His background spans acquisitions and asset management at The Bascom Group and financial analysis at Eastdil Secured, giving him a rare combination of real estate and capital markets expertise.",
      tags: ["Alternative Finance", "Venture Investment", "Real Estate", "Capital Markets", "SMB Lending"],
    },
    tom: {
      badge: "Founding Member",
      org: "Grizzly Peak Ventures · Brightpoint Law",
      bio: "Tom is an entrepreneur, investor, and attorney operating at the intersection of capital markets and financial technology. After beginning his career at Wilson Sonsini and Goodwin Procter, he took on executive roles at three venture-backed online lenders — including Funding Circle, NepFin, and Zilch, two of which achieved unicorn status. Today he leads Grizzly Peak Ventures, a fintech and specialty finance venture studio, and co-founded Brightpoint Law, LLP. His skills in venture capital and strategic planning are invaluable for structuring investments and ensuring financial stability for the franchise network.",
      tags: ["Fintech", "Specialty Finance", "Venture Studio", "Corporate Law"],
    },
    kamal: {
      badge: "Founding Member",
      org: "Nebula Genomics · Forbes 30 Under 30",
      bio: "Kamal is a Harvard graduate and Gates-Cambridge Scholar who co-founded Nebula Genomics, a genomic data platform backed by Khosla Ventures, Arch Venture Partners, and Mayfield. Previously a product manager at Google within Google Research and ChromeOS, he was recognized as a Forbes 30 Under 30 honoree in Healthcare. His track record of building and scaling data-driven technology ventures brings investor credibility and technological sophistication to New Dawn's operational infrastructure.",
      tags: ["Biotech & Data", "Google", "Forbes 30U30", "Venture-Backed Founder"],
    },
    zachary: {
      badge: "Founding Member",
      org: "Brightpoint Law · Charta Ventures",
      bio: "Zachary is a UC Berkeley–trained attorney and entrepreneur with a career spanning Wilson Sonsini Goodrich & Rosati (M&A for Twitter, Astex), entertainment law at King Holmes Paterno & Soriano, and the founding of two ventures — Charta Ventures, a legal-tech platform for creators, and Brightpoint Law, LLP. His dual expertise in transactional law and company formation gives New Dawn access to best-in-class legal structuring for franchise disclosure documents, franchise agreements, and multi-state compliance.",
      tags: ["Franchise Law", "M&A / Corporate", "IP & Compliance", "Legal Tech"],
    },
    dylan: {
      badge: "Founding Member",
      org: "Investor · Texas Markets",
      bio: "Dylan brings boots-on-the-ground experience in Texas's high-growth business markets, with a career spanning Houston and Austin across sales, business development, and investment. His firsthand exposure to the Texas SMB landscape — one of New Dawn's primary target markets for E-2 Visa franchisee placement — gives him an operational lens that complements the financial and legal expertise of the broader investor group.",
      tags: ["Texas Markets", "Business Development", "SMB Operations"],
    },
    kevin: {
      badge: "Technological Infrastructure",
      org: "Google · Nebula Genomics",
      bio: "Kevin leads technological infrastructure strategy for New Dawn. A University of Washington Master of Engineering graduate, former Product Manager at Google, and co-founder/CTO of Nebula Genomics, he brings senior product and systems architecture experience to the dashboards, automation, and operational tooling that support New Dawn franchise owners.",
      tags: ["Google", "Systems Architecture", "Product Leadership", "Nebula Genomics"],
    },
    jeffrey: {
      badge: "Founding Member",
      org: "SMB Operations · Private Equity",
      bio: "Jeffrey is a private equity operator and Co-Founder & Partner at CPS Capital, where he works with small and medium-sized businesses on growth, execution, and operating discipline. His background across private equity, board oversight, and management-team partnerships strengthens New Dawn's ability to standardize local execution while franchise owners maintain executive and supervisory control of their enterprise.",
      tags: ["SMB Operations", "Private Equity", "Board Oversight", "Operational Scale"],
    },
  },
  cta: {
    eyebrow: "Next step",
    title: "Talk to the team.",
    titleSoft: "We'll tell you plainly if it isn't a fit.",
    lead: "Our team is here to answer your questions and help you explore whether New Dawn is the right fit.",
    call: (phone: string) => `Call ${phone}`,
    requestInfo: "Request information",
  },
};

export default en;
