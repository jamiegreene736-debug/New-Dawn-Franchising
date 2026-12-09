import { useEffect } from "react";
import { ArrowRight } from "lucide-react";
import {
  BROKER_PAGE_TITLE,
  BROKER_PAGE_DESCRIPTION,
  BROKER_EMAIL_URL,
} from "@shared/partner-homepage";
import { DiscoveryCallLink } from "@/components/franchise/discovery-call-link";
import {
  CHECK,
  StepsLine,
  useStepsLine,
} from "@/components/franchise/home-sections";
import { trackEvent } from "@/lib/analytics";

function usePartnersSeo() {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = BROKER_PAGE_TITLE;

    const setMeta = (
      selector: string,
      attr: "name" | "property",
      key: string,
      content: string,
    ) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      const created = !el;
      const previous = el?.getAttribute("content") ?? null;
      if (!el) {
        el = document.createElement("meta");
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute("content", content);
      return () => {
        if (created) el?.remove();
        else if (previous !== null) el?.setAttribute("content", previous);
      };
    };

    const cleanups = [
      setMeta(
        'meta[name="description"]',
        "name",
        "description",
        BROKER_PAGE_DESCRIPTION,
      ),
      setMeta(
        'meta[property="og:title"]',
        "property",
        "og:title",
        BROKER_PAGE_TITLE,
      ),
      setMeta(
        'meta[property="og:description"]',
        "property",
        "og:description",
        BROKER_PAGE_DESCRIPTION,
      ),
    ];

    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    const createdCanonical = !canonical;
    const prevCanonical = canonical?.getAttribute("href") ?? null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute(
      "href",
      "https://www.newdawnfranchising.com/partners",
    );

    return () => {
      document.title = prevTitle;
      cleanups.forEach((fn) => fn());
      if (createdCanonical) canonical?.remove();
      else if (prevCanonical !== null)
        canonical?.setAttribute("href", prevCanonical);
    };
  }, []);
}

const INLINE_LINK =
  "text-[color:var(--nd-ink)] underline decoration-[color:var(--nd-ink-50)] underline-offset-4 hover:decoration-[color:var(--nd-ink)]";

