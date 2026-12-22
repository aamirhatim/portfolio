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
  /** Removes top corner radius and side borders below `lg` for edge-to-edge mobile sheets. */
  fullBleedMobile?: boolean;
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

const FULL_BLEED_PADDING_CLASSES: Record<PaperSheetPadding, string> = {
  default: "pt-7 sm:pt-8 ds-safe-sheet-default",
  editorial: "pt-7 sm:pt-9 lg:pt-10 ds-safe-sheet-editorial",
};

const FRAME_CLASSES = {
  default:
    "rounded-t-[var(--ds-radius-md)] rounded-b-none border border-(--ds-border-subtle) border-b-0",
  fullBleedMobile:
    "rounded-none border-x-0 border-t border-b-0 border-(--ds-border-subtle) lg:rounded-t-[var(--ds-radius-md)] lg:border-x",
} as const;

/**
 * Shared archival paper sheet container for About, Experience, Admin, and Article views.
 * Square-edged at the bottom (`rounded-b-none border-b-0`) with `flex-[1_0_auto]` so it stays
 * flush with the bottom edge of any flex-col viewport rail without shrinking on overflow.
 */
export function PaperSheet({
  as: Tag = "article",
  grain = "low",
  padding = "default",
  fullBleedMobile = false,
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
      className={`w-full flex-[1_0_auto] ${fullBleedMobile ? FRAME_CLASSES.fullBleedMobile : FRAME_CLASSES.default} bg-(--ds-bg-surface) text-(--ds-ink-primary) shadow-[var(--ds-shadow-lift)] ${fullBleedMobile ? FULL_BLEED_PADDING_CLASSES[padding] : PADDING_CLASSES[padding]} ${grainClass} ${className}`}
    >
      {children}
    </Tag>
  );
}
