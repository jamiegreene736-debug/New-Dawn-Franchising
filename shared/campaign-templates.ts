import { dylanIntro, dylanIntroMessage } from "./dylan-intro";

export const TEMPLATE_OUTREACH_POLICY = "template_drip";

export interface CampaignTemplateStep {
  day: number;
  channel: "email" | "sms";
  name: string;
  purpose: string;
  subject: string;
  alternateSubjects: string[];
  previewText: string;
  body: string;
  cta: string;
}

export interface CampaignTemplate {
  id: string;
  name: string;
  audience: "broker" | "attorney" | "client";
  audienceType: "broker" | "client";
  description: string;
  goal: string;
  enrollment: string;
  steps: CampaignTemplateStep[];
}

const email = (day: number, name: string, subject: string, alternateSubjects: string[], previewText: string, purpose: string, body: string, cta: string): CampaignTemplateStep => ({
  day, channel: "email", name, subject, alternateSubjects, previewText, purpose,
  body: `Hi {{firstName}},\n\n${body}\n\n${cta}\n\nDylan Delaney\nNew Dawn Franchising`, cta,
});
const sms = (day: number, name: string, purpose: string, body: string): CampaignTemplateStep => ({
  day, channel: "sms", name, purpose, subject: "", alternateSubjects: [], previewText: "",
  body: `${body} Reply STOP to opt out.`, cta: "Reply if useful",
});

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: "broker-introductions", name: "Broker client introductions", audience: "broker", audienceType: "broker",
    description: "Help business and franchise brokers assess client fit and make a permission-based introduction.",
    goal: "A relevant client introduction with the client's permission.",
    enrollment: "A reviewed broker whose current practice includes clients considering U.S. business ownership. Research relevance before enrollment; never imply an existing relationship.",
    steps: [
      email(0, "Offer the franchise guide", "A resource for buyers exploring business ownership", ["franchise client fit", "a referral resource"], "A short guide to identifying buyers who might be a good fit.", "Introduce New Dawn or acknowledge a verified offer to help.",
        "I’m Dylan Delaney with New Dawn Franchising.\n\nI thought it might be helpful to share a short guide on New Dawn’s property management franchise so you can get a sense of which clients might be a good fit.", "Would you like me to send it over?"),
      email(4, "Screen prospective buyers", "Four questions that help screen buyers", ["owner role and fit", "your client criteria"], "Four questions about the role, staffing, location and investment.", "Give brokers practical questions to use with buyers.",
        "When you’re speaking with someone interested in business ownership, these four questions can help determine whether our franchise might be worth exploring.\n- What role do you want to play in the business day to day?\n- How many people do you expect to hire?\n- Which areas interest you?\n- What investment range are you considering?", "Would it be helpful if I sent you our guide covering the owner’s role and operating support?"),
      sms(7, "Optional text: review guide", "Offer the same resource through a consented channel.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Would a franchise review guide help with a client comparison? Happy to send it by email."),
      email(11, "Introduce a buyer", "A simple way to introduce a buyer", ["permission to introduce", "how introductions work"], "A short note to copy with the buyer’s permission.", "Make a permission-based introduction easy.",
        "If you come across a buyer interested in property management, an introduction can be straightforward.\n\nWith their permission, you could simply copy them on an email like this.\n\nDylan, I’m copying a client who asked me to introduce you. They’d like to understand what day-to-day ownership of a New Dawn property management franchise looks like.", "I’d be happy to take it from there and answer their questions."),
      sms(16, "Optional text: introduction note", "Make one final resource offer by text.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Want a short client introduction note to adapt? I can send it by email."),
      email(21, "Leave the door open", "Closing the loop for now", ["keep the review guide", "a resource for later"], "Keep New Dawn in mind for future buyers.", "End follow-up without asking for a decision.",
        "I’ll leave things here for now.\n\nIf a buyer comes across your desk who’s interested in exploring a property management business, I’d be happy to share our materials or walk them through how New Dawn operates.", "Feel free to reach out whenever it makes sense."),
    ],
  },
  {
    id: "attorney-introductions", name: "Attorney client introductions", audience: "attorney", audienceType: "broker",
    description: "Offer attorneys factual business materials for independent review and client-approved introductions.",
    goal: "An attorney requests review materials or introduces a client who wants to evaluate the business.",
    enrollment: "A reviewed attorney who may advise clients considering business ownership. Do not assume a client opportunity or offer referral compensation.",
    steps: [
      email(0, "Introduce New Dawn", "A resource for clients exploring business ownership", ["client business review", "a franchise review guide"], "A short guide to ownership and operating support.", "Offer a resource without assuming a relevant client.",
        "I’m Dylan Delaney with New Dawn Franchising.\n\nIf you work with clients who are evaluating U.S. business opportunities, we have a short guide explaining how our property management franchise operates, what ownership involves, and the support we provide.", "Would you like me to send you a copy for reference?"),
      email(4, "Explain the owner’s role", "What does franchise ownership involve?", ["owner role and documents", "your review requirements"], "Owner responsibilities, staffing, costs and the current disclosure document.", "Offer materials for independent review.",
        "One useful question when evaluating a franchise is how much of the day-to-day operation the owner is expected to handle.\n\nI’d be happy to share information about owner responsibilities, staffing, and costs, along with our current Franchise Disclosure Document for independent review.", "Would those materials be helpful to have on hand?"),
      sms(7, "Optional text: review materials", "Offer a factual resource only after recorded marketing consent.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Would our business review guide be useful for independent client review? I can email it."),
      email(11, "Introduce a client", "Making a client introduction easy", ["client permission first", "independent business review"], "A sample introduction without confidential client information.", "Explain how to introduce a client with permission.",
        "If a client ever expresses interest in learning more about New Dawn, an introduction can be as simple as the note below, with their permission.\n\nDylan, I’m copying a client who would like to learn more about New Dawn’s property management franchise. Could you explain what operating support is available to franchise owners?", "There’s no need to share confidential client information. We can focus entirely on the business questions they want answered."),
      sms(16, "Optional text: business questions", "Offer help with review questions without requesting sensitive facts.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Is there a business document you would want before considering an introduction? Happy to help by email."),
      email(21, "Stay available", "A resource for future reference", ["materials for future review", "a resource for clients"], "A franchise overview for future business questions.", "Respect the role of independent counsel and close the loop.",
        "I’ll close the loop for now.\n\nIf you have a client in the future who is evaluating business ownership, I’d be happy to provide our franchise overview and answer questions about how the business operates.\n\nAny legal assessment would remain with their independent counsel.", "Feel free to reach out whenever it becomes relevant."),
    ],
  },
  {
    id: "direct-client", name: "Direct client ownership review", audience: "client", audienceType: "client",
    description: "Help prospective owners compare responsibilities, support and disclosure materials without pressure or promises.",
    goal: "The prospect replies with a business question or requests current disclosure materials.",
    enrollment: "A relevant, reviewed prospective owner where email outreach is permitted. Prefer expressed interest; never invent a prior inquiry, referral or conversation.",
    steps: [
      email(0, "Start with the owner's questions", "your business options", ["franchise ownership questions", "comparing business ownership"], "A guide to the owner's role, operating support and costs.", "Offer help with comparison instead of demanding a meeting.",
        "When you compare businesses, it helps to understand what you would do as the owner, what support is available and what the full costs look like.\n\nI'm Dylan at New Dawn Franchising. Our property management franchise is one option to evaluate. I can share a short guide to those questions so you can decide whether a closer look makes sense.", "Would that guide help with your comparison?"),
      email(4, "Clarify active ownership", "the owner's role", ["what ownership involves", "your preferred owner role"], "Compare responsibilities, staffing and local requirements.", "Clarify responsibilities without presenting a passive investment.",
        "Before choosing a franchise, ask who makes business decisions, supervises staff, handles local requirements and carries the financial responsibilities. Operating support does not remove the owner's obligations.\n\nFor New Dawn, review those responsibilities alongside the current FDD and proposed agreements rather than relying on an email summary.", "Which part of owning and operating the business would you want to understand first?"),
      sms(7, "Optional text: comparison guide", "Offer a resource on a channel the prospect has chosen.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Would a franchise comparison guide help you review the owner's role and costs? I can email it."),
      email(11, "Support due diligence", "before you decide", ["documents worth reviewing", "questions before investing"], "Use current documents and independent advisers for your review.", "Invite informed review without earnings or visa claims.",
        "A careful review includes the current FDD, total capital needs, fees, territory, staffing, licensing and the signed contractual terms. Your independent advisers can help assess what those mean for you.\n\nIf immigration is part of your plans, speak with your own immigration attorney. Buying a franchise does not guarantee a visa, earnings or a particular outcome.", "Would you like current disclosure materials to review?"),
      sms(16, "Optional text: disclosure materials", "Make a final low-pressure offer through consented SMS.", "Hi {{firstName}}, Dylan at New Dawn Franchising. Would current disclosure materials help your business review, or is the timing better later?"),
      email(21, "Leave the decision with the client", "closing my follow-up", ["when the timing fits", "your review, your timing"], "Reply whenever a business comparison becomes relevant.", "End the automated sequence and respect the prospect's timing.",
        "I'll close this follow-up here. If you'd like to revisit New Dawn, you can reply for the review guide or current disclosure materials. Take the time you need to compare the business with your goals and advisers.", "Would you prefer the guide now, or to leave it for later?"),
    ],
  },
  {
    id: dylanIntro.id, name: dylanIntro.label, audience: "broker", audienceType: "broker",
    description: "Introduce New Dawn’s role in daily operations and invite referral partners to discuss the E-2 visa option.",
    goal: "Find a time for a 15-minute conversation.",
    enrollment: "For brokers and referral partners who haven’t heard from Dylan. Edit the suggested time before sending.",
    steps: [{
      day: 0, channel: "email", name: "Introduction from Dylan", subject: dylanIntro.subject,
      alternateSubjects: ["A quick introduction", "A call next week?"],
      previewText: "How we manage day-to-day operations for franchise owners.", purpose: "Invite a conversation and make it easy to decline.",
      body: `Hi {{firstName}},\n\n${dylanIntroMessage}\n\nDylan Delaney\nNew Dawn Franchising`,
      cta: dylanIntro.invitation,
    }],
  },
];

