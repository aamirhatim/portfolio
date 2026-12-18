import { MouseEvent, useEffect, useState } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ActionLink } from "../../design/components";
import { loadImgIntoCache } from "../../lib/firestoreLib";
import { LogoCircleMark } from "../atoms/LogoCircleMark";

const INTERNAL_LINKS = [
  { label: "About", href: "/about" },
  { label: "Experience", href: "/experience" },
  { label: "Projects", href: "/projects" },
] as const;

const EXTERNAL_LINKS = [
  { label: "LinkedIn", href: "https://linkedin.com/in/aamirhatim" },
  { label: "GitHub", href: "https://github.com/aamirhatim" },
] as const;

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
 * and internal/external navigation links.
 */
export function SiteMasthead({
  currentPath,
  isProjectsArea,
  isProjectArticle,
  onNavigate,
}: SiteMastheadProps) {
  const firebaseAppContext = useFirebaseAppContext();
  const [portraitSrc, setPortraitSrc] = useState("/thumbs/aboutme.jpg");

  useEffect(() => {
    let active = true;
    loadImgIntoCache(firebaseAppContext, "/aboutme.jpg")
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

  return (
    <div className="flex flex-col items-start gap-7 sm:gap-8">
      <a
        href="/"
        aria-label="Aamir Husain — Home"
        aria-current={currentPath === "/" ? "page" : undefined}
        tabIndex={isProjectArticle ? -1 : undefined}
        onClick={(event) => onNavigate(event, "/")}
        className="group/masthead inline-block no-underline rounded-[var(--ds-radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light)"
      >
        <h1 className="ds-font-serif text-[clamp(3.25rem,2.1rem+4.6vw,6.25rem)] font-semibold text-(--ds-raw-bg-surface-light) m-0 leading-[0.76] tracking-tight flex flex-col items-start">
          <span>Aamir</span>
          <span className="inline-flex items-baseline gap-[0.22em]">
            <span className="inline-flex items-center shrink-0 translate-y-[0.04em]">
              <LogoCircleMark
                sizeClassName="h-[0.78em] w-[0.78em]"
                label="Aamir Husain logo"
                className="z-10"
              />
              <span className="relative z-0 -ml-[0.14em] translate-y-[0.14em] inline-block h-[0.78em] w-[0.78em] shrink-0 rounded-full overflow-hidden bg-(--ds-raw-bg-canvas-dark)/20">
                <img
                  src={portraitSrc}
                  alt="Aamir Husain"
                  className="w-full h-full object-cover scale-[3.6] origin-[51%_20%] block"
                  decoding="async"
                  fetchPriority="high"
                />
              </span>
            </span>
            <span>Husain</span>
          </span>
        </h1>
      </a>

      <nav aria-label="Primary" className="flex items-start gap-10 sm:gap-12">
        <div className="flex flex-col items-start gap-1.5">
          {INTERNAL_LINKS.map((link) => {
            const isActive =
              link.href === "/projects"
                ? isProjectsArea
                : currentPath === link.href;
            return (
              <ActionLink
                key={link.href}
                variant="cta"
                surface="accent"
                href={link.href}
                active={isActive}
                onClick={(event) => onNavigate(event, link.href)}
              >
                {link.label}
              </ActionLink>
            );
          })}
        </div>

        <div className="flex flex-col items-start gap-1.5">
          {EXTERNAL_LINKS.map((link) => (
            <ActionLink
              key={link.href}
              variant="cta"
              surface="accent"
              href={link.href}
              external
            >
              {link.label}
            </ActionLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
