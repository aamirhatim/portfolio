import { useState } from "react";
import { Menu, X } from "lucide-react";
import Logo from "../../../assets/logo.svg?react";
import { ActionLink } from "../atoms/ActionLink";
import { Badge } from "../atoms/Badge";

const SAMPLE_NAV_ITEMS = ["about", "resume", "projects"] as const;

export interface NavPreviewProps {
  initialRoute?: string;
  className?: string;
}

/**
 * Editorial masthead navigation bar specimen demonstrating logo, crimson active rule, and mobile drawer toggle.
 */
export function NavPreview({
  initialRoute = "projects",
  className = "",
}: NavPreviewProps) {
  const [activeRoute, setActiveRoute] = useState(initialRoute);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div
      className={`rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) overflow-hidden ${className}`}
    >
      <div className="px-5 py-3.5 border-b-2 border-(--ds-border-ink) flex items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setActiveRoute("home")}
            aria-label="Aamir Husain Home"
            className="inline-flex items-center gap-2.5 bg-transparent border-0 p-1 text-(--ds-ink-primary) hover:opacity-80 transition-opacity cursor-pointer"
          >
            <Logo className="h-5 w-auto fill-current" />
          </button>

          <nav aria-label="Specimen Primary" className="hidden sm:flex items-center gap-6">
            {SAMPLE_NAV_ITEMS.map((item) => (
              <ActionLink
                key={item}
                variant="nav"
                active={activeRoute === item}
                onClick={() => setActiveRoute(item)}
              >
                {item}
              </ActionLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Badge variant="accent" size="sm" dot>
            {activeRoute}
          </Badge>
          <button
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? "Close menu preview" : "Open menu preview"}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="sm:hidden inline-flex items-center justify-center h-9 w-9 rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) text-(--ds-ink-primary) hover:bg-(--ds-bg-hover) cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X size={17} aria-hidden="true" />
            ) : (
              <Menu size={17} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Specimen Mobile"
          className="sm:hidden px-5 py-3 border-b border-(--ds-border-subtle) bg-(--ds-bg-subtle)/60 flex flex-col gap-2"
        >
          {SAMPLE_NAV_ITEMS.map((item) => (
            <ActionLink
              key={item}
              variant="nav"
              active={activeRoute === item}
              onClick={() => {
                setActiveRoute(item);
                setMobileMenuOpen(false);
              }}
            >
              {item}
            </ActionLink>
          ))}
        </nav>
      )}
    </div>
  );
}
