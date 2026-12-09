import { KeyboardEvent, useId, useMemo, useRef, useState } from "react";
import type { EducationType, JobType, PatentType } from "../../../data/datatypes";
import { getSurfaceGrainProps, GrainLevel } from "../../tokens/grain";
import { Divider } from "../atoms/Divider";
import { Skeleton } from "../atoms/Skeleton";
import {
  CareerTimelineItem,
  CareerTimelineItemSkeleton,
  ExperienceSurface,
} from "../molecules/CareerTimelineItem";
import {
  EducationCredentialRow,
  EducationCredentialSkeleton,
} from "../molecules/EducationCredentialRow";
import {
  PatentRecordCard,
  PatentRecordCardSkeleton,
} from "../molecules/PatentRecordCard";

export type ExperienceTabId = "all" | "work" | "patents" | "education";

export interface ExperienceDossierProps {
  jobs: JobType[];
  patents: PatentType[];
  education: EducationType[];
  isLoadingJobs?: boolean;
  isLoadingPatents?: boolean;
  isLoadingEducation?: boolean;
  surface?: ExperienceSurface;
  grain?: GrainLevel;
  defaultTab?: ExperienceTabId;
  /** Controlled active tab (optional). */
  activeTab?: ExperienceTabId;
  onTabChange?: (tab: ExperienceTabId) => void;
  title?: string;
  className?: string;
}

const EXPERIENCE_TABS: { id: ExperienceTabId; label: string }[] = [
  { id: "all", label: "Overview" },
  { id: "work", label: "Work" },
  { id: "patents", label: "Patents" },
  { id: "education", label: "Education" },
];

function extractYear(raw?: string | number, fallback?: number): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    if (/present|now|current/i.test(raw)) return fallback;
    const match = raw.match(/\b(19|20)\d{2}\b/);
    if (match) return Number(match[0]);
  }
  return fallback;
}

/**
 * Editorial Experience organism unifying career timeline, IP patent ledger,
 * and academic credentials with telemetry summary cards and keyboard-accessible
 * section filter tabs. Supports both `"paper"` and `"accent"` surfaces.
 */
