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
