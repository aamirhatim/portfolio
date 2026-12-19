import { CSSProperties, MouseEvent, useEffect, useRef } from "react";
import { Divider } from "../atoms/Divider";
import {
  ProjectHighlightItem,
  ProjectHighlightItemSkeleton,
} from "../molecules/ProjectHighlightItem";
import {
  PROJECT_HIGHLIGHT_ROW_HEIGHT,
  ProjectHighlightSurface,
  SKELETON_TITLE_WIDTHS,
} from "../molecules/projectHighlightStyles";

export interface ProjectHighlightEntry {
  id: string;
  title: string;
  subtitle?: string;
  href?: string;
  external?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => void;
}

export interface ProjectHighlightListProps {
  items: ProjectHighlightEntry[];
  isLoading?: boolean;
  skeletonCount?: number;
  surface?: ProjectHighlightSurface;
  ariaLabel?: string;
  emptyMessage?: string;
  /** ID of the currently active project item. */
  activeId?: string | null;
  /** Optional prefix to assign per-row view-transition-name (`<prefix>-<index>`). */
  itemViewTransitionPrefix?: string;
  /** Optional upper bound on how many items receive `view-transition-name`. */
  itemViewTransitionMax?: number;
  className?: string;
}

/**
 * Minimalist editorial list of constant-height project highlights with accessible
 * loading skeletons, hairline rules, and screen-reader status announcements.
 */
export function ProjectHighlightList({
  items,
  isLoading = false,
  skeletonCount = 4,
  surface = "paper",
  ariaLabel = "Project highlights",
  emptyMessage = "No highlighted projects available.",
  activeId,
  itemViewTransitionPrefix,
  itemViewTransitionMax,
  className = "",
}: ProjectHighlightListProps) {
  const statusRef = useRef<HTMLParagraphElement>(null);
  const lastAnnouncementRef = useRef("");

  const dividerTone = surface === "accent" ? "on-accent" : "default";
  const emptyColorClass =
    surface === "accent" ? "text-(--ds-on-accent-muted)" : "text-(--ds-ink-muted)";

  useEffect(() => {
    const statusEl = statusRef.current;
    if (!statusEl) return;

    if (!isLoading) {
      statusEl.textContent = items.length === 0 ? emptyMessage : "";
      return;
    }

    const timer = window.setTimeout(() => {
      if (!statusRef.current) return;
      let message = "Loading project highlights…";
      if (message === lastAnnouncementRef.current) {
        message += "\u00A0";
      }
      lastAnnouncementRef.current = message;
      statusRef.current.textContent = message;
    }, 100);

    return () => {
      window.clearTimeout(timer);
    };
  }, [emptyMessage, isLoading, items.length]);

  const getItemTransitionStyle = (idx: number): CSSProperties | undefined =>
    itemViewTransitionPrefix &&
    (itemViewTransitionMax === undefined || idx < itemViewTransitionMax)
      ? { viewTransitionName: `${itemViewTransitionPrefix}-${idx}` }
      : undefined;

  return (
    <div className={`w-full ${className}`}>
      <p ref={statusRef} role="status" className="visually-hidden" />

      <div aria-busy={isLoading ? "true" : undefined} className="w-full">
        {isLoading ? (
          <ol aria-hidden="true" inert className="list-none m-0 p-0">
            {Array.from({ length: skeletonCount }).map((_, idx) => (
              <li key={idx} style={getItemTransitionStyle(idx)}>
                <ProjectHighlightItemSkeleton
                  surface={surface}
                  titleWidth={SKELETON_TITLE_WIDTHS[idx % SKELETON_TITLE_WIDTHS.length]}
                />
                {idx < skeletonCount - 1 && <Divider variant="hairline" tone={dividerTone} />}
              </li>
            ))}
          </ol>
        ) : items.length === 0 ? (
          <div className={`flex items-center ${PROJECT_HIGHLIGHT_ROW_HEIGHT}`}>
            <p className={`ds-font-sans text-sm m-0 ${emptyColorClass}`}>{emptyMessage}</p>
          </div>
        ) : (
          <ol aria-label={ariaLabel} className="list-none m-0 p-0">
            {items.map((item, idx) => (
              <li key={item.id} style={getItemTransitionStyle(idx)}>
                <ProjectHighlightItem
                  index={idx + 1}
                  title={item.title}
                  subtitle={item.subtitle}
                  href={item.href}
                  external={item.external}
                  onClick={item.onClick}
                  surface={surface}
                  active={activeId === item.id}
                />
                {idx < items.length - 1 && <Divider variant="hairline" tone={dividerTone} />}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
