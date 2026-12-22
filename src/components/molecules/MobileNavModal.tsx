import { MouseEvent, useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { ActionLink, Dialog, Divider, ThemeToggle } from "../../design/components";
import { useColorScheme } from "../../lib/hooks/useColorScheme";
import { EXTERNAL_LINKS, INTERNAL_LINKS, isNavLinkActive } from "../../lib/siteNavigation";

export interface MobileNavModalProps {
  currentPath: string;
  isProjectsArea: boolean;
  onNavigate: (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => void;
}

const MOBILE_INTERNAL_LINKS = [{ label: "Home", href: "/" }, ...INTERNAL_LINKS] as const;

/**
 * Persistent mobile/tablet (`< lg`) menu trigger anchored in the upper-right corner,
 * opening an archival editorial `Dialog` containing all site navigation and external links.
 */
export function MobileNavModal({
  currentPath,
  isProjectsArea,
  onNavigate,
}: MobileNavModalProps) {
  const [open, setOpen] = useState(false);
  const [prevPath, setPrevPath] = useState(currentPath);
  const [colorScheme, setColorScheme] = useColorScheme();

  // Close automatically on browser Back/Forward navigation without cascading effect renders
  if (prevPath !== currentPath) {
    setPrevPath(currentPath);
    if (open) {
      setOpen(false);
    }
  }

  // Close automatically if the viewport crosses into the desktop split-screen breakpoint
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const handleChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setOpen(false);
      }
    };
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  const handleInternalClick = (
    event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>,
    href: string
  ) => {
    setOpen(false);
    onNavigate(event, href);
  };

  return (
    <div className="lg:hidden">
      <button
        type="button"
        data-testid="mobile-nav-trigger"
        data-cursor-surface="paper"
        aria-label="Open navigation menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="fixed ds-safe-nav-trigger z-40 inline-flex items-center justify-center h-11 w-11 rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle)/60 bg-(--ds-bg-surface)/55 backdrop-blur-md text-(--ds-ink-primary)/80 opacity-80 hover:opacity-100 hover:bg-(--ds-bg-surface)/85 focus-visible:opacity-100 cursor-pointer transition-[opacity,background-color] duration-150 active:scale-95 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid)"
      >
        <Menu size={19} strokeWidth={1.75} aria-hidden="true" />
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Navigation"
        hideHeader
        headerActions={
          <ThemeToggle
            value={colorScheme}
            onChange={setColorScheme}
            surface="paper"
          />
        }
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-5">
          <ul className="list-none m-0 p-0 flex flex-col divide-y divide-(--ds-border-subtle)">
            {MOBILE_INTERNAL_LINKS.map((link) => {
              const isActive = isNavLinkActive(link.href, currentPath, isProjectsArea);
              return (
                <li key={link.href}>
                  <ActionLink
                    variant="cta"
                    surface="paper"
                    href={link.href}
                    active={isActive}
                    onClick={(event) => handleInternalClick(event, link.href)}
                    sizeClassName="min-h-12 ds-font-serif text-xl font-medium tracking-tight"
                    className="w-full justify-between py-2.5"
                  >
                    {link.label}
                  </ActionLink>
                </li>
              );
            })}
          </ul>

          <Divider variant="hairline" label="Links" />

          <ul className="list-none m-0 p-0 flex flex-wrap items-center gap-x-6 gap-y-2">
            {EXTERNAL_LINKS.map((link) => (
              <li key={link.href}>
                <ActionLink
                  variant="cta"
                  surface="paper"
                  href={link.href}
                  external
                  onClick={() => setOpen(false)}
                  sizeClassName="min-h-11 ds-font-mono text-xs font-medium uppercase tracking-[0.1em]"
                >
                  {link.label}
                </ActionLink>
              </li>
            ))}
          </ul>
        </nav>
      </Dialog>
    </div>
  );
}
