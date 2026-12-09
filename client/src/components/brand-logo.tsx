import logo from "@assets/Gemini_Generated_Image_t1u2o5t1u2o5t1u2_1771946732580.png";
import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  /** "lg" is for roomy placements such as the footer. */
  size?: "md" | "lg";
  "data-testid"?: string;
};

/**
 * The flag-and-sun "New Dawn Franchising" logo. Size and the crop of the PNG's blank
 * margins live in site-theme.css (.nd-logo).
 */
export function BrandLogo({ className, size = "md", "data-testid": testId }: BrandLogoProps) {
  return (
    <span
      className={cn("nd-logo", size === "lg" && "nd-logo-lg", className)}
      data-testid={testId}
    >
      <img
        src={logo}
        alt="New Dawn Franchising logo"
        translate="no"
        width="502"
        height="240"
        decoding="async"
      />
    </span>
  );
}
