import { useEffect, useState } from "react";
import { Layers, Monitor, Moon, Sun } from "lucide-react";
import { GrainPresetId } from "../tokens/metadata";
import { Badge } from "../components/atoms/Badge";
import { CustomCursor } from "../components/atoms/CustomCursor";
import { DualThemeFrame, ThemePreviewMode } from "./components/DualThemeFrame";
import { SpecimenSection } from "./components/SpecimenSection";
import { SwatchGrid } from "./components/SwatchGrid";
import { SurfaceGrainSpecimen } from "./components/SurfaceGrainSpecimen";
import { TypographySpecimen } from "./components/TypographySpecimen";
import { ComponentGallery } from "./components/ComponentGallery";
import { ArticleSheetSpecimen } from "./components/ArticleSheetSpecimen";
import { ExperienceSpecimen } from "./components/ExperienceSpecimen";
import { ContactSpecimen } from "./components/ContactSpecimen";

const NAV_ANCHORS = [
  { id: "colors", label: "01 Color" },
  { id: "surfaces", label: "02 Surfaces" },
  { id: "typography", label: "03 Type" },
  { id: "atoms", label: "04 Atoms" },
  { id: "molecules", label: "05 Molecules" },
  { id: "specimens", label: "06 Specimens" },
  { id: "article-sheet", label: "07 Article Sheet" },
  { id: "experience", label: "08 Experience" },
  { id: "contact", label: "09 Contact" },
];

