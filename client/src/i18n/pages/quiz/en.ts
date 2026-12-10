// English copy for /quiz. The source of truth: every translation is typed against this object.
//
// Text only. Question ids, answer points and the score thresholds live in pages/quiz.tsx;
// answers are matched to their points by index, so keep each `answers` list in the same
// order and at the same length (4) in every locale. `subtitle` may be "" (none shown).
const en = {
  eyebrow: "Readiness quiz",
  title: "Franchise readiness quiz.",
  titleSoft: "See where you stand.",
  lead: (count: number) => `Answer ${count} questions to see how well you align with the New Dawn franchise model.`,

  results: "Results",
  questionOf: (n: number, total: number) => `Question ${n} of ${total}`,
  progressLabel: "Quiz progress",

  questions: {
    investment: {
      question: "How much capital are you prepared to invest in a U.S. business?",
      subtitle: "This helps us understand which franchise tier fits your situation.",
      answers: ["Under $100,000", "$100,000 – $200,000", "$200,000 – $400,000", "Over $400,000"],
    },
    timeline: {
      question: "When are you looking to start your U.S. business?",
      subtitle: "",
      answers: ["Within the next 3 months", "3 to 6 months", "6 to 12 months", "More than 12 months out"],
    },
    visa: {
      question: "What is your current U.S. immigration status?",
      subtitle: "Select the option that best describes your situation.",
      answers: [
        "I need an E-2 visa to enter/stay in the U.S.",
        "I have a different visa and want to switch to E-2",
        "I'm a U.S. citizen or permanent resident",
        "I'm not sure yet",
      ],
    },
    involvement: {
      question: "How involved do you want to be in day-to-day operations?",
      subtitle: "",
      answers: [
        "Director-led — I want an expert team to handle execution",
        "Oversight only — I'll review reports and make key decisions",
        "Somewhat involved — I'd help with some tasks",
        "Fully hands-on — I want to do everything myself",
      ],
    },
    experience: {
      question: "Do you have experience in property management or real estate?",
      subtitle: "",
      answers: [
        "Yes, significant experience",
        "Some experience or related industry",
        "No, but I'm eager to learn",
        "No, and I prefer not to learn — I want it handled for me",
      ],
    },
    location: {
      question: "Are you open to a franchise territory in Texas?",
      subtitle: "",
      answers: [
        "Yes, Texas is my top choice",
        "Yes, I'm open to Texas",
        "I'd consider it, but prefer other states",
        "No, I'm only interested in other states",
      ],
    },
    goal: {
      question: "What's your primary goal with this investment?",
      subtitle: "",
      answers: [
        "Build a business that qualifies for an E-2 visa",
        "Generate steady income through property management",
        "Diversify my investments into the U.S. market",
        "I'm still exploring options",
      ],
    },
  },

  // Result copy per tier. The tier is picked from the score in pages/quiz.tsx.
  tiers: {
    strong: {
      title: "Strong fit",
      subtitle: "Based on your answers, you appear to be a strong candidate for the New Dawn franchise model.",
      details: [
        "Your investment range and timeline align well with our franchise requirements.",
        "Your preference for director-led operations with professional execution matches our territory representative model.",
        "Texas is a great market for long-term rental management — and you're open to it.",
        "We recommend requesting the overview deck and scheduling an intro call.",
      ],
    },
    good: {
      title: "Potential fit",
      subtitle:
        "You share several qualities with our ideal franchise investors. A few areas may need further discussion.",
      details: [
        "Some of your preferences or circumstances may need alignment with our model.",
        "A conversation with our team can help clarify whether this is the right path.",
        "We're happy to walk you through the operating model and answer questions.",
        "Request the overview deck to learn more about how the franchise works.",
      ],
    },
    early: {
      title: "Early stage",
      subtitle:
        "It looks like you may be in the early stages of exploring franchise options. That's completely fine.",
      details: [
        "Our franchise requires a meaningful capital commitment and openness to the Texas market.",
        "The model is designed for investors who want to direct a professionally operated business.",
        "If your circumstances change, we'd love to hear from you.",
        "In the meantime, explore our Why E-2 page to learn more about the visa and model.",
      ],
    },
  },

  retake: "Retake the quiz",
  cta: "Request the overview deck",
  back: "Back",
  next: "Next",
  seeResults: "See results",
  disclaimer: "This quiz is a general guide to fit with the franchise model. It is not legal or immigration advice.",
};

export default en;
