// English copy for /privacy-policy. The source of truth: every translation is typed against this object.
// List items render as <strong>{term}</strong>{text}, so `text` carries its own separator (" — ").
const en = {
  // Convenience-translation notice shown above the title. Empty in English (the governing
  // version); each translation says the English version prevails. Keep any trailing space.
  translationNotice: "",
  readInEnglish: "",
  title: "Privacy Policy",
  effectiveDate: (date: string) => `Effective date: ${date}`,
  intro: {
    // The site name (newdawnfranchising.com) sits between `before` and `after`.
    before:
      'New Dawn Franchising LLC ("New Dawn Franchising," "we," "us," or "our") is committed to protecting the privacy of visitors to our website at ',
    after:
      " and individuals who contact us regarding our franchise opportunity. This Privacy Policy explains what information we collect, how we use it, and your rights with respect to that information.",
    consent: "By using our website or submitting any information to us, you agree to the terms of this Privacy Policy.",
  },
  collect: {
    heading: "1. Information We Collect",
    lead: "We may collect the following categories of personal information:",
    items: [
      {
        term: "Contact information",
        text: " — name, email address, phone number, and country of residence submitted through our contact or inquiry forms.",
      },
      {
        term: "Investment information",
        text: " — estimated capital range and investment timeline provided voluntarily through our inquiry forms or quiz.",
      },
      {
        term: "Communications",
        text: " — messages, questions, and correspondence you send us by email, form, or phone.",
      },
      {
        term: "Usage data",
        text: " — pages visited, time on site, browser type, device type, and referring URL, collected automatically via analytics tools (such as Google Analytics).",
      },
      {
        term: "Cookies",
        text: " — session cookies used to maintain secure login states for authorized portal users. We do not use tracking cookies for advertising purposes.",
      },
    ],
  },
  use: {
    heading: "2. How We Use Your Information",
    lead: "We use the information we collect to:",
    items: [
      "Respond to franchise inquiries and provide you with information about the New Dawn Franchising opportunity.",
      "Determine whether our franchise model is a potential fit for your E-2 visa investment goals.",
      "Send follow-up communications, updates, and educational content related to our franchise offering (you may opt out at any time).",
      "Improve and maintain our website and services.",
      "Comply with applicable legal obligations.",
    ],
    noSale:
      "We do not sell, rent, or share your personal information with unaffiliated third parties for their own marketing purposes.",
  },
  partners: {
    heading: "3. Referring Brokers and Partners",
    body: "If you were referred to us by a licensed immigration attorney, business broker, or referring partner registered in our Referral Partner Portal, that partner may have limited access to the status of your inquiry for referral-tracking purposes only. We do not share your full profile or sensitive details with referring partners without your consent.",
  },
  retention: {
    heading: "4. Data Retention",
    body: "We retain your personal information for as long as necessary to fulfill the purposes described in this policy, maintain records required by law, or as otherwise required by our operational needs. If you wish to have your information deleted, please contact us at the address below and we will respond within 30 days.",
  },
  thirdParty: {
    heading: "5. Third-Party Services",
    lead: "Our website uses the following third-party services that may process data on our behalf:",
    // Google's privacy policy link (policies.google.com/privacy) sits between `before` and `after`.
    analytics: {
      term: "Google Analytics",
      before: " — website traffic analysis. See Google's privacy policy at ",
      after: ".",
    },
    items: [
      {
        term: "OpenAI",
        text: " — used to generate blog content. No personal data submitted through our forms is sent to OpenAI.",
      },
      {
        term: "Email delivery providers",
        text: " — used to send inquiry responses and informational emails.",
      },
    ],
    confidentiality:
      "These providers are contractually required to keep your information confidential and may not use it for any purpose other than providing services to us.",
  },
  international: {
    heading: "6. International Users",
    paragraphs: [
      "New Dawn Franchising serves investors from around the world. If you are located outside the United States, please be aware that any information you provide will be transferred to and processed in the United States. By submitting your information, you consent to that transfer.",
      "If you are a resident of the European Economic Area (EEA), the United Kingdom, or another jurisdiction with specific data protection rights, you may have additional rights under applicable law, including the right to access, correct, or delete your personal data. Please contact us to exercise these rights.",
    ],
  },
  security: {
    heading: "7. Data Security",
    body: "We implement commercially reasonable security measures to protect the personal information you provide to us against unauthorized access, disclosure, alteration, or destruction. However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.",
  },
  rights: {
    heading: "8. Your Rights and Choices",
    items: [
      {
        term: "Opt out of email communications",
        text: ' — Click "Unsubscribe" in any email we send you, or contact us directly.',
      },
      {
        term: "Access or correct your information",
        text: " — Contact us at the address below to request access to or correction of the personal information we hold about you.",
      },
      {
        term: "Request deletion",
        text: " — You may request that we delete your personal information. We will comply unless we are required to retain it by law or for legitimate business purposes.",
      },
    ],
  },
  children: {
    heading: "9. Children's Privacy",
    body: "Our website and services are not directed to children under the age of 18. We do not knowingly collect personal information from children. If you believe we have inadvertently collected information from a child, please contact us immediately.",
  },
  changes: {
    heading: "10. Changes to This Policy",
    body: "We may update this Privacy Policy from time to time. When we do, we will update the effective date at the top of this page. Your continued use of our website after any changes constitutes your acceptance of the revised policy. We encourage you to review this page periodically.",
  },
  contact: {
    heading: "11. Contact Us",
    body: "If you have any questions about this Privacy Policy or how we handle your information, please contact us:",
  },
};

export default en;