export const CAMPAIGN_REPLY_RESOURCES: { audiences: CampaignTemplate["audience"][]; title: string; body: string }[] = [
  { audiences: ["broker", "attorney"], title: "Reply when a partner requests the guide", body: "Hi [First name],\n\nThanks. Here is our business review guide: https://www.newdawnfranchising.com/partner-review. It covers the owner's role, operating responsibilities and documents to request. Which business question would you want answered before considering an introduction?\n\nDylan" },
  { audiences: ["broker"], title: "Client-approved broker introduction note", body: "Hi Dylan,\n\n[Client name] has asked to be introduced to New Dawn so they can compare the property management franchise with their business goals. With their permission, I've copied them here. They would like to understand [business question]. Please coordinate next steps with them directly.\n\n[Broker name]" },
  { audiences: ["attorney"], title: "Client-approved attorney introduction note", body: "Hi Dylan,\n\nMy client [Client name] would like to review the business materials for New Dawn and has authorized this introduction. Please coordinate the business discussion with them directly. I remain their independent immigration counsel. This introduction does not express an eligibility assessment or endorsement of the business.\n\n[Attorney name]" },
  { audiences: ["client"], title: "Reply when a client requests the guide", body: "Hi [First name],\n\nThanks. The review guide is here: https://www.newdawnfranchising.com/partner-review. We can also provide the current FDD for your review with your advisers. Which part would you like to start with: the owner's role, operating support, or total costs?\n\nDylan" },
  { audiences: ["broker", "attorney", "client"], title: "Reply when the timing is later", body: "Thanks for letting me know. I'll pause the follow-up. If the timing changes, you can reply here whenever you want to revisit it." },
];

