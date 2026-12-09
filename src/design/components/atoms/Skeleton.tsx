import { CSSProperties } from "react";

export type SkeletonVariant = "text" | "block" | "circle";
export type SkeletonSurface = "paper" | "accent";

export interface SkeletonProps {
  variant?: SkeletonVariant;
  surface?: SkeletonSurface;
  style?: CSSProperties;
  className?: string;
}

/**
 * Paper- and accent-tinted loading placeholder obeying prefers-reduced-motion.
 */
export function Skeleton({
  variant = "text",
  surface = "paper",
  style,
  className = "",
}: SkeletonProps) {
  const variantClasses: Record<SkeletonVariant, string> = {
    text: "h-4 w-full rounded-[var(--ds-radius-xs)]",
    block: "h-28 w-full rounded-[var(--ds-radius-sm)]",
    circle: "h-10 w-10 rounded-full",
  };

  const surfaceClass = surface === "accent" ? "ds-skeleton-accent" : "ds-skeleton";

  return (
    <div
      aria-hidden="true"
      style={style}
      className={`${surfaceClass} ${variantClasses[variant]} ${className}`}
    />
  );
}
