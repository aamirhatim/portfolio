import { flushSync } from "react-dom";
import { NavigateFunction } from "react-router";

export type SplitRouteKey = "home" | "about" | "experience" | "projects";

export type HomeTransitionType = `${SplitRouteKey}-to-${SplitRouteKey}`;

export interface HomeSplitTransition {
  from: SplitRouteKey;
  to: SplitRouteKey;
  type: HomeTransitionType;
}

const SPLIT_ROUTE_KEYS: Record<string, SplitRouteKey> = {
  "/": "home",
  "/about": "about",
  "/experience": "experience",
  "/projects": "projects",
};

/**
 * Resolves directional View Transition metadata between `/`, `/about`, `/experience`, and `/projects`.
 */
export function getHomeSplitTransition(
  fromPath: string,
  toPath: string
): HomeSplitTransition | null {
  const from = SPLIT_ROUTE_KEYS[fromPath];
  const to = SPLIT_ROUTE_KEYS[toPath];
  if (!from || !to || from === to) {
    return null;
  }
  return {
    from,
    to,
    type: `${from}-to-${to}` as HomeTransitionType,
  };
}

interface ViewTransitionHandle {
  finished: Promise<void>;
}

type StartViewTransitionFn = (
  arg: (() => void) | { update: () => void; types?: string[] }
) => ViewTransitionHandle;

/**
 * Navigates between HomeSplitLayout routes using a directional View Transition,
 * with automatic fallback when reduced-motion is requested or View Transitions are unsupported.
 */
export function navigateWithViewTransition(
  navigate: NavigateFunction,
  to: string,
  transition: HomeSplitTransition,
  onFinished?: () => void
): void {
  if (typeof document === "undefined" || typeof window === "undefined") {
    navigate(to);
    onFinished?.();
    return;
  }

  const startViewTransition = (
    document as Document & { startViewTransition?: StartViewTransitionFn }
  ).startViewTransition?.bind(document);

  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!startViewTransition || prefersReducedMotion) {
    navigate(to);
    onFinished?.();
    return;
  }

  const rootEl = document.documentElement;
  rootEl.dataset.vtFrom = transition.from;
  rootEl.dataset.vtTo = transition.to;
  rootEl.dataset.vtType = transition.type;

  const updateDOM = () => {
    flushSync(() => {
      navigate(to);
    });
  };

  let handle: ViewTransitionHandle;
  try {
    handle = startViewTransition({
      update: updateDOM,
      types: [transition.type],
    });
  } catch {
    handle = startViewTransition(updateDOM);
  }

  handle.finished
    .catch(() => {
      // Ignore skipped/aborted view transitions during rapid navigation
    })
    .finally(() => {
      if (rootEl.dataset.vtType === transition.type) {
        delete rootEl.dataset.vtFrom;
        delete rootEl.dataset.vtTo;
        delete rootEl.dataset.vtType;
      }
      onFinished?.();
    });
}
