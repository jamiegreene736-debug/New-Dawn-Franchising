import { trackEvent } from "@/lib/analytics";

export const DISCOVERY_CALL_URL =
  "https://calendly.com/dylan-newdawnfranchising/30min";

type DiscoveryCallLinkProps = {
  placement:
    | "header"
    | "hero"
    | "dylan"
    | "mobile"
    | "telecom"
    | "insurance"
    | "attorney"
    | "broker";
  label?: string;
  testId?: string;
  tabIndex?: number;
  hideArrow?: boolean;
  /** Solid ink pill (default) or the hairline pill used in the header. */
  variant?: "primary" | "outline";
};

export function DiscoveryCallLink({
  placement,
  label,
  testId,
  tabIndex,
  hideArrow = false,
  variant = "primary",
}: DiscoveryCallLinkProps) {
  return (
    <a
      className={
        variant === "outline"
          ? "nd-btn nd-btn-outline"
          : "nd-btn nd-btn-primary"
      }
      href={DISCOVERY_CALL_URL}
      target="_blank"
      rel="noopener"
      tabIndex={tabIndex}
      data-booking={placement}
      data-testid={testId}
      onClick={() => trackEvent("discovery_call_click", { placement })}
    >
      {label ??
        (placement === "dylan"
          ? "Choose a time with Dylan"
          : "Book a discovery call")}
      {!hideArrow && <span aria-hidden="true">↗</span>}
    </a>
  );
}
