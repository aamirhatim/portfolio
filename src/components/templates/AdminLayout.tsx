import { ReactNode } from "react";
import { Link } from "react-router";
import { LogOut } from "lucide-react";
import { LogoCircleMark } from "../atoms/LogoCircleMark";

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
    <div className="flex-1 flex flex-col w-full">
      <header className="py-5 sm:py-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <Link
            to="/"
            aria-label="Aamir Husain — Return to portfolio"
            className="group/navlogo inline-flex items-center gap-3 no-underline rounded-[var(--ds-radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light)"
          >
            <LogoCircleMark
              sizeClassName="h-10 w-10"
              groupHoverClassName="group-hover/navlogo:rotate-0"
            />
            <span className="ds-font-serif text-2xl sm:text-[2rem] font-semibold leading-none tracking-tight text-(--ds-raw-bg-surface-light) translate-y-[0.06em]">
              Aamir Husain
            </span>
          </Link>

          <span
            aria-hidden="true"
            className="h-5 w-px bg-(--ds-raw-bg-surface-light)/35 hidden sm:inline-block"
          />

          <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-raw-bg-surface-light)/90 hidden sm:inline">
            Admin
          </span>
        </div>

        {onSignOut && (
          <div className="flex items-center gap-3 sm:gap-4">
            {userEmail && (
              <span className="ds-font-mono text-xs text-(--ds-raw-bg-surface-light)/85 hidden sm:inline truncate max-w-[16rem]">
                {userEmail}
              </span>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 min-h-9 px-3.5 py-1.5 rounded-[var(--ds-radius-sm)] border border-(--ds-raw-bg-surface-light)/45 bg-(--ds-raw-bg-surface-light)/10 text-(--ds-raw-bg-surface-light) hover:bg-(--ds-raw-bg-surface-light) hover:text-(--ds-raw-bg-canvas-dark) text-xs font-medium ds-font-mono uppercase tracking-[0.08em] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-raw-bg-surface-light)"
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
