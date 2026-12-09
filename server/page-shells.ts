import { PARTNER_HOME_TITLE, PARTNER_HOME_DESCRIPTION, BROKER_PAGE_TITLE, BROKER_PAGE_DESCRIPTION } from "../shared/partner-homepage";

export type PageShell = {
  title: string;
  description: string;
  html: string;
  /** Structured Q&A, mirrored from the page's FAQ section, emitted as FAQPage JSON-LD. */
  faq?: { question: string; answer: string }[];
};

const SITE = "New Dawn Franchising";
const TAGLINE = "The first franchise designed specifically for the E-2 Visa investor.";
const ADDR = "2601 N Zaragoza Rd, El Paso, TX 79938";
const PHONE = "(346) 597-9994";
const EMAIL = "franchising@newdawnfranchising.com";

const shells: Record<string, PageShell> = {
  "/": {
    title: PARTNER_HOME_TITLE,
    description: PARTNER_HOME_DESCRIPTION,
    html: `
<main>
<link rel="preload" as="image" href="/images/arrival-hero.png"/>
<div>
<section aria-labelledby="hero-title">
<h1 id="hero-title">Immigration through <span>business ownership.</span>
</h1>
<p>We help simplify the E-2 visa journey through a U.S. property management franchise. Our local team handles the day-to-day, while you own the business and control its key decisions.</p>
<div>
<a href="https://calendly.com/dylan-newdawnfranchising/30min" target="_blank" rel="noopener">Book a discovery call<span aria-hidden="true">↗</span>
</a>
</div>
<figure>
<img src="/images/arrival-hero.png" alt="Concept image of the Statue of Liberty, New York skyline, and an American flag at sunrise"/>
</figure>
</section>
<section aria-label="At a glance">
<div>
<div>
70+ E-2 visa approvals supported by our team
</div>
<div>
<strong>4–8 months</strong>
<span>Typical timeline</span>
</div>
<div>
<strong>98%</strong>
<span>of petitions approved</span>
</div>
</div>
</section>
<section id="opportunities" aria-labelledby="business-title">
<div>
<div>THE FRANCHISE</div>
<h2 id="business-title">You direct. <span>We handle the daily work.</span>
</h2>
<p>A business built around recurring property management fees. Here is what comes with it.</p>
</div>
<div>
<article>
<h3>Funds in escrow. Full refund if not approved.</h3>
<p>All franchise investment funds are held in escrow pending E-2 approval. If approval is not granted, they are refunded in full under the written escrow agreement.</p>
</article>
<article>
<h3>Office space provided. Room to be flexible.</h3>
<p>We provide office space and local operating support so you can oversee your business remotely. Your attorney reviews your location plans and E-2 responsibilities with you.</p>
</article>
<article>
<h3>A real business creating U.S. jobs.</h3>
<p>We help build your operating team, supporting U.S. job creation through leasing, property coordination and back-office roles. Staffing reflects your business plan and operating needs.</p>
</article>
<article>
<h3>Training, visibility and ongoing support.</h3>
<p>Online training and owner dashboards help you lead with confidence. Business reports document your active oversight and give your attorney records to review for applications and renewals.</p>
</article>
</div>
</section>
<section id="how-it-works" aria-labelledby="how-title">
<div>
<div>HOW IT WORKS</div>
<h2 id="how-title">Three steps. <span>One informed decision.</span>
</h2>
</div>
<ol>
<li>
<span>01 Conversation</span>
<h3>Explore the business.</h3>
<p>Discuss your goals, owner responsibilities and available territories with our team.</p>
<p>Discovery call · 30 minutes with Dylan Delaney, your contact at New Dawn. Choose a time that suits you.</p>
</li>
<li>
<span>02 Review</span>
<h3>Review the details.</h3>
<p>Read the current FDD and agreements with your advisers.</p>
<p>Franchise Disclosure Document: current. What to understand:</p>
<ul>
<li>Full investment</li>
<li>Services</li>
<li>Your obligations</li>
<li>Escrow terms</li>
</ul>
</li>
<li>
<span>03 Next steps</span>
<h3>Plan your next steps.</h3>
<p>Your independently retained attorney assesses your E-2 eligibility and handles legal advice and applications.</p>
<p>Your attorney: independent. The decision is yours. New Dawn is a franchisor, not a law firm.</p>
</li>
</ol>
</section>
<section id="questions" aria-labelledby="questions-title">
<div>
<div>THE DETAILS</div>
<h2 id="questions-title">FAQ
</h2>
</div>
<div>
<details id="owner-details">
<summary>
<span>The owner’s role and our operating support</span>
</summary>
<div>
<div>
<h3>You lead the business.</h3>
<p>The owner sets strategy, controls the business bank account, approves budgets and oversees the team. This is an actively directed business.</p>
<p>Remote oversight gives you flexibility without giving up those responsibilities. Discuss the office arrangement, territory and your proposed location with our team and your attorney.</p>
</div>
<div>
<h3>Our team supports daily work.</h3>
<p>Local teams handle daily operations under your direction. Online training, owner dashboards and reporting help you monitor the business and document decisions. The current FDD and agreements define the services and responsibilities.</p>
</div>
</div>
</details>
<details id="how">
<summary>
<span>From first conversation to an informed decision</span>
</summary>
<div>
<ol>
<li>
<strong>Explore the business.</strong> Discuss your goals, owner responsibilities and available territories with our team.</li>
<li>
<strong>Review the details.</strong> Read the current FDD and agreements with your advisers. Understand the full investment, services and obligations.</li>
<li>
<strong>Plan your next steps.</strong> Your independently retained attorney assesses your E-2 eligibility and handles legal advice and applications.</li>
</ol>
</div>
</details>
<details id="investment">
<summary>
<span>Escrow, the full refund and investment details</span>
</summary>
<div>
<p>All franchise investment funds stay in escrow pending your E-2 visa approval. If approval is not granted, those funds are refunded in full. Review the written escrow agreement with your independent attorney before transferring funds, including who holds them and how release or refund works.</p>
<p>Confirm the full investment, initial and ongoing fees, working capital and operating responsibilities in the current Franchise Disclosure Document and written agreements.</p>
<p>Ask our team for a written breakdown of your proposed package and any separate professional fees. Review any financial performance representation in Item 19; no earnings or return is guaranteed.</p>
<p>The business earns recurring monthly management fees from rental property owners, with leasing and renewal fees where applicable. Actual revenue depends on management agreements and business performance. The visa-contingent refund does not protect against business losses after funds are released.</p>
<a href="/request-fdd">Review the FDD request information</a>
</div>
</details>
<details id="referral-details">
<summary>
<span>If a broker introduced you</span>
</summary>
<div>
<p>New Dawn may compensate participating brokers when a referred client completes a qualifying franchise purchase. Ask your broker who pays them and how their compensation is calculated.</p>
<p>You decide whether the business fits your goals. Review the recommendation, all fees and services, and your proposed investment with your own advisers. Ask our team to explain your written pricing and any referral-related charges before you commit.</p>
</div>
</details>
<details id="team-details">
<summary>
<span>Meet the people behind New Dawn</span>
</summary>
<div>
<p>Our team brings experience in business operations, real estate, finance and technology, with operating roots in El Paso, Texas. Dylan Delaney is your contact for franchise conversations, the FDD and next steps.</p>
<p>Our team has supported investors through more than 70 E-2 visa approvals. That experience belongs to the team; it is not a promise about any individual application. U.S. authorities make all visa decisions.</p>
<a href="/team">Meet the full team</a>
</div>
</details>
<details id="eligibility-details">
<summary>
<span>E-2 eligibility and independent legal advice</span>
</summary>
<div>
<p>E-2 requirements include treaty-country nationality, a substantial investment in a real operating enterprise, and developing and directing that business. The client’s independently retained attorney assesses all applicable criteria.</p>
<p>Franchise ownership does not guarantee visa eligibility or approval. New Dawn provides franchise information and operational support, not legal or immigration advice. Attorney collaboration remains subject to the attorney’s professional obligations and applicable jurisdiction’s rules.</p>
<a href="https://travel.state.gov/content/travel/en/us-visas/employment/treaty-trader-investor-visa-e.html" target="_blank" rel="noopener">About the E-2 visa ↗</a>
</div>
</details>
</div>
</section>
<section aria-labelledby="team-title">
<div>
<div>MEET THE TEAM</div>
<h2 id="team-title">The people behind New Dawn. <span>Operations, real estate, finance and technology.</span>
</h2>
<p>Dylan Delaney is your contact for franchise conversations, the FDD and next steps.</p>
</div>
<ul>
<li>
<a href="/team">Chris von Pohlot <span>Managing Director</span>
</a>
</li>
<li>
<a href="/team">Tom Meister <span>Founding Member</span>
</a>
</li>
<li>
<a href="/team">Kamal Obbad <span>Founding Member</span>
</a>
</li>
<li>
<a href="/team">Zachary Bohlender <span>Founding Member</span>
</a>
</li>
<li>
<a href="/team">Dylan Delaney <span>Founding Member</span>
</a>
</li>
<li>
<a href="/team">Kevin Quinn <span>Technological Infrastructure</span>
</a>
</li>
<li>
<a href="/team">Jeffrey Tung <span>Founding Member</span>
</a>
</li>
</ul>
<a href="/team">Meet the full team <span aria-hidden="true">→</span>
</a>
</section>
<section aria-labelledby="professionals-title">
<div>
<div>ATTORNEYS &amp; BROKERS</div>
<h2 id="professionals-title">Your client needs a business. <span>That’s the part we do.</span>
</h2>
<p>We work with attorneys and brokers on different terms. In both, the client decides.</p>
</div>
<div>
<article id="attorneys" aria-labelledby="attorney-title">
<div>FOR IMMIGRATION ATTORNEYS</div>
<h3 id="attorney-title">A business option for your E-2 clients.</h3>
<p>Some E-2 clients have the funds and the treaty passport but no business to invest in. We franchise a property management business they can own and direct. Whether it fits is your call.</p>
<ul>
<li>Investment held in escrow and refunded in full if the visa is not approved</li>
<li>Operating, staffing and ownership records to review for applications and renewals</li>
<li>Join your client’s calls and read the FDD before they sign</li>
</ul>
<a href="mailto:franchising@newdawnfranchising.com?subject=Attorney%20inquiry%20%E2%80%94%20E-2%20franchise%20collaboration&amp;body=Hello%20New%20Dawn%2C%0A%0AI%20am%20an%20immigration%20attorney%20interested%20in%20discussing%20your%20franchise%20and%20how%20we%20can%20coordinate%20for%20clients.%0A%0AName%3A%0AFirm%3A%0APreferred%20contact%3A%0A%0APlease%20send%20information%20about%20the%20business%20model%20and%20attorney%20collaboration%20process.">Email our team <span aria-hidden="true">→</span>
</a>
<p>This attorney pathway does not offer referral compensation. We don’t pay attorneys and we don’t give legal advice.</p>
</article>
<article id="brokers" aria-labelledby="broker-title">
<div>FOR BROKERS</div>
<h3 id="broker-title">Refer clients who need an E-2 business.</h3>
<p>Introduce the client and we take it from there: the calls, the FDD and their questions. We pay participating brokers a referral fee under a written agreement you see before your first introduction.</p>
<ul>
<li>Your client’s funds stay in escrow, with a full refund if the visa is not approved</li>
<li>Your client directs the business and our local team handles the day-to-day</li>
<li>You tell your client how you are paid before the introduction</li>
</ul>
<a href="/partners">See how referrals work <span aria-hidden="true">→</span>
</a>
<p>Referral fees are paid only under the written agreement. Eligibility and any licensing requirements apply.</p>
</article>
</div>
</section>
<section id="contact" aria-labelledby="contact-title">
<div>
<div>GET STARTED</div>
<h2 id="contact-title">Let’s talk about <span>your next chapter.</span>
</h2>
<p>Get your questions answered. Discuss the business, operating support and whether a New Dawn franchise fits your plans. Your broker or attorney is welcome to join with your permission.</p>
<ul>
<li>The business and your responsibilities as owner</li>
<li>Escrow, the full refund terms and the FDD</li>
<li>Office space, staffing and ongoing support</li>
</ul>
<p>Please keep initial inquiries free of sensitive personal or client information.</p>
</div>
<div>
<div>
<img src="/dylan-headshot.png" alt="Dylan Delaney"/>
<div>
<strong>Dylan Delaney</strong>
<span>Director of Franchise Development</span>
</div>
</div>
<div>
<span>Discovery call</span>
<span>30 minutes</span>
</div>
<h3>A conversation. <span>A clearer next step.</span>
</h3>
<p>Choose a time on Dylan’s calendar. Bring your questions.</p>
<a href="https://calendly.com/dylan-newdawnfranchising/30min" target="_blank" rel="noopener">Choose a time with Dylan<span aria-hidden="true">↗</span>
</a>
<small>Opens Calendly to select a time.</small>
</div>
</section>
</div>
</main><footer><p>New York imagery expresses arrival in America and does not represent an available franchise territory. New Dawn Franchising LLC is a franchisor, not a law firm. No visa or financial outcome is guaranteed. Past outcomes do not guarantee future visa approval, and timelines vary by country and consulate. Franchise offers are made only through the applicable Franchise Disclosure Document and subject to applicable law.</p></footer>`,
  },

  "/other-businesses": {
    title: `Other Supported Businesses | ${SITE}`,
    description:
      "Explore New Dawn’s other supported business verticals: telecom and insurance. Own and direct your business with training and operational support. Book a discovery call.",
    html: `
<main><section><div>OTHER BUSINESSES</div><h1>More ways to build <span>your American chapter.</span></h1><p>Property management is our lead franchise opportunity. If your interests point elsewhere, explore these other supported business verticals with our team.</p><a href="/">← Back to property management</a></section>
<section><article><div>01 · TELECOM</div><h2>Keep people <span>connected.</span></h2><p>A service business centered on connectivity, with centralized sales workflows, training, and reporting tools.</p><ul><li>Sales and service workflows</li><li>Team training and operational support</li><li>Owner oversight and performance reporting</li></ul><a href="https://calendly.com/dylan-newdawnfranchising/30min" target="_blank" rel="noopener">Book a discovery call </a><a href="/telecom">More about telecom</a></article><article><div>02 · INSURANCE</div><h2>Build lasting <span>relationships.</span></h2><p>A client-service business with systems and training to support the operating team you lead.</p><ul><li>Client relationship workflows</li><li>Operational training and support</li><li>Owner direction and team supervision</li></ul><a href="https://calendly.com/dylan-newdawnfranchising/30min" target="_blank" rel="noopener">Book a discovery call </a><a href="/insurance">More about insurance</a></article>
<div><div>OUR LEAD OPPORTUNITY</div><h2>Start with property management. <span>The model, your role and the support behind it.</span></h2><a href="/#opportunities">See the franchise <span>→</span></a></div></section><p>New Dawn Franchising LLC is a franchisor, not a law firm. No visa or financial outcome is guaranteed. Franchise offers are made only through the applicable Franchise Disclosure Document and subject to applicable law.</p>
</main>`,
  },

  "/about": {
    title: `About ${SITE} | Multi-Vertical E-2 Visa Franchisor for International Investors`,
    description:
      "Learn about New Dawn Franchising LLC — a multi-vertical franchisor specializing in E-2 visa-qualifying franchises across Property Management, Telecom, and Insurance, backed by the New Dawn Franchising Group of Companies™.",
    html: `
<main>
  <h1>About New Dawn Franchising</h1>
  <p>${TAGLINE}</p>
  <p>New Dawn Franchising LLC is a multi-vertical franchisor headquartered in El Paso, Texas. We work exclusively with E-2 visa investors who want to own a real, operating U.S. business — one they direct and control — across three recurring-revenue industries: Property Management, Telecom, and Insurance.</p>
  <p>Unlike general-purpose franchises retrofitted for visa purposes, New Dawn was designed from the ground up with the E-2 investor in mind. Our legal structure, operating model, and proprietary technology all reflect the requirements of the E-2 treaty investor visa.</p>

  <section>
    <h2>Three Recurring-Revenue Verticals</h2>
    <ul>
      <li><strong>Property Management</strong> — Long-term rental management operations with local execution teams and owner-level reporting.</li>
      <li><strong>Telecom</strong> — Recurring-service telecom operations supported by centralized systems, sales workflows, and oversight dashboards.</li>
      <li><strong>Insurance</strong> — Insurance-sector franchise operations designed around compliant supervision, client service, and recurring revenue.</li>
    </ul>
  </section>

  <section>
    <h2>The New Dawn Franchising Group of Companies™</h2>
    <p>New Dawn Franchising is part of the New Dawn Franchising Group of Companies™ — an established organization with large, experienced teams across real estate, financing, and law, each with over a decade of proven success. All supported by proprietary technology built in-house.</p>
    <ul>
      <li><strong>Star Spangled Banner Realty</strong> — An established real estate brokerage with dozens of experienced agents and over a decade of expertise across El Paso and beyond.</li>
      <li><strong>New Dawn Financing</strong> — In-house financing solutions to help franchise buyers structure their investment and meet E-2 capital requirements.</li>
      <li><strong>New Dawn Legal</strong> — Partner immigration attorneys specializing in E-2 visa applications for franchise investors.</li>
      <li><strong>New Dawn Property Management</strong> — The operational arm that provides management services for the property management vertical.</li>
    </ul>
  </section>

  <section>
    <h2>Our Mission</h2>
    <p>To create a clear, compliant, and professionally operated pathway for international investors to establish and direct a U.S. business through the E-2 Treaty Investor Visa — and to build lasting value for every franchisee in our network.</p>
  </section>

  <section>
    <h2>Contact Us</h2>
    <address>
      <p>${ADDR}</p>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/team": {
    title: `Our Team | ${SITE}`,
    description:
      "Meet the New Dawn Franchising leadership team — experienced professionals in property management, real estate, immigration law, and franchise operations.",
    html: `
<main>
  <h1>Our Team</h1>
  <p>New Dawn Franchising is led by experienced professionals in property management, real estate, immigration law, and franchise operations. Our team is dedicated to helping E-2 visa investors build and direct successful U.S. businesses.</p>

  <section>
    <h2>Leadership</h2>
    <ul>
      <li><strong>Chris Von Pohlot</strong> — Managing Director. Founder and visionary behind New Dawn Franchising LLC. Chris brings deep expertise in property management, franchise development, and building scalable operational systems for E-2 visa investors.</li>
      <li><strong>Tom Meister</strong> — Advisor. Founding Member. Brings decades of experience in real estate and business operations to the New Dawn advisory team.</li>
      <li><strong>Kamal Obbad</strong> — Advisor. Founding Member. Expert in franchise development, investor relations, and strategic business growth.</li>
      <li><strong>Zachary Bohlender</strong> — Advisor. Founding Member. Specialist in legal compliance, franchise disclosure, and investor structuring.</li>
      <li><strong>Dylan Delaney</strong> — Advisor. Founding Member. Experienced in property management operations and franchise system development.</li>
      <li><strong>Kevin Hatch</strong> — Advisor. Founding Member. Expert in real estate investment, market analysis, and franchise territory evaluation.</li>
    </ul>
  </section>
</main>`,
  },

  "/e2-visa-franchise": {
    title: `The Franchisor Built for the E-2 Visa | ${SITE}`,
    description:
      "New Dawn Franchising is a multi-vertical franchisor built specifically for the E-2 Treaty Investor Visa. Choose Property Management, Telecom, or Insurance — own and direct a real U.S. business from $225,000. FDD available upon request.",
    html: `
<main>
  <h1>The Franchisor Built for the E-2 Visa</h1>
  <p>New Dawn Franchising is a multi-vertical franchisor designed specifically for E-2 Treaty Investor Visa investors. You choose one of three recurring-revenue franchises — Property Management, Telecom, or Insurance — and own, develop, and direct a real U.S. business. You control the bank account, make the payments, and set strategy; New Dawn implements the day-to-day operations under your direction.</p>
  <p>Unlike general-purpose franchises that merely qualify for the E-2 visa, New Dawn was designed from the ground up around the E-2 requirements.</p>

  <section>
    <h2>Designed Around the E-2 Requirements</h2>
    <ul>
      <li><strong>A substantial investment:</strong> Franchise investment starts at $225,000, sized to meet the E-2 substantiality test.</li>
      <li><strong>Capital genuinely at risk:</strong> Your investment funds a real, operating U.S. business, satisfying the E-2 "at-risk" requirement.</li>
      <li><strong>You direct and develop it:</strong> You own the franchise, control and manage the bank account, make the payments, approve hiring, and make the key decisions. New Dawn implements the day-to-day operations under your direction.</li>
      <li><strong>More than a marginal enterprise:</strong> All three verticals are recurring-revenue businesses built to generate real, ongoing activity.</li>
      <li><strong>Open to treaty nationals:</strong> The E-2 visa is available to nationals of 80+ treaty countries.</li>
    </ul>
  </section>

  <section>
    <h2>Choose Your Franchise Vertical</h2>
    <ul>
      <li><strong>Property Management</strong> — Long-term rental management operations with local execution teams and owner-level reporting.</li>
      <li><strong>Telecom</strong> — Recurring-service telecom operations supported by centralized systems, sales workflows, and oversight dashboards.</li>
      <li><strong>Insurance</strong> — Insurance-sector franchise operations designed around compliant supervision, client service, and recurring revenue.</li>
    </ul>
  </section>

  <section>
    <h2>Frequently Asked Questions</h2>
    <h3>What does "a franchisor built for the E-2 visa" mean?</h3>
    <p>Most franchises are general-purpose businesses that happen to qualify for the E-2 visa. New Dawn Franchising was designed from the ground up around the E-2 requirements — a substantial, at-risk investment in a real operating business that you own and direct.</p>
    <h3>Which franchise verticals does New Dawn offer?</h3>
    <p>Three recurring-revenue industries chosen for E-2 fit: Property Management, Telecom, and Insurance.</p>
    <h3>How much do I need to invest?</h3>
    <p>Franchise investment starts at $225,000, structured to meet the E-2 substantial-investment requirement. Financing options are available.</p>
    <h3>Who directs the business — the franchisee or New Dawn?</h3>
    <p>The franchisee directs the business. You control the bank account, make all payments, approve hiring and major decisions, and set strategy. New Dawn implements the day-to-day operations under your direction and reports to you; it does not own, control, or direct your business.</p>
    <h3>Do I have to run the business day-to-day?</h3>
    <p>No. Each vertical is structured so you are the business director and decision-maker while New Dawn's trained local team implements the day-to-day work under your direction.</p>
    <h3>Can I live anywhere in the U.S.?</h3>
    <p>Yes. New Dawn is headquartered in El Paso, Texas, but qualified E-2 owners can live anywhere in the United States.</p>
  </section>

  <section>
    <h2>Request Information</h2>
    <p>Contact us to request the FDD and schedule an intro call.</p>
    <address>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
    faq: [
      {
        question: "What does \"a franchisor built for the E-2 visa\" mean?",
        answer:
          "Most franchises are general-purpose businesses that happen to qualify for the E-2 visa. New Dawn Franchising was designed from the ground up around the E-2 requirements — a substantial, at-risk investment in a real operating business that you own and direct.",
      },
      {
        question: "Which franchise verticals does New Dawn offer?",
        answer:
          "Three recurring-revenue industries chosen for E-2 fit: Property Management, Telecom, and Insurance. You select the one that best matches your goals during the discovery process.",
      },
      {
        question: "How much do I need to invest?",
        answer:
          "Franchise investment starts at $225,000, structured to meet the E-2 substantial-investment requirement. Financing options are available.",
      },
      {
        question: "Who directs the business — the franchisee or New Dawn?",
        answer:
          "The franchisee directs the business. You control the bank account, make all payments, approve hiring and major decisions, and set strategy. New Dawn implements the day-to-day operations under your direction and reports to you; it does not own, control, or direct your business.",
      },
      {
        question: "Do I have to run the business day-to-day?",
        answer:
          "No. Each vertical is structured so you are the business director and decision-maker. You keep ownership control, manage the bank account, and make the payments while New Dawn's trained local team implements the day-to-day work under your direction.",
      },
      {
        question: "Can I live anywhere in the U.S.?",
        answer:
          "Yes. New Dawn is headquartered in El Paso, Texas, but qualified E-2 owners can live anywhere in the United States while maintaining executive oversight of the franchise.",
      },
    ],
  },

  "/e2-fit": {
    title: `E-2 Visa Franchise Fit | Why New Dawn is the Right E-2 Business | ${SITE}`,
    description:
      "New Dawn Franchising is built specifically for the E-2 Treaty Investor Visa. Learn why our multi-vertical franchise model — Property Management, Telecom, and Insurance — satisfies E-2 requirements and how you can qualify.",
    html: `
<main>
  <h1>Why New Dawn is the Right E-2 Visa Franchise</h1>
  <p>The E-2 Treaty Investor Visa requires a substantial investment in a real, active U.S. business that you own and direct. New Dawn Franchising is structured specifically to meet every E-2 requirement — from the investment amount to the "at risk" capital test to the requirement that you direct and develop the enterprise.</p>

  <section>
    <h2>E-2 Visa Requirements — and How We Satisfy Each One</h2>
    <ul>
      <li><strong>Substantial investment:</strong> Our franchise packages start at $225,000 — a proven threshold that immigration attorneys consistently use for E-2 petitions.</li>
      <li><strong>Capital at risk:</strong> Your franchise investment is a real, operating business. The capital is at commercial risk, satisfying the E-2 "at risk" requirement.</li>
      <li><strong>Ownership and direction:</strong> You are the franchise owner and director. You control the bank accounts, make all key business decisions, and oversee operations.</li>
      <li><strong>More than marginal enterprise:</strong> Our property management territories generate real revenue from day one, with a network of 300+ active management contracts.</li>
      <li><strong>Treaty country nationality:</strong> E-2 is available to nationals of over 80 treaty countries. Contact us to confirm your country's eligibility.</li>
    </ul>
  </section>

  <section>
    <h2>The E-2 Visa Process with New Dawn</h2>
    <ol>
      <li>Sign the franchise agreement and place your investment</li>
      <li>Work with our partner immigration attorneys to prepare your E-2 petition</li>
      <li>E-2 visa approved — you're authorized to enter or remain in the U.S.</li>
      <li>Your territory-approved manager begins or continues day-to-day operations</li>
      <li>90-day contract replacement guarantee protects your portfolio</li>
      <li>Live anywhere in the USA while your franchise operates in El Paso, Texas</li>
    </ol>
  </section>

  <section>
    <h2>Why Property Management for E-2?</h2>
    <p>Property management is one of the strongest E-2 visa business categories because:</p>
    <ul>
      <li>High demand for professional rental management in growing U.S. markets</li>
      <li>Recurring revenue from monthly management fees provides stable cash flow</li>
      <li>Scalable model — add contracts without proportional increase in overhead</li>
      <li>Real, active business operations that clearly satisfy E-2 "non-marginal" requirements</li>
      <li>El Paso, Texas has a strong and growing rental market with consistent demand</li>
    </ul>
  </section>

  <section>
    <h2>Frequently Asked Questions About E-2 and New Dawn</h2>
    <h3>Which countries are eligible for the E-2 visa?</h3>
    <p>The E-2 visa is available to nationals of countries that have a bilateral investment treaty with the United States. There are over 80 eligible countries including Mexico, Canada, Germany, Japan, South Korea, Turkey, Israel, and many more. Contact us to confirm your country's eligibility.</p>
    <h3>How long does the E-2 visa last?</h3>
    <p>E-2 visas are typically issued for 2–5 years and can be renewed indefinitely as long as the business remains operational and you continue to direct the enterprise.</p>
    <h3>Can my spouse and children come to the U.S. on E-2?</h3>
    <p>Yes. E-2 visa holders can bring their spouse and unmarried children under 21 as E-2 dependents. Your spouse is eligible for work authorization anywhere in the U.S.</p>
  </section>
</main>`,
    faq: [
      {
        question: "Which countries are eligible for the E-2 visa?",
        answer:
          "The E-2 visa is available to nationals of countries that have a bilateral investment treaty with the United States. There are over 80 eligible countries including Mexico, Canada, Germany, Japan, South Korea, Turkey, Israel, and many more. Contact us to confirm your country's eligibility.",
      },
      {
        question: "How long does the E-2 visa last?",
        answer:
          "E-2 visas are typically issued for 2–5 years and can be renewed indefinitely as long as the business remains operational and you continue to direct the enterprise.",
      },
      {
        question: "Can my spouse and children come to the U.S. on E-2?",
        answer:
          "Yes. E-2 visa holders can bring their spouse and unmarried children under 21 as E-2 dependents. Your spouse is eligible for work authorization anywhere in the U.S.",
      },
    ],
  },

  "/territories": {
    title: `Where You Operate | Territories & Nationwide Verticals | ${SITE}`,
    description:
      "Each New Dawn vertical has its own footprint: Property Management runs in defined local territories (El Paso, TX, with 300+ contracts), while Telecom and Insurance are recurring-revenue businesses that serve clients across the United States.",
    html: `
<main>
  <h1>Where You Operate</h1>
  <p>New Dawn is a multi-vertical franchise platform, and each vertical has its own geographic footprint. Property Management is a local, on-the-ground business that runs in defined territories. Telecom and Insurance are recurring-revenue businesses that are not tied to one city — they serve clients across the entire United States.</p>

  <section>
    <h2>Property Management — local territories (El Paso, Texas)</h2>
    <p>Property management is an on-the-ground service business: you manage physical homes, coordinate local vendors, and serve property owners in a specific market. It runs in defined geographic territories, and our operations are established in El Paso, Texas with 300+ active management contracts in the network. Leasing, inspections, and maintenance happen on location, so the business is tied to a metro.</p>
  </section>

  <section>
    <h2>Telecom (VoIP) — nationwide</h2>
    <p>Telecom is a recurring-subscription business delivered over the internet and phone networks. It is not tied to a storefront or a single metro — subscribers can be located anywhere in the U.S., so the market is national rather than a fixed territory. You direct the business while centralized systems and teams handle provisioning, billing, and support.</p>
  </section>

  <section>
    <h2>Insurance — nationwide</h2>
    <p>Insurance is a renewal-driven business built on a book of clients and recurring premiums. Like telecom, it is not confined to a single metro — you build a nationwide book of business, subject to applicable state licensing. Licensed staff handle regulated activity under proper supervision while you direct the operation.</p>
  </section>

  <section>
    <h2>Direct your business — and live where you choose</h2>
    <p>Wherever your business operates, you direct it. New Dawn is headquartered in El Paso, Texas, and the Property Management operation runs there, but qualified E-2 owners can live elsewhere in the United States while maintaining ownership, financial control, and executive oversight. Telecom and Insurance add nationwide reach on top of that flexibility.</p>
  </section>

  <section>
    <h2>Availability &amp; next steps</h2>
    <p>Tell us your goals and timeline and we'll walk you through whether a local Property Management territory or a nationwide Telecom or Insurance business is the better fit — then send the FDD.</p>
    <address>
      <p>${ADDR}</p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
    </address>
  </section>
</main>`,
  },

  "/contact": {
    title: `Request Information | ${SITE}`,
    description:
      "Contact New Dawn Franchising to request the FDD, investor overview deck, or to schedule an intro call. También hablamos español.",
    html: `
<main>
  <h1>Request Information</h1>
  <p>Share a few details and we will send you our overview deck and next steps. También hablamos español.</p>

  <section>
    <h2>What Happens Next</h2>
    <ol>
      <li>We send the overview deck and operating model</li>
      <li>We confirm your timeline and territory interest</li>
      <li>We schedule a short intro call</li>
      <li>We share next steps and required materials including the FDD</li>
    </ol>
  </section>

  <section>
    <h2>Contact Details</h2>
    <address>
      <p>${ADDR}</p>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/process": {
    title: `How the Franchise Works | ${SITE}`,
    description:
      "Learn how the New Dawn Franchising process works — from initial investment to E-2 visa approval to running your property management franchise in El Paso, Texas.",
    html: `
<main>
  <h1>How New Dawn Franchising Works</h1>
  <p>A clear, structured process from your first inquiry to E-2 visa approval and franchise operations.</p>

  <section>
    <h2>The New Dawn Process</h2>
    <ol>
      <li><strong>Discovery &amp; Information</strong> — Request our investor overview deck and FDD. Schedule an intro call with our team. Ask questions, review materials, and determine if New Dawn is the right fit.</li>
      <li><strong>Franchise Agreement &amp; Investment</strong> — Sign the franchise agreement and place your investment starting at $225,000. This creates your legal franchise entity and activates your territory.</li>
      <li><strong>E-2 Visa Application</strong> — Our partner immigration attorneys prepare and file your E-2 petition with all required documentation, including the FDD and proof of investment.</li>
      <li><strong>Approval &amp; Onboarding</strong> — Once approved, you complete our franchise onboarding program. Your territory manager is assigned and operations begin.</li>
      <li><strong>Ongoing Operations &amp; Growth</strong> — Your territory manager handles day-to-day management. You direct the business, review performance, and grow your portfolio.</li>
    </ol>
  </section>

  <section>
    <h2>Timeline</h2>
    <p>Most investors complete the full process — from initial inquiry to E-2 visa approval — in 4 to 8 months. Timeline varies by country of nationality and consulate processing times.</p>
  </section>
</main>`,
  },

  "/blog": {
    title: `Blog | Property Management &amp; E-2 Visa Insights | ${SITE}`,
    description:
      "Insights on property management franchising, the E-2 Treaty Investor Visa, Texas real estate, and franchise investment for international investors.",
    html: `
<main>
  <h1>New Dawn Franchising Blog</h1>
  <p>Insights on property management franchising, the E-2 Treaty Investor Visa, Texas real estate, and franchise investment for international investors.</p>
</main>`,
  },

  "/marketing": {
    title: `Franchise Marketing System | ${SITE}`,
    description:
      "New Dawn franchisees get access to a proprietary marketing academy — automating lead generation, email campaigns, social media, and property marketing from one dashboard.",
    html: `
<main>
  <h1>Your Marketing Engine</h1>
  <p>A state-of-the-art marketing department at your fingertips, powered by proprietary technology built exclusively for New Dawn franchisees. Our systems automate campaigns, generate content, and optimize your outreach — with a human touch — so you can grow your property management portfolio without becoming a marketing expert.</p>

  <section>
    <h2>One Portal. Every Marketing Channel.</h2>
    <ul>
      <li>Email drip campaigns for property owners and tenants</li>
      <li>Social media content and scheduling</li>
      <li>Pay-per-click advertising management</li>
      <li>Property listing syndication</li>
      <li>Lead tracking and follow-up automation</li>
      <li>Performance analytics and reporting</li>
    </ul>
  </section>
</main>`,
  },

  "/real-estate": {
    title: `Real Estate Opportunities | ${SITE} &amp; Star Spangled Banner Realty`,
    description:
      "New Dawn franchisees can earn real estate referral commissions and become licensed agents through Star Spangled Banner Realty — a partner brokerage with over a decade of Texas real estate experience.",
    html: `
<main>
  <h1>Real Estate Income for New Dawn Franchisees</h1>
  <p>Your New Dawn franchise doesn't just earn property management fees. You also have access to real estate income through Star Spangled Banner Realty — our affiliated brokerage with dozens of experienced agents and over a decade of expertise across El Paso and beyond.</p>

  <section>
    <h2>Star Spangled Banner Realty</h2>
    <p>Star Spangled Banner Realty brings over a decade of experience, dozens of experienced agents, and the proprietary tools you need to succeed in Texas real estate.</p>
  </section>

  <section>
    <h2>How You Can Earn Real Estate Income</h2>
    <ul>
      <li>Earn referral commissions by referring buyers and sellers — no license required</li>
      <li>Become a licensed real estate agent with our support and mentorship</li>
      <li>Use your franchise marketing academy to generate real estate leads in El Paso and surrounding areas</li>
    </ul>
  </section>
</main>`,
  },

  "/quiz": {
    title: `E-2 Franchise Fit Quiz | Is New Dawn Right for You? | ${SITE}`,
    description:
      "Take our short quiz to find out if New Dawn Franchising is the right E-2 visa franchise for your situation. Takes less than 2 minutes.",
    html: `
<main>
  <h1>Is New Dawn Franchising Right for You?</h1>
  <p>Take our short fit quiz to find out if New Dawn is the right E-2 visa franchise for your situation. Takes less than 2 minutes.</p>
  <p>We'll ask about your investment timeline, capital range, and goals to help you understand if our model aligns with your E-2 visa franchise investment plans.</p>
</main>`,
  },

  "/property-management": {
    title: `Property Management Franchise for E-2 Visa Investors — Long-Term Rentals | ${SITE}`,
    description:
      "E-2 visa property management franchise. Own and direct a recurring-revenue long-term rental management business — you manage the bank account and make the payments — while New Dawn implements the day-to-day operations under your direction. Investment from $225,000. FDD available upon request.",
    html: `
<main>
  <h1>Property Management: Recurring Revenue You Direct, Operations We Run</h1>
  <p>The New Dawn Property Management franchise is a real, operating U.S. business that manages residential long-term rentals on behalf of property owners — handling leasing, rent collection, tenant relations, maintenance coordination, and owner reporting under ongoing management agreements. It is structured so you own and direct the enterprise — managing the bank account, making the payments, and making the key decisions — while New Dawn implements the day-to-day operations under your direction, exactly as the E-2 visa requires.</p>

  <section>
    <h2>Where the recurring revenue comes from</h2>
    <p>Each property owner signs an ongoing management agreement appointing your franchise to manage their rental. The franchise earns a recurring monthly management fee for every property under management, plus leasing/tenant-placement fees and, where applicable, renewal fees — so revenue compounds as the portfolio of doors under management grows and clients renew.</p>
  </section>

  <section>
    <h2>You direct it; New Dawn implements the day-to-day</h2>
    <p>You are the owner and director. You set direction, review performance, approve key decisions, and keep ownership and bank-account control. Approved local teams handle leasing, tenant relations, rent collection, and maintenance, supported by proprietary technology and owner dashboards that give you the information you use to supervise and decide.</p>
  </section>

  <section>
    <h2>Why property management fits the E-2 visa</h2>
    <ul>
      <li>You own and direct a genuine operating business — the foundation of a strong E-2 petition.</li>
      <li>Recurring monthly management fees that compound rather than restarting from zero.</li>
      <li>Long-term (annual) leases mean steadier income and lower turnover than short-term rentals.</li>
      <li>The business employs U.S. workers, helping demonstrate the enterprise is more than marginal.</li>
      <li>Owner dashboards and reporting create an auditable record of your active oversight for renewals.</li>
    </ul>
  </section>

  <section>
    <h2>Investment overview</h2>
    <p>Property Management franchise investment starts at $225,000, covering your franchise license, training, technology platform access, and operational setup. Financing options are available through affiliated lending partners. The E-2 visa requires a substantial, at-risk investment in a U.S. business; this vertical is structured to meet that requirement. Full details are in the Franchise Disclosure Document (FDD).</p>
  </section>

  <section>
    <h2>Frequently Asked Questions</h2>
    <h3>What does the Property Management franchise actually do?</h3>
    <p>It manages residential long-term rentals on behalf of property owners — leasing, rent collection, tenant relations, maintenance coordination, and owner reporting — under ongoing management agreements.</p>
    <h3>Do I have to run the day-to-day myself?</h3>
    <p>No. You are the owner and director. New Dawn implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.</p>
    <h3>Is this long-term rentals or short-term/vacation rentals?</h3>
    <p>Long-term rentals — annual leases with established tenants, which provide steadier monthly income and lower turnover.</p>
    <h3>How much do I invest?</h3>
    <p>Property Management franchise investment starts at $225,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.</p>
  </section>

  <section>
    <h2>Request the FDD</h2>
    <p>Contact us to request the FDD and schedule an intro call.</p>
    <address>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
    faq: [
      {
        question: "What does the Property Management franchise actually do?",
        answer:
          "It manages residential long-term rentals on behalf of property owners — handling leasing, rent collection, tenant relations, maintenance coordination, and owner reporting — under ongoing management agreements.",
      },
      {
        question: "Where does the recurring revenue come from?",
        answer:
          "Each property owner signs a management agreement. The franchise earns a recurring monthly management fee for every property under management, plus leasing fees when tenants are placed, so revenue builds as the portfolio grows and clients renew.",
      },
      {
        question: "Do I have to run the day-to-day myself?",
        answer:
          "No. You are the owner and director. New Dawn implements the day-to-day operations under your direction while you maintain ownership control, manage the bank account, make the payments, and supervise the team through your owner dashboard.",
      },
      {
        question: "How much do I invest?",
        answer:
          "Property Management franchise investment starts at $225,000. The E-2 visa has no fixed minimum, but the investment must be substantial relative to the total cost of the business.",
      },
    ],
  },

  "/telecom": {
    title: `Telecom (VoIP) Franchise for E-2 Visa Investors — Recurring Subscriptions | ${SITE}`,
    description:
      "E-2 visa telecom franchise. Own and direct a recurring-subscription VoIP/telecom business while New Dawn's teams and systems run daily operations. Investment from $225,000. FDD available upon request.",
    html: `
<main>
  <h1>Telecom: A Recurring-Subscription Business You Direct</h1>
  <p>The New Dawn Telecom franchise operates a recurring-service telecom/VoIP business — customers subscribe to ongoing communication services and are billed every month. It is structured so you own and direct the enterprise — managing the bank account, making the payments, and making the key decisions — while New Dawn's centralized systems, sales workflows, and team implement the day-to-day operations under your direction, exactly as the E-2 visa requires.</p>

  <section>
    <h2>Recurring subscription revenue</h2>
    <p>Telecom revenue is subscription-based: each customer pays a recurring monthly fee for service. That single fact is what makes telecom attractive both as an investment and as the foundation of a credible E-2 business — predictable, compounding revenue across a growing subscriber base.</p>
  </section>

  <section>
    <h2>You direct it; systems and teams run it</h2>
    <p>You are the owner and director — you set strategy, approve key decisions, control the bank accounts, and supervise performance. Centralized billing, provisioning, customer-service workflows, and proprietary technology handle the day-to-day so you keep executive control without managing every ticket.</p>
  </section>

  <section>
    <h2>Why telecom fits the E-2 visa</h2>
    <ul>
      <li>You own and direct a real, active enterprise — central to a strong E-2 petition.</li>
      <li>Recurring monthly subscriptions provide substantial, non-marginal revenue.</li>
      <li>The business employs U.S. workers and produces an auditable operating record for renewals.</li>
      <li>Investment from $225,000, structured to meet the E-2 substantial, at-risk requirement.</li>
    </ul>
  </section>

  <section>
    <h2>Request the FDD</h2>
    <p>Contact us to request the FDD and schedule an intro call.</p>
    <address>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/insurance": {
    title: `Insurance Franchise for E-2 Visa Investors — Recurring Premiums & Renewals | ${SITE}`,
    description:
      "E-2 visa insurance franchise. Own and direct a recurring-revenue insurance operation built around compliant supervision, client service, and renewals — you manage the bank account and make the payments — while New Dawn's licensed team implements the day-to-day operations under your direction. Investment from $225,000. FDD available upon request.",
    html: `
<main>
  <h1>Insurance: Recurring Renewal Revenue You Direct</h1>
  <p>The New Dawn Insurance franchise operates an insurance-sector business built around recurring premiums, policy renewals, and ongoing client service. It is structured so you own and direct the enterprise — managing the bank account, making the payments, and making the key decisions, with licensed staff handling regulated activities under your supervision — while New Dawn implements the day-to-day operations under your direction, exactly as the E-2 visa requires.</p>

  <section>
    <h2>Where the recurring revenue comes from</h2>
    <p>Insurance is renewal-driven: policies generate commissions that recur as clients renew year after year. A growing book of business compounds, producing predictable revenue and the kind of ongoing activity that supports a credible E-2 case.</p>
  </section>

  <section>
    <h2>You direct it; New Dawn implements the day-to-day</h2>
    <p>You are the owner and director. You set direction, approve key decisions, control the bank accounts, and supervise the operation. Licensed producers and service staff handle regulated, day-to-day activity under proper supervision, supported by proprietary technology and owner reporting.</p>
  </section>

  <section>
    <h2>Why insurance fits the E-2 visa</h2>
    <ul>
      <li>You own and direct a genuine operating business — the foundation of a strong E-2 petition.</li>
      <li>Recurring premiums and renewals create substantial, non-marginal revenue.</li>
      <li>The business employs U.S. workers and creates an auditable record for renewals.</li>
      <li>Investment from $225,000, structured to meet the E-2 substantial, at-risk requirement.</li>
    </ul>
  </section>

  <section>
    <h2>Request the FDD</h2>
    <p>Contact us to request the FDD and schedule an intro call.</p>
    <address>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/e-2-visa-process": {
    title: `The E-2 Visa Process, Explained | Treaty Countries, Investment & Timeline | ${SITE}`,
    description:
      "An in-depth walkthrough of the E-2 Treaty Investor Visa: treaty countries, the substantial and at-risk investment requirement, the own-and-direct requirement, typical timeline, and the role of partner immigration attorneys. Learn how a New Dawn franchise fits.",
    html: `
<main>
  <h1>The E-2 Treaty Investor Visa Process, Step by Step</h1>
  <p>The E-2 Treaty Investor Visa lets nationals of treaty countries live and work in the United States based on a substantial investment in a U.S. business they own and direct. This guide walks through the core requirements — treaty countries, the substantial and at-risk investment, the own-and-direct requirement, marginality, and the typical timeline — and how a New Dawn franchise is structured to fit.</p>

  <section>
    <h2>Treaty countries</h2>
    <p>The E-2 visa is available to nationals of countries that maintain a qualifying treaty of commerce and navigation with the United States — more than 80 countries. Examples include Mexico, Canada, Germany, Japan, South Korea, Spain, Italy, Turkey, Israel, Argentina, Colombia, the United Kingdom, and France. The list changes over time; confirm your country's current eligibility with a licensed immigration attorney.</p>
  </section>

  <section>
    <h2>The substantial and at-risk investment requirement</h2>
    <p>There is no fixed legal minimum, but the investment must be "substantial" relative to the total cost of the business and must be irrevocably committed and genuinely at commercial risk. A properly structured purchase contingent on E-2 visa approval can use escrow; your independent attorney should review the commitment, release and refund terms. This does not remove the risk of business losses. A New Dawn franchise investment from $225,000 funds a real, operating U.S. business across Property Management, Telecom, or Insurance — capital placed at risk in an active enterprise.</p>
  </section>

  <section>
    <h2>The "own and direct" requirement</h2>
    <p>The investor must own at least 50% of the enterprise and develop and direct it. New Dawn's model is built around this: you hold ownership, control and manage the business bank account, make the payments, approve hiring and the key decisions, and supervise performance. New Dawn implements the day-to-day operations under your direction. That is a substantive directing role — not passive investment.</p>
  </section>

  <section>
    <h2>More than a marginal enterprise</h2>
    <p>The business must do more than earn a minimal living for you and your family. Recurring-revenue verticals that employ U.S. workers and generate ongoing activity directly address the non-marginality requirement.</p>
  </section>

  <section>
    <h2>Typical timeline</h2>
    <p>A typical path runs: discovery and FDD review, franchise agreement and investment, business plan preparation, filing the E-2 petition, and the consular interview or change of status. Most investors complete the process in roughly 4–8 months, varying by country and consulate. E-2 status is granted in increments (often 2–5 years) and is renewable while the business operates and you continue to direct it.</p>
  </section>

  <section>
    <h2>The role of partner immigration attorneys</h2>
    <p>New Dawn works alongside experienced immigration attorneys who prepare and file your E-2 petition. New Dawn Franchising is a franchisor, not a law firm, and does not provide legal or immigration advice; you retain your own licensed U.S. immigration counsel. Purchasing a franchise never guarantees a visa — eligibility and approval are determined solely by U.S. consular officers and USCIS.</p>
  </section>

  <section>
    <h2>Frequently Asked Questions</h2>
    <h3>Which countries are eligible for the E-2 visa?</h3>
    <p>Nationals of 80+ treaty countries. Examples include Mexico, Canada, Germany, Japan, South Korea, Spain, Italy, Turkey, and Israel. Confirm your country's current eligibility with a licensed immigration attorney.</p>
    <h3>How much do I need to invest?</h3>
    <p>There is no fixed legal minimum; the investment must be substantial and at risk. New Dawn franchise investment starts at $225,000.</p>
    <h3>Does buying a franchise guarantee the E-2 visa?</h3>
    <p>No. A franchise can support a strong petition, but approval is decided solely by U.S. consular officers and USCIS.</p>
    <h3>Can my spouse and children come with me?</h3>
    <p>Yes. E-2 holders can bring a spouse and unmarried children under 21 as dependents, and spouses are eligible for U.S. work authorization.</p>
    <h3>Can the E-2 lead to a green card?</h3>
    <p>The E-2 itself is a nonimmigrant visa, but a growing business can become a pathway to the EB-5 immigrant investor program. This is not guaranteed and depends on your circumstances.</p>
  </section>

  <section>
    <h2>Request the FDD</h2>
    <p>Contact us to request the FDD and schedule an intro call.</p>
    <address>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
    faq: [
      {
        question: "Which countries are eligible for the E-2 visa?",
        answer:
          "Nationals of 80+ treaty countries. Examples include Mexico, Canada, Germany, Japan, South Korea, Spain, Italy, Turkey, and Israel. Confirm your country's current eligibility with a licensed immigration attorney.",
      },
      {
        question: "How much do I need to invest for the E-2 visa?",
        answer:
          "There is no fixed legal minimum; the investment must be substantial relative to the total cost of the business and genuinely at risk. New Dawn franchise investment starts at $225,000.",
      },
      {
        question: "Does buying a franchise guarantee the E-2 visa?",
        answer:
          "No. A franchise can support a strong petition, but eligibility and approval are determined solely by U.S. consular officers and USCIS. New Dawn does not provide legal or immigration advice or guarantee any outcome.",
      },
      {
        question: "Can my spouse and children come with me on the E-2 visa?",
        answer:
          "Yes. E-2 holders can bring a spouse and unmarried children under 21 as dependents, and spouses are eligible for U.S. work authorization.",
      },
      {
        question: "Can the E-2 visa lead to a green card?",
        answer:
          "The E-2 itself is a nonimmigrant visa, but a growing business can become a pathway to the EB-5 immigrant investor program. This is not guaranteed and depends on your circumstances.",
      },
    ],
  },

  "/partner-review": {
    title: "Professional review guide | New Dawn Franchising",
    description: "A diligence starting point for attorneys and referral partners evaluating franchise ownership, costs, operating evidence and disclosure materials.",
    html: `<main><h1>Evaluate New Dawn for a client</h1><p>Review owner responsibilities, investment and ongoing costs, operating evidence, escrow and exit conditions, immigration suitability and referral arrangements.</p><p>Request the current FDD and the actual agreements before considering a referral. This guide is a starting point, not a substitute for those documents or independent professional advice.</p><h2>Request documents for professional review</h2><p>Email Dylan with your firm, role and the materials you want to review. No client identity, citizenship or investment timeline is needed to start this conversation.</p><a href="mailto:dylan@newdawnfranchising.com?subject=Professional%20review%20materials">Email Dylan</a></main>`,
  },
  "/request-fdd": {
    title: `Request the FDD | E-2 Visa Franchise Information | ${SITE}`,
    description:
      "Request the New Dawn Franchising Franchise Disclosure Document (FDD) and investor overview. Tell us your treaty country and vertical of interest — Property Management, Telecom, or Insurance — and we'll schedule an intro call.",
    html: `
<main>
  <h1>Request the Franchise Disclosure Document (FDD)</h1>
  <p>Request the New Dawn Franchising FDD and investor overview. Share your name, email, phone, nationality/treaty country, and which vertical interests you — Property Management, Telecom, or Insurance — and our team will follow up to schedule an intro call.</p>
  <section>
    <h2>What happens next</h2>
    <ol>
      <li>We send the FDD and investor overview.</li>
      <li>We confirm your treaty country and timeline.</li>
      <li>We schedule a short intro call and outline next steps.</li>
    </ol>
  </section>
  <section>
    <address>
      <p>${ADDR}</p>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/legal": {
    title: `Legal & Disclaimers | Franchise Offering & Immigration | ${SITE}`,
    description:
      "New Dawn Franchising legal disclaimers: franchise-offering disclaimer (FTC Franchise Rule and state law) and immigration disclaimer. Information on this site is marketing material, not legal or immigration advice.",
    html: `
<main>
  <h1>Legal &amp; Disclaimers</h1>
  <section>
    <h2>Franchise Offering Disclaimer</h2>
    <p>This website is for general information only and is not an offer to sell, or a solicitation of an offer to buy, a franchise. A franchise is offered and sold only through a Franchise Disclosure Document (FDD) that complies with the FTC Franchise Rule (16 CFR Part 436) and applicable state franchise laws, and only in states where New Dawn Franchising is registered, exempt, or otherwise authorized. Any earnings or results described anywhere on this site are illustrative only and are not guarantees of future performance.</p>
  </section>
  <section>
    <h2>Immigration Disclaimer</h2>
    <p>New Dawn Franchising LLC is a franchisor, not a law firm. Nothing on this site is legal, immigration, tax, or financial advice, and no attorney-client relationship is created by using the site or contacting us. E-2 treaty investor visa information is general and educational; treaty country lists and immigration laws change over time. E-2 eligibility and approval are determined solely by the U.S. Department of State (consular officers) and USCIS, never by us, and a visa is never guaranteed. Retain your own licensed U.S. immigration attorney before making any decision.</p>
  </section>
  <section>
    <h2>Marketing content notice</h2>
    <p>Content on this site is marketing material and should be reviewed by qualified immigration and franchise counsel before being relied upon.</p>
    <address>
      <p>${ADDR}</p>
      <p>Phone: <a href="tel:+13465979994">${PHONE}</a></p>
      <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>
    </address>
  </section>
</main>`,
  },

  "/why-new-dawn": {
    title: `What Makes New Dawn Different | E-2 Visa Franchise Platform | ${SITE}`,
    description:
      "What makes New Dawn Franchising different: a multi-vertical E-2 platform, owner control and oversight, proprietary technology, and the New Dawn Franchising Group of Companies. Investment from $225,000.",
    html: `
<main>
  <h1>What Makes New Dawn Different</h1>
  <p>New Dawn Franchising was designed from the ground up for the E-2 Treaty Investor Visa, across three recurring-revenue verticals — Property Management, Telecom, and Insurance. You own and direct a real U.S. business; New Dawn implements the day-to-day operations under your direction.</p>
  <section>
    <h2>Built around the E-2 investor</h2>
    <ul>
      <li>A multi-vertical platform — choose Property Management, Telecom, or Insurance.</li>
      <li>Owner control and oversight: you keep ownership, manage the bank account, make the payments, and make the key decisions.</li>
      <li>Proprietary technology and owner dashboards built for E-2 investor oversight.</li>
      <li>Backed by the New Dawn Franchising Group of Companies — real estate, financing, and legal teams.</li>
      <li>Investment from $225,000, structured to meet E-2 requirements.</li>
    </ul>
  </section>
</main>`,
  },

  "/es/property-management": {
    title: `Franquicia de Administración de Propiedades para la Visa E-2 | ${SITE}`,
    description:
      "Franquicia de administración de propiedades para inversionistas de la visa E-2. Usted dirige el negocio y controla las finanzas; nuestros equipos locales manejan las operaciones diarias. Inversión desde $225,000.",
    html: `
<main lang="es">
  <h1>Administración de Propiedades: Ingresos Recurrentes que Usted Dirige</h1>
  <p>La franquicia de Administración de Propiedades de New Dawn es un negocio real y operativo en EE. UU. que administra alquileres residenciales a largo plazo en nombre de los propietarios. Está estructurada para que usted sea dueño y dirija la empresa —controlando las cuentas bancarias y las decisiones clave— mientras nuestros equipos locales manejan la ejecución diaria, tal como lo exige la visa E-2.</p>
  <section>
    <h2>De dónde provienen los ingresos recurrentes</h2>
    <p>Cada propietario firma un contrato de administración continuo. La franquicia gana una tarifa de administración mensual recurrente por cada propiedad administrada, más tarifas de colocación de inquilinos, por lo que los ingresos se acumulan a medida que crece la cartera.</p>
  </section>
  <section>
    <h2>Por qué encaja con la visa E-2</h2>
    <ul>
      <li>Usted es dueño y dirige un negocio operativo genuino.</li>
      <li>Tarifas de administración mensuales recurrentes.</li>
      <li>El negocio emplea a trabajadores en EE. UU.</li>
      <li>Inversión desde $225,000, estructurada para los requisitos de la E-2.</li>
    </ul>
  </section>
  <p>La información de esta página es material de marketing y no constituye asesoría legal ni migratoria.</p>
</main>`,
  },
  "/partners": {
    title: BROKER_PAGE_TITLE,
    description: BROKER_PAGE_DESCRIPTION,
    html: `
<main>
<div>
<section>
<div>
<div>
<p>FOR BROKERS</p>
<h1>Refer clients who need <span>an E-2 business.</span>
</h1>
<p>Some buyers need a visa as much as they need a business. Introduce them to our property management franchise and we take it from there. We pay participating brokers a referral fee under a written agreement.</p>
<div>
<a href="mailto:franchising@newdawnfranchising.com?subject=Broker%20inquiry%20%E2%80%94%20request%20referral%20terms&amp;body=Hello%20New%20Dawn%2C%0A%0AI%20am%20interested%20in%20your%20broker%20referral%20program.%20Please%20send%20the%20written%20agreement%2C%20eligibility%20requirements%2C%20commission%20basis%2C%20rate%2C%20payment%20conditions%20and%20timing%2C%20and%20client%20disclosure%20guidance.%0A%0AName%3A%0ACompany%3A%0APreferred%20contact%3A">Request referral terms</a>
<a href="#broker-conversation">Talk to Dylan first</a>
</div>
<p>Already a partner? <a href="/brokers">Open the broker portal</a>
</p>
</div>
</div>
</section>
<section aria-labelledby="broker-offer-title">
<div>
<div>THE FRANCHISE</div>
<h2 id="broker-offer-title">What your client <span>is buying.</span>
</h2>
<div>
<article>
<h3>A property management business.</h3>
<p>It is built around recurring monthly management fees. The FDD sets out the full investment, fees and obligations.</p>
</article>
<article>
<h3>They own it. A local team runs the day-to-day.</h3>
<p>Your client owns the business and controls its key decisions. Our team handles the day-to-day from an office we provide.</p>
</article>
<article>
<h3>Funds in escrow. Full refund if not approved.</h3>
<p>All franchise investment funds are held in escrow. If the E-2 visa is not approved, they are refunded in full under the written escrow agreement.</p>
</article>
</div>
</div>
</section>
<section aria-labelledby="broker-fit-title">
<div>
<div>THE CLIENT</div>
<h2 id="broker-fit-title">Who to refer.</h2>
<ul>
<li>A citizen of an E-2 treaty country</li>
<li>Has funds to invest and wants to own a U.S. business</li>
<li>Does not have a business lined up yet</li>
<li>Wants to direct the business, with a team for the day-to-day</li>
</ul>
<p>Whether a client is eligible for an E-2 visa is for their own immigration attorney to assess, not you or us.</p>
</div>
</section>
<section aria-labelledby="broker-process-title">
<div>
<div>
<div>HOW A REFERRAL WORKS</div>
<h2 id="broker-process-title">Three steps, <span>in this order.</span>
</h2>
<ol>
<li>
<span>01 Terms</span>
<h3>Get the agreement first.</h3>
<p>Email us and we send the written referral agreement before you introduce anyone.</p>
<p>Referral agreement, in writing. What it sets out:</p>
<ul>
<li>Who is eligible</li>
<li>How the fee is calculated</li>
<li>Payment conditions</li>
<li>Timing</li>
</ul>
</li>
<li>
<span>02 Disclosure</span>
<h3>Tell your client you are paid.</h3>
<p>Before you introduce a client, explain that New Dawn may pay you and how your compensation is calculated. Answer their questions about it accurately.</p>
<p>Something like: “If you buy this franchise, New Dawn may pay my firm a referral fee.” Then say how it is calculated and what conditions apply.</p>
</li>
<li>
<span>03 Introduction</span>
<h3>Introduce them, with their permission.</h3>
<p>Ask before you share their details. New Dawn handles the franchise conversation, and the client’s independently retained attorney handles legal advice.</p>
<p>Discovery call · 30 minutes with Dylan Delaney, Director of Franchise Development. You are welcome to join, if your client agrees.</p>
</li>
</ol>
<p>The written agreement and applicable law govern eligibility, commission basis, rate, payment conditions and timing. An introduction alone does not earn a fee.</p>
</div>
</div>
</section>
<section id="broker-conversation" aria-labelledby="broker-call-title">
<div>
<div>GET STARTED</div>
<h2 id="broker-call-title">Talk to Dylan <span>before you refer anyone.</span>
</h2>
<p>Thirty minutes to go through the franchise and the referral agreement, and to ask whatever you need to.</p>
<ul>
<li>How the franchise works and which clients it suits</li>
<li>The referral agreement and how fees are calculated</li>
<li>Which territories are open</li>
</ul>
<p>Please leave confidential client information out of your first message.</p>
<p>Dylan Delaney, Director of Franchise Development. Broker call, 30 minutes. Choose a time on Dylan’s calendar. Bring your questions.</p>
<div>
<a href="https://calendly.com/dylan-newdawnfranchising/30min" target="_blank" rel="noopener">Book a broker call<span aria-hidden="true">↗</span>
</a>
</div>
<p>Immigration attorney? <a href="/#attorneys">Explore attorney collaboration</a>. That pathway does not offer referral compensation.</p>
</div>
</section>
<section>
<div>
<p>New Dawn Franchising LLC is a franchisor, not a law firm. This page describes a broker relationship and is not an offer to sell a franchise. Franchise offers are made through the applicable Franchise Disclosure Document and subject to applicable law. No visa or financial outcome is guaranteed. Clients should review the full investment, any referral-related charges and separate professional fees in their written documents with their advisers.</p>
</div>
</section>
</div>
</main>`,
  },
};

export function getPageShell(pathname: string): PageShell | null {
  const route = pathname.replace(/\/$/, "").toLowerCase() || "/";
  return shells[route] ?? null;
}

export const defaultShell: PageShell = {
  title: `${SITE} | E-2 Visa Franchise Platform — Property Management, Telecom & Insurance | El Paso, TX`,
  description:
    "New Dawn Franchising is a multi-vertical franchisor for E-2 visa investors — choose from Property Management, Telecom, or Insurance. You own and direct the business; New Dawn implements the day-to-day operations under your direction. FDD available upon request.",
  html: `<main><h1>${SITE}</h1><p>A multi-vertical franchisor for E-2 visa investors — Property Management, Telecom, and Insurance.</p><p>${TAGLINE}</p></main>`,
};