export function ExperienceDossier({
  jobs,
  patents,
  education,
  isLoadingJobs = false,
  isLoadingPatents = false,
  isLoadingEducation = false,
  surface = "paper",
  grain = "low",
  defaultTab = "all",
  activeTab: controlledTab,
  onTabChange,
  title = "Experience",
  className = "",
}: ExperienceDossierProps) {
  const [uncontrolledTab, setUncontrolledTab] =
    useState<ExperienceTabId>(defaultTab);
  const currentTab = controlledTab ?? uncontrolledTab;
  const setTab = (next: ExperienceTabId) => {
    if (controlledTab === undefined) setUncontrolledTab(next);
    onTabChange?.(next);
  };

  const baseId = useId();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const isAccent = surface === "accent";

  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    "surface",
    !isAccent
  );

  // Derived telemetry counts
  const telemetry = useMemo(() => {
    const presentYear = new Date().getFullYear();
    const jobStartYears = jobs
      .map((job) => extractYear(job.start))
      .filter((y): y is number => typeof y === "number");

    const earliestJobYear =
      jobStartYears.length > 0 ? Math.min(...jobStartYears) : undefined;
    const workYears =
      earliestJobYear !== undefined
        ? Math.max(1, presentYear - earliestJobYear)
        : 0;

    const grantedPatents = patents.filter(
      (p) => p.status.toLowerCase() === "granted"
    ).length;
    const submittedPatents = Math.max(0, patents.length - grantedPatents);
    const highestEdu = education[0];

    return {
      workYears,
      grantedPatents,
      submittedPatents,
      highestEdu,
    };
  }, [jobs, patents, education]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let targetIdx: number | null = null;
    if (event.key === "ArrowRight") {
      targetIdx = (idx + 1) % EXPERIENCE_TABS.length;
    } else if (event.key === "ArrowLeft") {
      targetIdx = (idx - 1 + EXPERIENCE_TABS.length) % EXPERIENCE_TABS.length;
    } else if (event.key === "Home") {
      targetIdx = 0;
    } else if (event.key === "End") {
      targetIdx = EXPERIENCE_TABS.length - 1;
    }

    if (targetIdx !== null) {
      event.preventDefault();
      const targetTab = EXPERIENCE_TABS[targetIdx];
      setTab(targetTab.id);
      tabRefs.current[targetTab.id]?.focus();
    }
  };

  const countForTab = (id: ExperienceTabId) => {
    if (id === "work") return jobs.length;
    if (id === "patents") return patents.length;
    if (id === "education") return education.length;
    return jobs.length + patents.length + education.length;
  };

  const outerClass = isAccent
    ? "w-full text-(--ds-raw-bg-surface-light)"
    : `w-full rounded-[var(--ds-radius-md)] bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-lift)] px-6 py-7 sm:px-9 sm:py-8 ${grainClass}`;

  const mutedTextClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/80"
    : "text-(--ds-ink-muted)";

  const accentStatClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-accent-text)";

  const tabBarBorderClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/25"
    : "border-(--ds-border-subtle)";

  const showWork = currentTab === "all" || currentTab === "work";
  const showPatents = currentTab === "all" || currentTab === "patents";
  const showEducation = currentTab === "all" || currentTab === "education";

  return (
    <section
      aria-label="Experience dossier"
      {...(!isAccent ? grainAttrs : {})}
      className={`${outerClass} ${className}`}
    >
      <div className="w-full flex flex-col gap-5">
        {/* 1. Title & Hairline Divider (matches AboutPage) */}
        <header className="flex flex-col gap-5">
          <h2
            tabIndex={-1}
            className={`ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight m-0 focus:outline-none focus-visible:outline-2 rounded-[var(--ds-radius-xs)] w-fit ${
              isAccent
                ? "text-(--ds-raw-bg-surface-light) focus-visible:outline-(--ds-raw-bg-surface-light)"
                : "text-(--ds-ink-primary) focus-visible:outline-(--ds-accent-solid)"
            }`}
          >
            {title}
          </h2>
          <Divider variant="hairline" tone={isAccent ? "on-accent" : "default"} />
        </header>

        {/* 2. Telemetry Summary Strip */}
        <div
          className={`grid grid-cols-3 divide-x ${
            isAccent
              ? "divide-(--ds-raw-bg-surface-light)/20 border border-(--ds-raw-bg-surface-light)/20 bg-(--ds-raw-bg-surface-light)/6"
              : "divide-(--ds-border-subtle) border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/40"
          } rounded-[var(--ds-radius-sm)]`}
        >
          {/* Stat Box 1: Tenure */}
          <div className="px-3 py-3 sm:px-4">
            {isLoadingJobs && jobs.length === 0 ? (
              <div className="flex flex-col gap-1.5" aria-busy="true">
                <Skeleton surface={surface} variant="text" className="w-16! h-7!" />
                <Skeleton surface={surface} variant="text" className="w-20! h-3!" />
              </div>
            ) : (
              <>
                <div
                  className={`ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] ${accentStatClass}`}
                >
                  {telemetry.workYears}+ YRS
                </div>
                <div
                  className={`mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] ${mutedTextClass}`}
                >
                  <div>{jobs.length} Roles</div>
                  <div>Software Development</div>
                </div>
              </>
            )}
          </div>

          {/* Stat Box 2: Patents */}
          <div className="px-3 py-3 sm:px-4">
            {isLoadingPatents && patents.length === 0 ? (
              <div className="flex flex-col gap-1.5" aria-busy="true">
                <Skeleton surface={surface} variant="text" className="w-20! h-7!" />
                <Skeleton surface={surface} variant="text" className="w-24! h-3!" />
              </div>
            ) : (
              <>
                <div
                  className={`ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] ${accentStatClass}`}
                >
                  {patents.length} PATENTS
                </div>
                <div
                  className={`mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] ${mutedTextClass}`}
                >
                  <div>{telemetry.grantedPatents} Granted</div>
                  <div>{telemetry.submittedPatents} Submitted</div>
                </div>
              </>
            )}
          </div>

          {/* Stat Box 3: Education */}
          <div className="px-3 py-3 sm:px-4">
            {isLoadingEducation && education.length === 0 ? (
              <div className="flex flex-col gap-1.5" aria-busy="true">
                <Skeleton surface={surface} variant="text" className="w-20! h-7!" />
                <Skeleton surface={surface} variant="text" className="w-24! h-3!" />
              </div>
            ) : (
              <>
                <div
                  className={`ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] ${accentStatClass}`}
                >
                  {telemetry.highestEdu
                    ? `${telemetry.highestEdu.degree.short} ${telemetry.highestEdu.field}`
                    : `${education.length} DEGREES`}
                </div>
                <div
                  className={`mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] ${mutedTextClass}`}
                >
                  {telemetry.highestEdu
                    ? telemetry.highestEdu.school
                    : "Academic Credentials"}
                </div>
              </>
            )}
          </div>
        </div>

        {/* 3. Accessible Track Switcher Tabs */}
        <div
          role="tablist"
          aria-label="Filter experience sections"
          className={`flex items-center gap-1.5 sm:gap-2 overflow-x-auto border-b ${tabBarBorderClass} pb-px`}
        >
          {EXPERIENCE_TABS.map((tab, idx) => {
            const isSelected = currentTab === tab.id;
            const count = countForTab(tab.id);
            const activeClass = isAccent
              ? "text-(--ds-raw-bg-surface-light) border-(--ds-raw-bg-surface-light) font-semibold"
              : "text-(--ds-accent-text) border-(--ds-accent-solid) font-semibold";
            const idleClass = isAccent
              ? "text-(--ds-raw-bg-surface-light)/75 border-transparent hover:text-(--ds-raw-bg-surface-light)"
              : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary)";

            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                id={`${baseId}-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`${baseId}-panel`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative px-2.5 sm:px-3 py-2 bg-transparent border-0 border-b-2 -mb-px ds-font-mono text-[11px] uppercase tracking-[0.11em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] ${
                  isSelected ? activeClass : idleClass
                }`}
              >
                {tab.label}
                {tab.id !== "all" && (
                  <span className="ml-1.5 opacity-75 ds-tabular">
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* 4. Active Content Panel */}
        <div
          id={`${baseId}-panel`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${currentTab}`}
          tabIndex={0}
          className="flex flex-col gap-7 focus-visible:outline-none"
        >
          {showWork && (
            <div className="flex flex-col gap-4">
              {currentTab === "all" && (
                <Divider
                  variant="hairline"
                  tone={isAccent ? "on-accent" : "default"}
                  label="Work Timeline"
                />
              )}
              <div>
                {isLoadingJobs && jobs.length === 0 ? (
                  <>
                    <CareerTimelineItemSkeleton surface={surface} />
                    <CareerTimelineItemSkeleton surface={surface} />
                    <CareerTimelineItemSkeleton surface={surface} isLast />
                  </>
                ) : (
                  jobs.map((job, idx) => (
                    <CareerTimelineItem
                      key={`${job.company}-${job.start}`}
                      job={job}
                      surface={surface}
                      isLast={idx === jobs.length - 1}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {showPatents && (
            <div className="flex flex-col gap-4">
              {currentTab === "all" && (
                <Divider
                  variant="hairline"
                  tone={isAccent ? "on-accent" : "default"}
                  label="Patents & Filings"
                />
              )}
              <div className="flex flex-col gap-3">
                {isLoadingPatents && patents.length === 0 ? (
                  <>
                    <PatentRecordCardSkeleton surface={surface} />
                    <PatentRecordCardSkeleton surface={surface} />
                  </>
                ) : (
                  patents.map((patent) => (
                    <PatentRecordCard
                      key={patent.id}
                      patent={patent}
                      surface={surface}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          {showEducation && (
            <div className="flex flex-col gap-3">
              {currentTab === "all" && (
                <Divider
                  variant="hairline"
                  tone={isAccent ? "on-accent" : "default"}
                  label="Education"
                />
              )}
              <div>
                {isLoadingEducation && education.length === 0 ? (
                  <>
                    <EducationCredentialSkeleton surface={surface} />
                    <EducationCredentialSkeleton surface={surface} />
                  </>
                ) : (
                  education.map((edu) => (
                    <EducationCredentialRow
                      key={edu.id}
                      education={edu}
                      surface={surface}
                    />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
