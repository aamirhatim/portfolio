import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { loadImgIntoCache } from "../../lib/firestoreLib";
import {
  getHomeSplitTransitionType,
  navigateWithViewTransition,
} from "../../lib/viewTransitions";
import { ActionLink } from "../../design/components";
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

/**
 * Shared split-screen layout for `/`, `/about`, `/projects`, and `/projects/:projectId`.
 * Keeps masthead/nav transitions smooth and reveals the top-left AH circle nav button
 * when viewing a project article.
 */
export function HomeSplitLayout() {
  const firebaseAppContext = useFirebaseAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);

  const [portraitSrc, setPortraitSrc] = useState("/thumbs/aboutme.jpg");
  const [isClosingArticle, setIsClosingArticle] = useState(false);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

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

  const isProjectsArea =
    location.pathname === "/projects" || location.pathname.startsWith("/projects/");
  const isSheetRoute =
    location.pathname === "/about" || location.pathname === "/experience";
  const isProjectArticle =
    location.pathname.startsWith("/projects/") && location.pathname !== "/projects";

  useEffect(() => {
    if (location.pathname === "/about") {
      document.title = "Aamir Husain | About";
    } else if (location.pathname === "/experience") {
      document.title = "Aamir Husain | Experience";
    } else if (location.pathname === "/projects") {
      document.title = "Aamir Husain | Projects";
    } else if (!isProjectArticle) {
      document.title = "Aamir Husain";
    }
  }, [isProjectArticle, location.pathname]);

  const focusStageAfterTransition = (targetPath: string) => {
    if (targetPath === "/about" || targetPath === "/experience") {
      const heading = stageRef.current?.querySelector("h2");
      if (heading instanceof HTMLElement) {
        heading.focus({ preventScroll: true });
        return;
      }
    }
    stageRef.current?.focus({ preventScroll: true });
  };

  const handleMastheadClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (location.pathname === "/") return;

    const transitionType = getHomeSplitTransitionType(location.pathname, "/");
    if (transitionType) {
      navigateWithViewTransition(navigate, "/", transitionType, () =>
        focusStageAfterTransition("/")
      );
    } else {
      navigate("/");
    }
  };

  const handleInternalLinkClick = (
    event: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => {
    event.preventDefault();
    if (location.pathname === href) return;

    const transitionType = getHomeSplitTransitionType(location.pathname, href);
    if (transitionType) {
      navigateWithViewTransition(navigate, href, transitionType, () =>
        focusStageAfterTransition(href)
      );
      return;
    }

    navigate(href);
  };

  const handleBackToProjects = () => {
    if (isClosingArticle) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      window.scrollTo({ top: 0, behavior: "instant" });
      navigate("/projects");
      requestAnimationFrame(() => {
        stageRef.current?.focus({ preventScroll: true });
      });
      return;
    }

    setIsClosingArticle(true);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = undefined;
      setIsClosingArticle(false);
      window.scrollTo({ top: 0, behavior: "instant" });
      navigate("/projects");
      requestAnimationFrame(() => {
        stageRef.current?.focus({ preventScroll: true });
      });
    }, 220);
  };

  const mastheadContent = (
    <div className="flex flex-col items-start gap-7 sm:gap-8">
      <a
        href="/"
        aria-label="Aamir Husain — Home"
        aria-current={location.pathname === "/" ? "page" : undefined}
        tabIndex={isProjectArticle ? -1 : undefined}
        onClick={handleMastheadClick}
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
                : location.pathname === link.href;
            return (
              <ActionLink
                key={link.href}
                variant="cta"
                surface="accent"
                href={link.href}
                active={isActive}
                onClick={(event) => handleInternalLinkClick(event, link.href)}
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

  useEffect(() => {
    if (isSheetRoute) {
      stageRef.current?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [isSheetRoute, location.pathname]);

  if (isProjectsArea) {
    const showLogoButton = isProjectArticle && !isClosingArticle;

    return (
      <section
        aria-label="Projects and article viewer"
        className="flex-1 flex flex-col w-full relative pt-12 pb-0 lg:py-0 lg:h-dvh lg:overflow-hidden"
      >
        {/* Fixed chrome overlay within viewport on desktop; responsive top bar on mobile */}
        <div className="lg:absolute lg:inset-0 w-full lg:pointer-events-none z-30">
          {isProjectArticle && (
            <div className="flex lg:hidden items-center mb-6">
              <button
                type="button"
                onClick={handleBackToProjects}
                aria-label="Back to all projects and navigation"
                className="group/navlogo inline-flex items-center gap-3 rounded-[var(--ds-radius-xs)] p-0 m-0 bg-transparent border-0 shadow-none appearance-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light)"
              >
                <LogoCircleMark
                  sizeClassName="h-11 w-11"
                  groupHoverClassName="group-hover/navlogo:rotate-0"
                />
                <span className="ds-font-serif text-[2rem] font-semibold leading-none tracking-tight text-(--ds-raw-bg-surface-light) translate-y-[0.08em]">
                  Aamir Husain
                </span>
              </button>
            </div>
          )}

          {/* Masthead + primary links (slides and fades out to the left while project list slides left) */}
          <div
            aria-hidden={isProjectArticle}
            className={`${
              isProjectArticle ? "hidden lg:grid" : "grid mb-28 sm:mb-32 lg:mb-0"
            } grid-cols-1 lg:grid-cols-12 items-center lg:gap-12 xl:gap-16 lg:h-full`}
          >
            <div
              className={`lg:col-span-6 lg:self-center ${
                isProjectArticle
                  ? "lg:opacity-0 lg:-translate-x-10 lg:pointer-events-none lg:transition-[opacity,translate] lg:duration-300 lg:delay-0 lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
                  : "lg:opacity-100 lg:translate-x-0 lg:pointer-events-auto lg:transition-[opacity,translate] lg:duration-300 lg:delay-[120ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
              }`}
            >
              {mastheadContent}
            </div>
          </div>

          {/* Transparent top-left AH logo circle nav button on desktop */}
          <button
            type="button"
            data-testid="projects-logo-back-btn"
            aria-label="Back to projects and navigation"
            aria-hidden={!showLogoButton}
            tabIndex={showLogoButton ? 0 : -1}
            onClick={handleBackToProjects}
            className={`group/navlogo hidden lg:inline-flex absolute top-6 left-0 z-30 items-center gap-3 rounded-[var(--ds-radius-xs)] p-0 m-0 bg-transparent border-0 shadow-none appearance-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light) ${
              showLogoButton
                ? "opacity-100 scale-100 pointer-events-auto transition-[opacity,scale] duration-250 delay-[180ms] ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
                : "opacity-0 scale-90 pointer-events-none transition-[opacity,scale] duration-200 delay-0 ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
            }`}
          >
            <LogoCircleMark
              sizeClassName="h-12 w-12"
              groupHoverClassName="group-hover/navlogo:rotate-0"
            />
            <span className="ds-font-serif text-[2.5rem] font-semibold leading-none tracking-tight text-(--ds-raw-bg-surface-light) translate-y-[0.08em]">
              Aamir Husain
            </span>
          </button>
        </div>

        <div ref={stageRef} tabIndex={-1} className="w-full flex-1 lg:h-full focus:outline-none">
          <Outlet context={{ isClosingArticle }} />
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Introduction and highlights"
      className={`flex-1 flex ${
        isSheetRoute
          ? "items-start pt-12 pb-10 lg:py-0 lg:h-dvh lg:overflow-hidden"
          : "items-start lg:items-center pt-12 pb-10 lg:py-12"
      }`}
    >
      <div
        className={`w-full grid grid-cols-1 lg:grid-cols-12 ${
          isSheetRoute ? "items-start lg:h-full" : "items-center"
        } gap-28 sm:gap-32 lg:gap-10 xl:gap-14`}
      >
        <div
          className={`lg:col-span-5 ${
            isSheetRoute ? "lg:h-full lg:flex lg:items-center" : "lg:self-center"
          }`}
        >
          {mastheadContent}
        </div>

        <div
          ref={stageRef}
          tabIndex={-1}
          className={`lg:col-span-7 focus:outline-none ${
            isSheetRoute
              ? "lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pr-2 lg:pt-[14vh] lg:pb-0"
              : ""
          }`}
        >
          <Outlet />
        </div>
      </div>
    </section>
  );
}
