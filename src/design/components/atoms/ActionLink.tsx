import { MouseEvent, ReactNode } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";

export type ActionLinkVariant = "inline" | "cta" | "nav";
export type ActionLinkSurface = "paper" | "accent";

export interface ActionLinkProps {
  /** Visible link or button label. */
  children: ReactNode;
  /** Visual style preset. Defaults to `"inline"`. */
  variant?: ActionLinkVariant;
  /** Background polarity for contrast calibration. Defaults to `"paper"`. */
  surface?: ActionLinkSurface;
  /** Destination URL; omit to render a semantic `<button>`. */
  href?: string;
  /** Opens in a new tab with `noopener noreferrer`. */
  external?: boolean;
  /** Highlights active route state (`aria-current="page"` on links). */
  active?: boolean;
  /** Optional accessible name override. */
  ariaLabel?: string;
  /** Optional typography and minimum height override for `cta`/`nav` (avoids Tailwind rule-order collisions with default `min-h-8`/`text-sm` and `pointer:coarse` rules). */
  sizeClassName?: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  onPointerEnter?: () => void;
  onFocus?: () => void;
  className?: string;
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
  ariaLabel,
  sizeClassName,
  onClick,
  onPointerEnter,
  onFocus,
  className = "",
}: ActionLinkProps) {
  const accentFocusClass =
    surface === "accent" ? "focus-visible:outline-(--ds-on-accent-ink)" : "";

  const resolvedSizeClass =
    sizeClassName ??
    (variant === "inline" ? "" : "min-h-8 [@media(pointer:coarse)]:min-h-11 text-sm font-medium");

  const baseVariantClasses: Record<ActionLinkVariant, string> = {
    inline: `inline items-baseline underline decoration-1 underline-offset-4 transition-colors duration-150 ${resolvedSizeClass}`,
    cta: `group inline-flex items-center gap-1.5 transition-colors duration-150 ${resolvedSizeClass}`,
    nav: `inline-flex items-center px-1 py-1 tracking-wide border-b-2 transition-colors duration-150 no-underline ${resolvedSizeClass}`,
  };

  const toneClasses: Record<ActionLinkVariant, string> =
    surface === "accent"
      ? {
          inline: "text-(--ds-on-accent-muted) hover:text-(--ds-on-accent-ink)",
          cta: active
            ? "text-(--ds-on-accent-ink) underline underline-offset-4 decoration-1"
            : "text-(--ds-on-accent-muted) hover:text-(--ds-on-accent-ink) no-underline",
          nav: active
            ? "text-(--ds-on-accent-ink) border-(--ds-on-accent-ink)"
            : "text-(--ds-on-accent-muted) border-transparent hover:text-(--ds-on-accent-ink) hover:border-(--ds-on-accent-border)",
        }
      : {
          inline: "text-(--ds-accent-text) hover:text-(--ds-accent-text-hover)",
          cta: active
            ? "text-(--ds-accent-text) underline underline-offset-4 decoration-1"
            : "text-(--ds-ink-primary) hover:text-(--ds-accent-text) no-underline",
          nav: active
            ? "text-(--ds-ink-primary) border-(--ds-accent-solid)"
            : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary) hover:border-(--ds-border-strong)",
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

  const sharedClasses = `cursor-pointer ${baseVariantClasses[variant]} ${toneClasses[variant]} ${accentFocusClass} ${className}`;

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
        className={sharedClasses}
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
      onClick={onClick}
      onPointerEnter={onPointerEnter}
      onFocus={onFocus}
      className={`border-0 bg-transparent p-0 text-left ${sharedClasses}`}
    >
      <span>{children}</span>
      {icon}
    </button>
  );
}
