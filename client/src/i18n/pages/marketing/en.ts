// English copy for the marketing page. The source of truth: every translation is typed against this object.
// Tile and step copy is keyed by the same ids the page uses for its data-testids and icons.
const en = {
  illustrative: "Illustrative",
  hero: {
    eyebrow: "Included with your franchise",
    title: "Your marketing engine.",
    titleSoft: "Built for New Dawn franchisees.",
    subtitle:
      "A marketing department in one portal, powered by proprietary technology built exclusively for New Dawn franchisees. Our systems automate campaigns, generate content, and optimize your outreach — with a human touch — so you can grow your property management portfolio without becoming a marketing expert.",
    howCta: "See how it works",
    loginCta: "Open the marketing academy",
    phonePrompt: "Prefer the phone?",
    call: (phone: string) => `Call ${phone}`,
  },
  portal: {
    eyebrow: "The portal",
    title: "One portal.",
    titleSoft: "Every marketing channel.",
    lead: "Your proprietary franchise marketing academy is your command center for growing your business. Our technology works across every channel — from email campaigns to social media content — and is built exclusively for New Dawn franchisees. Access it through the login page or the Apple app — everything syncs in real time.",
  },
  channels: {
    scraping: {
      title: "Homeowner data scraping",
      desc: "Source potential clients by scraping data for homeowners within your designated territory. Build targeted lead lists from your portal.",
    },
    "email-drip": {
      title: "Automated email drip campaigns",
      desc: "Launch cold email drip campaigns that nurture homeowner leads over time with automated follow-ups, all managed from your portal.",
    },
    sms: {
      title: "SMS & text outreach",
      desc: "Reach homeowners directly via automated text campaigns. Personalized messaging at scale with full tracking and compliance built in.",
    },
    social: {
      title: "Social media AI content",
      desc: "Our AI generates and posts engaging content on Facebook, X (Twitter), and YouTube — keeping your brand active and visible with minimal effort from you.",
    },
    mailers: {
      title: "Physical mailers",
      desc: "Coordinate physical direct-mail campaigns targeting homeowners in your territory. The portal manages design, printing, and distribution.",
    },
    ppc: {
      title: "Pay-per-click advertising",
      desc: "Run targeted PPC campaigns to reach both homeowners and real estate agents. Optimized bidding and targeting handled through the portal.",
    },
  },
  features: {
    eyebrow: "Built for you",
    title: "More than software.",
    titleSoft: "A full marketing team.",
    lead: "The portal doesn't just give you tools — it gives you intelligence, strategy, and support around the clock.",
  },
  featureItems: {
    "ai-recs": {
      title: "Intelligent campaign recommendations",
      desc: "The portal actively suggests new campaigns to launch and recommends optimizations to improve your existing campaigns based on real performance data.",
    },
    analytics: {
      title: "Full analytics dashboard",
      desc: "Track every lead, campaign, and conversion. See exactly what's working and where to invest more — all in one place.",
    },
    "mobile-app": {
      title: "Apple app for on-the-go",
      desc: "Review leads, respond to inquiries, and manage campaigns on the go with our dedicated Apple app.",
    },
    "agent-referral": {
      title: "Real estate agent referral program",
      desc: "Agents earn a referral fee for every homeowner they send your way. Everything is tracked and managed inside your portal automatically.",
    },
    "ai-human": {
      title: "AI + human touch",
      desc: "We don't just automate — we blend AI efficiency with experienced marketing professionals who ensure quality and strategy at every step.",
    },
    "support-247": {
      title: "24/7 strategy support",
      desc: "Our team is available around the clock to advise on campaign strategies, troubleshoot issues, and help you plan your next move.",
    },
  },
  // Illustrative "product UI" panels on two feature tiles — generic rows, no real data.
  panels: {
    recommendations: {
      title: "Recommendations",
      rows: [
        { label: "Launch a new campaign", chip: "Suggested" },
        { label: "Optimize an existing campaign", chip: "Suggested" },
        { label: "Email drip campaign", chip: "Running" },
      ],
    },
    dashboard: {
      title: "Dashboard",
      rows: [
        { label: "Leads", chip: "Tracked" },
        { label: "Campaigns", chip: "Tracked" },
        { label: "Conversions", chip: "Tracked" },
      ],
    },
  },
  how: {
    eyebrow: "How it works",
    title: "From portal",
    titleSoft: "to signed contract.",
  },
  steps: {
    "step-login": {
      tag: "Log in",
      title: "Log in to your marketing academy",
      desc: "Access your dashboard through the website login or the Apple app.",
    },
    "step-choose": {
      tag: "Choose",
      title: "Choose your campaign",
      desc: "Pick from email drips, SMS, social media, mailers, PPC, or agent referrals — or let the AI recommend the best mix for your territory.",
    },
    "step-launch": {
      tag: "Launch",
      title: "Launch & automate",
      desc: "Set your campaigns live. The AI handles scheduling, follow-ups, and content generation while you focus on your business.",
    },
    "step-track": {
      tag: "Track",
      title: "Track & optimize",
      desc: "Monitor leads, conversions, and ROI in real time. The portal suggests tweaks to maximize your results.",
    },
    "step-close": {
      tag: "Close",
      title: "Close new contracts",
      desc: "Convert inbound leads into signed property management contracts with support from our team whenever you need it.",
    },
  },
  realEstate: {
    eyebrow: "Real estate sales",
    title: "Generate real estate leads too.",
    titleSoft: "The same academy, for buyers and sellers.",
    lead: "The same marketing academy works for finding buyers and sellers — not just property management clients. You can earn additional income through our brokerage.",
    cta: "Learn about real estate sales",
  },
  realEstateItems: {
    "re-find": {
      title: "Find buyers & sellers",
      desc: "Use the same lead generation tools to find people looking to buy or sell homes in El Paso and surrounding areas.",
    },
    "re-drip": {
      title: "Real estate drip campaigns",
      desc: "Launch automated email and text campaigns targeted at potential home buyers and sellers in your market.",
    },
    "re-ppc": {
      title: "PPC for real estate",
      desc: "Run pay-per-click campaigns targeting home buyers and sellers. The portal handles targeting and optimization.",
    },
  },
  cta: {
    eyebrow: "Next step",
    title: "See it in action.",
    titleSoft: "Log in, or ask us for a walkthrough.",
    lead: "The marketing academy is included with every franchise. Log in to explore, or contact us for a walkthrough.",
    login: "Log in to the portal",
    walkthrough: "Request a walkthrough",
  },
};

export default en;
