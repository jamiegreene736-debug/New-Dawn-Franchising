// English copy for the Insurance franchise page. The source of truth: every translation is typed against this object.
// Icons, tile ids, hrefs, data-testids, the phone number and the $225,000 figure in the investment table stay in
// the page. Tile copy is keyed by the page's stable tile ids, so a missing or misspelt tile fails the type check.
//
// TODO(client) notes from the page apply here too: lines of business, agency structure, commission components,
// job roles and the producer-licensing copy must match the FDD before publish. Change the English first, then
// every translation.

/** Rows of an illustrative "product UI" panel: [label, status chip]. */
type PanelRows = Array<[label: string, chip: string]>;

const en = {
  illustrative: "Illustrative",
  whyE2Label: "Why this matters for E-2:",
  requestFdd: "Request the FDD",

  hero: {
    eyebrow: "Insurance",
    title: "A recurring-revenue insurance agency.",
    titleSoft: "You direct it. Our licensed team implements it.",
    subtitle:
      "A real, operating U.S. insurance agency built around a renewing book of business. It is structured so you own and direct the enterprise, managing the bank account, making the payments, and making the key decisions, while New Dawn's licensed team implements the day-to-day operations under your direction, exactly as the E-2 visa requires.",
    seeHow: "See how it works",
    talkFirst: { before: "Prefer to talk first? ", link: "Schedule an intro call", after: "" },
  },

  glance: {
    eyebrow: "At a glance",
    title: "An insurance agency.",
    soft: "Built on recurring commission revenue.",
    lead: "The New Dawn Insurance franchise operates as an insurance agency — selling and servicing policies on behalf of established carriers and earning commission revenue on the policies it places and keeps in force. It is a genuine operating enterprise with documented systems, licensed staffing, supervisory control, and renewal-ready reporting.",
    stats: [
      { value: "From $225,000", label: "Franchise investment" },
      {
        value: "Every renewal",
        label: "Each policy earns commission again at each renewal, for as long as the client stays insured",
      },
      { value: "Licensed team", label: "The regulated activities are performed by licensed producers" },
    ],
    tiles: {
      recurring: {
        title: "Recurring revenue, not one-time sales",
        desc: "Every policy your agency writes earns commission again at each renewal for as long as the client stays insured — income that compounds rather than restarting from zero each year.",
      },
      systems: {
        title: "Documented, supervised systems",
        desc: "Licensed producers, documented operating systems, compliant supervision, and owner-level reporting dashboards give the enterprise the structure that supports a credible E-2 business.",
      },
      retention: {
        title: "A sticky, high-retention book",
        desc: "High client retention produces predictable, compounding commission income year after year — a renewing book of business rather than seasonal swings.",
      },
    },
  },

  contracts: {
    eyebrow: "Revenue",
    title: "Two layers of contracts,",
    soft: "working together.",
    lead: "The Insurance vertical earns money through carrier appointments upstream and client policies downstream — the combination that turns each sale into compounding, renewable income.",
    upstream: {
      tag: "Upstream",
      title: "Carrier appointments",
      body: "New Dawn maintains the agency relationships and carrier appointments that allow the franchise to represent and sell insurance products. Your franchise sells under these established appointments — so you start with credible products and competitive options rather than building carrier relationships from scratch.",
    },
    downstream: {
      tag: "Downstream",
      title: "Client policies",
      body: "Each policy your agency writes generates commission revenue — at issue and again at every renewal — for as long as the client stays insured.",
    },
    commissions: {
      "new-business": {
        title: "New-business commission",
        desc: "Earned when a policy is first written — typically a percentage of first-year premium.",
      },
      renewal: {
        title: "Recurring renewal commission",
        desc: "Earned each time the policy renews, for as long as the client stays insured. This is the compounding core of the model.",
      },
      contingent: {
        title: "Contingent / bonus commissions",
        desc: "Where applicable, carriers may pay additional commissions based on volume or retention performance.",
      },
    },
    book: {
      eyebrow: "The growth metric",
      title: "The book of business",
      body: "In insurance, the asset that builds value is the “book of business” — the policies in force and the clients behind them. Because renewal commissions recur and high retention compounds, the agency builds a base of predictable annual income that grows as the book grows, rather than restarting from zero each year. Retention rate is the key driver of value.",
      // Generic illustration — no real data.
      panelTitle: "Book of business",
      panelRows: [
        ["Policy 1", "In force"],
        ["Policy 2", "Renewed"],
        ["Policy 3", "In force"],
        ["Policy 4", "New business"],
      ] as PanelRows,
    },
    e2Note:
      "Recurring commission revenue across a renewing book of business demonstrates that the enterprise is real, active, and capable of generating more than a marginal living — and it produces a clean, auditable record of ongoing business activity that supports visa renewals.",
  },

  operations: {
    eyebrow: "Who does what",
    title: "You direct the business.",
    soft: "New Dawn's licensed team implements the day-to-day operations.",
    lead: "You are the owner and director. New Dawn implements the day-to-day operations under your direction so you maintain executive control without being buried in daily minutiae. You set direction, review performance, approve key decisions, manage the bank account, and make the payments while the licensed team implements the regulated, day-to-day work. This is the “own and direct” structure the E-2 visa is built around. New Dawn does not own, control, or direct your business.",
    owner: {
      eyebrow: "Owner",
      title: "You direct",
      items: [
        "Set direction and strategy",
        "Approve key decisions and major expenditures",
        "Manage the bank account and make the payments",
        "Direct hiring",
        "Supervise performance through your owner dashboard",
      ],
    },
    newDawn: {
      eyebrow: "New Dawn",
      title: "Our licensed team handles, under your direction",
      items: [
        "Quoting and sales",
        "Account management and customer service",
        "Policy processing",
        "Carrier relationships, licensing compliance, and reporting",
      ],
    },
    tiles: {
      teams: {
        title: "Licensed local teams",
        desc: "Day-to-day execution — quoting, sales, account management, customer service, and policy processing — is handled by licensed producers and support staff in your market.",
      },
      technology: {
        title: "Proprietary technology",
        desc: "Quoting and sales workflows, client communication, policy servicing, renewals, marketing, and lead generation that run around the clock.",
      },
      dashboards: {
        title: "Owner dashboards",
        desc: "Real-time visibility into policies in force, new business, renewals, retention, commission revenue, and staffing — the information you use to supervise and decide.",
      },
      "back-office": {
        title: "Compliant supervision & back-office",
        desc: "Coordinated carrier relationships, licensing compliance, and reporting so you keep executive control without being buried in daily minutiae.",
      },
    },
    licensing: {
      title: "Licensing handled for you.",
      body: "Insurance sales are state-regulated and performed by licensed producers. New Dawn structures each agency so the regulated activities are carried out under appropriate producer and agency licensing — so you can focus on directing the business.",
    },
  },

  jobs: {
    eyebrow: "U.S. jobs",
    title: "How the business creates American jobs.",
    soft: "As the book of business grows, the team grows with it.",
    lead: "A New Dawn Insurance franchise is staffed to operate as a real, regulated business, which means it employs people in the United States. As the book of business grows, the team grows with it. A typical operation supports roles such as:",
    tiles: {
      producers: {
        title: "Licensed insurance producers / agents",
        desc: "Quote, sell, and advise clients — the regulated, revenue-generating front line.",
      },
      "account-managers": {
        title: "Account managers",
        desc: "Own client relationships and drive the renewals that compound the book.",
      },
      service: {
        title: "Customer service representatives",
        desc: "Policy servicing and day-to-day client support that keeps retention high.",
      },
      admin: {
        title: "Administrative & processing staff",
        desc: "Policy processing, documentation, and the day-to-day back office.",
      },
    },
    e2Note:
      "One of the central E-2 requirements is that the business not be “marginal” — it must do more than provide a minimal living for the investor's family. An insurance agency that employs U.S. workers (including licensed producers) and generates recurring commission revenue directly addresses this, contributing to the local economy and demonstrating the enterprise's real economic impact.",
  },

  why: {
    eyebrow: "E-2 fit",
    title: "Why insurance works for E-2 investors.",
    soft: "A real, operating, owner-directed business.",
    lead: {
      before: "The vertical maps to what ",
      link: "the E-2 visa process",
      after:
        " actually requires — a real, operating, owner-directed business that is substantial and not marginal. Backed by in-house E-2 immigration, finance, and legal professionals, and part of the New Dawn Franchising Group of Companies™.",
    },
    tiles: {
      "own-direct": {
        title: "You own and direct a real operating business",
        desc: "The foundation of a strong E-2 petition — a genuine, active, regulated enterprise under your direction.",
      },
      recurring: {
        title: "Recurring revenue, not one-time sales",
        desc: "Renewal commissions that compound as your book of business grows and retains.",
      },
      retention: {
        title: "Sticky, high-retention income",
        desc: "Once written, a well-serviced policy renews year after year.",
      },
      jobs: {
        title: "Creates U.S. jobs",
        desc: "Including licensed producers — helps demonstrate the enterprise is not marginal and contributes to the local economy.",
      },
      auditable: {
        title: "Auditable management trail",
        desc: "Owner dashboards and reporting create a clean record of your active oversight, supporting visa renewals.",
      },
      direct: {
        title: "You direct; licensed teams execute",
        desc: "Licensed local teams handle the regulated, day-to-day execution while you set strategy, approve key decisions, and supervise performance through your owner dashboard — executive control without the daily minutiae.",
      },
      technology: {
        title: "Proprietary technology included",
        desc: "Built for E-2 investor oversight — not off-the-shelf software.",
      },
      control: {
        title: "You hold financial control",
        desc: "You control the agency's bank accounts, approve major expenditures, and direct hiring and strategy — the substantive 'develop and direct' role the E-2 visa requires.",
      },
      capital: {
        title: "Structured to meet E-2 capital requirements",
        desc: "Franchise investment from $225,000, backed by in-house E-2 immigration, finance, and legal professionals.",
      },
    },
    compliance:
      "Purchasing a franchise does not guarantee E-2 approval. Eligibility and approval are determined solely by U.S. consular officers and USCIS based on each individual petition. The Insurance vertical is structured to support — never to guarantee — a strong E-2 case.",
  },

  how: {
    eyebrow: "How it works",
    title: "From investment",
    soft: "to a growing book of business.",
    steps: [
      {
        tag: "Invest",
        title: "Invest in your insurance franchise",
        desc: "Acquire your New Dawn Insurance franchise starting at $225,000. The structured investment is designed to meet E-2 visa capital requirements and gives you a real, operating business.",
        panel: {
          title: "What it covers",
          rows: [
            ["Franchise license", "Covered"],
            ["Training", "Covered"],
            ["Technology platform access", "Covered"],
            ["Operational setup", "Covered"],
          ] as PanelRows,
        },
      },
      {
        tag: "Apply",
        title: "Apply for your E-2 visa",
        desc: "Our partner immigration attorneys guide you through the application. You own and direct a legitimate U.S. insurance agency — the foundation of your petition.",
        panel: {
          title: "E-2 application",
          rows: [
            ["Your role", "Owner and director"],
            ["Application guidance", "Partner attorneys"],
            ["Decision", "Consular officers and USCIS"],
          ] as PanelRows,
        },
      },
      {
        tag: "Launch",
        title: "Local teams launch operations",
        desc: "Approved, licensed operating teams handle quoting, sales, and policy servicing while you oversee performance through your owner dashboard.",
        panel: {
          title: "Day-to-day",
          rows: [
            ["Quoting", "Licensed team"],
            ["Sales", "Licensed team"],
            ["Policy servicing", "Licensed team"],
            ["Performance oversight", "You"],
          ] as PanelRows,
        },
      },
      {
        tag: "Grow",
        title: "Grow your book of business",
        desc: "As your policies in force and renewal commission income grow, you scale the team, build equity, and maintain executive control.",
        panel: {
          title: "Owner dashboard",
          rows: [
            ["Policies in force", "Real-time"],
            ["New business", "Real-time"],
            ["Renewals", "Real-time"],
            ["Commission revenue", "Real-time"],
          ] as PanelRows,
        },
      },
    ],
  },

  investment: {
    eyebrow: "Investment",
    title: "A substantial, at-risk investment.",
    soft: "Structured for E-2.",
    amountLabel: "Franchise investment from",
    coversLabel: "What it covers",
    coversBody:
      "Your franchise license, training, technology platform access, and operational setup. Financing options are available through affiliated lending partners.",
    requirementLabel: "E-2 requirement",
    requirementBody:
      "The E-2 visa requires a substantial, at-risk investment in a U.S. business. The Insurance vertical is structured specifically to meet this requirement. Full details are provided in the Franchise Disclosure Document (FDD).",
  },

  fit: {
    eyebrow: "Fit",
    title: "Is this the right vertical for you?",
    soft: "We compare all three during discovery.",
    likely: {
      eyebrow: "A likely fit",
      title: "Insurance tends to fit investors who…",
      items: [
        "Want a recurring-revenue business with sticky, high-retention income",
        "Are comfortable directing a sales-and-service operation with a licensed team",
        "Value a regulated, established business category with durable demand",
      ],
    },
    notSure: {
      eyebrow: "One of three New Dawn verticals",
      title: "Not sure yet?",
      body: "During discovery, we compare Insurance against Property Management and Telecom based on your goals, market fit, investment preferences, and E-2 strategy, and walk you through the strongest fit.",
    },
  },

  faq: {
    eyebrow: "FAQ",
    title: "Insurance,",
    soft: "answered.",
    // Also published as FAQPage structured data (JSON-LD) for the active locale.
    items: [
      {
        q: "What does the Insurance franchise actually sell?",
        a: "The agency sells and services insurance policies on behalf of established carriers under New Dawn's agency appointments. The specific lines of business are detailed during discovery and in the Franchise Disclosure Document.",
      },
      {
        q: "Where does the recurring revenue come from?",
        a: "Each policy earns a commission when written and a renewal commission every time it renews. Because well-serviced policies retain at high rates, the book of business produces compounding annual income as it grows.",
      },
      {
        q: "Do I have to be a licensed insurance agent myself?",
        a: "Insurance is a regulated, licensed business, and the regulated activities are performed by licensed producers. You direct the business and supervise performance; licensed team members carry the producer licensing. New Dawn structures each agency so operations are conducted in compliance with applicable state licensing requirements.",
      },
      {
        q: "Do I have to run the day-to-day myself?",
        a: "No. You are the owner and director. New Dawn's licensed local team implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.",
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
        a: "Insurance franchise investment starts at $225,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.",
      },
    ],
  },

  cta: {
    eyebrow: "Next step",
    title: "Direct a recurring-revenue insurance agency in the U.S.",
    soft: "Start with the FDD and an intro call.",
    lead: "Request the FDD and schedule an intro call to see whether the Insurance vertical fits your E-2 goals.",
    call: (phone: string) => `Call ${phone}`,
  },

  disclaimer: {
    heading: "Important disclaimer",
    body: "This page is for informational purposes only and is not an offer to sell or the solicitation of an offer to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal, immigration, or insurance advice and does not guarantee any E-2 visa approval or any financial result. Insurance products are offered only through appropriately licensed entities and producers. Prospective investors should consult independent legal, immigration, and financial advisors.",
  },
};

export default en;
