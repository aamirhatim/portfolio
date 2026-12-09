import { ReactNode } from "react";

export type BadgeVariant =
  | "neutral"
  | "outline"
  | "accent"
  | "ink"
  | "success"
  | "warning"
  | "error";
export type BadgeSize = "sm" | "md" | "lg";

export interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  size?: BadgeSize;
  /** Leading icon or symbol; keep status legible without relying on color alone. */
  icon?: ReactNode;
  /** Displays a subtle indicator dot before the label. */
  dot?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    "bg-(--ds-bg-subtle) text-(--ds-ink-secondary) border border-(--ds-border-subtle)",
  outline:
    "bg-transparent text-(--ds-ink-secondary) border border-(--ds-border-strong)",
  accent:
    "bg-(--ds-accent-soft) text-(--ds-accent-text) border border-(--ds-accent-text)/30",
  ink:
    "bg-(--ds-ink-primary) text-(--ds-bg-canvas) border border-(--ds-ink-primary)",
  success:
    "bg-(--ds-status-success-soft) text-(--ds-status-success-text) border border-(--ds-status-success)/55",
  warning:
    "bg-(--ds-status-warning-soft) text-(--ds-status-warning-text) border border-(--ds-status-warning)/55",
  error:
    "bg-(--ds-status-error-soft) text-(--ds-status-error-text) border border-(--ds-status-error)/55",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px] gap-1",
  md: "px-2.5 py-0.5 text-xs gap-1.5",
  lg: "px-3 py-1 text-sm gap-1.5",
};

/**
 * Editorial badge / skill chip / status stamp primitive.
 */
export function Badge({
  children,
  variant = "neutral",
  size = "md",
  icon,
  dot = false,
  className = "",
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center font-medium ds-font-mono tracking-tight rounded-[var(--ds-radius-xs)] leading-snug ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full bg-current shrink-0"
        />
      )}
      {icon && (
        <span className="inline-flex shrink-0 items-center" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{children}</span>
    </span>
  );
}
