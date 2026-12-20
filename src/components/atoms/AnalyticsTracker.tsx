import { useEffect } from "react";
import { useLocation } from "react-router";
import { logPageView } from "../../lib/analytics";

/**
 * Tracks SPA route transitions in Firebase Analytics, excluding the admin portal.
 */
export function AnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname === "/admin" || pathname.startsWith("/admin/")) return;
    void logPageView(`${pathname}${search}`);
  }, [pathname, search]);

  return null;
}
