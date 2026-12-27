import { MouseEvent } from "react";

export interface NavLinkEntry {
  label: string;
  href: string;
}

export const INTERNAL_LINKS: readonly NavLinkEntry[] = [
  { label: "About", href: "/about" },
  { label: "Experience", href: "/experience" },
  { label: "Projects", href: "/projects" },
  { label: "Contact", href: "/contact" },
];

export const MOBILE_INTERNAL_LINKS: readonly NavLinkEntry[] = [
  { label: "Home", href: "/" },
  ...INTERNAL_LINKS,
];

export const EXTERNAL_LINKS: readonly NavLinkEntry[] = [
  { label: "LinkedIn", href: "https://linkedin.com/in/aamirhatim" },
  { label: "GitHub", href: "https://github.com/aamirhatim" },
];

/**
 * Trims trailing slashes on non-root route paths so comparisons stay consistent.
 */
export function normalizePath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

const SHEET_ROUTES = new Set(["/about", "/experience", "/contact"]);

/**
 * Returns true when a normalized route renders an archival `PaperSheet` directly in `HomeSplitLayout`.
 */
export function isSheetRoute(normalizedPath: string): boolean {
  return SHEET_ROUTES.has(normalizedPath);
}

/**
 * Resolves whether a top-level internal navigation link matches the current route.
 */
export function isNavLinkActive(
  href: string,
  currentPath: string,
  isProjectsArea: boolean
): boolean {
  return href === "/projects" ? isProjectsArea : currentPath === href;
}

/**
 * Returns true when a click should be left to the browser (non-primary button or modifier key).
 */
export function isModifiedClick(
  event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>
): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}
