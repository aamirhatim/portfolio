import { MouseEvent, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { ActionLink } from "../../design/components";
import {
  EXTERNAL_LINKS,
  isModifiedClick,
  isNavLinkActive,
  isSheetRoute,
  MOBILE_INTERNAL_LINKS,
} from "../../lib/siteNavigation";
import {
  getHomeSplitTransition,
  navigateWithViewTransition,
} from "../../lib/viewTransitions";

export interface MobileFooterProps {
  currentPath: string;
  isProjectsArea: boolean;
}

function focusRouteTarget(targetPath: string): void {
  const main = document.getElementById("main-content");
  if (isSheetRoute(targetPath)) {
    // Match `tabindex="-1"` so we skip the closed `MobileNavModal` `<dialog>`'s `<h2>`.
    const heading = main?.querySelector("h2[tabindex='-1']");
    if (heading instanceof HTMLElement) {
      heading.focus({ preventScroll: true });
      return;
    }
  }
  main?.focus({ preventScroll: true });
}

/**
 * Minimalist, grain-free mobile/tablet (`< lg`) footer on the standard theme canvas background.
 * Renders two left-aligned columns: internal route arrow links and external arrow links.
 */
export function MobileFooter({ currentPath, isProjectsArea }: MobileFooterProps) {
  const navigate = useNavigate();
  const pendingFocusPathRef = useRef<string | null>(null);

  // Run scroll reset and focus shift only after React commits the destination route DOM.
  useEffect(() => {
    if (pendingFocusPathRef.current !== currentPath) return;
    pendingFocusPathRef.current = null;
    window.scrollTo({ top: 0, behavior: "instant" });
    focusRouteTarget(currentPath);
  }, [currentPath]);

  const handleNavigate = (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => {
    if (isModifiedClick(event)) return;
    event.preventDefault();

    if (currentPath === href) {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "instant" : "smooth" });
      return;
    }

    pendingFocusPathRef.current = href;

    const transition = getHomeSplitTransition(currentPath, href);
    if (transition) {
      navigateWithViewTransition(navigate, href, transition);
      return;
    }

    navigate(href);
  };

  return (
    <footer
      data-cursor-surface="paper"
      className="lg:hidden relative z-10 w-full bg-(--ds-bg-canvas) text-(--ds-ink-primary) border-t border-(--ds-border-subtle) ds-safe-footer"
    >
      <nav aria-label="Footer" className="flex items-start justify-start gap-12 sm:gap-16">
        <ul className="list-none m-0 p-0 flex flex-col items-start gap-2">
          {MOBILE_INTERNAL_LINKS.map((link) => (
            <li key={link.href}>
              <ActionLink
                variant="cta"
                surface="paper"
                href={link.href}
                active={isNavLinkActive(link.href, currentPath, isProjectsArea)}
                onClick={(event) => handleNavigate(event, link.href)}
              >
                {link.label}
              </ActionLink>
            </li>
          ))}
        </ul>

        <ul className="list-none m-0 p-0 flex flex-col items-start gap-2">
          {EXTERNAL_LINKS.map((link) => (
            <li key={link.href}>
              <ActionLink
                variant="cta"
                surface="paper"
                href={link.href}
                external
              >
                {link.label}
              </ActionLink>
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
