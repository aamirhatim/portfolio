import { flushSync } from "react-dom";
import { NavigateFunction } from "react-router";

export type SplitRouteKey = "home" | "about" | "experience" | "projects" | "contact";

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
  "/contact": "contact",
};

let activeTransitionSeq = 0;

function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/**
 * Resolves directional View Transition metadata between `/`, `/about`, `/experience`, `/projects`, and `/contact`.
 */
export function getHomeSplitTransition(
  fromPath: string,
  toPath: string
): HomeSplitTransition | null {
  const from = SPLIT_ROUTE_KEYS[normalizePath(fromPath)];
  const to = SPLIT_ROUTE_KEYS[normalizePath(toPath)];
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
  updateCallbackDone?: Promise<void>;
}

type StartViewTransitionFn = (
  arg: (() => void) | { update: () => void; types?: string[] }
) => ViewTransitionHandle;

/**
 * Navigates between `HomeSplitLayout` routes using a directional View Transition,
 * with automatic fallback when reduced-motion is requested or View Transitions are unsupported.
 */
export function navigateWithViewTransition(
  navigate: NavigateFunction,
  to: string,
  transition: HomeSplitTransition,
  onFinished?: () => void
): void {
  const seq = ++activeTransitionSeq;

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
  const allowTransitions = window.matchMedia("(min-width: 640px)").matches;

  if (!startViewTransition || prefersReducedMotion || !allowTransitions) {
    navigate(to);
    // Defer focus callback until after React commits the new route
    window.requestAnimationFrame(() => {
      if (seq === activeTransitionSeq) {
        onFinished?.();
      }
    });
    return;
  }

  const rootEl = document.documentElement;
  rootEl.dataset.vtFrom = transition.from;
  rootEl.dataset.vtTo = transition.to;

  const updateDOM = () => {
    flushSync(() => {
      navigate(to);
    });
  };

  let handle: ViewTransitionHandle;
  try {
    handle = startViewTransition({ update: updateDOM });
  } catch {
    handle = startViewTransition(updateDOM);
  }

  handle.updateCallbackDone?.catch(() => {
    // Prevent unhandled rejections if a rapid navigation aborts the callback
  });

  handle.finished
    .catch(() => {
      // Ignore skipped/aborted view transitions during rapid navigation
    })
    .finally(() => {
      if (seq !== activeTransitionSeq) return;
      delete rootEl.dataset.vtFrom;
      delete rootEl.dataset.vtTo;
      onFinished?.();
    });
}
