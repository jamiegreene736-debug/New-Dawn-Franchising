// English copy for the Territories page. The source of truth: every translation is typed against this object.
const en = {
  hero: {
    eyebrow: "Territories",
    title: "Where you operate.",
    titleSoft: "Each vertical has its own footprint.",
    subtitle:
      "Property Management is a local, on-the-ground business that runs in defined territories, currently El Paso, Texas. Telecom and Insurance are recurring-revenue businesses that aren’t tied to one city. They serve clients across the entire United States.",
    call: "Schedule an intro call",
    requestFdd: "Request the FDD",
  },
  models: {
    eyebrow: "Two models",
    title: "One is local.",
    titleSoft: "Two are nationwide.",
    lead: "The market for property management is a place: physical homes in a defined metro. The market for telecom and insurance is the whole country: recurring subscriptions and policies that don’t depend on where an office sits.",
    // Stat values: Property Management is "local", the other two "nationwide".
    local: "Local",
    nationwide: "Nationwide",
    localTitle: "Local territory — Property Management",
    localBody:
      "Run in a defined geographic area where the homes physically are. Operations are established in El Paso, Texas with 300+ active management contracts.",
    nationalTitle: "Nationwide — Telecom & Insurance",
    nationalBody:
      "Recurring-revenue businesses delivered remotely. Customers and policyholders can be anywhere in the U.S., so the market is the whole country — not a single metro.",
  },
  byVertical: {
    eyebrow: "By vertical",
    title: "Where each business operates.",
    titleSoft: "Vertical by vertical.",
  },
  // Keyed by vertical; ids and hrefs stay in the page.
  verticals: {
    propertyManagement: {
      eyebrow: "Local territory model",
      title: "Property Management",
      scope: "El Paso, Texas — defined territories",
      desc: "Property management is an on-the-ground service business — you manage physical homes, coordinate local vendors, and serve property owners in a specific market. It runs in defined geographic territories, and our operations are established in El Paso, Texas with 300+ active management contracts in the network.",
      points: [
        "Tied to a metro: leasing, inspections, and maintenance happen on location.",
        "Defined territories create focus, accountability, and consistent operations.",
        "Established El Paso operation with 300+ contracts already under management.",
      ],
      explore: "Explore Property Management",
    },
    telecom: {
      eyebrow: "Nationwide model",
      title: "Telecom (VoIP)",
      scope: "Serves customers across the United States",
      desc: "Telecom is a recurring-subscription business delivered over the internet and phone networks — it is not tied to a storefront or a single metro. Customers can be located anywhere in the U.S., so the market is national rather than a fixed territory. You direct the business; centralized systems and teams handle provisioning, billing, and support.",
      points: [
        "No geographic territory — subscribers can be anywhere in the country.",
        "Service is delivered remotely, so growth isn't capped by one city's size.",
        "Recurring monthly subscriptions build a nationwide book of revenue.",
      ],
      explore: "Explore Telecom (VoIP)",
    },
    insurance: {
      eyebrow: "Nationwide model",
      title: "Insurance",
      scope: "A book of business across the country",
      desc: "Insurance is a renewal-driven business built on a book of clients and recurring premiums. Like telecom, it isn't confined to a single metro — you build a nationwide book of business, subject to applicable state licensing. Licensed staff handle regulated activity under proper supervision while you direct the operation.",
      points: [
        "Not boxed into one market — clients are served across the country.",
        "Renewals recur year after year regardless of where clients live.",
        "Operates under applicable state licensing, handled within the model.",
      ],
      explore: "Explore Insurance",
    },
  },
  e2: {
    eyebrow: "E-2 owners",
    title: "Wherever it operates,",
    titleSoft: "you direct it.",
    // {bodyBefore}<link to /e-2-visa-process>{bodyLink}</link>{bodyAfter}
    bodyBefore:
      "New Dawn is headquartered in El Paso, Texas, and the Property Management operation runs there. Qualified E-2 owners can oversee the business remotely while maintaining ownership, financial control, and executive oversight. Telecom and Insurance add nationwide reach. Your attorney reviews your location plans and E-2 responsibilities with you. Learn how this fits the visa on our ",
    bodyLink: "E-2 visa process",
    bodyAfter: " page.",
  },
  cta: {
    title: "Local or nationwide.",
    titleSoft: "We’ll walk you through which fits.",
    lead: "Tell us your goals and timeline and we’ll walk you through whether a local Property Management territory or a nationwide Telecom or Insurance business is the better fit — then send the FDD.",
    call: (phone: string) => `Call ${phone}`,
    requestFdd: "Request the FDD",
  },
};

export default en;
