import { useState } from "react";
import { Loader2 } from "lucide-react";
import { ActionLink } from "../../components/atoms/ActionLink";
import { Badge } from "../../components/atoms/Badge";
import {
  CareerTimelineItem,
  CareerTimelineItemSkeleton,
  EducationCredentialRow,
  EducationCredentialSkeleton,
  PatentRecordCard,
  PatentRecordCardSkeleton,
} from "../../components/molecules";
import { ExperienceDossier, ExperienceTabId } from "../../components/organisms";
import { DualThemeFrame, ThemePreviewMode } from "./DualThemeFrame";
import { MOCK_EDUCATION, MOCK_JOBS, MOCK_PATENTS } from "./experienceMockData";

interface ExperienceSpecimenProps {
  themeMode: ThemePreviewMode;
}

/**
 * Interactive Storybook showcase for the Experience data visualizations:
 * 1. Atomic/Molecular building blocks & geometric loading skeletons across Light/Dark themes
 * 2. Full `/experience` split-screen PaperSheet preview
 */
export function ExperienceSpecimen({ themeMode }: ExperienceSpecimenProps) {
  const [moleculeLoading, setMoleculeLoading] = useState(false);
  const [splitTab, setSplitTab] = useState<ExperienceTabId>("work");
  const [splitLoading, setSplitLoading] = useState(false);

  const canvasThemeClass =
    themeMode === "dark"
      ? "ds-theme-dark"
      : themeMode === "light"
        ? "ds-theme-light"
        : "";

  return (
    <div className="flex flex-col gap-10">
      {/* 1. Component Building Blocks & Skeletons */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="ds-font-serif text-xl font-semibold text-(--ds-ink-primary)">
              Experience Molecules & Skeletons
            </h3>
            <p className="ds-font-sans text-sm text-(--ds-ink-secondary)">
              Archival patterns for work history (`CareerTimelineItem`), intellectual property (`PatentRecordCard`), and degrees (`EducationCredentialRow`).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMoleculeLoading((prev) => !prev)}
            aria-pressed={moleculeLoading}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--ds-radius-xs)] border ds-font-mono text-xs uppercase tracking-[0.08em] cursor-pointer transition-colors ${
              moleculeLoading
                ? "bg-(--ds-accent-solid) text-(--ds-on-accent) border-(--ds-accent-solid)"
                : "bg-(--ds-bg-surface) text-(--ds-ink-primary) border-(--ds-border-subtle) hover:border-(--ds-border-strong)"
            }`}
          >
            <Loader2 size={13} aria-hidden="true" />
            <span>{moleculeLoading ? "Showing Skeletons" : "Preview Skeletons"}</span>
          </button>
        </div>

        <DualThemeFrame mode={themeMode}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-(--ds-border-subtle)">
                <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
                  CareerTimelineItem
                </span>
                <Badge variant="accent" size="sm">
                  Spine + Expandable Details
                </Badge>
              </div>

              {moleculeLoading ? (
                <div>
                  <CareerTimelineItemSkeleton />
                  <CareerTimelineItemSkeleton isLast />
                </div>
              ) : (
                <div>
                  <CareerTimelineItem job={MOCK_JOBS[0]} defaultExpanded />
                  <CareerTimelineItem job={MOCK_JOBS[2]} isLast />
                </div>
              )}
            </div>

            <div className="flex flex-col gap-6">
              <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-(--ds-border-subtle)">
                  <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
                    PatentRecordCard
                  </span>
                  <Badge variant="outline" size="sm">
                    Granted vs Submitted
                  </Badge>
                </div>

                {moleculeLoading ? (
                  <div className="flex flex-col gap-3">
                    <PatentRecordCardSkeleton />
                    <PatentRecordCardSkeleton />
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <PatentRecordCard patent={MOCK_PATENTS[0]} />
                    <PatentRecordCard patent={MOCK_PATENTS[2]} />
                  </div>
                )}
              </div>

              <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2 pb-3 mb-2 border-b border-(--ds-border-subtle)">
                  <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
                    EducationCredentialRow
                  </span>
                  <Badge variant="outline" size="sm">
                    Bebas Degree Stamp
                  </Badge>
                </div>

                {moleculeLoading ? (
                  <div>
                    <EducationCredentialSkeleton />
                    <EducationCredentialSkeleton />
                  </div>
                ) : (
                  <div>
                    <EducationCredentialRow education={MOCK_EDUCATION[0]} />
                    <EducationCredentialRow education={MOCK_EDUCATION[1]} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </DualThemeFrame>
      </div>

      {/* 2. Split-Screen Organism Paper Sheet Preview */}
      <div className="flex flex-col gap-4">
        <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <span className="ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-accent-text)">
              Split-Screen Organism // ExperienceDossier
            </span>
            <p className="ds-font-sans text-xs sm:text-sm text-(--ds-ink-secondary)">
              Live split-screen preview of ExperienceDossier inside its bottom-flush PaperSheet container.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSplitLoading((prev) => !prev)}
            aria-pressed={splitLoading}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[var(--ds-radius-xs)] border ds-font-mono text-[11px] uppercase tracking-[0.06em] cursor-pointer transition-colors ${
              splitLoading
                ? "bg-(--ds-accent-solid) text-(--ds-on-accent) border-(--ds-accent-solid)"
                : "bg-(--ds-bg-subtle) text-(--ds-ink-secondary) border-(--ds-border-subtle) hover:text-(--ds-ink-primary)"
            }`}
          >
            <Loader2 size={12} aria-hidden="true" />
            <span>{splitLoading ? "Skeletons On" : "Simulate Load"}</span>
          </button>
        </div>

        {/* Simulated Live Portfolio Split Viewport */}
        <div
          className={`relative rounded-[var(--ds-radius-md)] border border-(--ds-border-strong) overflow-hidden ${canvasThemeClass} ds-home-canvas text-(--ds-raw-bg-surface-light)`}
        >
          <div aria-hidden="true" className="ds-home-grain" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] lg:h-[720px]">
            <aside className="px-6 py-8 sm:px-8 lg:py-12 border-b lg:border-b-0 lg:border-r border-(--ds-raw-bg-surface-light)/15 flex flex-col justify-between gap-6">
              <div>
                <div className="ds-font-serif text-[2.75rem] font-semibold leading-[0.82] tracking-tight text-(--ds-raw-bg-surface-light)">
                  <div>Aamir</div>
                  <div>Husain</div>
                </div>
                <p className="mt-3 ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-raw-bg-surface-light)/70">
                  Robotics · 5G · Full-Stack
                </p>

                <nav
                  aria-label="Simulated site navigation"
                  className="mt-7 flex lg:flex-col flex-wrap items-start gap-3"
                >
                  <ActionLink href="#experience" variant="nav" surface="accent" onClick={(e) => e.preventDefault()}>
                    About
                  </ActionLink>
                  <ActionLink href="#experience" variant="nav" surface="accent" active onClick={(e) => e.preventDefault()}>
                    Experience
                  </ActionLink>
                  <ActionLink href="#experience" variant="nav" surface="accent" onClick={(e) => e.preventDefault()}>
                    Projects
                  </ActionLink>
                </nav>
              </div>
            </aside>

            <div className="h-[620px] lg:h-full overflow-y-auto overscroll-contain ds-scroll-accent px-5 pt-7 pb-0 sm:px-8 lg:px-10 lg:pt-10 lg:pb-0">
              <div className="min-h-full flex flex-col">
                <ExperienceDossier
                  jobs={splitLoading ? [] : MOCK_JOBS}
                  patents={splitLoading ? [] : MOCK_PATENTS}
                  education={splitLoading ? [] : MOCK_EDUCATION}
                  isLoadingJobs={splitLoading}
                  isLoadingPatents={splitLoading}
                  isLoadingEducation={splitLoading}
                  grain="low"
                  activeTab={splitTab}
                  onTabChange={setSplitTab}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
