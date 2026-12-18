import { ReactNode } from "react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export type PaperSheetPadding = "default" | "editorial";

export interface PaperSheetProps {
  as?: "article" | "section" | "div";
  grain?: GrainLevel;
  padding?: PaperSheetPadding;
  className?: string;
  children: ReactNode;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "aria-busy"?: boolean;
}

const PADDING_CLASSES: Record<PaperSheetPadding, string> = {
  default: "px-6 py-7 sm:px-9 sm:py-8 pb-16",
  editorial: "px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-10 pb-16",
};

/**
 * Shared archival paper sheet container for About, Experience, and Article views.
 * Always square-edged at the bottom (`rounded-b-none border-b-0`) and configured with
 * `flex-[1_0_auto]` so it stays flush with the bottom edge of any flex-col viewport rail
 * without ever shrinking when content overflows.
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
}: PaperSheetProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    "surface",
    true
  );

  return (
    <Tag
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
