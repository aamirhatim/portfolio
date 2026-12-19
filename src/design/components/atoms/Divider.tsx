export type DividerVariant = "hairline" | "double" | "heavy";
export type DividerTone = "default" | "on-accent";

export interface DividerProps {
  /** Rule stroke style. Defaults to `"hairline"`. */
  variant?: DividerVariant;
  /** Surface polarity for rule/label colors. Defaults to `"default"`. */
  tone?: DividerTone;
  /** Optional uppercase monospace editorial label aligned on the rule. */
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
        ? "border-t-2 border-(--ds-on-accent-ink)"
        : variant === "double"
          ? "border-t border-b border-(--ds-on-accent-ink) h-1"
          : "border-t border-(--ds-on-accent-rule)"
      : variant === "heavy"
        ? "border-t-2 border-(--ds-border-ink)"
        : variant === "double"
          ? "border-t border-b border-(--ds-border-ink) h-1"
          : "border-t border-(--ds-border-subtle)";

  const labelColorClass =
    tone === "on-accent" ? "text-(--ds-on-accent-muted)" : "text-(--ds-ink-muted)";

  if (label) {
    return (
      <div className={`flex items-center gap-3 ${className}`}>
        <span
          className={`ds-font-mono text-[11px] uppercase tracking-[0.14em] ${labelColorClass} shrink-0`}
        >
          {label}
        </span>
        <div role="separator" aria-hidden="true" className={`flex-1 ${ruleClass}`} />
      </div>
    );
  }

  return <hr className={`border-0 m-0 w-full ${ruleClass} ${className}`} />;
}
