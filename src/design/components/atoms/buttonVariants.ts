export type ButtonVariant = "primary" | "ink" | "secondary" | "ghost" | "destructive";

export const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-(--ds-accent-solid) text-(--ds-on-accent) border border-(--ds-accent-solid) hover:bg-(--ds-accent-solid-hover) hover:border-(--ds-accent-solid-hover)",
  ink:
    "bg-(--ds-ink-primary) text-(--ds-bg-canvas) border border-(--ds-ink-primary) hover:opacity-90",
  secondary:
    "bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-strong) hover:bg-(--ds-bg-hover) hover:border-(--ds-ink-primary)",
  ghost:
    "bg-transparent text-(--ds-ink-secondary) border border-transparent hover:bg-(--ds-bg-hover) hover:text-(--ds-ink-primary)",
  destructive:
    "bg-(--ds-status-error-soft) text-(--ds-status-error-text) border border-(--ds-status-error) hover:bg-(--ds-status-error) hover:text-(--ds-on-accent)",
};
