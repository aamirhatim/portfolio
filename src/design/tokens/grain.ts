import type { GrainPresetId } from "./metadata";

export type GrainLevel = GrainPresetId;

export interface SurfaceGrainProps {
  className: string;
  "data-grain"?: GrainLevel;
}

/**
 * Returns surface grain class and data-grain attribute for opt-in paper texture.
 * Defaults to "off" so components remain flat unless grain is explicitly requested.
 */
export function getSurfaceGrainProps(
  grain: GrainLevel = "off",
  tone: "surface" | "accent" = "surface",
  clipOverflow = true
): SurfaceGrainProps {
  if (grain === "off") {
    return { className: "" };
  }

  const baseClass = tone === "accent" ? "ds-paper-grain-accent" : "ds-paper-grain";
  return {
    className: clipOverflow ? `${baseClass} overflow-hidden` : baseClass,
    "data-grain": grain,
  };
}
