// English copy for /terms. The source of truth: every translation is typed against this object.
const en = {
  // Convenience-translation notice shown above the title. Empty in English (the governing
  // version); each translation says the English version prevails. Keep any trailing space.
  translationNotice: "",
  readInEnglish: "",
  title: "Terms & Conditions",
  effectiveDate: (date: string) => `Effective date: ${date}`,
  intro: {
    // The site name (newdawnfranchising.com) sits between `before` and `after`.
    before: 'Please read these Terms & Conditions ("Terms") carefully before using the website located at ',
    after:
      ' (the "Site"), operated by New Dawn Franchising LLC ("New Dawn Franchising," "we," "us," or "our"). By accessing or using the Site, you agree to be bound by these Terms. If you do not agree, please do not use the Site.',
  },
  // Numbered sections 1–10, each a heading and its paragraphs.
  sections: [
    {
      heading: "1. Nature of This Website — Not an Offer",
      paragraphs: [
        "The information on this Site is provided for general informational purposes only and does not constitute an offer to sell a franchise. A franchise may be offered and sold only through a Franchise Disclosure Document (FDD) that complies with applicable federal and state franchise laws. New Dawn Franchising will only offer franchises in states where we are registered or exempt from registration requirements.",
        "Submission of a contact form or inquiry on this Site does not create any contractual obligation on the part of New Dawn Franchising to offer or grant a franchise.",
      ],
    },
    {
      heading: "2. No Legal, Immigration, or Investment Advice",
      paragraphs: [
        "Nothing on this Site constitutes legal advice, immigration advice, tax advice, or financial investment advice. Information about the E-2 visa program is provided for general educational purposes only. You should consult a qualified immigration attorney, tax professional, and financial advisor before making any investment or visa-related decisions.",
      ],
    },
    {
      heading: "3. Intellectual Property",
      paragraphs: [
        "All content on this Site — including text, graphics, logos, images, page layouts, and proprietary technology descriptions — is the property of New Dawn Franchising LLC or its licensors and is protected by applicable copyright, trademark, and other intellectual property laws.",
        '"New Dawn Franchising," "New Dawn Franchising Group of Companies™," and related marks are trademarks or trade names of New Dawn Franchising LLC. You may not use any of our marks without our prior written permission.',
        "You may view and print materials from this Site for your personal, non-commercial use only. Any other reproduction, distribution, or use requires our written consent.",
      ],
    },
    {
      heading: "4. Accuracy of Information",
      paragraphs: [
        "We strive to keep the information on this Site current and accurate. However, we make no warranties or representations — express or implied — as to the completeness, accuracy, or reliability of any information on this Site. Laws, regulations, and franchise terms may change, and information may become outdated.",
        "Blog posts and articles published on this Site may be generated or assisted by proprietary technology. They are for informational purposes only and do not constitute professional advice.",
      ],
    },
    {
      heading: "5. Referral Partner Portal",
      paragraphs: [
        "Access to the Referral Partner Portal is granted only to authorized registered partners. Registered partners agree to use portal access solely for its intended purpose — tracking referrals and accessing materials for presenting our franchise opportunity to prospective investors. Unauthorized access or misuse of the portal is strictly prohibited and may result in immediate termination of access and legal action.",
      ],
    },
    {
      heading: "6. Disclaimer of Warranties",
      paragraphs: [
        'This Site and all content are provided on an "as is" and "as available" basis without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, non-infringement, or that the Site will be uninterrupted, error-free, or free of viruses or other harmful components.',
      ],
    },
    {
      heading: "7. Limitation of Liability",
      paragraphs: [
        "To the fullest extent permitted by applicable law, New Dawn Franchising LLC and its officers, directors, employees, agents, and affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of this Site or the information contained herein, even if we have been advised of the possibility of such damages.",
        "Our total liability to you for any claim arising out of or relating to these Terms or your use of the Site shall not exceed one hundred U.S. dollars ($100).",
      ],
    },
    {
      heading: "8. Third-Party Links",
      paragraphs: [
        "This Site may contain links to third-party websites, including immigration law resources, government agencies, and business references. These links are provided for your convenience only. We do not endorse, control, or assume responsibility for the content or practices of any third-party site. Accessing third-party links is at your own risk.",
      ],
    },
    {
      heading: "9. Governing Law",
      paragraphs: [
        "These Terms are governed by the laws of the State of Texas, without regard to its conflict of law principles. Any dispute arising out of or related to these Terms or your use of this Site shall be brought exclusively in the state or federal courts located in El Paso County, Texas, and you consent to the personal jurisdiction of those courts.",
      ],
    },
    {
      heading: "10. Changes to These Terms",
      paragraphs: [
        "We reserve the right to modify these Terms at any time. Changes will be effective upon posting to the Site with an updated effective date. Your continued use of the Site after any changes constitutes your acceptance of the revised Terms.",
      ],
    },
  ],
  contact: {
    heading: "11. Contact",
    body: "If you have questions about these Terms, please contact us:",
  },
};

export default en;
