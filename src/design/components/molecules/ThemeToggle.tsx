import { Monitor, Moon, Sun } from "lucide-react";

export type ThemeMode = "light" | "dark" | "system";
export type ThemeToggleSurface = "paper" | "accent";

export interface ThemeToggleProps {
  /** Currently active color-scheme preference. */
  value: ThemeMode;
  /** Callback fired when the user chooses a different mode. */
  onChange: (mode: ThemeMode) => void;
  /** Surface polarity for contrast calibration. Defaults to `"paper"`. */
  surface?: ThemeToggleSurface;
  /** Renders text labels alongside icons (recommended for mobile menus). Defaults to `false`. */
  showLabels?: boolean;
  /** Softens resting opacity for unobtrusive corner placement. Defaults to `false`. */
  subtle?: boolean;
  /** Accessible label for the control group. Defaults to `"Color theme"`. */
  ariaLabel?: string;
  className?: string;
}

const THEME_OPTIONS: ReadonlyArray<{
  id: ThemeMode;
  label: string;
  ariaLabel: string;
  Icon: typeof Sun;
}> = [
  { id: "light", label: "Light", ariaLabel: "Light theme", Icon: Sun },
  { id: "dark", label: "Dark", ariaLabel: "Dark theme", Icon: Moon },
  { id: "system", label: "System", ariaLabel: "System theme", Icon: Monitor },
];

/**
 * Segmented Light / Dark / System theme toggle molecule supporting both compact
 * icon-only corner placement (`subtle`) and labeled mobile menu rows (`showLabels`).
 */
export function ThemeToggle({
  value,
  onChange,
  surface = "paper",
  showLabels = false,
  subtle = false,
  ariaLabel = "Color theme",
  className = "",
}: ThemeToggleProps) {
  const isAccent = surface === "accent";

  const containerClasses = isAccent
    ? "border-(--ds-on-accent-rule) bg-(--ds-home-canvas-bg)/60 backdrop-blur-sm"
    : "border-(--ds-border-subtle) bg-(--ds-bg-subtle)/70";

  const activeClasses = isAccent
    ? "bg-(--ds-on-accent-ink)/20 text-(--ds-on-accent-ink)"
    : "bg-(--ds-bg-surface) text-(--ds-ink-primary) shadow-xs";

  const inactiveClasses = isAccent
    ? "text-(--ds-on-accent-muted)/80 hover:text-(--ds-on-accent-ink) hover:bg-(--ds-on-accent-ink)/10"
    : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary) hover:bg-(--ds-bg-surface)/60";

  const focusClasses = isAccent
    ? "focus-visible:outline-(--ds-on-accent-ink)"
    : "focus-visible:outline-(--ds-accent-solid)";

  const subtleClasses = subtle
    ? "opacity-60 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 motion-reduce:transition-none"
    : "";

  const buttonLayoutClasses = showLabels
    ? "flex-1 min-h-10 [@media(pointer:coarse)]:min-h-11 px-3 py-1.5 gap-1.5 ds-font-mono text-[11px] uppercase tracking-[0.08em]"
    : "h-7 w-7 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 p-0";

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-[var(--ds-radius-sm)] border ${containerClasses} ${subtleClasses} ${showLabels ? "w-full" : ""} ${className}`}
    >
      {THEME_OPTIONS.map(({ id, label, ariaLabel: optionLabel, Icon }) => {
        const isActive = value === id;
        return (
          <button
            key={id}
            type="button"
            aria-label={showLabels ? undefined : optionLabel}
            title={showLabels ? undefined : optionLabel}
            aria-pressed={isActive}
            onClick={() => onChange(id)}
            className={`inline-flex items-center justify-center rounded-[calc(var(--ds-radius-sm)-2px)] border-0 font-medium cursor-pointer transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-1 ${focusClasses} ${buttonLayoutClasses} ${
              isActive ? activeClasses : inactiveClasses
            }`}
          >
            <Icon
              size={showLabels ? 14 : 13}
              aria-hidden="true"
              className={`shrink-0 ${
                showLabels ? "" : "[@media(pointer:coarse)]:h-4 [@media(pointer:coarse)]:w-4"
              }`}
            />
            {showLabels && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
