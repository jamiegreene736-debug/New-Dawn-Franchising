// English copy for the "What makes New Dawn different" page (/why-new-dawn). The source of truth:
// every translation is typed against this object. Tile copy is keyed by the ids the page uses for
// its data-testids and anchors; plain lists render in the order given here.
const en = {
  requestFdd: "Request the FDD",
  readMore: "Read more",
  hero: {
    eyebrow: "Why New Dawn",
    title: "Built for the E-2 visa,",
    titleSoft: "from the ground up.",
    subtitle:
      "Most E-2 investors are handed a business and left to figure out the visa. We did it the other way around. New Dawn was built around what the E-2 visa requires, so you can own and direct a real U.S. business, oversee it remotely, and build a clean record of active ownership from day one.",
    callCta: "Schedule an intro call",
  },
  pillars: {
    compliance: {
      title: "Engineered for E-2 compliance",
      desc: "Built from the E-2 requirements up — own and direct, non-marginal, substantial and at-risk, renewal-ready.",
    },
    anywhere: {
      title: "Oversee it remotely",
      desc: "New Dawn provides office space and implements the day-to-day operations under your direction, so you can oversee the business remotely.",
    },
    "human-ai": {
      title: "Human operations, AI-powered growth",
      desc: "Day-to-day operations are 100% human. AI powers growth, analysis, documentation, and your oversight tools.",
    },
  },
  problem: {
    eyebrow: "The problem",
    title: "The E-2 trade-off",
    titleSoft: "most investors are forced to make.",
    lead: "For an E-2 investor, the business isn’t just an investment — it’s the foundation of your family’s life in the United States. Yet most options force a hard trade-off.",
    traditionalTitle: "Buy a traditional small business",
    traditionalBody:
      "A restaurant, a convenience store, a car wash — and you’re often tied to one location, working long hours in a role you didn’t choose, with thin margins and a business that can look “marginal” to immigration officers.",
    passiveTitle: "Buy a passive investment",
    passiveBody:
      "And you risk failing the most basic E-2 test of all: the visa requires you to develop and direct a real, active enterprise. Passive money doesn’t qualify.",
    traditionalColumn: "Traditional E-2 business",
    newDawnColumn: "New Dawn",
    comparison: [
      {
        traditional: "Tied to one location — your life happens where the business is",
        newDawn: "Office space is provided; you can oversee the business remotely",
      },
      {
        traditional: "You work the counter / the shift yourself",
        newDawn: "You direct; New Dawn implements the day-to-day under your direction",
      },
      {
        traditional: "Thin margins; can look “marginal” to officers",
        newDawn: "Recurring revenue plus real U.S. jobs — a non-marginal profile",
      },
      {
        traditional: "Renewal record reconstructed under pressure years later",
        newDawn: "Auditable management trail built from day one",
      },
    ],
    closing:
      "The result is a market full of compromises — and a renewal process that catches many owners off guard years later, when they’re asked to prove the business is real, active, and genuinely theirs to run. New Dawn was built to remove that trade-off. We started from the E-2 requirements and designed the business model around them — not the reverse.",
  },
  compliance: {
    eyebrow: "E-2 compliance",
    title: "Compliance as the blueprint,",
    titleSoft: "not an afterthought.",
    lead: "The E-2 visa rests on a few core principles. We built the platform so each one is addressed by design. New Dawn does not provide legal or immigration advice; this describes how the model is structured. Your immigration attorney determines what your specific petition requires.",
    principles: {
      "own-direct": {
        title: "You own and direct — genuinely",
        desc: "You hold ownership control, manage the bank account, make the payments, and hold executive decision-making. You set direction, approve key decisions, supervise the team, and review performance through your owner dashboard — real direction, not a passive stake dressed up to look active. New Dawn implements the day-to-day operations under your direction.",
      },
      "non-marginal": {
        title: "A real, non-marginal enterprise",
        desc: "Every vertical is a real operating business that generates recurring revenue — telecom residuals, property management fees, or insurance renewal commissions — and employs trained U.S. workers. Recurring revenue plus real jobs is the profile that speaks to non-marginality.",
      },
      substantial: {
        title: "A substantial, at-risk investment",
        desc: "The franchise investment — starting at $225,000 — is structured to meet the E-2 substantiality requirement, with capital deployed into a real, operating enterprise rather than parked passively.",
      },
      "renewal-ready": {
        title: "Renewal-ready by design",
        desc: "An E-2 visa must be renewed, and at renewal you must show the business is still real, active, and directed by you. Our model produces an auditable trail of your active management — documented decisions, reporting, and oversight — so the record is built from day one, not reconstructed under pressure.",
      },
    },
    // Illustrative mock panels (generic labels only — no real data).
    ownerPanelTitle: "Who does what",
    ownerRows: [
      { label: "Bank account", status: "Owner" },
      { label: "Payments", status: "Owner" },
      { label: "Key decisions", status: "Owner" },
      { label: "Day-to-day operations", status: "New Dawn team" },
    ],
    trailPanelTitle: "Management trail",
    trailRows: [
      { label: "Decision documented", status: "Logged" },
      { label: "Performance report reviewed", status: "Logged" },
      { label: "Oversight review", status: "Logged" },
    ],
    // Labels end with the space before the sentence that follows them (none after a CJK colon).
    shortVersionLabel: "The short version: ",
    shortVersionBody:
      "Own and direct, non-marginal, substantial and at-risk, renewal-ready. We didn’t bolt compliance on at the end — it’s the blueprint.",
  },
  anywhere: {
    eyebrow: "Remote oversight",
    title: "Direct the business.",
    titleSoft: "Oversee it remotely.",
    lead: "New Dawn implements the on-the-ground, day-to-day operations under your direction, and you direct the business through executive oversight. We’re headquartered in El Paso, Texas, and office space is provided. Qualified E-2 owners can oversee the business remotely while maintaining ownership control and executive supervision. Your attorney reviews your location plans and E-2 responsibilities with you.",
    items: {
      oversight: {
        title: "Real executive oversight, remotely",
        desc: "Maintain ownership control and supervision remotely, supported by owner dashboards and reporting.",
      },
      choose: {
        title: "Office space is provided",
        desc: "New Dawn provides office space for the business. Your attorney reviews your location plans and E-2 responsibilities with you.",
      },
      grow: {
        title: "Keep directing as it grows",
        desc: "Scale the business without being tied to a single storefront or shift schedule.",
      },
    },
    dashboardTitle: "Owner dashboard",
    dashboardRows: [
      { label: "Performance report", status: "Ready to review" },
      { label: "Payment approval", status: "Awaiting you" },
      { label: "Hiring decision", status: "Awaiting you" },
    ],
    // "This is the difference between [A] and [B]." A and B render in medium ink.
    difference: {
      before: "This is the difference between ",
      a: "buying a job in a fixed location",
      middle: " and ",
      b: "directing a business you can oversee remotely.",
      after: "",
    },
  },
  humanAi: {
    eyebrow: "People and AI",
    title: "People do the daily work.",
    titleSoft: "AI helps you grow and direct it.",
    lead: "We’re clear about where AI belongs in our model and where it doesn’t. Day-to-day operations are 100% human. AI powers the layer around operations that helps you grow and show you’re directing the business.",
    humansTitle: "Humans do",
    humansLabel: "Day-to-day operations — 100% human",
    humansItems: [
      "Serve customers, place tenants, service policies, and sign telecom subscribers",
      "Answer the phone and solve problems in real time",
      "Build the relationships that drive retention and compound recurring revenue",
      "Fill real U.S. jobs — central to a non-marginal, active enterprise",
    ],
    aiTitle: "AI does",
    aiLabel: "Growth, oversight & documentation — never daily operations",
    aiItems: [
      "Growth — marketing, lead generation, and sales support that run around the clock",
      "Analysis — surfacing trends, performance, and opportunities across the business",
      "Documentation & reporting — capturing the auditable management trail for renewals",
      "Owner oversight — real-time, executive-level dashboards you can use remotely",
    ],
    whyLabel: "Why the combination matters: ",
    whyBody:
      "Human operations give you the credibility, service quality, and real jobs that make the business genuine. AI gives you the scale, insight, and documentation that make it easy to grow and to demonstrate your active direction. Most models pick one or the other — we deliberately separated them so each does what it’s best at.",
  },
  team: {
    eyebrow: "The team",
    title: "Not a listing service.",
    titleSoft: "A team that stays.",
    lead: "New Dawn isn’t a listing service that hands you a business and disappears. Our team and partners bring decades of combined experience across E-2 visa processing, private equity, franchise operations, technology product development, corporate law, finance, and real estate. That experience is grounded in risk management, fiduciary responsibility, and long-term operational excellence, and it’s why serious advisors are comfortable introducing New Dawn to their clients.",
    cta: "Meet the team",
    // Same order as the page's discipline icons.
    disciplines: [
      "E-2 visa processing",
      "Private equity & finance",
      "Franchise operations",
      "Technology & product",
      "Corporate law",
      "Real estate",
    ],
  },
  backing: {
    eyebrow: "Owner control",
    title: "You stay in control.",
    titleSoft: "Backed by the Group of Companies.",
    body: "You hold ownership control, bank-account authority, and final say over major decisions, hiring, and strategy from day one. Behind that control stands the New Dawn Franchising Group of Companies™ — in-house E-2 immigration, finance, legal, real estate, and operations teams who support the business you direct, so you are never left to figure it out alone.",
  },
  faq: {
    eyebrow: "FAQ",
    title: "The New Dawn difference,",
    titleSoft: "answered.",
    // Also emitted as FAQPage structured data in the active language.
    items: [
      {
        q: "How is this different from just buying a business and hiring an attorney?",
        a: "We started from the E-2 requirements and built the business model around them — ownership and direction, recurring revenue, real U.S. jobs, and a documented management trail for renewals. The result is a business designed to be owned and directed by an E-2 investor, not a generic business retrofitted to fit.",
      },
      {
        q: "Does using local teams make my investment “passive”? Would that hurt my E-2?",
        a: "No — and this is the key distinction. You genuinely own and direct the business: ownership control, bank-account authority, key decisions, and supervision are yours. Local teams execute; you direct. The owner dashboards and reporting are built to document exactly that active direction. Your immigration attorney advises on your specific petition.",
      },
      {
        q: "Is AI running my business?",
        a: "No. Day-to-day operations are handled entirely by trained human team members. AI is used for growth (marketing, lead generation), analysis, documentation, reporting, and your oversight dashboards — never to run daily operations.",
      },
      {
        q: "Can I oversee the business remotely?",
        a: "New Dawn is headquartered in El Paso, Texas, and office space is provided. Qualified E-2 owners can maintain executive oversight of the franchise remotely. Your attorney reviews your location plans and E-2 responsibilities with you.",
      },
      {
        q: "What happens at renewal?",
        a: "Because your active management is documented as you go, the record you need at renewal — showing the business is real, active, and directed by you — is being built from day one. New Dawn does not guarantee any visa outcome; renewal decisions rest with the U.S. government.",
      },
    ],
  },
  cta: {
    title: "A platform built around",
    titleSoft: "your E-2 goals.",
    lead: "Request the FDD and schedule an intro call to see how the New Dawn model fits your family’s plans.",
    call: (phone: string) => `Call ${phone}`,
  },
  disclaimer: {
    label: "Important disclaimer",
    body: "This page is for informational purposes only and is not an offer to sell or the solicitation of an offer to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal or immigration advice and does not guarantee any E-2 visa approval or any financial result. Prospective investors should consult independent legal, immigration, and financial advisors.",
  },
};

export default en;
