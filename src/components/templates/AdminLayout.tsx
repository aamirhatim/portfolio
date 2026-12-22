import { ReactNode } from "react";
import { LogOut } from "lucide-react";
import { BrandWordmark } from "../atoms/BrandWordmark";

export interface AdminLayoutProps {
  userEmail?: string | null;
  onSignOut?: () => void;
  children: ReactNode;
}

/**
 * Full-width editorial shell for `/admin` mounted directly inside `RootLayout`.
 * Preserves the v10 vermilion / carbon e-ink canvas with a minimal return wordmark and sign-out bar.
 */
export function AdminLayout({ userEmail, onSignOut, children }: AdminLayoutProps) {
  return (
    <div className="flex-1 flex flex-col w-full ds-safe-x">
      <header className="ds-safe-top-admin pb-5 sm:pb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <BrandWordmark to="/" ariaLabel="Aamir Husain — Return to portfolio" />

          <span
            aria-hidden="true"
            className="h-5 w-px bg-(--ds-on-accent-rule) hidden sm:inline-block"
          />

          <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-on-accent-muted) hidden sm:inline">
            Admin
          </span>
        </div>

        {onSignOut && (
          <div className="flex items-center gap-3 sm:gap-4">
            {userEmail && (
              <span className="ds-font-mono text-xs text-(--ds-on-accent-muted) hidden sm:inline truncate max-w-[16rem]">
                {userEmail}
              </span>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 min-h-9 px-3.5 py-1.5 rounded-[var(--ds-radius-sm)] border border-(--ds-on-accent-border) bg-(--ds-on-accent-ink)/10 text-(--ds-on-accent-ink) hover:bg-(--ds-on-accent-ink) hover:text-(--ds-raw-bg-canvas-dark) text-xs font-medium ds-font-mono uppercase tracking-[0.08em] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-on-accent-ink)"
            >
              <LogOut size={14} aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 flex flex-col w-full">{children}</div>
    </div>
  );
}
