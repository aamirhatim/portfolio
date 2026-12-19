import { ReactNode, Ref } from "react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export type PaperSheetPadding = "default" | "editorial";

export interface PaperSheetProps {
  /** Semantic HTML tag for the sheet surface. Defaults to `"article"`. */
  as?: "article" | "section" | "div";
  /** Opt-in surface grain intensity. Defaults to `"low"`. */
  grain?: GrainLevel;
  /** Internal horizontal/vertical spacing preset. */
  padding?: PaperSheetPadding;
  className?: string;
  children: ReactNode;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "aria-busy"?: boolean;
  /** Optional forwarded element ref (React 19). */
  ref?: Ref<HTMLElement>;
}

const PADDING_CLASSES: Record<PaperSheetPadding, string> = {
  default: "px-6 pt-7 sm:px-9 sm:pt-8 pb-16",
  editorial: "px-6 pt-7 sm:px-10 sm:pt-9 lg:px-12 lg:pt-10 pb-16",
};

/**
 * Shared archival paper sheet container for About, Experience, Admin, and Article views.
 * Square-edged at the bottom (`rounded-b-none border-b-0`) with `flex-[1_0_auto]` so it stays
 * flush with the bottom edge of any flex-col viewport rail without shrinking on overflow.
 */
export function PaperSheet({
  as: Tag = "article",
  grain = "low",
  padding = "default",
  className = "",
  children,
  "aria-labelledby": ariaLabelledBy,
  "aria-label": ariaLabel,
  "aria-busy": ariaBusy,
  ref,
}: PaperSheetProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    "surface",
    true
  );

  return (
    <Tag
      ref={ref as Ref<never>}
      data-cursor-surface="paper"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabel}
      aria-busy={ariaBusy}
      {...grainAttrs}
      className={`w-full flex-[1_0_auto] rounded-t-[var(--ds-radius-md)] rounded-b-none border border-(--ds-border-subtle) border-b-0 bg-(--ds-bg-surface) text-(--ds-ink-primary) shadow-[var(--ds-shadow-lift)] ${PADDING_CLASSES[padding]} ${grainClass} ${className}`}
    >
      {children}
    </Tag>
  );
}
