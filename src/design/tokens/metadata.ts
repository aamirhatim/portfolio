export interface ColorTokenSpec {
  name: string;
  cssVar: string;
  lightHex: string;
  darkHex: string;
  contrastNote: string;
  usage: string;
}

export interface ColorTokenGroup {
  id: string;
  title: string;
  description: string;
  tokens: ColorTokenSpec[];
}

export const COLOR_TOKEN_GROUPS: ColorTokenGroup[] = [
  {
    id: "surfaces",
    title: "Paper & E-Ink Surfaces",
    description:
      "Warm archival newsprint in light mode paired with matte carbon e-ink tones (never harsh #000000) in dark mode.",
    tokens: [
      {
        name: "Canvas",
        cssVar: "--ds-bg-canvas",
        lightHex: "#F3EFE6",
        darkHex: "#1C1B19",
        contrastNote: "Base layer",
        usage: "Primary viewport background with subtle paper grain.",
      },
      {
        name: "Surface",
        cssVar: "--ds-bg-surface",
        lightHex: "#FAF7F0",
        darkHex: "#242320",
        contrastNote: "Elevated stock",
        usage: "Cards, form inputs, modals, and raised panels.",
      },
      {
        name: "Subtle",
        cssVar: "--ds-bg-subtle",
        lightHex: "#E9E3D7",
        darkHex: "#2D2B27",
        contrastNote: "Recessed well",
        usage: "Inset containers, table headers, neutral badges, skeletons.",
      },
      {
        name: "Hover",
        cssVar: "--ds-bg-hover",
        lightHex: "#E1D9C9",
        darkHex: "#36332E",
        contrastNote: "Interactive state",
        usage: "Hover fill for ghost buttons, table rows, and list items.",
      },
    ],
  },
  {
    id: "typography",
    title: "E-Ink Typography",
    description:
      "Charcoal and warm bone ink registers calibrated for comfortable long-form reading and high legibility.",
    tokens: [
      {
        name: "Ink Primary",
        cssVar: "--ds-ink-primary",
        lightHex: "#23211E",
        darkHex: "#ECE7DD",
        contrastNote: "13.99:1 L / 13.97:1 D",
        usage: "Headlines, mastheads, primary labels, active controls.",
      },
      {
        name: "Ink Secondary",
        cssVar: "--ds-ink-secondary",
        lightHex: "#3E3A35",
        darkHex: "#CFC8BC",
        contrastNote: "9.83:1 L / 10.36:1 D",
        usage: "Long-form editorial body copy and card descriptions.",
      },
      {
        name: "Ink Muted",
        cssVar: "--ds-ink-muted",
        lightHex: "#5C564E",
        darkHex: "#A89F92",
        contrastNote: "6.42:1 L / 4.81:1 D",
        usage: "Dates, captions, field hints, index numbers, secondary nav.",
      },
    ],
  },
  {
    id: "borders",
    title: "Editorial Rules & Borders",
    description:
      "Three-tier rule weights inspired by classic print grids: hairline dividers, accessible control borders, and heavy masthead rules.",
    tokens: [
      {
        name: "Border Subtle",
        cssVar: "--ds-border-subtle",
        lightHex: "#CBC3B4",
        darkHex: "#3A3732",
        contrastNote: "Hairline rule",
        usage: "Card outlines, table row separators, section hairlines.",
      },
      {
        name: "Border Strong",
        cssVar: "--ds-border-strong",
        lightHex: "#736B5E",
        darkHex: "#888074",
        contrastNote: "3.75:1 L / 3.23:1 D",
        usage: "Input borders, secondary buttons, dialog frames (WCAG 1.4.11).",
      },
      {
        name: "Border Ink",
        cssVar: "--ds-border-ink",
        lightHex: "#23211E",
        darkHex: "#ECE7DD",
        contrastNote: "13.99:1 L / 13.97:1 D",
        usage: "Newspaper masthead rules, double dividers, primary section caps.",
      },
    ],
  },
  {
    id: "accent",
    title: "Editorial Vermilion Red (#C7382E)",
    description:
      "AA-calibrated vermilion-crimson ramp delivering >= 4.8:1 paper/white contrast on solid fills and >= 4.5:1 text links.",
    tokens: [
      {
        name: "Accent Solid",
        cssVar: "--ds-accent-solid",
        lightHex: "#C7382E",
        darkHex: "#C93A30",
        contrastNote: "5.21:1 L / 5.08:1 D",
        usage: "Primary CTA buttons, checked switches, active stamps, light home canvas.",
      },
      {
        name: "Accent Solid Hover",
        cssVar: "--ds-accent-solid-hover",
        lightHex: "#B12B22",
        darkHex: "#B52F26",
        contrastNote: "6.49:1 L / 6.18:1 D",
        usage: "Hovered/pressed primary CTA background.",
      },
      {
        name: "Accent Text",
        cssVar: "--ds-accent-text",
        lightHex: "#AE271E",
        darkHex: "#F77E74",
        contrastNote: "5.73:1+ L / 4.91:1+ D",
        usage: "Inline links, focus rings, index numbers, red labels.",
      },
      {
        name: "Accent Soft",
        cssVar: "--ds-accent-soft",
        lightHex: "#FDE7E5",
        darkHex: "#3D201E",
        contrastNote: "5.18:1+ L / 5.75:1 D",
        usage: "Accent badge fills, text selection highlight, soft washes.",
      },
    ],
  },
  {
    id: "status",
    title: "Semantic Status (Vibrant & Playful)",
    description:
      "Brighter, lighter, playful status tones paired with crisp legible text tokens and icons.",
    tokens: [
      {
        name: "Success",
        cssVar: "--ds-status-success",
        lightHex: "#22C55E",
        darkHex: "#4ADE80",
        contrastNote: "Mint / Emerald",
        usage: "Published states, verified builds, positive confirmations.",
      },
      {
        name: "Warning",
        cssVar: "--ds-status-warning",
        lightHex: "#F59E0B",
        darkHex: "#FBBF24",
        contrastNote: "Amber / Marigold",
        usage: "Draft/staged notices and non-blocking cautions.",
      },
      {
        name: "Error",
        cssVar: "--ds-status-error",
        lightHex: "#C7382E",
        darkHex: "#FF7B72",
        contrastNote: "Vermilion / Coral",
        usage: "Validation borders, destructive actions, alert banners (text uses --ds-status-error-text).",
      },
      {
        name: "Info",
        cssVar: "--ds-status-info",
        lightHex: "#0EA5E9",
        darkHex: "#38BDF8",
        contrastNote: "Sky / Cerulean",
        usage: "Technical notes, metadata callouts, agent guidance.",
      },
    ],
  },
];

