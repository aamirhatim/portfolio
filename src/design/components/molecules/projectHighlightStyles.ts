export type ProjectHighlightSurface = "paper" | "accent";

export const PROJECT_HIGHLIGHT_ROW_HEIGHT = "h-[5.25rem] sm:h-[5.75rem]";

export const SKELETON_TITLE_WIDTHS = ["64%", "48%", "76%", "56%", "68%", "52%"] as const;

/**
 * Formats a 1-based project highlight index as a two-digit label ("01", "02", ...).
 */
export function formatProjectIndex(index: number): string {
  return String(index).padStart(2, "0");
}
