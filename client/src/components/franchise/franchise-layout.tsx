import { useEffect, useState, type ReactNode } from "react";
import {
  PARTNER_HOME_TITLE,
  PARTNER_HOME_DESCRIPTION,
} from "@shared/partner-homepage";
import { DiscoveryCallLink } from "./discovery-call-link";
import "./franchise-site.css";

function useLandingMetadata(isHome: boolean) {
  useEffect(() => {
    const title = isHome
      ? PARTNER_HOME_TITLE
      : "Other Supported Businesses | New Dawn Franchising";
    const description = isHome
      ? PARTNER_HOME_DESCRIPTION
      : "Explore New Dawn’s other supported business verticals, Telecom and Insurance, with training, systems, and operational support. Book a discovery call.";
    const previousTitle = document.title;
    document.title = title;
    const tags = [
      ["name", "description", description],
      ["property", "og:title", title],
      ["property", "og:description", description],
      ["name", "twitter:title", title],
      ["name", "twitter:description", description],
    ] as const;
    const cleanups = tags.map(([attribute, key, content]) => {
      const existing = document.head.querySelector<HTMLMetaElement>(
        `meta[${attribute}="${key}"]`,
      );
      const element = existing ?? document.createElement("meta");
      const previous = element.getAttribute("content");
      element.setAttribute(attribute, key);
      element.setAttribute("content", content);
      if (!existing) document.head.appendChild(element);
      return () => {
        if (!existing) element.remove();
        else if (previous === null) element.removeAttribute("content");
        else element.setAttribute("content", previous);
      };
    });
    return () => {
      document.title = previousTitle;
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [isHome]);
}

function MobileHomeCallBar() {
  const [isMobile, setIsMobile] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    setVisible(false);
    if (!isMobile) return;
    const hero = document.querySelector("[data-partner-hero]");
    const contact = document.getElementById("contact");
    if (!hero || !contact) return;
    let heroPassed = false;
    let contactReached = false;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.target === hero) {
          heroPassed =
            !entry.isIntersecting && entry.boundingClientRect.bottom <= 0;
        } else {
          // Stay hidden below the final card, and restore when scrolling back above it.
          contactReached =
            entry.isIntersecting || entry.boundingClientRect.top < 0;
        }
      }
      setVisible(heroPassed && !contactReached);
    });
    observer.observe(hero);
    observer.observe(contact);
    return () => observer.disconnect();
  }, [isMobile]);

  if (!isMobile) return null;
  return (
    <div className="v5-mobile-cta" aria-hidden={!visible} inert={!visible}>
      <a
        className="nd-btn nd-btn-primary"
        href="#contact"
        tabIndex={visible ? 0 : -1}
      >
        Talk with our team <span aria-hidden="true">→</span>
      </a>
    </div>
  );
}

export function FranchiseLayout({
  children,
  isHome,
  header,
  footer,
}: {
  children: ReactNode;
  isHome: boolean;
  /** The site-wide header and footer: SiteShell passes them in so every page shares them. */
  header: ReactNode;
  footer: ReactNode;
}) {
  useLandingMetadata(isHome);
  return (
    <div
      className={`franchise-site${isHome ? " is-home" : ""}`}
      data-testid="site-shell"
    >
      <a
        className="franchise-skip-link fixed left-3 top-3 z-[70] -translate-y-[calc(100%+20px)] rounded-full bg-[var(--nd-ink)] px-[18px] py-2.5 text-sm text-white focus:translate-y-0"
        href="#main-content"
      >
        Skip to content
      </a>
      {header}
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      {footer}
      {isHome ? (
        <MobileHomeCallBar />
      ) : (
        <div className="v5-mobile-cta" aria-label="Book a discovery call">
          <DiscoveryCallLink placement="mobile" />
        </div>
      )}
    </div>
  );
}
