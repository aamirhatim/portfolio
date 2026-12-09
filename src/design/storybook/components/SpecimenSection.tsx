import { ReactNode } from "react";

export interface SpecimenSectionProps {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  agentNote?: string;
  children: ReactNode;
}

/**
 * Numbered newspaper-style section wrapper with top ink rule, crimson index, and optional agent usage spec.
 */
export function SpecimenSection({
  id,
  index,
  title,
  subtitle,
  agentNote,
  children,
}: SpecimenSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-24 pt-6 border-t-2 border-(--ds-border-ink) flex flex-col gap-6"
    >
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="ds-font-mono text-xs uppercase tracking-[0.16em] text-(--ds-accent-text)">
            {index} // DESIGN SPEC
          </span>
          <h2
            id={`${id}-heading`}
            className="ds-font-serif text-[length:var(--ds-text-h2)] font-semibold text-(--ds-ink-primary) m-0 leading-tight"
          >
            {title}
          </h2>
          <p className="text-sm text-(--ds-ink-muted) m-0 max-w-2xl">
            {subtitle}
          </p>
        </div>

        {agentNote && (
          <div className="rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) px-3 py-2 max-w-sm">
            <span className="ds-font-mono text-[10px] uppercase tracking-[0.14em] text-(--ds-ink-muted) block mb-0.5">
              Agent Template Rule
            </span>
            <p className="ds-font-mono text-xs text-(--ds-ink-secondary) m-0 leading-snug">
              {agentNote}
            </p>
          </div>
        )}
      </header>

      <div>{children}</div>
    </section>
  );
}
