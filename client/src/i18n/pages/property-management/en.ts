// English copy for the Property Management page. The source of truth: every translation is typed against this object.
// Tile copy is keyed by the same ids the page uses for its data-testids and icons.
const en = {
  illustrative: "Illustrative",
  whyE2Label: "Why this matters for E-2:",
  requestFdd: "Request the FDD",

  hero: {
    eyebrow: "Property management",
    title: "Recurring-revenue property management.",
    titleSoft: "You direct it. We implement it.",
    subtitle:
      "A real, operating U.S. property management business built around long-term rental contracts. It is structured so you own and direct the enterprise — managing the bank account, making the payments, and making the key decisions — while New Dawn implements the day-to-day operations under your direction, exactly as the E-2 visa requires.",
    seeHow: "See how it works",
    talkFirst: "Prefer to talk first?",
    scheduleCall: "Schedule an intro call",
  },

  glance: {
    eyebrow: "At a glance",
    title: "Long-term rental management.",
    titleSoft: "Built on recurring revenue.",
    lead: "The New Dawn Property Management franchise manages residential rental properties on behalf of property owners under ongoing management agreements — handling leasing, rent collection, tenant relations, maintenance coordination, and owner reporting. It is a genuine operating enterprise with documented systems, staffing, supervisory control, and renewal-ready reporting.",
    // Facts repeated from the sections below.
    stats: [
      { value: "From $295,000", label: "Franchise investment" },
      {
        value: "Monthly",
        label: "A management fee for each property under management, for as long as the owner stays a client",
      },
      {
        value: "Annual leases",
        label: "Long-term rentals with established tenants — not short-term or vacation rentals",
      },
    ],
    tiles: {
      recurring: {
        title: "Recurring revenue, not one-time sales",
        desc: "Each property under management generates a monthly management fee for as long as the property owner stays a client — revenue that compounds rather than restarting from zero each month.",
      },
      systems: {
        title: "Documented operating systems",
        desc: "Local execution teams, documented SOPs, and owner-level reporting dashboards give the enterprise the structure, staffing, and supervisory control that support a credible E-2 business.",
      },
      stability: {
        title: "Long-term rental stability",
        desc: "Annual leases mean predictable monthly fees, established tenants, and steady cash flow — rather than the seasonal swings of short-term or vacation rentals.",
      },
    },
  },

  contracts: {
    eyebrow: "Revenue",
    title: "The contracts behind the recurring revenue.",
    titleSoft: "One agreement, several fees.",
    lead: "Each property owner signs an ongoing property management agreement appointing your franchise to manage their rental. This is the engine of the business and the source of recurring revenue — and it carries several fees.",
    fees: {
      "management-fee": {
        title: "Recurring management fee",
        desc: "Earned every month a property is under management — typically based on the collected monthly rent. This is the compounding core of the model.",
      },
      "leasing-fee": {
        title: "Leasing / tenant-placement fee",
        desc: "Earned when a new tenant is placed in a managed property.",
      },
      "renewal-fee": {
        title: "Lease renewal fee",
        desc: "Earned, where applicable, when an existing tenant renews their lease.",
      },
      "ancillary-fee": {
        title: "Ancillary fees",
        desc: "Additional fees such as maintenance coordination and application fees may apply, where offered.",
      },
    },
    doors: {
      eyebrow: "The growth metric",
      title: "Doors under management",
      body: "In property management, the asset that builds value is the number of “doors” (units) under management. Each door added increases recurring monthly fee income, so the business compounds as the portfolio grows and clients renew — rather than restarting from zero each month.",
      // Generic illustration — no real data.
      panelTitle: "Portfolio",
      panelRows: [
        { label: "Unit 1", chip: "Under management" },
        { label: "Unit 2", chip: "Under management" },
        { label: "Unit 3", chip: "Tenant placed" },
        { label: "Unit 4", chip: "Lease renewed" },
      ],
    },
    e2Note:
      "Recurring contractual revenue across a portfolio of managed properties demonstrates that the enterprise is real, active, and capable of generating more than a marginal living — and it produces a clean, auditable record of ongoing business activity that supports visa renewals.",
  },

  operations: {
    eyebrow: "Who does what",
    title: "You direct the business.",
    titleSoft: "New Dawn implements the day-to-day operations.",
    lead: "You are the owner and director. New Dawn implements the day-to-day operations under your direction so you maintain executive control without being buried in daily minutiae. You set direction, review performance, approve key decisions, manage the bank account, and make the payments — the “own and direct” structure the E-2 visa is built around. New Dawn does not own, control, or direct your business.",
    ownerEyebrow: "Owner",
    ownerTitle: "You direct",
    youDirect: [
      "Set direction and strategy",
      "Approve key decisions and major expenditures",
      "Manage the bank account and make the payments",
      "Direct hiring",
      "Supervise performance through your owner dashboard",
    ],
    newDawnEyebrow: "New Dawn",
    newDawnTitle: "We handle, under your direction",
    weHandle: [
      "Leasing and tenant relations",
      "Rent collection",
      "Maintenance coordination and inspections",
      "Coordinated compliance, accounting, and reporting",
    ],
    tiles: {
      teams: {
        title: "Approved local teams",
        desc: "Day-to-day execution — leasing, tenant relations, rent collection, maintenance coordination, and inspections — is handled by approved operating teams in your market.",
      },
      technology: {
        title: "Proprietary technology",
        desc: "Leasing workflows, tenant and owner communication, rent collection, maintenance ticketing, marketing, and lead generation that run around the clock.",
      },
      dashboards: {
        title: "Owner dashboards",
        desc: "Real-time visibility into doors under management, occupancy, rent collected, management-fee revenue, delinquencies, and staffing — the information you use to supervise and decide.",
      },
      reporting: {
        title: "Client (property-owner) reporting",
        desc: "Your franchise delivers monthly owner statements to the property owners you serve — a standard industry expectation and a driver of client retention.",
      },
      "back-office": {
        title: "Centralized back-office support",
        desc: "Coordinated compliance, accounting, and reporting so you keep executive control without being buried in daily minutiae.",
      },
    },
    licensingTitle: "Licensing handled for you.",
    licensingBody:
      "In many U.S. states, residential property management is performed under a licensed real estate broker. New Dawn structures each market so operations are conducted in compliance with applicable state licensing requirements — so you can focus on directing the business.",
  },

  jobs: {
    eyebrow: "U.S. jobs",
    title: "How the business creates American jobs.",
    titleSoft: "As the portfolio grows, the team grows with it.",
    lead: "A New Dawn Property Management franchise is staffed to operate as a real business, which means it employs people in the United States. As the portfolio of doors under management grows, the team grows with it. A typical operation supports roles such as:",
    tiles: {
      "portfolio-managers": {
        title: "Property / portfolio managers",
        desc: "Oversee the managed portfolio and the owner relationships behind it.",
      },
      "leasing-agents": {
        title: "Leasing agents",
        desc: "Market vacancies, screen applicants, and place qualified tenants.",
      },
      maintenance: {
        title: "Maintenance coordinators",
        desc: "Triage and coordinate repairs and vendor work across managed properties.",
      },
      admin: {
        title: "Administrative & bookkeeping staff",
        desc: "Owner statements, rent reconciliation, and the day-to-day back office.",
      },
    },
    e2Note:
      "One of the central E-2 requirements is that the business not be “marginal” — it must do more than provide a minimal living for the investor's family. A property management operation that employs U.S. workers and generates recurring revenue directly addresses this, contributing to the local economy and demonstrating the enterprise's real economic impact.",
  },

  why: {
    eyebrow: "E-2 fit",
    title: "Why property management works for E-2 investors.",
    titleSoft: "A real, operating, owner-directed business.",
    // One sentence with a link in the middle: before + link + after.
    leadBefore: "The vertical maps to what ",
    leadLink: "the E-2 visa process",
    leadAfter:
      " actually requires — a real, operating, owner-directed business that is substantial and not marginal. Backed by in-house E-2 immigration, finance, real estate, and legal professionals, and part of the New Dawn Franchising Group of Companies™.",
    tiles: {
      "own-direct": {
        title: "You own and direct a real operating business",
        desc: "The foundation of a strong E-2 petition — a genuine, active enterprise under your direction.",
      },
      recurring: {
        title: "Recurring revenue, not one-time sales",
        desc: "Predictable monthly management fees that compound as your portfolio grows and clients renew.",
      },
      stability: {
        title: "Long-term rental stability",
        desc: "Annual leases mean steady cash flow and lower turnover than short-term rentals.",
      },
      jobs: {
        title: "Creates U.S. jobs",
        desc: "Helps demonstrate the enterprise is not marginal and contributes to the local economy.",
      },
      auditable: {
        title: "Auditable management trail",
        desc: "Owner dashboards and reporting create a clean record of your active oversight, supporting visa renewals.",
      },
      direct: {
        title: "You direct; local teams execute",
        desc: "New Dawn implements the day-to-day operations under your direction while you set strategy, approve key decisions, manage the bank account, make the payments, and supervise performance through your owner dashboard — executive control without the daily minutiae.",
      },
      technology: {
        title: "Proprietary technology included",
        desc: "Built for E-2 investor oversight — not off-the-shelf software.",
      },
      control: {
        title: "You hold financial control",
        desc: "You control the franchise's bank accounts, approve major expenditures, and direct hiring and strategy — the substantive 'develop and direct' role the E-2 visa requires.",
      },
      capital: {
        title: "Structured to meet E-2 capital requirements",
        desc: "Franchise investment from $295,000, backed by in-house E-2 immigration, finance, real estate, and legal professionals.",
      },
    },
    complianceNote:
      "Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by U.S. consular officers and USCIS based on each individual petition. The Property Management vertical is structured to support — never to guarantee — a strong E-2 case.",
  },

  how: {
    eyebrow: "How it works",
    title: "From investment",
    titleSoft: "to a growing portfolio.",
    steps: [
      {
        tag: "Invest",
        title: "Invest in your property management franchise",
        desc: "Acquire your New Dawn Property Management franchise starting at $295,000. The structured investment is designed to meet E-2 visa capital requirements and gives you a real, operating business.",
        panelTitle: "What it covers",
        panelRows: [
          { label: "Franchise license", chip: "Covered" },
          { label: "Training", chip: "Covered" },
          { label: "Technology platform access", chip: "Covered" },
          { label: "Operational setup", chip: "Covered" },
        ],
      },
      {
        tag: "Apply",
        title: "Apply for your E-2 visa",
        desc: "Our partner immigration attorneys guide you through the application. You own and direct a legitimate U.S. property management enterprise — the foundation of your petition.",
        panelTitle: "E-2 application",
        panelRows: [
          { label: "Your role", chip: "Owner and director" },
          { label: "Application guidance", chip: "Partner attorneys" },
          { label: "Decision", chip: "Consular officers and USCIS" },
        ],
      },
      {
        tag: "Launch",
        title: "Local teams launch operations",
        desc: "Approved operating teams handle leasing, tenant relations, and maintenance while you oversee performance through your owner dashboard.",
        panelTitle: "Day-to-day",
        panelRows: [
          { label: "Leasing", chip: "Local team" },
          { label: "Tenant relations", chip: "Local team" },
          { label: "Maintenance", chip: "Local team" },
          { label: "Performance oversight", chip: "You" },
        ],
      },
      {
        tag: "Grow",
        title: "Grow your portfolio",
        desc: "As your doors under management and recurring fee income grow, you scale the team, build equity, and maintain executive control.",
        panelTitle: "Owner dashboard",
        panelRows: [
          { label: "Doors under management", chip: "Real-time" },
          { label: "Occupancy", chip: "Real-time" },
          { label: "Rent collected", chip: "Real-time" },
          { label: "Management-fee revenue", chip: "Real-time" },
        ],
      },
    ],
  },

  investment: {
    eyebrow: "Investment",
    title: "A substantial, at-risk investment.",
    titleSoft: "Structured for E-2.",
    amountLabel: "Franchise investment from",
    coversLabel: "What it covers",
    coversBody: "Ten rental management contracts at $26,000 each cost $260,000. One $35,000 initial franchise fee brings the purchase price to $295,000. Budget separately for opening costs and working capital. See FDD Items 5 and 7.",
    e2Label: "E-2 requirement",
    e2Body:
      "The E-2 visa requires a substantial, at-risk investment in a U.S. business. The Property Management vertical is structured specifically to meet this requirement. Full details are provided in the Franchise Disclosure Document (FDD).",
  },

  fit: {
    eyebrow: "Fit",
    title: "Is this the right vertical for you?",
    titleSoft: "We compare all three during discovery.",
    likelyEyebrow: "A likely fit",
    likelyTitle: "Property Management tends to fit investors who…",
    items: [
      "Want a recurring-revenue business with stable, compounding monthly income",
      "Are comfortable directing a local service operation with a hands-on team",
      "Value real estate as a familiar, tangible business category",
    ],
    otherEyebrow: "One of three New Dawn verticals",
    otherTitle: "Not sure yet?",
    otherBody:
      "During discovery, we compare Property Management against Telecom and Insurance based on your goals, market fit, investment preferences, and E-2 strategy, and walk you through the strongest fit.",
  },

  faq: {
    eyebrow: "FAQ",
    title: "Property management,",
    titleSoft: "answered.",
    items: [
      {
        q: "What does the Property Management franchise actually do?",
        a: "It manages residential long-term rentals on behalf of property owners — handling leasing, rent collection, tenant relations, maintenance coordination, and owner reporting — under ongoing management agreements.",
      },
      {
        q: "Where does the recurring revenue come from?",
        a: "Each property owner signs a management agreement. The franchise earns a recurring monthly management fee for every property under management, plus leasing fees when tenants are placed, so revenue builds as the portfolio grows and clients renew.",
      },
      {
        q: "Do I have to run the day-to-day myself?",
        a: "No. You are the owner and director. New Dawn implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.",
      },
      {
        q: "Is this long-term rentals or short-term/vacation rentals?",
        a: "Long-term rentals — annual leases with established tenants. This provides steadier monthly income and lower turnover than short-term or vacation rentals.",
      },
      {
        q: "How does this support my E-2 visa?",
        a: "It's a real, operating business that you own and direct, generates recurring revenue, and employs U.S. workers — characteristics that support a credible E-2 petition and produce an auditable record for renewals. New Dawn does not provide legal or immigration advice or guarantee any visa outcome.",
      },
      {
        q: "Do I have to live in El Paso?",
        a: "No. New Dawn is headquartered in El Paso, Texas, but qualified E-2 owners can live elsewhere in the United States while maintaining executive oversight.",
      },
      {
        q: "How much do I invest?",
        a: "Property Management franchise investment starts at $295,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.",
      },
    ],
  },

  cta: {
    eyebrow: "Next step",
    title: "Direct a recurring-revenue property management business in the U.S.",
    titleSoft: "Start with the FDD and an intro call.",
    lead: "Request the FDD and schedule an intro call to see whether the Property Management vertical fits your E-2 goals.",
    call: (phone: string) => `Call ${phone}`,
  },

  disclaimer: {
    heading: "Important disclaimer",
    body: "This page is for informational purposes only and is not an offer to sell or the solicitation of an offer to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal or immigration advice and does not guarantee any E-2 visa approval or any financial result. Prospective investors should consult independent legal, immigration, and financial advisors.",
  },
};

export default en;
