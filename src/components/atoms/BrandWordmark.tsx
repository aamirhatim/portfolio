import { Link } from "react-router";
import { LogoCircleMark } from "./LogoCircleMark";

export interface BrandWordmarkProps {
  /** Destination route when rendered as a link; omit if `onClick` button behavior is desired. */
  to?: string;
  /** Click handler when rendered as a `<button>` (e.g. closing an article back to `/projects`). */
  onClick?: () => void;
  /** Accessible label for the control. */
  ariaLabel: string;
  /** Optional circle size class. Defaults to `"h-10 w-10"`. */
  logoSizeClassName?: string;
  /** Optional wordmark typography size class. Defaults to `"text-2xl sm:text-[2rem]"`. */
  textSizeClassName?: string;
  /** Responsive display utility. Defaults to `"inline-flex"`. Pass display overrides here so `hidden` is not overridden by Tailwind rule order. */
  displayClassName?: string;
  /** Optional `data-testid` for automated checks. */
  testId?: string;
  ariaHidden?: boolean;
  tabIndex?: number;
  className?: string;
}

/**
 * Shared circular AH mark + Newsreader "Aamir Husain" wordmark used across
 * `HomeSplitLayout` (mobile & desktop article back controls) and `AdminLayout`.
 */
export function BrandWordmark({
  to,
  onClick,
  ariaLabel,
  logoSizeClassName = "h-10 w-10",
  textSizeClassName = "text-2xl sm:text-[2rem]",
  displayClassName = "inline-flex",
  testId,
  ariaHidden,
  tabIndex,
  className = "",
}: BrandWordmarkProps) {
  const sharedClasses = `group/navlogo ${displayClassName} items-center gap-3 no-underline rounded-[var(--ds-radius-xs)] p-0 bg-transparent border-0 shadow-none appearance-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-on-accent-ink) ${className}`;

  const content = (
    <>
      <LogoCircleMark
        sizeClassName={logoSizeClassName}
        groupHoverClassName="group-hover/navlogo:rotate-0"
      />
      <span
        className={`ds-font-serif ${textSizeClassName} font-semibold leading-none tracking-tight text-(--ds-on-accent-ink) translate-y-[0.06em] whitespace-nowrap`}
      >
        Aamir Husain
      </span>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        data-testid={testId}
        aria-label={ariaLabel}
        aria-hidden={ariaHidden}
        tabIndex={tabIndex}
        className={sharedClasses}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
      tabIndex={tabIndex}
      onClick={onClick}
      className={sharedClasses}
    >
      {content}
    </button>
  );
}
