import { MouseEvent } from "react";
import { Skeleton } from "../atoms/Skeleton";
import {
  formatProjectIndex,
  PROJECT_HIGHLIGHT_ROW_HEIGHT,
  ProjectHighlightSurface,
} from "./projectHighlightStyles";

export interface ProjectHighlightItemProps {
  /** 1-based display index formatted as "01", "02", "03", ... */
  index: number;
  title: string;
  subtitle?: string;
  href?: string;
  external?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
  surface?: ProjectHighlightSurface;
  /** Forces the raised-title + revealed-subtitle active presentation. */
  active?: boolean;
  className?: string;
}

/**
 * Minimalist constant-height project highlight row.
 * Resting state shows the large left-aligned index number and title; hover/focus
 * raises the title and reveals the subtitle without changing row height.
 */
export function ProjectHighlightItem({
  index,
  title,
  subtitle,
  href,
  external = false,
  onClick,
  surface = "paper",
  active = false,
  className = "",
}: ProjectHighlightItemProps) {
  const trimmedSubtitle = subtitle?.trim();
  const hasSubtitle = Boolean(trimmedSubtitle);

  const indexColorClass =
    surface === "accent"
      ? active
        ? "text-(--ds-raw-bg-surface-light)"
        : "text-(--ds-raw-bg-surface-light)/75 group-hover:text-(--ds-raw-bg-surface-light) group-focus-visible:text-(--ds-raw-bg-surface-light)"
      : active
        ? "text-(--ds-accent-text)"
        : "text-(--ds-ink-muted) group-hover:text-(--ds-accent-text) group-focus-visible:text-(--ds-accent-text)";

  const titleColorClass =
    surface === "accent" ? "text-(--ds-raw-bg-surface-light)" : "text-(--ds-ink-primary)";

  const subtitleColorClass =
    surface === "accent" ? "text-(--ds-raw-bg-surface-light)/90" : "text-(--ds-ink-secondary)";

  const sharedClasses = `ds-project-highlight group flex items-center gap-4 sm:gap-6 w-full text-left no-underline cursor-pointer bg-transparent border-0 p-0 rounded-[var(--ds-radius-xs)] ${PROJECT_HIGHLIGHT_ROW_HEIGHT} ${className}`;

  const content = (
    <>
      <span
        aria-hidden="true"
        className={`ds-font-display ds-tabular text-[3rem] sm:text-[3.75rem] font-normal leading-[0.88] tracking-[0.02em] w-[3.25rem] sm:w-[4rem] shrink-0 text-left select-none transition-colors duration-150 ${indexColorClass}`}
      >
        {formatProjectIndex(index)}
      </span>

      <span className="relative flex-1 min-w-0 h-full flex items-center overflow-hidden">
        <span
          className={`ds-project-highlight-title block w-full truncate ds-font-display text-[1.75rem] sm:text-[2.125rem] font-normal leading-[1.05] tracking-[0.02em] ${titleColorClass}`}
        >
          {title}
        </span>

        {hasSubtitle && (
          <span
            className={`ds-project-highlight-subtitle block w-full truncate ds-font-sans text-sm sm:text-[0.9375rem] font-normal leading-[1.35] ${subtitleColorClass}`}
          >
            {trimmedSubtitle}
          </span>
        )}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={onClick}
        aria-current={active ? "page" : undefined}
        data-surface={surface}
        data-has-subtitle={hasSubtitle ? "true" : "false"}
        data-active={active ? "true" : undefined}
        className={sharedClasses}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active ? true : undefined}
      data-surface={surface}
      data-has-subtitle={hasSubtitle ? "true" : "false"}
      data-active={active ? "true" : undefined}
      className={sharedClasses}
    >
      {content}
    </button>
  );
}

export interface ProjectHighlightItemSkeletonProps {
  surface?: ProjectHighlightSurface;
  titleWidth?: string;
  className?: string;
}

/**
 * Constant-height loading skeleton matching ProjectHighlightItem geometry 1-to-1.
 */
export function ProjectHighlightItemSkeleton({
  surface = "paper",
  titleWidth = "64%",
  className = "",
}: ProjectHighlightItemSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-4 sm:gap-6 w-full ${PROJECT_HIGHLIGHT_ROW_HEIGHT} ${className}`}
    >
      <div className="w-[3.25rem] sm:w-[4rem] shrink-0 flex items-center">
        <Skeleton surface={surface} variant="block" className="!h-10 sm:!h-12 !w-10 sm:!w-12" />
      </div>
      <div className="flex-1 min-w-0 flex items-center">
        <Skeleton surface={surface} variant="text" className="!h-7 sm:!h-8" style={{ width: titleWidth }} />
      </div>
    </div>
  );
}
