import { MouseEvent, ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export type ActionLinkVariant = "inline" | "cta" | "nav";
export type ActionLinkSurface = "paper" | "accent";

export interface ActionLinkProps {
  children: ReactNode;
  variant?: ActionLinkVariant;
  surface?: ActionLinkSurface;
  href?: string;
  external?: boolean;
  active?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  onPointerEnter?: () => void;
  onFocus?: () => void;
  className?: string;
  ariaLabel?: string;
}

/**
 * Editorial link and arrow CTA primitive supporting inline prose links, masthead nav links, and arrow actions.
 */
export function ActionLink({
  children,
  variant = "inline",
  surface = "paper",
  href,
  external = false,
  active = false,
  onClick,
  onPointerEnter,
  onFocus,
  className = "",
  ariaLabel,
}: ActionLinkProps) {
  const accentFocusClass =
    surface === "accent" ? "focus-visible:outline-(--ds-raw-bg-surface-light)" : "";

  const variantClasses: Record<ActionLinkVariant, string> =
    surface === "accent"
      ? {
          inline:
            "inline items-baseline text-(--ds-raw-bg-surface-light)/90 hover:text-(--ds-raw-bg-surface-light) underline decoration-1 underline-offset-4 transition-colors duration-150",
          cta: `group inline-flex items-center gap-1.5 min-h-8 text-sm font-medium transition-colors duration-150 ${
            active
              ? "text-(--ds-raw-bg-surface-light) underline underline-offset-4 decoration-1"
              : "text-(--ds-raw-bg-surface-light)/90 hover:text-(--ds-raw-bg-surface-light) no-underline"
          }`,
          nav: `inline-flex items-center min-h-8 px-1 py-1 text-sm font-medium tracking-wide border-b-2 transition-colors duration-150 no-underline ${
            active
              ? "text-(--ds-raw-bg-surface-light) border-(--ds-raw-bg-surface-light)"
              : "text-(--ds-raw-bg-surface-light)/80 border-transparent hover:text-(--ds-raw-bg-surface-light) hover:border-(--ds-raw-bg-surface-light)/60"
          }`,
        }
      : {
          inline:
            "inline items-baseline text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) underline decoration-1 underline-offset-4 transition-colors duration-150",
          cta: `group inline-flex items-center gap-1.5 min-h-8 text-sm font-medium transition-colors duration-150 ${
            active
              ? "text-(--ds-accent-text) underline underline-offset-4 decoration-1"
              : "text-(--ds-ink-primary) hover:text-(--ds-accent-text) no-underline"
          }`,
          nav: `inline-flex items-center min-h-8 px-1 py-1 text-sm font-medium tracking-wide border-b-2 transition-colors duration-150 no-underline ${
            active
              ? "text-(--ds-ink-primary) border-(--ds-accent-solid)"
              : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary) hover:border-(--ds-border-strong)"
          }`,
        };

  const icon =
    variant === "cta" ? (
      external ? (
        <ArrowUpRight
          size={15}
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 motion-reduce:transition-none group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      ) : (
        <ArrowRight
          size={15}
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 motion-reduce:transition-none group-hover:translate-x-1"
        />
      )
    ) : null;

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        aria-label={ariaLabel}
        aria-current={active ? "page" : undefined}
        onClick={onClick}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
        className={`cursor-pointer ${variantClasses[variant]} ${accentFocusClass} ${className}`}
      >
        <span>{children}</span>
        {icon}
      </a>
    );
  }

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      onFocus={onFocus}
      className={`cursor-pointer bg-transparent p-0 text-left ${variantClasses[variant]} ${accentFocusClass} ${className}`}
    >
      <span>{children}</span>
      {icon}
    </button>
  );
}
