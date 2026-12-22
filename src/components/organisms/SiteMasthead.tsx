import { MouseEvent, useEffect, useState } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ActionLink } from "../../design/components";
import { loadImgIntoCache } from "../../lib/firestoreLib";
import { prefetchRouteData } from "../../lib/portfolioQueries";
import { EXTERNAL_LINKS, INTERNAL_LINKS, isNavLinkActive } from "../../lib/siteNavigation";
import { LogoCircleMark } from "../atoms/LogoCircleMark";

export interface SiteMastheadProps {
  currentPath: string;
  isProjectsArea: boolean;
  isProjectArticle: boolean;
  onNavigate: (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => void;
}

/**
 * Primary left-column masthead featuring the overlapping AH cutout logo, portrait,
 * and desktop-only (`lg+`) internal/external navigation links (mobile uses `MobileNavModal`).
 */
export function SiteMasthead({
  currentPath,
  isProjectsArea,
  isProjectArticle,
  onNavigate,
}: SiteMastheadProps) {
  const firebaseAppContext = useFirebaseAppContext();
  const [portraitSrc, setPortraitSrc] = useState("/thumbs/aboutme.jpg");
  const isAbout = currentPath === "/about";

  useEffect(() => {
    let active = true;
    loadImgIntoCache(firebaseAppContext, "aboutme.jpg")
      .then((url) => {
        if (active && url) {
          setPortraitSrc(url);
        }
      })
      .catch(() => {
        // Keep bundled thumbnail fallback on Storage errors
      });

    return () => {
      active = false;
    };
  }, [firebaseAppContext]);

  // Pre-warm shared route caches once idle (one projects fetch serves both `/` and `/projects`)
  useEffect(() => {
    const warmAll = () => {
      for (const link of INTERNAL_LINKS) {
        prefetchRouteData(firebaseAppContext, link.href);
      }
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (
      typeof win.requestIdleCallback === "function" &&
      typeof win.cancelIdleCallback === "function"
    ) {
      const idleId = win.requestIdleCallback(warmAll, { timeout: 1000 });
      return () => win.cancelIdleCallback?.(idleId);
    }

    const timerId = window.setTimeout(warmAll, 250);
    return () => window.clearTimeout(timerId);
  }, [firebaseAppContext]);

  return (
    <div className="flex lg:inline-flex flex-col items-start gap-6 sm:gap-8 lg:gap-16 w-full lg:w-auto max-w-full">
      <div className="flex flex-col items-start gap-2.5 sm:gap-3 lg:gap-4 w-full">
        <p className="ds-font-mono text-[11px] uppercase tracking-[0.14em] leading-snug text-(--ds-on-accent-ink) m-0 mb-2 sm:mb-3 lg:mb-4 pr-14 lg:pr-0">
          R&amp;D Engineer &amp; System Architect
        </p>

        <a
          href="/"
          aria-label="Aamir Husain — Home"
          aria-current={currentPath === "/" ? "page" : undefined}
          tabIndex={isProjectArticle ? -1 : undefined}
          onClick={(event) => onNavigate(event, "/")}
          onPointerEnter={() => prefetchRouteData(firebaseAppContext, "/")}
          onFocus={() => prefetchRouteData(firebaseAppContext, "/")}
          className="group/masthead inline-block no-underline rounded-[var(--ds-radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-on-accent-ink)"
        >
          <h1 className="ds-font-serif text-[clamp(3.35rem,2.2rem+6.5vw,6.25rem)] font-semibold text-(--ds-on-accent-ink) m-0 leading-[0.76] tracking-tight flex flex-col items-start">
            <span className="relative z-20">Aamir</span>
            <span className="inline-flex items-baseline gap-[0.12em]">
              <span
                aria-hidden="true"
                className="relative z-10 inline-flex items-center shrink-0 translate-y-[0.04em]"
              >
                <LogoCircleMark
                  sizeClassName="h-[0.66em] w-[0.66em]"
                  className={isAbout ? "z-10 lg:z-0" : "z-10"}
                />
                <span
                  className={`relative -ml-[0.14em] translate-y-[0.14em] inline-block h-[0.78em] w-[0.78em] shrink-0 rounded-full overflow-hidden bg-(--ds-raw-bg-canvas-dark)/20 origin-center motion-safe:transition-[scale] motion-safe:duration-500 motion-safe:ease-[var(--ds-ease-out)] ${
                    isAbout ? "z-0 lg:z-10 scale-[1.2] lg:scale-[2.4]" : "z-0 scale-[1.2]"
                  }`}
                >
                  <img
                    src={portraitSrc}
                    alt=""
                    width={160}
                    height={160}
                    className="w-full h-full object-cover scale-[3.6] origin-[51%_20%] block"
                    fetchPriority="high"
                  />
                </span>
              </span>
              <span className="relative z-20">Husain</span>
            </span>
          </h1>
        </a>

        <p className="relative z-20 ds-font-sans text-[13px] sm:text-[0.9375rem] font-medium tracking-[0.08em] sm:tracking-[0.14em] text-(--ds-on-accent-ink) m-0 mt-1.5 sm:mt-2 w-full flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="whitespace-nowrap">Robotics</span>
          <span className="whitespace-nowrap">Prototyping</span>
          <span className="whitespace-nowrap">Applied AI</span>
        </p>
      </div>

      <nav
        aria-label="Primary"
        className="hidden lg:flex items-start gap-12"
      >
        <ul className="list-none m-0 p-0 flex flex-col items-start gap-1.5">
          {INTERNAL_LINKS.map((link) => {
            const isActive = isNavLinkActive(link.href, currentPath, isProjectsArea);
            return (
              <li key={link.href}>
                <ActionLink
                  variant="cta"
                  surface="accent"
                  href={link.href}
                  active={isActive}
                  onClick={(event) => onNavigate(event, link.href)}
                  onPointerEnter={() => prefetchRouteData(firebaseAppContext, link.href)}
                  onFocus={() => prefetchRouteData(firebaseAppContext, link.href)}
                >
                  {link.label}
                </ActionLink>
              </li>
            );
          })}
        </ul>

        <ul className="list-none m-0 p-0 flex flex-col items-start gap-1.5">
          {EXTERNAL_LINKS.map((link) => (
            <li key={link.href}>
              <ActionLink
                variant="cta"
                surface="accent"
                href={link.href}
                external
              >
                {link.label}
              </ActionLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
