import { MouseEvent, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { ThemeToggle } from "../../design/components";
import { useColorScheme } from "../../lib/hooks/useColorScheme";
import {
  isModifiedClick,
  isSheetRoute as isSheetRoutePath,
  normalizePath,
} from "../../lib/siteNavigation";
import {
  getHomeSplitTransition,
  navigateWithViewTransition,
} from "../../lib/viewTransitions";
import { BrandWordmark } from "../atoms/BrandWordmark";
import { MobileNavModal } from "../molecules/MobileNavModal";
import { SiteMasthead } from "../organisms/SiteMasthead";

export interface HomeSplitOutletContext {
  isClosingArticle: boolean;
}

const ROUTE_TITLES: Record<string, string> = {
  "/about": "Aamir Husain | About",
  "/experience": "Aamir Husain | Experience",
  "/projects": "Aamir Husain | Projects",
  "/contact": "Aamir Husain | Contact",
};

/**
 * Shared split-screen layout for `/`, `/about`, `/experience`, `/projects`, and `/projects/:projectId`.
 * Keeps masthead/nav mounted across routes, marks the faded desktop masthead `inert` when reading
 * an article, and cancels pending exit timers on rapid navigation.
 */
export function HomeSplitLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const themeToggleRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);

  const [isClosingArticle, setIsClosingArticle] = useState(false);
  const [colorScheme, setColorScheme] = useColorScheme();

  const clearPendingCloseTimer = () => {
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
  };

  useEffect(() => clearPendingCloseTimer, []);

  const normalizedPath = normalizePath(location.pathname);

  const isProjectsArea =
    normalizedPath === "/projects" || normalizedPath.startsWith("/projects/");
  const isSheetRoute = isSheetRoutePath(normalizedPath);
  const isProjectArticle = normalizedPath.startsWith("/projects/");

  useEffect(() => {
    if (isProjectArticle) return;
    document.title = ROUTE_TITLES[normalizedPath] ?? "Aamir Husain";
  }, [isProjectArticle, normalizedPath]);

  useEffect(() => {
    if (isSheetRoute) {
      window.scrollTo({ top: 0, behavior: "instant" });
      stageRef.current?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [isSheetRoute, normalizedPath]);

  // Keep desktop ThemeToggle clickable above transparent top padding when resting,
  // and drop it to z-0 as soon as an overlapping panel scrolls so content passes in front.
  useEffect(() => {
    const toggleEl = themeToggleRef.current;
    if (toggleEl) {
      toggleEl.style.zIndex = "";
    }

    const handleScroll = (event: Event) => {
      const toggle = themeToggleRef.current;
      const target = event.target;
      if (!toggle || !(target instanceof HTMLElement)) return;
      // Ignore horizontal-only scroll containers (e.g. code blocks/tables) so they cannot reset z-index
      if (target.scrollHeight <= target.clientHeight) return;

      const toggleRect = toggle.getBoundingClientRect();
      if (toggleRect.width === 0 || toggleRect.height === 0) return;

      const targetRect = target.getBoundingClientRect();
      const overlapsHorizontally =
        targetRect.left < toggleRect.right && targetRect.right > toggleRect.left;
      if (!overlapsHorizontally) return;

      toggle.style.zIndex = target.scrollTop > 0 ? "0" : "";
    };

    window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [normalizedPath]);

  const focusStageAfterTransition = (targetPath: string) => {
    if (isSheetRoutePath(targetPath)) {
      const heading = stageRef.current?.querySelector("h2");
      if (heading instanceof HTMLElement) {
        heading.focus({ preventScroll: true });
        return;
      }
    }
    stageRef.current?.focus({ preventScroll: true });
  };

  const handleNavigate = (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => {
    if (isModifiedClick(event)) return;
    event.preventDefault();
    clearPendingCloseTimer();
    setIsClosingArticle(false);

    if (normalizedPath === href) return;

    const transition = getHomeSplitTransition(normalizedPath, href);
    if (transition) {
      navigateWithViewTransition(navigate, href, transition, () =>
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

  const showLogoButton = isProjectArticle && !isClosingArticle;

  return (
    <section
      aria-label={
        isProjectsArea ? "Projects and article viewer" : "Introduction and highlights"
      }
      className="flex-1 flex flex-col w-full relative ds-safe-top-section pb-0 lg:py-0 lg:h-dvh lg:overflow-x-visible lg:overflow-y-clip"
    >
      {/* Persistent mobile/tablet upper-right menu toggle + modal */}
      <MobileNavModal
        currentPath={normalizedPath}
        isProjectsArea={isProjectsArea}
        onNavigate={handleNavigate}
      />

      {/* Subtle desktop top-right color-scheme toggle: clickable at rest, drops behind content on scroll */}
      <div
        ref={themeToggleRef}
        className="hidden lg:inline-flex lg:absolute lg:top-5 lg:right-2 z-30"
      >
        <ThemeToggle
          value={colorScheme}
          onChange={setColorScheme}
          surface="accent"
          subtle
        />
      </div>

      {/* Persistent masthead & nav overlay kept mounted in a single slot across every route */}
      <div className="lg:absolute lg:inset-0 w-full lg:pointer-events-none z-30">
        <BrandWordmark
          testId="projects-logo-back-btn"
          ariaLabel="Back to projects and navigation"
          ariaHidden={!showLogoButton}
          tabIndex={showLogoButton ? 0 : -1}
          logoSizeClassName="h-11 w-11 lg:h-12 lg:w-12"
          textSizeClassName="text-[1.625rem] sm:text-[2rem] lg:text-[2.5rem]"
          displayClassName={isProjectArticle ? "inline-flex" : "hidden lg:inline-flex"}
          onClick={handleBackToProjects}
          className={`relative mb-6 ds-safe-wordmark lg:mb-0 lg:absolute lg:top-6 lg:left-0 z-30 ${
            showLogoButton
              ? "lg:opacity-100 lg:scale-100 lg:pointer-events-auto lg:transition-[opacity,scale] lg:duration-250 lg:delay-[180ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none"
              : "lg:opacity-0 lg:scale-90 lg:pointer-events-none lg:transition-[opacity,scale] lg:duration-200 lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none"
          }`}
        />

        <div
          aria-hidden={isProjectArticle}
          inert={isProjectArticle || undefined}
          className={`${
            isProjectArticle
              ? "hidden lg:grid"
              : isSheetRoute
                ? "grid mb-6 sm:mb-8 lg:mb-0"
                : "grid mb-24 sm:mb-28 lg:mb-0"
          } ds-safe-x grid-cols-1 lg:grid-cols-12 2xl:grid-cols-[minmax(0,var(--ds-masthead-col))_minmax(0,1fr)] items-center lg:gap-10 xl:gap-14 2xl:gap-(--ds-split-gap) lg:h-full`}
        >
          <div
            className={`lg:col-span-5 2xl:col-span-1 lg:self-center ${
              isProjectArticle
                ? "lg:opacity-0 lg:-translate-x-10 lg:pointer-events-none lg:transition-[opacity,translate] lg:duration-300 lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none"
                : "lg:opacity-100 lg:translate-x-0 lg:pointer-events-auto lg:transition-[opacity,translate] lg:duration-300 lg:delay-[120ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none"
            }`}
          >
            <SiteMasthead
              currentPath={normalizedPath}
              isProjectsArea={isProjectsArea}
              isProjectArticle={isProjectArticle}
              onNavigate={handleNavigate}
            />
          </div>
        </div>
      </div>

      {/* Right-hand route stage */}
      {isSheetRoute ? (
        <div className="relative z-10 flex-1 w-full grid grid-cols-1 lg:grid-cols-12 2xl:grid-cols-[minmax(0,var(--ds-masthead-col))_minmax(0,1fr)] lg:gap-10 xl:gap-14 2xl:gap-(--ds-split-gap) lg:h-full">
          <div
            ref={stageRef}
            tabIndex={-1}
            className="flex flex-col lg:block lg:col-span-7 lg:col-start-6 2xl:col-span-1 2xl:col-start-2 lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pr-2 focus:outline-none"
          >
            <div className="flex-1 flex flex-col lg:flex-none lg:min-h-full w-full lg:pt-[14vh] lg:pb-0">
              <Outlet />
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={stageRef}
          tabIndex={-1}
          className="w-full flex-1 flex flex-col lg:block lg:h-full focus:outline-none"
        >
          <Outlet context={{ isClosingArticle } satisfies HomeSplitOutletContext} />
        </div>
      )}
    </section>
  );
}