const GRAIN_OPTIONS: { id: GrainPresetId; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

function getInitialThemeMode(): ThemePreviewMode {
  try {
    const saved = localStorage.getItem("ds-color-scheme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage access errors
  }
  return "system";
}

function getInitialGrain(): GrainPresetId {
  try {
    const saved = localStorage.getItem("ds-grain-preset");
    if (
      saved === "off" ||
      saved === "low" ||
      saved === "medium" ||
      saved === "high"
    ) {
      return saved;
    }
    if (saved === "subtle") return "medium";
    if (saved === "rich") return "high";
  } catch {
    // Ignore storage access errors
  }
  return "medium";
}

/**
 * Local-only interactive Storybook workbench for designing and inspecting the v10 design system.
 */
export function StorybookApp() {
  const [themeMode, setThemeMode] = useState<ThemePreviewMode>(getInitialThemeMode);
  const [grain, setGrain] = useState<GrainPresetId>(getInitialGrain);

  // Sync root <meta name="color-scheme"> and storage when theme mode changes
  useEffect(() => {
    const meta = document.querySelector('meta[name="color-scheme"]');
    const resolvedMeta =
      themeMode === "light" || themeMode === "dark" ? themeMode : "light dark";
    if (meta) {
      meta.setAttribute("content", resolvedMeta);
    }

    try {
      if (themeMode === "light" || themeMode === "dark") {
        localStorage.setItem("ds-color-scheme", themeMode);
      } else {
        localStorage.removeItem("ds-color-scheme");
      }
    } catch {
      // Ignore storage access errors
    }
  }, [themeMode]);

  // Sync paper grain preset on <html>
  useEffect(() => {
    document.documentElement.dataset.grain = grain;
    try {
      localStorage.setItem("ds-grain-preset", grain);
    } catch {
      // Ignore storage access errors
    }
  }, [grain]);

  // Cross-tab color-scheme sync
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === "ds-color-scheme") {
        if (e.newValue === "light" || e.newValue === "dark") {
          setThemeMode(e.newValue);
        } else {
          setThemeMode("system");
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const themeOptions: {
    id: ThemePreviewMode;
    label: string;
    Icon: typeof Sun;
  }[] = [
    { id: "system", label: "System", Icon: Monitor },
    { id: "light", label: "Light", Icon: Sun },
    { id: "dark", label: "Dark", Icon: Moon },
    { id: "split", label: "Split L/D", Icon: Layers },
  ];

  return (
    <div className="relative isolate min-h-dvh bg-(--ds-bg-canvas) text-(--ds-ink-primary)">
      <CustomCursor />
      {/* Subtle viewport-wide archival paper grain overlay behind content */}
      <div aria-hidden="true" className="ds-page-grain" />

      <a
        href="#storybook-content"
        className="visually-hidden focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-3 focus:py-2 focus:rounded-[var(--ds-radius-sm)] focus:bg-(--ds-accent-solid) focus:text-(--ds-on-accent) text-sm font-medium"
      >
        Skip to content
      </a>

      {/* Sticky Workbench Control Bar */}
      <header className="sticky top-0 z-40 border-b border-(--ds-border-subtle) bg-(--ds-bg-canvas)/90 backdrop-blur-md">
        <div className="mx-auto max-w-(--ds-max-width) px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-(--ds-accent-solid)" aria-hidden="true" />
            <span className="ds-font-mono text-xs font-semibold uppercase tracking-[0.14em] text-(--ds-ink-primary)">
              v10 // Storybook
            </span>
            <Badge variant="neutral" size="sm">
              Local Only
            </Badge>
          </div>

          <nav
            aria-label="Storybook sections"
            className="hidden lg:flex items-center gap-4"
          >
            {NAV_ANCHORS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                className="ds-font-mono text-xs text-(--ds-ink-muted) hover:text-(--ds-accent-text) no-underline transition-colors"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Theme Switcher */}
            <div
              role="group"
              aria-label="Theme preview mode"
              className="inline-flex items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-0.5"
            >
              {themeOptions.map(({ id, label, Icon }) => {
                const active = themeMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setThemeMode(id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--ds-radius-xs)] text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-(--ds-accent-solid) text-(--ds-on-accent)"
                        : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary)"
                    }`}
                  >
                    <Icon size={13} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Grain Switcher */}
            <div
              role="group"
              aria-label="Paper grain intensity"
              className="inline-flex items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-0.5"
            >
              <span className="ds-font-mono text-[10px] uppercase tracking-wider text-(--ds-ink-muted) px-2">
                Grain
              </span>
              {GRAIN_OPTIONS.map((opt) => {
                const active = grain === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setGrain(opt.id)}
                    className={`px-2 py-1 rounded-[var(--ds-radius-xs)] text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-(--ds-ink-primary) text-(--ds-bg-canvas)"
                        : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary)"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      <main
        id="storybook-content"
        tabIndex={-1}
        className="relative z-10 mx-auto max-w-(--ds-max-width) px-4 sm:px-8 py-10 sm:py-14 flex flex-col gap-16"
      >
        {/* Editorial Newspaper Masthead */}
        <section aria-labelledby="masthead-title" className="flex flex-col gap-5">
          <div className="py-2 border-t-2 border-b border-(--ds-border-ink) flex flex-wrap items-center justify-between gap-2 ds-font-mono text-xs text-(--ds-ink-muted)">
            <span>EDITION V10.0 // ARCHIVAL NEWSPRINT &amp; CARBON E-INK</span>
            <span className="text-(--ds-accent-text)">
              RED &amp; E-INK SPECIFICATION
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 flex flex-col gap-3">
              <h1
                id="masthead-title"
                className="ds-font-serif text-[length:var(--ds-text-display)] font-semibold text-(--ds-ink-primary) m-0 leading-[1.04] tracking-tight"
              >
                Editorial precision, warm paper, and restrained crimson.
              </h1>
              <p className="ds-font-serif text-[length:var(--ds-text-lead)] text-(--ds-ink-secondary) m-0 max-w-2xl leading-relaxed">
                This local workbench defines the v10 visual language, light &amp; dark
                color tokens, paper grain finish, and reusable Atomic components before
                refactoring production pages.
              </p>
            </div>

            <div className="lg:col-span-4 rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-4 flex flex-col gap-2">
              <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-accent-text)">
                Workspace Boundary
              </span>
              <p className="text-xs text-(--ds-ink-secondary) m-0 leading-relaxed">
                Workbenches live inside <code className="ds-font-mono">src/design/storybook/</code>{" "}
                and <code className="ds-font-mono">storybook.html</code>; shared tokens and
                primitives in <code className="ds-font-mono">src/design/components/</code> and{" "}
                <code className="ds-font-mono">src/design/styles/</code> power production builds.
              </p>
            </div>
          </div>
        </section>

        <SpecimenSection
          id="colors"
          index="01"
          title="Color System & Swatches"
          subtitle="Click any CSS variable pill to copy the token. Switch to Split L/D in the top bar to compare Archival Newsprint against Carbon E-Ink simultaneously."
          agentNote="Use semantic --ds-* tokens only; never hardcode hex colors inside components."
        >
          <DualThemeFrame mode={themeMode}>
            <SwatchGrid />
          </DualThemeFrame>
        </SpecimenSection>

        <SpecimenSection
          id="surfaces"
          index="02"
          title="Surfaces & Paper Texture"
          subtitle="Layered elevation tones paired with an inline SVG fractal noise overlay that swaps grain ink polarity between light paper and dark e-ink."
          agentNote="Canvas (#F3EFE6 / #1C1B19) -> Surface (#FAF7F0 / #242320) -> Subtle (#E9E3D7 / #2D2B27)."
        >
          <DualThemeFrame mode={themeMode}>
            <SurfaceGrainSpecimen grain={grain} onChangeGrain={setGrain} />
          </DualThemeFrame>
        </SpecimenSection>

        <SpecimenSection
          id="typography"
          index="03"
          title="Typography & Scale"
          subtitle="Newsreader for editorial voice, Instrument Sans for UI clarity, and IBM Plex Mono for indices, dates, and code."
          agentNote="Keep long-form reading measure <= 65ch and use clamp() rem scales."
        >
          <DualThemeFrame mode={themeMode}>
            <TypographySpecimen />
          </DualThemeFrame>
        </SpecimenSection>

        <ComponentGallery themeMode={themeMode} />

        <SpecimenSection
          id="article-sheet"
          index="07"
          title="Editorial Project Article Sheet"
          subtitle="Live production ProjectArticleSheet organism using Storybook's newspaper edition bar, Newsreader typography, double ink rules, and archival paper texture."
          agentNote="Respects Light, Dark, Split L/D, and Grain controls above. Mirrors /projects/:projectId 1-to-1."
        >
          <DualThemeFrame mode={themeMode}>
            <ArticleSheetSpecimen />
          </DualThemeFrame>
        </SpecimenSection>

        <SpecimenSection
          id="experience"
          index="08"
          title="Experience & Credentials Visualization"
          subtitle="Unified ExperienceDossier organism combining Work Timeline, Patent IP Ledger, and Education Credentials inside a bottom-flush PaperSheet."
          agentNote="Inspect Paper Sheet layout, role details toggle, track tabs, and geometric skeletons."
        >
          <ExperienceSpecimen themeMode={themeMode} />
        </SpecimenSection>

        <SpecimenSection
          id="contact"
          index="09"
          title="Contact Form Prototype"
          subtitle="Private triage contact form with inline post-interaction validation, hidden honeypot and mount timing fields, Cloudflare Turnstile widget, and accessible success/error states."
          agentNote="Prototype only — not yet integrated into site routes. Zero email addresses or mailto: links."
        >
          <ContactSpecimen themeMode={themeMode} />
        </SpecimenSection>

        <footer className="pt-6 pb-10 border-t border-(--ds-border-subtle) flex flex-wrap items-center justify-between gap-3 ds-font-mono text-xs text-(--ds-ink-muted)">
          <span>PORTFOLIO V10 DESIGN SYSTEM // WORKBENCH</span>
          <span>LIGHT #F3EFE6 · DARK #1C1B19 · RED #C7382E</span>
        </footer>
      </main>
    </div>
  );
}