export interface TypeScaleSpec {
  role: string;
  fontVar: string;
  fontName: string;
  sizeVar: string;
  spec: string;
  sample: string;
}

export const TYPE_SCALE_SPECS: TypeScaleSpec[] = [
  {
    role: "Display Masthead",
    fontVar: "--ds-font-serif",
    fontName: "Newsreader",
    sizeVar: "--ds-text-display",
    spec: "clamp(2.25rem, 1.75rem + 2.4vw, 4.25rem) / 1.04",
    sample: "Archival E-Ink & Crimson",
  },
  {
    role: "Heading 1",
    fontVar: "--ds-font-serif",
    fontName: "Newsreader",
    sizeVar: "--ds-text-h1",
    spec: "clamp(1.85rem, 1.5rem + 1.5vw, 3rem) / 1.1",
    sample: "Selected Engineering Work",
  },
  {
    role: "Heading 2",
    fontVar: "--ds-font-serif",
    fontName: "Newsreader",
    sizeVar: "--ds-text-h2",
    spec: "clamp(1.45rem, 1.25rem + 0.9vw, 2.15rem) / 1.18",
    sample: "Design Tokens & Contrast Spec",
  },
  {
    role: "Heading 3",
    fontVar: "--ds-font-display",
    fontName: "Bebas Neue",
    sizeVar: "--ds-text-h3",
    spec: "clamp(1.2rem, 1.1rem + 0.45vw, 1.5rem) / 1.25",
    sample: "Interactive Component Primitives",
  },
  {
    role: "Lead Serif",
    fontVar: "--ds-font-serif",
    fontName: "Newsreader",
    sizeVar: "--ds-text-lead",
    spec: "clamp(1.0625rem, 1rem + 0.35vw, 1.3125rem) / 1.55",
    sample: "Tactile print hierarchy built for screens, reading comfort, and zero clutter.",
  },
  {
    role: "UI Body Sans",
    fontVar: "--ds-font-sans",
    fontName: "Instrument Sans",
    sizeVar: "--ds-text-body",
    spec: "1rem / 1.6",
    sample: "Clean geometric UI controls, cards, navigation, and structured forms.",
  },
  {
    role: "Meta Monospace",
    fontVar: "--ds-font-mono",
    fontName: "IBM Plex Mono",
    sizeVar: "--ds-text-xs",
    spec: "0.75rem / 1.5 (tabular-nums)",
    sample: "EDITION 10.0 // 2026-12-07 // WCAG AA",
  },
];

export type GrainPresetId = "off" | "low" | "medium" | "high";

export interface GrainPreset {
  id: GrainPresetId;
  label: string;
  opacity: string;
  note: string;
}

export const GRAIN_PRESETS: GrainPreset[] = [
  {
    id: "off",
    label: "Off",
    opacity: "0",
    note: "Pure flat e-ink / paper fill without distressed flecks.",
  },
  {
    id: "low",
    label: "Low",
    opacity: "0.09",
    note: "Whisper-light distressed flecks for ultra-minimal surfaces.",
  },
  {
    id: "medium",
    label: "Medium",
    opacity: "0.18",
    note: "Balanced distressed paper flecks — ink on light, warm paper on dark/red.",
  },
  {
    id: "high",
    label: "High",
    opacity: "0.36",
    note: "Bolder letterpress distressed specks across open paper and red fills.",
  },
];

export interface SurfaceElevationSpec {
  name: string;
  cssVar: string;
  role: string;
}

export const SURFACE_SPECS: SurfaceElevationSpec[] = [
  {
    name: "01 // Canvas",
    cssVar: "--ds-bg-canvas",
    role: "Root newsprint / carbon e-ink background",
  },
  {
    name: "02 // Surface",
    cssVar: "--ds-bg-surface",
    role: "Lifted paper stock for cards, inputs, dialogs",
  },
  {
    name: "03 // Subtle",
    cssVar: "--ds-bg-subtle",
    role: "Recessed wells, table headers, neutral chips",
  },
  {
    name: "04 // Hover",
    cssVar: "--ds-bg-hover",
    role: "Interactive surface wash on hover",
  },
];
