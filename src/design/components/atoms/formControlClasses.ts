/** Shared border, background, font-size, and disabled styling for native text/select/textarea controls. */
export function getFormControlClasses(
  hasError: boolean,
  textSizeClassName = "text-sm"
): string {
  return `w-full rounded-[var(--ds-radius-sm)] border bg-(--ds-bg-surface) ${textSizeClassName} text-(--ds-ink-primary) placeholder:text-(--ds-ink-muted) transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed ${
    hasError
      ? "border-(--ds-status-error)"
      : "border-(--ds-border-strong) hover:border-(--ds-ink-primary)"
  }`;
}
