import { ReactNode } from "react";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";

export type CardVariant = "paper" | "elevated" | "interactive" | "inset";

export interface CardProps {
  variant?: CardVariant;
  /** Optional surface grain intensity. Defaults to 'off'. */
  grain?: GrainLevel;
  eyebrow?: string;
  title?: string;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  paper: "bg-(--ds-bg-surface) border border-(--ds-border-subtle)",
  elevated:
    "bg-(--ds-bg-surface) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-paper)]",
  interactive:
    "group bg-(--ds-bg-surface) border border-(--ds-border-subtle) hover:border-(--ds-border-strong) hover:shadow-[var(--ds-shadow-lift)] transition-all duration-200",
  inset: "bg-(--ds-bg-subtle) border border-(--ds-border-subtle)",
};

/**
 * Editorial container card with newsprint surfaces and crisp borders.
 */
export function Card({
  variant = "paper",
  grain = "off",
  eyebrow,
  title,
  footer,
  children,
  className = "",
}: CardProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(grain, "surface");

  return (
    <article
      {...grainAttrs}
      className={`rounded-[var(--ds-radius-md)] flex flex-col justify-between ${VARIANT_CLASSES[variant]} ${grainClass} ${className}`}
    >
      <div className="p-5 flex flex-col gap-3">
        {(eyebrow || title) && (
          <header className="flex flex-col gap-1">
            {eyebrow && (
              <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
                {eyebrow}
              </span>
            )}
            {title && (
              <h3 className="ds-font-serif text-xl font-semibold text-(--ds-ink-primary) m-0 leading-snug">
                {title}
              </h3>
            )}
          </header>
        )}
        <div className="text-sm text-(--ds-ink-secondary) leading-relaxed">
          {children}
        </div>
      </div>

      {footer && (
        <footer className="px-5 py-3 border-t border-(--ds-border-subtle) flex items-center justify-between gap-3">
          {footer}
        </footer>
      )}
    </article>
  );
}
