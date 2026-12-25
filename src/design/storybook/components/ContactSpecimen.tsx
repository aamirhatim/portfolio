import { useState } from "react";
import { ActionLink } from "../../components/atoms/ActionLink";
import { Badge } from "../../components/atoms/Badge";
import { InlineCode } from "../../components/atoms/InlineCode";
import {
  ContactForm,
  ContactSubmissionPayload,
  ContactSubmitResult,
} from "../../components/organisms";
import { ThemePreviewMode } from "./DualThemeFrame";

type PreviewMode = "simulate-success" | "simulate-error" | "live";

// Cloudflare's official always-pass Turnstile site key for local development/testing.
const TURNSTILE_TEST_SITE_KEY = "1x00000000000000000000AA";

interface ContactSpecimenProps {
  themeMode: ThemePreviewMode;
}

const MODE_OPTIONS: { id: PreviewMode; label: string }[] = [
  { id: "simulate-success", label: "Simulate Success" },
  { id: "simulate-error", label: "Simulate Error" },
  { id: "live", label: "Live /api/contact" },
];

/**
 * Interactive Storybook prototype for the ContactForm organism inside the site's split-screen
 * PaperSheet shell before integrating it into production routes.
 */
export function ContactSpecimen({ themeMode }: ContactSpecimenProps) {
  const [mode, setMode] = useState<PreviewMode>("simulate-success");
  const [resetCounter, setResetCounter] = useState(0);

  const canvasThemeClass =
    themeMode === "dark"
      ? "ds-theme-dark"
      : themeMode === "light"
        ? "ds-theme-light"
        : "";

  const hasEnvSiteKey = Boolean(import.meta.env.VITE_TURNSTILE_SITE_KEY);
  const activeSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || TURNSTILE_TEST_SITE_KEY;

  const handleSimulatedSubmit = async (
    payload: ContactSubmissionPayload
  ): Promise<ContactSubmitResult> => {
    await new Promise((resolve) => setTimeout(resolve, 750));

    // Mirror server-side honeypot / timing silently in simulation mode.
    if (payload.company_website.trim().length > 0) {
      return { ok: true };
    }

    if (mode === "simulate-error") {
      return {
        ok: false,
        error: "Unable to send your message right now. Please try again later.",
      };
    }

    return { ok: true };
  };

  const renderFormInstance = (keyPrefix: string) => (
    <ContactForm
      key={`${keyPrefix}-${mode}-${resetCounter}`}
      turnstileSiteKey={activeSiteKey}
      skipTurnstile={mode !== "live"}
      onSubmitHandler={mode === "live" ? undefined : handleSimulatedSubmit}
      endpoint="/api/contact"
      grain="low"
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-accent-text)">
              Prototype // ContactForm
            </span>
            <Badge variant="outline" size="sm">
              {mode === "live"
                ? hasEnvSiteKey
                  ? "Turnstile Live Key"
                  : "Turnstile Test Key"
                : "Simulated Network"}
            </Badge>
          </div>
          <p className="ds-font-sans text-xs sm:text-sm text-(--ds-ink-secondary) m-0">
            Test inline validation, <InlineCode>44px</InlineCode> touch targets, keyboard flow,
            honeypot/timing fields, and confirmation/retry states before adding a site route.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Contact prototype submission mode"
            className="inline-flex flex-wrap items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle) p-0.5"
          >
            {MODE_OPTIONS.map((option) => {
              const active = mode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setMode(option.id);
                    setResetCounter((c) => c + 1);
                  }}
                  className={`min-h-11 sm:min-h-8 px-3 py-1.5 rounded-[var(--ds-radius-xs)] ds-font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer transition-colors ${
                    active
                      ? "bg-(--ds-accent-solid) text-(--ds-on-accent)"
                      : "text-(--ds-ink-secondary) hover:text-(--ds-ink-primary)"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setResetCounter((c) => c + 1)}
            className="min-h-11 sm:min-h-8 px-3 py-1.5 rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) text-(--ds-ink-primary) hover:border-(--ds-border-strong) ds-font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer transition-colors"
          >
            Reset Form
          </button>
        </div>
      </div>

      {themeMode === "split" ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="ds-theme-light ds-home-canvas relative rounded-[var(--ds-radius-md)] border border-(--ds-border-strong) overflow-hidden p-5 sm:p-6 pb-0 flex flex-col">
            <div aria-hidden="true" className="ds-home-grain absolute!" />
            <div className="relative z-10 mb-3 flex items-center justify-between ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-on-accent-muted)">
              <span>Light // Split Preview</span>
              <span>Vermilion Canvas</span>
            </div>
            <div className="relative z-10 flex-1 flex flex-col">{renderFormInstance("light")}</div>
          </div>

          <div className="ds-theme-dark ds-home-canvas relative rounded-[var(--ds-radius-md)] border border-(--ds-border-strong) overflow-hidden p-5 sm:p-6 pb-0 flex flex-col">
            <div aria-hidden="true" className="ds-home-grain absolute!" />
            <div className="relative z-10 mb-3 flex items-center justify-between ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-on-accent-muted)">
              <span>Dark // Split Preview</span>
              <span>Carbon E-Ink Canvas</span>
            </div>
            <div className="relative z-10 flex-1 flex flex-col">{renderFormInstance("dark")}</div>
          </div>
        </div>
      ) : (
        <div
          className={`relative rounded-[var(--ds-radius-md)] border border-(--ds-border-strong) overflow-hidden ${canvasThemeClass} ds-home-canvas text-(--ds-on-accent-ink)`}
        >
          <div aria-hidden="true" className="ds-home-grain absolute!" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] lg:h-[720px]">
            <aside className="px-6 py-8 sm:px-8 lg:py-12 border-b lg:border-b-0 lg:border-r border-(--ds-on-accent-rule) flex flex-col justify-between gap-6">
              <div>
                <div className="ds-font-serif text-[2.75rem] font-semibold leading-[0.82] tracking-tight text-(--ds-on-accent-ink)">
                  <div>Aamir</div>
                  <div>Husain</div>
                </div>
                <p className="mt-3 ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-on-accent-muted)">
                  Robotics · 5G · Full-Stack
                </p>

                <nav
                  aria-label="Simulated site navigation"
                  className="mt-7 flex lg:flex-col flex-wrap items-start gap-3"
                >
                  <ActionLink href="#contact" variant="nav" surface="accent" onClick={(e) => e.preventDefault()}>
                    About
                  </ActionLink>
                  <ActionLink href="#contact" variant="nav" surface="accent" onClick={(e) => e.preventDefault()}>
                    Experience
                  </ActionLink>
                  <ActionLink href="#contact" variant="nav" surface="accent" onClick={(e) => e.preventDefault()}>
                    Projects
                  </ActionLink>
                  <ActionLink href="#contact" variant="nav" surface="accent" active onClick={(e) => e.preventDefault()}>
                    Contact
                  </ActionLink>
                </nav>
              </div>
            </aside>

            <div className="lg:h-full overflow-y-auto overscroll-contain ds-scroll-accent px-5 pt-7 pb-0 sm:px-8 lg:px-10 lg:pt-10 lg:pb-0">
              <div className="min-h-full flex flex-col">{renderFormInstance("single")}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
