import { trackEvent } from "@/lib/analytics";
import { useCopy } from "@/i18n";
import { shellCopy } from "@/i18n/shell";

export const DISCOVERY_CALL_URL =
  "https://calendly.com/dylan-newdawnfranchising/30min";

type DiscoveryCallLinkProps = {
  placement:
    | "header"
    | "hero"
    | "models"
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
  const t = useCopy(shellCopy);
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
          ? t.discoveryCall.chooseTimeWithDylan
          : t.common.bookDiscoveryCall)}
      {!hideArrow && <span aria-hidden="true">↗</span>}
    </a>
  );
}
