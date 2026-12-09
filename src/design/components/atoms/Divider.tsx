export type DividerVariant = "hairline" | "double" | "heavy";
export type DividerTone = "default" | "on-accent";

export interface DividerProps {
  variant?: DividerVariant;
  tone?: DividerTone;
  /** Optional uppercase monospace editorial label centered or left-aligned on the rule. */
  label?: string;
  className?: string;
}

/**
 * Newspaper rule divider supporting hairline, double-press, heavy ink, and labeled section rules.
 */
export function Divider({
  variant = "hairline",
  tone = "default",
  label,
  className = "",
}: DividerProps) {
  const ruleClass =
    tone === "on-accent"
      ? variant === "heavy"
        ? "border-t-2 border-(--ds-raw-bg-surface-light)/85"
        : variant === "double"
          ? "border-t border-b border-(--ds-raw-bg-surface-light)/85 h-1"
          : "border-t border-(--ds-raw-bg-surface-light)/25"
      : variant === "heavy"
        ? "border-t-2 border-(--ds-border-ink)"
        : variant === "double"
          ? "border-t border-b border-(--ds-border-ink) h-1"
          : "border-t border-(--ds-border-subtle)";

  const labelColorClass =
    tone === "on-accent"
      ? "text-(--ds-raw-bg-surface-light)/80"
      : "text-(--ds-ink-muted)";

  if (label) {
    return (
      <div
        role="separator"
        aria-label={label}
        className={`flex items-center gap-3 ${className}`}
      >
        <span className={`ds-font-mono text-[11px] uppercase tracking-[0.14em] ${labelColorClass} shrink-0`}>
          {label}
        </span>
        <div aria-hidden="true" className={`flex-1 ${ruleClass}`} />
      </div>
    );
  }

  return <hr className={`border-0 m-0 w-full ${ruleClass} ${className}`} />;
}
