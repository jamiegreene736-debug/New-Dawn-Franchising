import { dylanIntro, dylanIntroMessage } from "@shared/dylan-intro";
import { greetingName } from "@shared/greeting-name";

export const introTemplate = {
  label: dylanIntro.label,
  subject: dylanIntro.subject,
  message: dylanIntroMessage,
};

export const leadEmailTemplates = [
  introTemplate,
  {
    label: "New inquiry",
    subject: "Your New Dawn Franchising inquiry",
    message:
      "Thanks for reaching out to New Dawn Franchising. What would you like to know about owning a franchise? If you have a location or timeline in mind, I can point you toward the most relevant information.",
  },
  {
    label: "E-2 investor introduction",
    subject: "Exploring a New Dawn franchise",
    message:
      "I’m Dylan with New Dawn Franchising. If you’re exploring franchise ownership as part of your E-2 plans, I’d be happy to walk you through what an owner does day to day. Which part of the business would you like to learn about first?",
  },
  {
    label: "Broker introduction",
    subject: "Franchise options for your clients",
    message:
      "I work with brokers who help investors explore franchise ownership. Are any of your clients currently looking at U.S. franchise opportunities? I’d be glad to send you a short overview you can share with them.",
  },
  {
    label: "Schedule a call",
    subject: "A time to talk about New Dawn",
    message:
      "Would you have 15 minutes for a call to go over your questions? Send me a couple of times that work for you and your time zone, and I’ll confirm one. You’re also welcome to call me at the number below.",
  },
  {
    label: "Interest check-in",
    subject: "Following up on New Dawn Franchising",
    message:
      "I wanted to follow up on our previous conversation about New Dawn Franchising. Are you still interested in discussing this, or is there anything we can clarify for you?",
  },
  {
    label: "Follow up",
    subject: "Following up on New Dawn Franchising",
    message:
      "I wanted to follow up on my last email. Are you still exploring franchise options, or would a different time be better? Either way, I’d appreciate knowing what works for you.",
  },
];

export function templateBody(message: string, name: string, workSender?: string) {
  const { firstName } = greetingName(name || "");
  const greeting =
    firstName && /^[\p{L}][\p{L}\p{M}’'.-]*$/u.test(firstName)
      ? `Hi ${firstName},`
      : "Hi there,";
  if (workSender) {
    const body = message.replace("I’m Dylan with", "I’m with").replace("call me at the number below", "reply with a time that works for you");
    return `${greeting}\n\n${body}\n\nNew Dawn Franchising\n${workSender}`;
  }
  return `${greeting}\n\n${message}\n\nDylan\nNew Dawn Franchising\n(346) 597-9994`;
}
