// English copy for /contact. The source of truth: every translation is typed against this object.
import countryNames from "./countries/en";

const en = {
  eyebrow: "Contact",
  title: "Request information.",
  titleSoft: "A few details is all we need to start.",
  subtitle: "Share a few details and we will send you our overview deck and next steps.",
  // Shown after the subtitle. In English it stays in Spanish (the page marks it lang="es").
  alsoSpanish: "También hablamos español.",

  success: {
    title: "Confirmed — we've received your request",
    body: (firstName: string) => `Thanks, ${firstName}. A member of our team will be in touch with you shortly.`,
  },

  form: {
    visitorTypeLabel: "I am a… *",
    selectOne: "Select one…",
    fullNameLabel: "Full name *",
    fullNamePlaceholder: "Your name",
    emailLabel: "Email *",
    phoneLabel: "Phone (optional)",
    countryLabel: "Country of residence",
    selectCountry: "Select country…",
    timelineLabel: "Investment timeline",
    timelinePlaceholder: "e.g., 3–6 months",
    capitalLabel: "Investment range",
    capitalPlaceholder: "e.g., $225k–$350k",
    messageLabel: "Notes (optional)",
    messageLabelAttorney: "How can we help your client?",
    messagePlaceholder: "What are you looking for in a franchise?",
    messagePlaceholderAttorney: "Tell us about your client's situation or your preferred way to collaborate…",
    submit: "Send request",
    submitting: "Submitting…",
    note: "By submitting, you're requesting information about the franchise. This is not legal or immigration advice.",
  },

  // Labels for the "I am a…" options, keyed by the option value. The English labels are
  // also written into the lead's message for the CRM, whatever the visitor's language.
  visitorTypes: {
    investor: "I'm an investor exploring the E-2 visa",
    attorney: "I'm an immigration attorney",
    broker: "I'm a referring broker / advisor",
    other: "Other",
  },

  countryNames,

  toasts: {
    missingTitle: "Missing info",
    missingDescription: "Please add your name and email.",
    successTitle: "Request received",
    successDescription: "We'll be in touch shortly with your overview deck.",
    errorTitle: "Couldn't submit",
    // Used only when the server sends no message of its own.
    errorFallback: "Something went wrong",
    errorDescription: "Please try again or email us directly.",
  },

  nextTitle: "What happens next",
  nextStepsAttorney: [
    "We send you our attorney partnership overview",
    "We confirm your client's country and timeline",
    "We schedule a brief intro call",
    "We provide the FDD and required materials",
  ],
  nextStepsInvestor: [
    "We send the overview deck + operating model",
    "We confirm your timeline and territory interest",
    "We schedule a short intro call",
    "We share next steps and required materials",
  ],

  // `before` and `after` surround the phone number / email link; either may be empty.
  call: { title: "Give us a call", before: "Call us at ", after: "" },
  email: { title: "Prefer email?", before: "Send a note to ", after: "" },
  office: { title: "Visit our office" },
};

export default en;
