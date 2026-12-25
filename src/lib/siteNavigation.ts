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

export const EXTERNAL_LINKS: readonly NavLinkEntry[] = [
  { label: "LinkedIn", href: "https://linkedin.com/in/aamirhatim" },
  { label: "GitHub", href: "https://github.com/aamirhatim" },
];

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
