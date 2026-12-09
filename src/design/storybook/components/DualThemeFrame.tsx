import { ReactNode } from "react";

export type ThemePreviewMode = "system" | "light" | "dark" | "split";

export interface DualThemeFrameProps {
  mode: ThemePreviewMode;
  children: ReactNode;
}

/**
 * Renders specimens normally in single-theme modes, or side-by-side in Light (Archival Newsprint)
 * and Dark (Carbon E-Ink) scoped subtrees when Split L/D mode is active.
 */
export function DualThemeFrame({ mode, children }: DualThemeFrameProps) {
  if (mode !== "split") {
    return <>{children}</>;
  }

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className="ds-theme-light ds-paper-grain rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) p-5 sm:p-6">
        <div className="mb-4 pb-2.5 border-b border-(--ds-border-subtle) flex items-center justify-between">
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-ink-muted)">
            Light // Archival Newsprint
          </span>
          <span className="ds-font-mono text-[11px] text-(--ds-accent-text)">
            #F3EFE6
          </span>
        </div>
        {children}
      </div>

      <div className="ds-theme-dark ds-paper-grain rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) p-5 sm:p-6">
        <div className="mb-4 pb-2.5 border-b border-(--ds-border-subtle) flex items-center justify-between">
          <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-ink-muted)">
            Dark // Carbon E-Ink
          </span>
          <span className="ds-font-mono text-[11px] text-(--ds-accent-text)">
            #1C1B19
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
