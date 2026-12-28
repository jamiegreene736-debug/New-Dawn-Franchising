import { greetingName } from "./greeting-name";

export type PartnerTrack = "attorney" | "consultant";

// Suggested gaps since the previous step. These are reminders for staff only.
export const partnerSteps = [
  { title: "Introduction", delayDays: 0 },
  { title: "Compare E-2 owner roles", delayDays: 3 },
  { title: "EB-5 business plan", delayDays: 4 },
  { title: "Final check-in", delayDays: 7 },
] as const;

type Email = { subject: string; body: string };

const templates: Record<PartnerTrack, Email[]> = {
  attorney: [
    {
      subject: "Business options for your E-2 and EB-5 clients",
      body: `I’m with New Dawn Franchising. When a client asks what they’d actually do as a business owner, we can walk them through a typical week.

For clients exploring E-2, we offer a hands-on pool service route and a property management business where we handle daily operations under the owner’s direction. We also have a separate EB-5 proposal in El Paso for your review.

Would a short comparison of the three options be useful to your practice?`,
    },
    {
      subject: "Which decisions stay with the E-2 owner?",
      body: `Here’s how the owner’s role differs between our two franchises.

In pool service, the owner cleans and maintains pools on a route with 50 service contracts. We provide hands-on training once they have their pool license.

In property management, we handle leasing, tenant requests and maintenance coordination. The owner directs the business, sets budgets and approves key decisions.

Would you like to review how the operations agreement divides those responsibilities?`,
    },
    {
      subject: "The proposed EB-5 staffing plan in El Paso",
      body: `Our El Paso proposal combines rental management and pool service in one business. The plan calls for 10 full-time W-2 positions, including five pool technicians, a maintenance lead and four office staff.

We can walk you through the proposed customer agreements and hiring assumptions so you can assess the plan for your client.

Would you like to see the staffing breakdown?`,
    },
    {
      subject: "A reference for future investor inquiries",
      body: `I’ll leave it here for now. If a client is weighing how involved they want to be, I can send a short comparison of the pool and property management roles. If you’re reviewing an EB-5 case, I can share the El Paso proposal separately.

Would either be useful to keep on file?`,
    },
  ],
  consultant: [
    {
      subject: "A franchise referral partnership for your consultancy",
      body: `I’m with New Dawn Franchising. We help clients exploring E-2 compare running a pool service route with directing a property management business where we handle daily operations.

Consultants can earn a commission on eligible referrals for those two franchises under our written partner terms. We also have a separate El Paso business proposal for clients exploring EB-5 with their attorney.

Would you like me to send the referral terms for the two franchises?`,
    },
    {
      subject: "Pool service or property management for your E-2 clients?",
      body: `One question can help clients exploring E-2 narrow their options. How much of the daily work do they want to do themselves?

Hands-on owners run a pool service route with 50 contracts. We train them once they have their pool license.

For property management, we handle leasing, tenant requests and maintenance coordination. The owner directs the business and approves budgets and key decisions.

Which role sounds closer to what your clients ask for?`,
    },
    {
      subject: "An EB-5 proposal for your client’s attorney to review",
      body: `For clients exploring EB-5, we’re proposing a business in El Paso that combines rental management and pool service. The owner directs the business while New Dawn manages daily operations.

The plan calls for 10 full-time W-2 positions across pool service, maintenance and office work. Your client’s immigration attorney can review the hiring assumptions and assess eligibility.

Would you like an overview to pass along to counsel?`,
    },
    {
      subject: "New Dawn’s franchise referral terms",
      body: `I’ll wrap up here. If a client asks about running a pool route or owning a property management business, I’d be happy to walk you through how introductions work and when a referral earns a commission.

Would you prefer the written terms by email or a 15-minute call?`,
    },
  ],
};

export function partnerTemplate(track: PartnerTrack, step: number, name: string, sender: string): Email {
  const template = templates[track]?.[step];
  if (!template) throw new RangeError("Unknown partner outreach step");

  return { subject: template.subject, body: partnerEmailBody(name, sender, template.body) };
}

/** The approved product claims an AI draft may draw on for this audience. */
export const partnerFacts = (track: PartnerTrack) => templates[track].map((email) => email.body);

export function partnerEmailBody(name: string, sender: string, body: string) {
  const { firstName } = greetingName(name);
  const greeting = /^[\p{L}][\p{L}\p{M}’'.-]*$/u.test(firstName) ? `Hi ${firstName},` : "Hi there,";
  const from = sender.trim().replace(/\s+/g, " ");
  const signoff = [from, "New Dawn Franchising"].filter(Boolean).join("\n");
  // The single-recipient mailer adds the postal address and unsubscribe link.
  return [greeting, body, signoff, "Franchise advertisement"].join("\n\n");
}
