import { MouseEvent, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import {
  getHomeSplitTransition,
  navigateWithViewTransition,
} from "../../lib/viewTransitions";
import { LogoCircleMark } from "../atoms/LogoCircleMark";
import { SiteMasthead } from "../organisms/SiteMasthead";

const ROUTE_TITLES: Record<string, string> = {
  "/about": "Aamir Husain | About",
  "/experience": "Aamir Husain | Experience",
  "/projects": "Aamir Husain | Projects",
};

/**
 * Shared split-screen layout for `/`, `/about`, `/experience`, `/projects`, and `/projects/:projectId`.
 * Keeps masthead/nav transitions smooth and reveals the top-left AH circle nav button
 * when viewing a project article.
 */
export function HomeSplitLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const stageRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);

  const [isClosingArticle, setIsClosingArticle] = useState(false);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const isProjectsArea =
    location.pathname === "/projects" || location.pathname.startsWith("/projects/");
  const isSheetRoute =
    location.pathname === "/about" || location.pathname === "/experience";
  const isProjectArticle =
    location.pathname.startsWith("/projects/") && location.pathname !== "/projects";

  useEffect(() => {
    if (isProjectArticle) return;
    document.title = ROUTE_TITLES[location.pathname] ?? "Aamir Husain";
  }, [isProjectArticle, location.pathname]);

  useEffect(() => {
    if (isSheetRoute) {
      stageRef.current?.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [isSheetRoute, location.pathname]);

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

  const handleNavigate = (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => {
    event.preventDefault();
    if (location.pathname === href) return;

    const transition = getHomeSplitTransition(location.pathname, href);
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

  const masthead = (
    <SiteMasthead
      currentPath={location.pathname}
      isProjectsArea={isProjectsArea}
      isProjectArticle={isProjectArticle}
      onNavigate={handleNavigate}
    />
  );

  const showLogoButton = isProjectArticle && !isClosingArticle;

  return (
    <section
      aria-label={
        isProjectsArea ? "Projects and article viewer" : "Introduction and highlights"
      }
      className="flex-1 flex flex-col w-full relative pt-12 pb-0 lg:py-0 lg:h-dvh lg:overflow-x-visible lg:overflow-y-clip"
    >
      {/* Persistent masthead & nav overlay kept mounted in a single slot across every route */}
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

        <div
          aria-hidden={isProjectArticle}
          className={`${
            isProjectArticle ? "hidden lg:grid" : "grid mb-20 sm:mb-24 lg:mb-0"
          } grid-cols-1 lg:grid-cols-12 items-center lg:gap-10 xl:gap-14 lg:h-full`}
        >
          <div
            className={`lg:col-span-5 lg:self-center ${
              isProjectArticle
                ? "lg:opacity-0 lg:-translate-x-10 lg:pointer-events-none lg:transition-[opacity,translate] lg:duration-300 lg:delay-0 lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
                : "lg:opacity-100 lg:translate-x-0 lg:pointer-events-auto lg:transition-[opacity,translate] lg:duration-300 lg:delay-[120ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0"
            }`}
          >
            {masthead}
          </div>
        </div>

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

      {/* Right-hand route stage */}
      {isSheetRoute ? (
        <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 lg:gap-10 xl:gap-14 lg:h-full">
          <div
            ref={stageRef}
            tabIndex={-1}
            className="flex flex-col lg:block lg:col-span-7 lg:col-start-6 lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pr-2 focus:outline-none"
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
          <Outlet context={{ isClosingArticle }} />
        </div>
      )}
    </section>
  );
}
