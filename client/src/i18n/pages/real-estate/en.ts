// English copy for the real estate page (/real-estate). The source of truth: every translation is
// typed against this object. Tile copy is keyed by the ids the page uses for its data-testids and
// icons. Brand names (New Dawn, Star Spangled Banner Realty, New Dawn Franchising Group of
// Companies™) render in the page inside translate="no" spans; the fields around them are the words
// on either side, so a language can reorder the sentence.
const en = {
  hero: {
    eyebrow: "For franchise owners",
    title: "Real estate sales, through our brokerage.",
    titleSoft: "Become a licensed agent, or refer leads.",
    // "As a [New Dawn] franchise owner, … with [Star Spangled Banner Realty] — the brokerage arm of the
    // [New Dawn Franchising Group of Companies™]. Become …"
    subtitle: {
      beforeNewDawn: "As a ",
      beforeRealty: " franchise owner, you can earn additional income through real estate sales with ",
      beforeGroup: " — the brokerage arm of the ",
      afterGroup:
        ". Become a licensed agent or simply refer buyer and seller leads and earn a commission on every closed deal.",
    },
    howItWorks: "See how it works",
    contact: "Contact our team",
    preferPhone: "Prefer the phone?",
  },
  call: (phone: string) => `Call ${phone}`,
  paths: {
    eyebrow: "Two paths",
    title: "Choose how you take part.",
    titleSoft: "Get licensed, or refer leads.",
    lead: "Whether you want to become a licensed agent or simply refer leads, there is a path that fits your goals.",
    items: {
      "become-agent": {
        tag: "Agent",
        title: "Become a licensed real estate agent",
        desc: "Join our brokerage and get your real estate license with our support. You will have access to experienced mentors, marketing tools, and a proven system to start earning commissions on home sales in the El Paso area and beyond.",
      },
      "refer-leads": {
        tag: "Referral",
        title: "Refer leads and earn commissions",
        desc: "Not interested in getting licensed? Simply refer buyers and sellers to our brokerage and earn a referral commission on every closed deal. Our marketing academy can help you find leads — you just send them our way.",
      },
    },
    licensingChip: "We help you get licensed",
  },
  brokerage: {
    eyebrow: "Our brokerage",
    title: "Join an established brokerage.",
    titleSoft: "Star Spangled Banner Realty.",
    // "[Star Spangled Banner Realty] brings over a decade …"
    lead: {
      beforeRealty: "",
      afterRealty:
        " brings over a decade of experience, dozens of experienced agents, and the proprietary tools you need to succeed in Texas real estate.",
    },
    // Stat strip — facts repeated from the brokerage tiles below.
    stats: [
      { value: "Over 10 years", label: "Of experience in the Texas real estate market" },
      { value: "Dozens", label: "Of experienced agents on the team" },
      { value: "Two paths", label: "Become a licensed agent, or refer leads" },
    ],
    benefits: {
      experience: {
        title: "Star Spangled Banner Realty",
        desc: "Our brokerage, Star Spangled Banner Realty, has over 10 years of experience in the Texas real estate market, with a proven track record of successful transactions.",
      },
      agents: {
        title: "Dozens of experienced agents",
        desc: "Join a team of seasoned professionals who can mentor you, share strategies, and help you grow your real estate career from day one.",
      },
      licensing: {
        title: "Licensing support",
        desc: "Want to become a licensed agent? We provide guidance and support through the licensing process so you can get started as quickly as possible.",
      },
      marketing: {
        title: "Marketing academy access",
        desc: "Use the same powerful marketing academy included with your franchise to generate real estate leads — buyers and sellers in El Paso and surrounding areas.",
      },
      revenue: {
        title: "Additional revenue stream",
        desc: "Real estate sales create a second income stream alongside your property management franchise. Diversify your earnings and grow your business.",
      },
      "referral-commission": {
        title: "Referral commissions",
        desc: "Even without a license, you earn a referral commission every time a lead you provide results in a closed transaction.",
      },
    },
  },
  how: {
    eyebrow: "Getting started",
    title: "How it works,",
    titleSoft: "on either path.",
    steps: {
      "step-choose": {
        tag: "Choose",
        title: "Choose your path",
        desc: "Decide if you want to become a licensed agent through our brokerage or simply refer leads for a commission.",
      },
      "step-setup": {
        tag: "Set up",
        title: "Get set up",
        desc: "If you choose the agent path, we help you through the licensing process. If you choose referrals, you can start immediately.",
      },
      "step-portal": {
        tag: "Market",
        title: "Use the marketing academy",
        desc: "Generate leads for buyers and sellers in the El Paso area and surrounding markets using your franchise marketing academy.",
      },
      "step-earn": {
        tag: "Close or refer",
        title: "Close deals or refer leads",
        desc: "As an agent, handle transactions and earn full commissions. As a referral partner, send leads to our brokerage and earn a referral fee on every closed deal.",
      },
    },
  },
  marketing: {
    eyebrow: "Marketing academy",
    title: "Your marketing academy",
    titleSoft: "works for real estate too.",
    body: "The same franchise marketing academy that helps you find property management clients can also generate leads for people looking to buy or sell homes in El Paso and the surrounding areas. Use email drip campaigns, PPC ads, social media, and more to find motivated buyers and sellers — all from the same dashboard.",
    cta: "Explore the marketing academy",
    // Generic illustration for the marketing-academy tile — no real data.
    panelTitle: "Campaigns",
    illustrative: "Illustrative",
    panelRows: [
      { label: "Email drip campaign", chip: "Running" },
      { label: "PPC ads", chip: "Running" },
      { label: "Social media", chip: "Scheduled" },
    ],
  },
  cta: {
    eyebrow: "Next step",
    title: "Add real estate to your franchise.",
    titleSoft: "As an agent, or by referring leads.",
    lead: "Whether you want to become an agent or refer leads for a commission, our team will help you get started.",
    getStarted: "Get started",
  },
};

export default en;
