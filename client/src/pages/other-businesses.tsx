import { DiscoveryCallLink } from "@/components/franchise/discovery-call-link";

const opportunities = [
  {
    id: "telecom",
    label: "01 · TELECOM",
    title: ["Keep people", "connected."],
    description:
      "A service business centered on connectivity, with centralized sales workflows, training, and reporting tools.",
    support: [
      "Sales and service workflows",
      "Team training and operational support",
      "Owner oversight and performance reporting",
    ],
  },
  {
    id: "insurance",
    label: "02 · INSURANCE",
    title: ["Build lasting", "relationships."],
    description:
      "A client-service business with systems and training to support the operating team you lead.",
    support: [
      "Client relationship workflows",
      "Operational training and support",
      "Owner direction and team supervision",
    ],
  },
] as const;

export default function OtherBusinessesPage() {
  return (
    <div className="other-page" data-testid="page-other-businesses">
      <section className="nd-section pb-[clamp(32px,4vw,48px)]">
        <div className="nd-container">
          <div className="nd-center">
            <div className="nd-eyebrow">OTHER BUSINESSES</div>
            <h1 className="nd-display">
              More ways to build{" "}
              <span className="nd-soft">your American chapter.</span>
            </h1>
            <p className="nd-lead">
              Property management is our lead franchise opportunity. If your
              interests point elsewhere, explore these other supported business
              verticals with our team.
            </p>
            <a className="nd-btn nd-btn-ghost" href="/">
              <span aria-hidden="true">←</span> Back to property management
            </a>
          </div>
        </div>
      </section>
      <section
        className="pb-[clamp(64px,9vw,128px)]"
        aria-label="Supported business verticals"
      >
        <div className="nd-container">
          <div className="nd-bento nd-bento-2">
            {opportunities.map((opportunity) => (
              <article
                className="nd-card flex flex-col items-start gap-4"
                key={opportunity.id}
              >
                <div className="nd-eyebrow">{opportunity.label}</div>
                <h2 className="nd-title">
                  {opportunity.title[0]}{" "}
                  <span className="nd-soft">{opportunity.title[1]}</span>
                </h2>
                <p className="nd-body">{opportunity.description}</p>
                <ul className="nd-check-list">
                  {opportunity.support.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="nd-actions">
                  <DiscoveryCallLink placement={opportunity.id} />
                  <a
                    className="nd-btn nd-btn-ghost"
                    href={`/${opportunity.id}`}
                  >
                    More about {opportunity.id}{" "}
                    <span aria-hidden="true">→</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
          <div className="nd-card mt-1.5 flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
            <div className="grid justify-items-start gap-3.5">
              <div className="nd-eyebrow">OUR LEAD OPPORTUNITY</div>
              <h2 className="nd-title">
                Start with property management.{" "}
                <span className="nd-soft">
                  The model, your role and the support behind it.
                </span>
              </h2>
            </div>
            <a className="nd-btn nd-btn-primary" href="/#opportunities">
              See the franchise <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
