// English copy for /login. The source of truth: every translation is typed against this object.
// Help lines render as `${helpBefore}<link>${helpLink}</link>`, so `helpBefore` keeps its trailing space.
const en = {
  title: "Log in",
  subtitle: "Choose your portal, then sign in with your account email.",
  portalLegend: "Portal",
  portals: {
    broker: {
      tab: "Broker",
      name: "Broker portal",
      description: "Register clients, sign your agreement and follow your referrals.",
      helpBefore: "New broker? ",
      helpLink: "Create a broker account",
    },
    franchisee: {
      tab: "Franchisee",
      name: "Franchisee academy",
      description: "Your launch checklist, training tracks and the Marketing Academy.",
      helpBefore: "Thinking about a franchise? ",
      helpLink: "Book a discovery call",
    },
    staff: {
      tab: "Staff",
      name: "New Dawn CRM",
      description: "Leads, pipeline and outreach for the New Dawn team.",
      help: "Staff accounts are set up by a New Dawn administrator.",
    },
  },
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  passwordLabel: "Password",
  showPassword: "Show password",
  hidePassword: "Hide password",
  submit: "Log in",
  submitting: "Logging in…",
  errors: {
    invalidCredentials: "Incorrect email or password. If your account is for another portal, switch to it above.",
    generic: "Something went wrong. Please try again.",
  },
};

export default en;
