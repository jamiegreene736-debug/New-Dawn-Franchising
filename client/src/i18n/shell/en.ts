// English copy for the site shell: header, mega menus, mobile drawer, footer, chat
// widget, the homepage layout chrome and the discovery-call button. The source of
// truth: every translation is typed against this object.
//
// Nav labels are keyed by the nav item ids in components/site-shell.tsx (which also
// feed the data-testids), so the component keeps hrefs and ids and reads labels here.
const en = {
  common: {
    language: "Language",
    bookDiscoveryCall: "Book a discovery call",
  },
  brand: {
    logoAlt: "New Dawn Franchising logo",
    homeLabel: "New Dawn Franchising home",
    tagline: "A new chapter. A business of your own.",
  },
  header: {
    mainNavLabel: "Main navigation",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },
  menus: {
    /** Heading of the first column in the Franchise mega menu. */
    overview: "Overview",
    groups: {
      franchise: "Franchise",
      about: "About",
      more: "More",
    },
    sections: {
      businesses: "Businesses",
      services: "Services",
    },
    links: {
      home: "Home",
      "e2-visa-franchise": "E-2 visa franchise",
      e2: "Why E-2?",
      "e2-process": "E-2 visa process",
      process: "Franchise process",
      territories: "Territories",
      "property-management": "Property management",
      "pool-service": "Pool service",
      "eb-5": "EB-5 portfolio",
      "other-businesses": "Compare franchise models",
      marketing: "Marketing",
      "real-estate": "Real estate",
      "request-fdd": "Request FDD",
      about: "About us",
      team: "Meet the team",
      "why-new-dawn": "What makes us different",
      blog: "Blog",
      contact: "Contact",
      attorneys: "For attorneys",
      partners: "For brokers",
      quiz: "Quiz",
      legal: "Legal & disclaimers",
      login: "Log in",
    },
  },
  mobileDrawer: {
    title: "Menu",
    emailUs: "Email us",
  },
  footer: {
    companyHeading: "Company",
    partnersHeading: "Partners",
    /** Qualifies the homepage's New York hero photo and its approval figures. */
    homeNote:
      "New York imagery expresses arrival in America and does not represent an available franchise territory. Past outcomes do not guarantee future visa approval, and timelines vary by country and consulate.",
    rightsReserved: "All rights reserved.",
    privacy: "Privacy Policy",
    terms: "Terms & Conditions",
    legal: "Legal & Disclaimers",
    facebookLabel: "New Dawn Franchising on Facebook",
  },
  newsletter: {
    title: "Stay updated",
    description:
      "Get the latest franchise news, E-2 visa updates, and industry insights delivered to your inbox.",
    placeholder: "Enter your email",
    subscribe: "Subscribe",
    success: "You're signed up! We'll keep you updated with the latest news.",
    invalidEmail: "Please enter a valid email address",
    error: "Something went wrong. Please try again.",
  },
  // Surfaced on every page (consistent with the fuller Terms & Conditions §1–§2).
  // Covers: (1) franchise / FTC Franchise Rule "not an offer" + FDD + registration
  // states; (2) not a law firm / no legal, immigration, tax or financial advice +
  // E-2 visa never guaranteed (decided solely by DOS & USCIS); (3) consult your own
  // attorneys/advisors, no warranty, earnings are illustrative only.
  legal: {
    heading: "Legal Disclaimer",
    readFull: "Read the full disclaimer",
    hideFull: "Hide the full disclaimer",
    lead: "This website is for general information only — it is not an offer to sell a franchise, and it is not legal, immigration, tax, or financial advice.",
    paragraphs: [
      "The information on this site is provided for general informational and educational purposes only and is not an offer to sell, or a solicitation of an offer to buy, a franchise. A franchise is offered and sold only through a Franchise Disclosure Document (FDD) that complies with the FTC Franchise Rule (16 CFR Part 436) and applicable state franchise laws. Certain states regulate the offer and sale of franchises and require registration or filing; New Dawn Franchising will offer or sell a franchise only in states where we are registered or exempt, and only after we have met applicable pre-sale registration, filing, and disclosure requirements and delivered the FDD as required by law.",
      "New Dawn Franchising LLC is a franchisor, not a law firm. Nothing on this site is legal, immigration, tax, or financial advice, and no attorney-client or other professional relationship is created by using the site or contacting us. We do not provide immigration services and do not form your legal entity — your own attorney does. E-2 treaty investor visa information is general and educational only; immigration laws and qualifying treaty countries change over time. E-2 eligibility and approval are determined solely by the U.S. government (Department of State consular officers, and USCIS for change or extension of status), never by us, and a visa is never guaranteed.",
      "Before making any investment or visa-related decision, you should retain your own licensed U.S. immigration attorney and qualified tax and financial advisors, and conduct your own independent due diligence. Information is provided “as is,” may be incomplete or out of date, and we make no warranty as to its accuracy or completeness. Any income, earnings, results, or performance figures are illustrative only and are not guarantees of future results; individual outcomes vary.",
    ],
    /** "See our full <Terms & Conditions> for complete disclosures." */
    seeFull: {
      before: "See our full ",
      link: "Terms & Conditions",
      after: " for complete disclosures.",
    },
  },
  chat: {
    greeting: "Hey! 👋 Dylan here — what can I help you with today?",
    techError:
      "Hey, seems like I'm having a quick tech moment 😅 Try WhatsApp or leave me a message below!",
    /** Shown on the button that replaces a Calendly link in a chat reply. */
    bookCallWithDylan: "📅 Book a Call with Dylan →",
    repliesInstantly: "Typically replies instantly",
    closeChat: "Close chat",
    typing: "Dylan is typing…",
    messagePlaceholder: "Message Dylan…",
    messageLabel: "Message Dylan",
    send: "Send",
    continueOnWhatsApp: "Continue on WhatsApp",
    leaveMessage: "Leave a Message",
    namePlaceholder: "Your name *",
    emailPlaceholder: "Email address *",
    phonePlaceholder: "Phone number (optional)",
    briefMessagePlaceholder: "Brief message… *",
    leaveError: "Your message could not be sent. Please try again.",
    sendMessage: "Send Message",
    thanks: "Thanks! Dylan will call you back shortly. 😊",
    chatWithUs: "Chat with us",
    /** Prefilled WhatsApp text, quoting the visitor's last chat message. */
    whatsappAbout: (message: string) => `Hi Dylan! I was just chatting about: "${message}"`,
    whatsappDefault: "Hi! I'm interested in the New Dawn Franchise opportunity.",
  },
  layout: {
    skipToContent: "Skip to content",
    talkWithTeam: "Talk with our team",
  },
  discoveryCall: {
    chooseTimeWithDylan: "Choose a time with Dylan",
  },
};

export default en;
