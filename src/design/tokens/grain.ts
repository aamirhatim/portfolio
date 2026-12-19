import type { GrainPresetId } from "./metadata";

export type GrainLevel = GrainPresetId;

export interface SurfaceGrainProps {
  className: string;
  "data-grain"?: GrainLevel;
}

/**
 * Returns surface grain class and data-grain attribute for opt-in paper texture.
 * Defaults to `"off"` so components remain flat unless grain is explicitly requested
 * (note: `PaperSheet` and `ExperienceDossier` explicitly default their prop to `"low"`).
 */
export function getSurfaceGrainProps(
  grain: GrainLevel = "off",
  tone: "surface" | "accent" | "red" = "surface",
  clipOverflow = true
): SurfaceGrainProps {
  if (grain === "off") {
    return { className: "" };
  }

  const baseClass =
    tone === "accent"
      ? "ds-paper-grain-accent"
      : tone === "red"
        ? "ds-paper-grain-red"
        : "ds-paper-grain";

  return {
    className: clipOverflow ? `${baseClass} overflow-clip` : baseClass,
    "data-grain": grain,
  };
}
