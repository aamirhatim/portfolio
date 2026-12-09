import { Outlet } from "react-router";
import { CustomCursor } from "../../design/components";

/**
 * Root layout shell providing the #DE473C vermilion red canvas,
 * scrolling warm-paper distressed grain, light ink typography, and accessible landmark.
 */
export function RootLayout() {
  return (
    <div className="relative isolate min-h-dvh bg-(--ds-accent-solid) text-(--ds-raw-bg-surface-light) flex flex-col">
      <CustomCursor surface="accent" />

      {/* Stationary viewport-fixed paper-tinted distressed grain over the red canvas */}
      <div aria-hidden="true" className="ds-page-grain-accent !fixed" />

      <a
        href="#main-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-2 focus:rounded-[var(--ds-radius-sm)] focus:bg-(--ds-raw-bg-canvas-dark) focus:text-(--ds-raw-bg-surface-light) text-sm font-medium"
      >
        Skip to content
      </a>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 flex flex-col w-full mx-auto max-w-(--ds-max-width) px-4 sm:px-8"
      >
        <Outlet />
      </main>
    </div>
  );
}
