import { ReactNode } from "react";

export interface InlineCodeProps {
  children: ReactNode;
  className?: string;
}

/**
 * Inline monospace code span with syntax-accented text calibrated to paper and e-ink surfaces.
 */
export function InlineCode({ children, className = "" }: InlineCodeProps) {
  return (
    <code
      className={`ds-font-mono text-[0.875em] px-1.5 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-bg-subtle) text-(--ds-syntax-keyword) border border-(--ds-border-subtle) ${className}`}
    >
      {children}
    </code>
  );
}