export const CAMPAIGN_TEMPLATE_GUIDANCE = {
  replyResources: CAMPAIGN_REPLY_RESOURCES,
  researchedAt: "2026-10-01",
  cadence: "Emails on days 0, 4, 11 and 21; optional texts on days 7 and 16. Days are minimum offsets from enrollment. Actual sends may be later because of windows, spacing and safety holds.",
  timing: "Email uses the existing Central-time business windows. Texts require a known recipient timezone and send weekdays 10 AM–4 PM there. This cadence is a pilot hypothesis; compare qualified replies, not opens.",
  stops: "Any recorded reply or confirmed meeting pauses the sequence. Opt-outs and bounces suppress it. No automatic re-entry. Review a later restart with the recipient's permission.",
  sms: "A phone number, email open, referral or email reply is not marketing SMS consent. Record prior express written consent for New Dawn and this subject, with the disclosure, source, date, number and timezone. Missing or revoked consent skips the text and keeps the email sequence moving.",
  quality: "There is no universal banned-word list or inbox guarantee. Authentication, reputation, permission, relevance and complaints matter. These are copy-review flags, not a deliverability score.",
  avoid: ["Guaranteed returns / guaranteed visa / risk-free", "Act now / last chance / limited time when no real deadline exists", "Free money / get rich / passive income / hands-off investment", "Fake Re: or Fwd: on a first message", "ALL CAPS, repeated !!!, clickbait and misleading sender names", "I hope this finds you well / just checking in / exciting opportunity", "Unverified revenue, client counts, funding or attorney referral-fee promises"],
  prefer: ["One relevant reason to write; one easy reply request", "Plain paragraphs and roughly 60–100 words before the signature/footer", "Truthful, specific subject lines; no attachment in the first email", "Current FDD and signed agreements for terms; independent counsel for immigration", "Sender identity, postal address and easy unsubscribe in every marketing email"],
  measurement: "Track delivered/accepted separately from observed inbox placement. Review qualified replies, client-approved introductions, disclosure requests, opt-outs and verified bounces weekly. Start with a small reviewed cohort; test one subject or CTA at a time. Opens and clicks can be automated and never trigger a text.",
  sources: [
    { title: "Gong: 85 million email research", url: "https://www.gong.io/files/gong-guide-how-to-master-cold-email-get-the-data-backed-guide-based-on-85-million-emails.pdf", finding: "Short, relevant messages and interest-based requests are a useful starting point. Observational sales data does not prove the best cadence for New Dawn." },
    { title: "Google: email sender guidelines", url: "https://support.google.com/a/answer/81126?hl=en", finding: "Use SPF, DKIM and DMARC; monitor complaints and sender reputation. Aim below 0.1% Gmail spam complaints and avoid 0.3% or higher. Bulk marketing senders need one-click unsubscribe." },
    { title: "Yahoo: sender best practices", url: "https://senders.yahooinc.com/best-practices/", finding: "Send wanted, relevant mail to engaged recipients and honor unsubscribes promptly." },
    { title: "FTC: CAN-SPAM guide", url: "https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business", finding: "Commercial email, including B2B, needs truthful identity and subjects, advertising identification, a postal address and an easy opt-out. Non-U.S. rules may be stricter." },
    { title: "Quo: SMS consent", url: "https://www.quo.com/blog/sms-consent/", finding: "Record written marketing permission and retain evidence; a collected number alone is insufficient." },
    { title: "Twilio: messaging policy", url: "https://www.twilio.com/en-us/legal/messaging-policy", finding: "Marketing consent is sender- and subject-specific. Identify the sender and offer a simple STOP opt-out." },
    { title: "Apple: Mail Privacy Protection", url: "https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/", finding: "Privacy protections make open tracking unreliable for deciding whom to contact." },
  ],
};

export function templateStepValues(template: CampaignTemplate, includeSms: boolean) {
  return template.steps.filter(s => includeSms || s.channel === "email").map((s, index) => ({
    stepOrder: index + 1, delayDays: s.day, stepType: s.channel, stepName: s.name,
    subject: s.subject, previewText: s.previewText || null, triggerType: "time",
    bodyHtml: s.channel === "sms" ? s.body : textToTemplateHtml(s.body, template.audience !== "client") + "<p>Commercial message from New Dawn Franchising.</p>",
  }));
}

function textToTemplateHtml(text: string, signed: boolean): string {
  // Keep the editable Dylan sign-off and the normal unsubscribe footer.
  return text.split("\n\n").map((p, i) => `<p${signed && i === 0 ? ' data-ndf-sig="1"' : ""}>${p.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!)).replaceAll("\n", "<br/>")}</p>`).join("");
}
