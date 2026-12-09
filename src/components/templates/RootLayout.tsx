import { useEffect } from "react";
import { Outlet } from "react-router";
import { CustomCursor } from "../../design/components";

/**
 * Root layout shell:
 * - Light mode: #DE473C vermilion canvas with stationary warm-paper distressed grain.
 * - Dark mode: #1C1B19 carbon e-ink canvas with stationary accent vermilion grain.
 */
export function RootLayout() {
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
    <div className="relative isolate min-h-dvh ds-home-canvas text-(--ds-raw-bg-surface-light) flex flex-col">
      <CustomCursor />

      {/* Stationary viewport-fixed distressed grain overlay */}
      <div aria-hidden="true" className="ds-home-grain !fixed" />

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
