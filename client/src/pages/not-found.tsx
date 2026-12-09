import { Link } from "wouter";
import { ArrowRight } from "lucide-react";

export default function NotFound() {
  return (
    <div data-testid="page-not-found" className="nd-container nd-section">
      <div className="nd-center py-8 md:py-16">
        <span data-testid="text-404" className="nd-eyebrow">
          404
        </span>
        <h1 data-testid="text-404-title" className="nd-display">
          We can't find that page.{" "}
          <span className="nd-soft">It may have moved.</span>
        </h1>
        <p data-testid="text-404-subtitle" className="nd-lead">
          Check the address, or start again from the home page.
        </p>
        <div className="nd-actions mt-2 justify-center">
          <Link href="/" data-testid="button-404-home" className="nd-btn nd-btn-primary">
            Back to home
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
