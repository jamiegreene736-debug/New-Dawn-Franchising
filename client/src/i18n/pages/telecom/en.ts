// English copy for the telecom (VoIP) page. The source of truth: every translation is typed against this object.
// Tile copy is keyed by the same ids the page uses for its data-testids and icons.
const en = {
  illustrative: "Illustrative",
  hero: {
    eyebrow: "Telecom",
    title: "A recurring-revenue business communications company.",
    titleSoft: "Yours to own and direct in the U.S.",
    subtitle:
      "Cloud-based voice, messaging, and connectivity services that businesses pay for every month — operated under your direction, built on enterprise-grade infrastructure, and structured to support a strong E-2 Treaty Investor petition.",
    e2Cta: "See how the E-2 pathway works",
    contactCta: "Speak with our team",
  },
  what: {
    eyebrow: "At a glance",
    title: "Managed cloud communications",
    titleSoft: "for U.S. businesses.",
    lead: "The New Dawn telecom franchise works in the communications services that businesses cannot operate without. As the owner-operator, your company delivers managed cloud communications to small and mid-sized businesses across the United States.",
  },
  stats: [
    { value: "Per seat", label: "Subscriptions are usually priced per user / seat, as monthly recurring revenue" },
    { value: "Monthly or multi-year", label: "The terms on which businesses subscribe to your communications services" },
    { value: "Two agreements", label: "End-customer service contracts, plus channel & reseller relationships" },
  ],
  services: {
    ucaas: {
      title: "Business VoIP / cloud phone systems (UCaaS)",
      desc: "Unified Communications as a Service: business phone, voicemail, mobile and desktop apps, and collaboration tools delivered over the internet on a per-seat subscription.",
    },
    sip: {
      title: "SIP trunking & connectivity",
      desc: "The underlying voice capacity businesses use to make and receive calls, typically billed per concurrent call path plus usage.",
    },
    ccaas: {
      title: "Contact center solutions (CCaaS)",
      desc: "Higher-value seats for companies that run inbound and outbound calling operations.",
    },
    messaging: {
      title: "Business messaging & digital fax",
      desc: "SMS / text, chat, and secure digital fax that integrate into existing workflows.",
    },
  },
  infrastructure: {
    eyebrow: "Infrastructure",
    title: "You are not building a phone network from scratch.",
    body: "The business operates on enterprise-grade carrier infrastructure provided through New Dawn's vendor relationships — so your company can focus on what creates value locally: acquiring business customers, onboarding and supporting them, and growing a book of recurring accounts.",
    // Generic illustration for the "not building a network" tile — no real data.
    panelTitle: "Who provides what",
    panelRows: [
      { label: "Carrier infrastructure", chip: "Vendor relationships" },
      { label: "Customer acquisition", chip: "Your company" },
      { label: "Onboarding and support", chip: "Your company" },
      { label: "Recurring accounts", chip: "Your company" },
    ],
  },
  contracts: {
    eyebrow: "Revenue",
    title: "A contract-based,",
    titleSoft: "recurring-revenue business.",
    lead: "That single fact is what makes telecom attractive both as an investment and as the foundation of an E-2 petition. Your company holds two complementary types of agreements.",
    endCustomer: {
      tag: "End customers",
      title: "End-customer service contracts",
      body: "Businesses subscribe to your communications services on monthly or multi-year terms. Each account is a recurring revenue stream:",
      subscriptionLabel: "Subscription component",
      subscriptionText: " — predictable monthly recurring revenue (MRR), usually priced per user / seat.",
      usageLabel: "Usage component",
      usageText: " — additional revenue from call volume, overage, and add-on services layered on top of the base subscription.",
    },
    channel: {
      tag: "Channel",
      title: "Channel & reseller relationships",
      body: "A portion of the business can be grown through Managed Service Providers (MSPs) and resellers who carry the end-customer relationship while your company supplies the underlying service — an efficient way to scale without proportionally scaling your own sales headcount.",
    },
    investorTitle: "Why this structure matters to an investor",
  },
  revenueReasons: {
    predictability: {
      title: "Predictability",
      desc: "Unlike a restaurant or retail store that starts from zero every morning, a telecom book of business renews automatically. Revenue is contracted, not hoped for.",
    },
    stickiness: {
      title: "Stickiness",
      desc: "Businesses rarely switch phone and communications providers casually — the switching friction is high, which supports strong customer retention.",
    },
    scalability: {
      title: "Scalability",
      desc: "Adding the next customer costs far less than acquiring the first. Margins improve as the recurring base grows.",
    },
    compounding: {
      title: "Compounding value",
      desc: "A company valued on recurring revenue becomes more valuable as that revenue base grows — which matters when you eventually want to demonstrate growth or exit.",
    },
  },
  e2: {
    eyebrow: "E-2 fit",
    title: "Built around what",
    titleSoft: "the E-2 visa actually requires.",
    // The lead sentence links "The E-2 visa process"; a language may leave leadBefore empty or fill it to reorder.
    leadBefore: "",
    leadLink: "The E-2 visa process",
    leadAfter:
      " requires more than money. It requires a business that is real and operating, an investment that is substantial and at risk, an investor who will develop and direct the enterprise, and a business that is not marginal — one with the capacity to generate more than a minimal living, typically by creating jobs and economic impact. The telecom vertical maps to each of these.",
    complianceNote:
      "Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by U.S. consular officers and USCIS based on each individual petition. The telecom vertical is structured to support — never to guarantee — a strong E-2 case.",
  },
  e2Fit: {
    "real-operating": {
      title: "Real and operating",
      desc: "This is an active services business with paying customers and live contracts from day one of operation — not an idle or speculative holding.",
    },
    "develop-direct": {
      title: "You develop and direct it",
      desc: "As owner and director you control hiring, customer strategy, vendor relationships, and growth, manage the bank account, and make the payments. New Dawn implements the day-to-day operations under your direction while you direct and develop the enterprise.",
    },
    substantial: {
      title: "Substantial investment",
      desc: "Your investment funds the operating company, its staffing, customer acquisition, and working capital — capital committed to a real, active enterprise.",
    },
    "not-marginal": {
      title: "Not marginal — it creates jobs",
      desc: "A recurring-revenue services business gives you a credible, scalable hiring story. Job creation and economic impact sit at the heart of a strong E-2 case.",
    },
  },
  jobs: {
    eyebrow: "U.S. jobs",
    title: "How the business creates American jobs.",
    titleSoft: "Headcount grows with the customer base.",
    lead: "E-2 petitions succeed in large part on the strength of their job-creation and economic-impact story. A managed communications business creates real, ongoing American roles as it grows its customer base.",
    note: "Because the business is recurring and scalable, headcount grows with the customer base — giving your petition a defensible, multi-year hiring trajectory rather than a one-time spike.",
  },
  jobRoles: {
    sales: {
      title: "Sales & account development",
      desc: "Acquiring new business customers and growing the recurring book.",
    },
    onboarding: {
      title: "Customer onboarding & implementation",
      desc: "Provisioning service and configuring systems for each new account.",
    },
    support: {
      title: "Technical support & customer success",
      desc: "The ongoing support that keeps recurring accounts renewing.",
    },
    operations: {
      title: "Operations & administration",
      desc: "Billing, vendor management, and back-office functions.",
    },
  },
  support: {
    eyebrow: "Support",
    title: "You are not doing this alone.",
    titleSoft: "Even if you are new to the U.S. market and to telecom.",
    lead: "New Dawn provides the franchise framework that lets an investor — including one new to the U.S. market and to telecom — operate with confidence.",
  },
  supportItems: {
    playbook: {
      title: "Established operating playbook & SOPs",
      desc: "A documented way of running the business so you can operate with confidence from day one.",
    },
    infrastructure: {
      title: "Vendor & infrastructure relationships",
      desc: "Enterprise-grade carrier infrastructure through New Dawn's vendor relationships — so you don't build a carrier from scratch.",
    },
    training: {
      title: "Onboarding, training & ongoing support",
      desc: "Structured onboarding and continued operational support as your customer base grows.",
    },
    marketing: {
      title: "Marketing & customer-acquisition support",
      desc: "Tools and guidance to help you find and win business customers in your market.",
    },
    systems: {
      title: "Back-office, systems & CRM tooling",
      desc: "Proprietary technology for pipeline, reporting, and the day-to-day operating cadence.",
    },
  },
  cta: {
    eyebrow: "Next step",
    title: "Build a real U.S. business.",
    titleSoft: "And a real U.S. immigration foundation.",
    lead: "The telecom vertical combines a durable, recurring-revenue business model with the job-creating, owner-directed profile that supports a strong E-2 Treaty Investor petition. Talk with our team about whether it's the right fit for you.",
    consult: "Schedule a consultation",
    call: (phone: string) => `Call ${phone}`,
  },
  disclaimer: {
    title: "Important disclaimer",
    body: "This page is for informational purposes only and is not legal or immigration advice. New Dawn Franchising is not a law firm and does not provide legal or immigration services. Eligibility for and approval of an E-2 Treaty Investor visa is determined solely by the U.S. Department of State and/or U.S. Citizenship and Immigration Services based on each applicant's individual circumstances; no outcome is guaranteed. Prospective franchisees should consult independent qualified immigration counsel. This is not a franchise offering. A franchise offering is made only by Franchise Disclosure Document. Financial and operational results vary; nothing herein is a guarantee of revenue, profit, employment levels, or business success.",
  },
};

export default en;