export default function PartnersPage() {
  usePartnersSeo();
  const { flowRef, progressRef, line } = useStepsLine();
  return (
    <div data-testid="page-partners" className="franchise-site">
      <section
        className="pb-[clamp(48px,6vw,80px)] pt-[clamp(48px,8vw,104px)]"
        data-testid="section-partners-hero"
      >
        <div className="nd-container">
          <div className="nd-center max-w-[800px]">
            <p className="nd-eyebrow">FOR BROKERS</p>
            <h1 data-testid="partners-title" className="nd-display">
              Refer clients who need{" "}
              <span className="nd-soft">an E-2 business.</span>
            </h1>
            <p data-testid="partners-subtitle" className="nd-lead">
              Some buyers need a visa as much as they need a business.
              Introduce them to our property management franchise and we take
              it from there. We pay participating brokers a referral fee under
              a written agreement.
            </p>
            <div className="nd-actions mt-3 justify-center">
              <a
                className="nd-btn nd-btn-primary order-2"
                href={BROKER_EMAIL_URL}
                data-testid="broker-terms-inquiry"
                onClick={() =>
                  trackEvent("partner_inquiry_click", {
                    audience: "broker",
                    method: "email",
                  })
                }
              >
                Request referral terms
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
              <a className="nd-btn nd-btn-ghost" href="#broker-conversation">
                Talk to Dylan first
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            </div>
            <p className="nd-fine mt-1 text-[13.5px]">
              Already a partner?{" "}
              <a className={INLINE_LINK} href="/brokers">
                Open the broker portal
              </a>
            </p>
          </div>
        </div>
      </section>

      <section
        className="nd-section pt-[clamp(40px,5vw,64px)]"
        aria-labelledby="broker-offer-title"
      >
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">THE FRANCHISE</div>
            <h2 id="broker-offer-title" className="nd-title">
              What your client{" "}
              <span className="nd-soft">is buying.</span>
            </h2>
          </div>
          <div className="buyer-benefits nd-bento nd-bento-3 section-content">
            <article className="nd-card">
              <h3>A property management business.</h3>
              <p>
                It is built around recurring monthly management fees. The FDD
                sets out the full investment, fees and obligations.
              </p>
            </article>
            <article className="nd-card">
              <h3>They own it. A local team runs the day-to-day.</h3>
              <p>
                Your client owns the business and controls its key decisions.
                Our team handles the day-to-day from an office we provide.
              </p>
            </article>
            <article className="nd-card">
              <h3>Funds in escrow. Full refund if not approved.</h3>
              <p>
                All franchise investment funds are held in escrow. If the E-2
                visa is not approved, they are refunded in full under the
                written escrow agreement.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="nd-section pt-0" aria-labelledby="broker-fit-title">
        <div className="nd-container grid gap-x-12 gap-y-8 min-[900px]:grid-cols-2">
          <div className="grid content-start justify-items-start gap-4">
            <div className="nd-eyebrow">THE CLIENT</div>
            <h2 id="broker-fit-title" className="nd-title">
              Who to refer.
            </h2>
          </div>
          <div>
            <ul className="broker-fit">
              <li>{CHECK} A citizen of an E-2 treaty country</li>
              <li>{CHECK} Has funds to invest and wants to own a U.S. business</li>
              <li>{CHECK} Does not have a business lined up yet</li>
              <li>
                {CHECK} Wants to direct the business, with a team for the
                day-to-day
              </li>
            </ul>
            <p className="nd-fine mt-5">
              Whether a client is eligible for an E-2 visa is for their own
              immigration attorney to assess, not you or us.
            </p>
          </div>
        </div>
      </section>

      <section className="nd-section-alt" aria-labelledby="broker-process-title">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">HOW A REFERRAL WORKS</div>
            <h2 id="broker-process-title" className="nd-title">
              Three steps, <span className="nd-soft">in this order.</span>
            </h2>
          </div>
          <div className="how-flow section-content" ref={flowRef}>
            <StepsLine line={line} progressRef={progressRef} />
            <ol className="how-steps">
              <li>
                <span className="nd-step-tag" data-step-pill>
                  <span>01</span> Terms
                </span>
                <div className="how-copy">
                  <h3>Get the agreement first.</h3>
                  <p>
                    Email us and we send the written referral agreement before
                    you introduce anyone.
                  </p>
                  <div className="how-well">
                    <div className="how-well-card">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="how-well-name">Referral agreement</p>
                        <span className="nd-chip">In writing</span>
                      </div>
                      <p className="how-well-label">What it sets out</p>
                      <ul className="how-well-checks">
                        <li>{CHECK} Who is eligible</li>
                        <li>{CHECK} How the fee is calculated</li>
                        <li>{CHECK} Payment conditions</li>
                        <li>{CHECK} Timing</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </li>
              <li>
                <span className="nd-step-tag" data-step-pill>
                  <span>02</span> Disclosure
                </span>
                <div className="how-copy">
                  <h3>Tell your client you are paid.</h3>
                  <p>
                    Before you introduce a client, explain that New Dawn may
                    pay you and how your compensation is calculated. Answer
                    their questions about it accurately.
                  </p>
                  <div className="how-well">
                    <div className="how-well-card">
                      <p className="how-well-label">Something like</p>
                      <p className="how-well-title">
                        “If you buy this franchise, New Dawn may pay my firm a
                        referral fee.”
                      </p>
                      <p className="how-well-note">
                        Then say how it is calculated and what conditions
                        apply.
                      </p>
                    </div>
                  </div>
                </div>
              </li>
              <li>
                <span className="nd-step-tag" data-step-pill>
                  <span>03</span> Introduction
                </span>
                <div className="how-copy">
                  <h3>Introduce them, with their permission.</h3>
                  <p>
                    Ask before you share their details. New Dawn handles the
                    franchise conversation, and the client’s independently
                    retained attorney handles legal advice.
                  </p>
                  <div className="how-well">
                    <div className="how-well-card">
                      <div className="flex items-center gap-3">
                        <img
                          className="size-10 rounded-full object-cover object-top grayscale"
                          src="/dylan-headshot.png"
                          loading="lazy"
                          alt=""
                          width="40"
                          height="40"
                        />
                        <div>
                          <p className="how-well-name">Dylan Delaney</p>
                          <p className="how-well-note">
                            Director of Franchise Development
                          </p>
                        </div>
                      </div>
                      <p className="how-well-title">
                        Discovery call · 30 minutes
                      </p>
                      <p className="how-well-note">
                        You are welcome to join, if your client agrees.
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            </ol>
          </div>
          <p className="nd-fine mx-auto mt-[clamp(36px,5vw,64px)] max-w-[72ch] text-center">
            The written agreement and applicable law govern eligibility,
            commission basis, rate, payment conditions and timing. An
            introduction alone does not earn a fee.
          </p>
        </div>
      </section>

      <section
        id="broker-conversation"
        className="nd-section"
        aria-labelledby="broker-call-title"
      >
        <div className="nd-container">
          <div className="nd-card grid items-center gap-8 p-[clamp(24px,4vw,56px)] min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] min-[900px]:gap-14">
            <div className="grid justify-items-start gap-[18px]">
              <div className="nd-eyebrow">GET STARTED</div>
              <h2 id="broker-call-title" className="nd-title">
                Talk to Dylan{" "}
                <span className="nd-soft">before you refer anyone.</span>
              </h2>
              <p className="nd-body">
                Thirty minutes to go through the franchise and the referral
                agreement, and to ask whatever you need to.
              </p>
              <ul className="nd-check-list">
                <li>How the franchise works and which clients it suits</li>
                <li>The referral agreement and how fees are calculated</li>
                <li>Which territories are open</li>
              </ul>
              <p className="nd-fine">
                Please leave confidential client information out of your first
                message.
              </p>
            </div>
            <div className="nd-panel call-card grid justify-items-start gap-4 rounded-[20px] p-[clamp(22px,2.6vw,32px)]">
              <div className="flex items-center gap-3">
                <img
                  className="size-14 rounded-full object-cover object-top grayscale"
                  src="/dylan-headshot.png"
                  loading="lazy"
                  alt="Dylan Delaney"
                  width="56"
                  height="56"
                />
                <div>
                  <strong className="block text-[15px] font-medium">
                    Dylan Delaney
                  </strong>
                  <span className="block text-[13px] text-[color:var(--nd-ink-70)]">
                    Director of Franchise Development
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <span className="nd-chip">Broker call</span>
                <span className="nd-chip">30 minutes</span>
              </div>
              <p className="nd-body">
                Choose a time on Dylan’s calendar. Bring your questions.
              </p>
              <DiscoveryCallLink placement="broker" label="Book a broker call" />
              <small className="nd-fine">Opens Calendly to select a time.</small>
            </div>
          </div>
          <p className="nd-fine mt-6 text-center text-[13.5px]">
            Immigration attorney?{" "}
            <a className={INLINE_LINK} href="/#attorneys">
              Explore attorney collaboration
            </a>
            . That pathway does not offer referral compensation.
          </p>
        </div>
      </section>

      <section data-testid="section-partners-disclaimer">
        <div className="nd-container pb-16">
          <hr className="nd-divider" />
          <p className="nd-fine mt-6 max-w-[96ch]">
            New Dawn Franchising LLC is a franchisor, not a law firm. This page
            describes a broker relationship and is not an offer to sell a
            franchise. Franchise offers are made through the applicable
            Franchise Disclosure Document and subject to applicable law. No visa
            or financial outcome is guaranteed. Clients should review the full
            investment, any referral-related charges and separate professional
            fees in their written documents with their advisers.
          </p>
        </div>
      </section>
    </div>
  );
}
