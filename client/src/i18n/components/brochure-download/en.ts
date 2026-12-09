// English copy for the brochure download dialog. The source of truth: every translation is typed against this object.
// The trigger button's label lives in trigger.ts (bundled, so the button never waits for this file).
const en = {
  kinds: {
    investor: {
      title: "Download the investor brochure",
      description:
        "A quick overview of the New Dawn E-2 franchise opportunity. The brochure is a summary, not an offer — franchises are offered only through the FDD.",
    },
    partner: {
      title: "Download the partner one-pager",
      description:
        "An overview of the New Dawn referral-partner program for brokers, attorneys, and advisors who introduce qualified E-2 investors.",
    },
  },

  nameLabel: "Name (optional)",
  namePlaceholder: "Your name",
  emailLabel: "Email *",
  emailPlaceholder: "you@example.com",
  emailInvalid: "Please enter a valid email address.",
  countryLabel: "Country (optional)",
  countryPlaceholder: "Select country…",
  // Keyed by the value sent to the server, which stays in English.
  countries: {
    Mexico: "Mexico",
    Canada: "Canada",
    Colombia: "Colombia",
    Argentina: "Argentina",
    Brazil: "Brazil",
    Chile: "Chile",
    Peru: "Peru",
    Venezuela: "Venezuela",
    Spain: "Spain",
    Germany: "Germany",
    France: "France",
    "United Kingdom": "United Kingdom",
    Italy: "Italy",
    Portugal: "Portugal",
    Netherlands: "Netherlands",
    Belgium: "Belgium",
    Turkey: "Turkey",
    "South Korea": "South Korea",
    Japan: "Japan",
    China: "China",
    India: "India",
    Pakistan: "Pakistan",
    Australia: "Australia",
    "New Zealand": "New Zealand",
    "South Africa": "South Africa",
    Nigeria: "Nigeria",
    Kenya: "Kenya",
    UAE: "UAE",
    "Saudi Arabia": "Saudi Arabia",
    Israel: "Israel",
    Other: "Other",
  },
  companyLabel: "Company / brokerage (optional)",
  companyPlaceholder: "Your firm",
  languageLabel: "Language",
  languageGroupLabel: "Brochure language",
  submit: "Get the brochure",
  submitting: "Preparing…",
  viewInBrowser: "Prefer not to share your details? View the brochure in your browser",

  ready: "Your brochure is ready",
  // Keyed by brochure language.
  openBrochure: {
    en: "Open the English brochure",
    es: "Open the Español brochure",
    "zh-TW": "Open the 中文 (繁體) brochure",
  },
  fddNext: "The brochure is an overview. The full offer and financials live in the FDD (Item 19).",
  requestFdd: "Request the FDD",

  errorTitle: "Couldn't submit",
  errorFallback: "Something went wrong",
  errorRetry: "Please try again, or use the view-in-browser link below.",
};

export default en;
