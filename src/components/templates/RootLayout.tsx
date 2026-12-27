import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { CustomCursor } from "../../design/components";
import { normalizePath } from "../../lib/siteNavigation";
import { ErrorBoundary } from "../atoms/ErrorBoundary";
import { MobileFooter } from "../molecules/MobileFooter";

/**
 * Root layout shell:
 * - Light mode: AA-calibrated vermilion canvas with stationary warm-paper distressed grain.
 * - Dark mode: carbon e-ink canvas with stationary crimson grain.
 */
export function RootLayout() {
  const location = useLocation();
  const normalizedPath = normalizePath(location.pathname);
  const isAdminRoute = normalizedPath === "/admin";
  const isProjectsArea =
    normalizedPath === "/projects" || normalizedPath.startsWith("/projects/");

  // Stay in sync when color scheme is toggled across tabs (e.g., Storybook -> main site)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "ds-color-scheme") return;
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (!meta) return;
      if (event.newValue === "light" || event.newValue === "dark") {
        meta.setAttribute("content", event.newValue);
      } else {
        meta.setAttribute("content", "light dark");
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return (
    <div className="relative isolate min-h-dvh ds-home-canvas text-(--ds-on-accent-ink) flex flex-col">
      <CustomCursor surface="accent" />

      {/* Stationary viewport-fixed distressed grain overlay */}
      <div aria-hidden="true" className="ds-home-grain" />

      <a
        href="#main-content"
        className="visually-hidden focus:fixed ds-safe-skip-link focus:z-50 focus:px-3 focus:py-2 focus:rounded-[var(--ds-radius-sm)] focus:bg-(--ds-raw-bg-canvas-dark) focus:text-(--ds-on-accent-ink) text-sm font-medium"
      >
        Skip to content
      </a>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 flex flex-col w-full mx-auto max-w-(--ds-max-width) lg:px-8"
      >
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      {!isAdminRoute && (
        <MobileFooter currentPath={normalizedPath} isProjectsArea={isProjectsArea} />
      )}
    </div>
  );
}
