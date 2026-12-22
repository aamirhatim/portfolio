export interface NavLinkEntry {
  label: string;
  href: string;
}

export const INTERNAL_LINKS: readonly NavLinkEntry[] = [
  { label: "About", href: "/about" },
  { label: "Experience", href: "/experience" },
  { label: "Projects", href: "/projects" },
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
