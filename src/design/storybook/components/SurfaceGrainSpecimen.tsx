import { GRAIN_PRESETS, GrainPresetId, SURFACE_SPECS } from "../../tokens/metadata";
import { Badge } from "../../components/atoms/Badge";

export interface SurfaceGrainSpecimenProps {
  grain: GrainPresetId;
  onChangeGrain: (next: GrainPresetId) => void;
}

/**
 * Visualizes layered newsprint/e-ink elevations and allows calibrating the paper grain texture live.
 */
export function SurfaceGrainSpecimen({
  grain,
  onChangeGrain,
}: SurfaceGrainSpecimenProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 flex flex-col gap-3">
        <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
          Surface Hierarchy
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {SURFACE_SPECS.map((surface) => (
            <div
              key={surface.cssVar}
              style={{ backgroundColor: `var(${surface.cssVar})` }}
              className="ds-paper-grain rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) p-4 flex flex-col justify-between min-h-28"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="ds-font-mono text-xs font-medium text-(--ds-ink-primary)">
                  {surface.name}
                </span>
                <code className="ds-font-mono text-[11px] text-(--ds-ink-muted)">
                  {surface.cssVar}
                </code>
              </div>
              <p className="text-xs text-(--ds-ink-secondary) m-0 mt-3">
                {surface.role}
              </p>
            </div>
          ))}

          {/* Red Accent Surface showing canvas/surface-tinted opposite grain */}
          <div
            style={{ backgroundColor: "var(--ds-accent-solid)" }}
            className="ds-paper-grain-accent sm:col-span-2 rounded-[var(--ds-radius-md)] border border-(--ds-accent-solid) p-4 flex flex-col justify-between min-h-24 text-(--ds-on-accent) overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ds-font-mono text-xs font-medium">
                05 // Red Accent (#DE473C)
              </span>
              <code className="ds-font-mono text-[11px] opacity-85">
                .ds-paper-grain-accent
              </code>
            </div>
            <p className="text-xs opacity-95 m-0 mt-2">
              Red surfaces use warm paper-tinted grain (#FAF7F0) for tactile contrast.
            </p>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="ds-font-serif text-lg font-semibold text-(--ds-ink-primary) m-0">
            Paper Grain Calibration
          </h3>
          <Badge variant="accent" size="sm">
            SVG feTurbulence
          </Badge>
        </div>

        <div className="ds-paper-grain rounded-[var(--ds-radius-md)] border border-(--ds-border-strong) bg-(--ds-bg-surface) p-5 flex flex-col justify-between gap-4 flex-1">
          <div className="flex flex-col gap-1.5">
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-accent-text)">
              Tactile Print Finish
            </span>
            <p className="ds-font-serif text-xl text-(--ds-ink-primary) m-0 leading-snug">
              Sparse distressed paper flecks &amp; micro-speckles over clean newsprint, carbon ink, and red.
            </p>
            <p className="text-xs text-(--ds-ink-muted) m-0">
              Automatically disables under Windows Forced Colors Mode and High Contrast preferences.
            </p>
          </div>

          <div
            role="group"
            aria-label="Paper grain intensity"
            className="grid grid-cols-2 sm:grid-cols-4 gap-2"
          >
            {GRAIN_PRESETS.map((preset) => {
              const active = preset.id === grain;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeGrain(preset.id)}
                  className={`px-3 py-2 rounded-[var(--ds-radius-sm)] border text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-(--ds-accent-solid) text-(--ds-on-accent) border-(--ds-accent-solid)"
                      : "bg-(--ds-bg-canvas) text-(--ds-ink-primary) border-(--ds-border-subtle) hover:border-(--ds-border-strong)"
                  }`}
                >
                  <div className="text-xs font-semibold">{preset.label}</div>
                  <div
                    className={`ds-font-mono text-[10px] ${
                      active ? "text-(--ds-on-accent)/85" : "text-(--ds-ink-muted)"
                    }`}
                  >
                    {preset.opacity}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
