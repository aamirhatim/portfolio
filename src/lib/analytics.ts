import type { Analytics } from "firebase/analytics";
import { firebaseConfig } from "../context/firebaseAppContext";
import { getFirebaseApp } from "./firebaseApp";

let analyticsPromise: Promise<Analytics | null> | null = null;

/**
 * Lazily initializes Firebase Analytics in production builds only.
 * Uses `send_page_view: false` so SPA navigation can be tracked explicitly
 * without double-counting the initial page load or logging `/admin` visits.
 */
export function initAnalytics(): Promise<Analytics | null> {
  if (!import.meta.env.PROD || !firebaseConfig.measurementId) {
    return Promise.resolve(null);
  }

  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const { initializeAnalytics, isSupported } = await import("firebase/analytics");
        if (!(await isSupported())) {
          return null;
        }
        return initializeAnalytics(getFirebaseApp(), {
          config: { send_page_view: false },
        });
      } catch {
        return null;
      }
    })();
  }

  return analyticsPromise;
}

/**
 * Logs a GA4 `page_view` event for the given route path.
 * Silently no-ops in dev, when blocked, or when analytics is unsupported.
 */
export async function logPageView(pagePath: string): Promise<void> {
  const analytics = await initAnalytics();
  if (!analytics) return;

  try {
    const { logEvent } = await import("firebase/analytics");
    logEvent(analytics, "page_view", {
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    });
  } catch {
    // Ignore errors when analytics requests are blocked (e.g. ad blockers).
  }
}
