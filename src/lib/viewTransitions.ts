import { flushSync } from "react-dom";
import { NavigateFunction } from "react-router";

export type HomeTransitionType =
  | "home-to-about"
  | "about-to-home"
  | "home-to-experience"
  | "experience-to-home"
  | "home-to-projects"
  | "projects-to-home"
  | "about-to-experience"
  | "experience-to-about"
  | "about-to-projects"
  | "projects-to-about"
  | "projects-to-experience"
  | "experience-to-projects";

const SPLIT_ROUTE_KEYS: Record<string, "home" | "about" | "experience" | "projects"> = {
  "/": "home",
  "/about": "about",
  "/experience": "experience",
  "/projects": "projects",
};

/**
 * Resolves the directional View Transition type between `/`, `/about`, `/experience`, and `/projects`.
 */
export function getHomeSplitTransitionType(
  fromPath: string,
  toPath: string
): HomeTransitionType | null {
  const fromKey = SPLIT_ROUTE_KEYS[fromPath];
  const toKey = SPLIT_ROUTE_KEYS[toPath];
  if (!fromKey || !toKey || fromKey === toKey) {
    return null;
  }
  return `${fromKey}-to-${toKey}` as HomeTransitionType;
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
  type: HomeTransitionType,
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

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!startViewTransition || prefersReducedMotion) {
    navigate(to);
    onFinished?.();
    return;
  }

  const rootEl = document.documentElement;
  rootEl.dataset.vtType = type;

  const updateDOM = () => {
    flushSync(() => {
      navigate(to);
    });
  };

  let transition: ViewTransitionHandle;
  try {
    transition = startViewTransition({
      update: updateDOM,
      types: [type],
    });
  } catch {
    transition = startViewTransition(updateDOM);
  }

  transition.finished
    .catch(() => {
      // Ignore skipped/aborted view transitions during rapid navigation
    })
    .finally(() => {
      if (rootEl.dataset.vtType === type) {
        delete rootEl.dataset.vtType;
      }
      onFinished?.();
    });
}
