// English copy for /request-fdd. The source of truth: every translation is typed against this object.
//
// COMPLIANCE (FTC Franchise Rule): this page must never state, imply, summarize, estimate or
// chart any earnings, revenue or income figures, in any language. Keep every translation
// framed as "Request the FDD" / "review our Item 19".
import countryNames from "../contact/countries/en";

const en = {
  // Banner above the hero; `link` goes to /partner-review.
  partnerBanner: {
    before: "Reviewing options for a client? ",
    link: "Start with the professional review guide",
    after: ".",
  },

  eyebrow: "Franchise Disclosure Document",
  title: "Request the Franchise Disclosure Document.",
  titleSoft: "Read it with your own advisors.",
  subtitle: "Review the full FDD, including our Item 19 Financial Performance Representation.",

  success: {
    title: "Thank you — we'll send your FDD and follow up shortly.",
    body: "While you wait, download our investor brochure for a quick overview of the opportunity.",
    brochureLabel: "Download the investor brochure",
  },

  form: {
    fullNameLabel: "Full name *",
    fullNamePlaceholder: "Your name",
    emailLabel: "Email *",
    phoneLabel: "Phone (optional)",
    countryLabel: "Country of citizenship *",
    selectCountry: "Select country…",
    submit: "Request the FDD",
    submitting: "Submitting…",
    note: "Submitting this form requests franchise information; it is not legal or immigration advice.",
  },

  countryNames,

  errors: {
    fullName: "Please enter your full name.",
    emailRequired: "Please enter your email.",
    emailInvalid: "Please enter a valid email address.",
    country: "Please select your country of citizenship.",
  },

  toasts: {
    checkTitle: "Please check the form",
    checkDescription: "A few fields need your attention.",
    errorTitle: "Couldn't submit",
    // Used only when the server sends no message of its own.
    errorFallback: "Something went wrong",
    errorDescription: "Please try again or email us directly.",
  },

  intro: {
    title: "What is the FDD?",
    body: "The Franchise Disclosure Document (FDD) is the formal disclosure a franchisor provides under the FTC Franchise Rule. It covers the investment, fees, obligations, the relationship between you and New Dawn Franchising, and our Item 19 Financial Performance Representation — the detailed information you need to evaluate the opportunity with your own advisors.",
  },

  nextTitle: "What happens next",
  nextSteps: [
    "We send you the FDD plus a franchise overview",
    "We confirm your treaty country and investment timeline",
    "We schedule a short intro call to answer your questions",
  ],

  // `before` and `after` surround the phone link; either may be empty.
  call: { title: "Prefer to call?", before: "Reach us at ", after: "" },
  office: { title: "Our office" },

  disclaimer: {
    title: "Important disclaimer",
    body: "This page is for informational purposes only and is not an offer to sell or the solicitation of an offer to buy a franchise. Franchises are offered solely through a Franchise Disclosure Document in compliance with the FTC Franchise Rule and applicable state law, and only in states where New Dawn Franchising is registered, exempt, or otherwise authorized. New Dawn Franchising does not provide legal or immigration advice and does not guarantee any E-2 visa approval or any financial result. Prospective investors should consult independent legal, immigration, and financial advisors.",
  },
};

export default en;
