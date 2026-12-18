import { KeyboardEvent, useId, useMemo, useRef, useState } from "react";
import type { EducationType, JobType, PatentType } from "../../../data/datatypes";
import { GrainLevel } from "../../tokens/grain";
import { Divider } from "../atoms/Divider";
import { PaperSheet } from "../atoms/PaperSheet";
import { Skeleton } from "../atoms/Skeleton";
import {
  CareerTimelineItem,
  CareerTimelineItemSkeleton,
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
  grain?: GrainLevel;
  defaultTab?: ExperienceTabId;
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

function extractYear(raw?: string | number): number | undefined {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const match = raw.match(/\b(19|20)\d{2}\b/);
    if (match) return Number(match[0]);
  }
  return undefined;
}

/**
 * Editorial Experience organism unifying career timeline, IP patent ledger,
 * and academic credentials inside a shared bottom-flush PaperSheet.
 */
export function ExperienceDossier({
  jobs,
  patents,
  education,
  isLoadingJobs = false,
  isLoadingPatents = false,
  isLoadingEducation = false,
  grain = "low",
  defaultTab = "all",
  activeTab: controlledTab,
  onTabChange,
  title = "Experience",
  className = "",
}: ExperienceDossierProps) {
  const [uncontrolledTab, setUncontrolledTab] = useState<ExperienceTabId>(defaultTab);
  const currentTab = controlledTab ?? uncontrolledTab;
  const setTab = (next: ExperienceTabId) => {
    if (controlledTab === undefined) setUncontrolledTab(next);
    onTabChange?.(next);
  };

  const baseId = useId();
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const telemetry = useMemo(() => {
    const presentYear = new Date().getFullYear();
    const jobStartYears = jobs
      .map((job) => extractYear(job.start))
      .filter((y): y is number => typeof y === "number");

    const earliestJobYear =
      jobStartYears.length > 0 ? Math.min(...jobStartYears) : undefined;
    const workYears =
      earliestJobYear !== undefined ? Math.max(1, presentYear - earliestJobYear) : 0;

    const grantedPatents = patents.filter(
      (p) => p.status.toLowerCase() === "granted"
    ).length;

    return {
      workYears,
      grantedPatents,
      submittedPatents: Math.max(0, patents.length - grantedPatents),
      highestEdu: education[0],
    };
  }, [jobs, patents, education]);

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const keyOffsets: Record<string, number> = {
      ArrowRight: (idx + 1) % EXPERIENCE_TABS.length,
      ArrowLeft: (idx - 1 + EXPERIENCE_TABS.length) % EXPERIENCE_TABS.length,
      Home: 0,
      End: EXPERIENCE_TABS.length - 1,
    };

    const targetIdx = keyOffsets[event.key];
    if (targetIdx === undefined) return;

    event.preventDefault();
    const targetTab = EXPERIENCE_TABS[targetIdx];
    setTab(targetTab.id);
    tabRefs.current[targetTab.id]?.focus();
  };

  const countForTab = (id: ExperienceTabId) => {
    if (id === "work") return jobs.length;
    if (id === "patents") return patents.length;
    if (id === "education") return education.length;
    return jobs.length + patents.length + education.length;
  };

  const showWork = currentTab === "all" || currentTab === "work";
  const showPatents = currentTab === "all" || currentTab === "patents";
  const showEducation = currentTab === "all" || currentTab === "education";

  return (
    <PaperSheet
      as="section"
      aria-label="Experience dossier"
      grain={grain}
      className={className}
    >
      <div className="w-full flex flex-col gap-5">
        {/* 1. Title & Hairline Divider */}
        <header className="flex flex-col gap-5">
          <h2
            tabIndex={-1}
            className="ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight m-0 text-(--ds-ink-primary) focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-solid) rounded-[var(--ds-radius-xs)] w-fit"
          >
            {title}
          </h2>
          <Divider variant="hairline" />
        </header>

        {/* 2. Telemetry Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-(--ds-border-subtle) border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/40 rounded-[var(--ds-radius-sm)]">
          {/* Stat Box 1: Tenure */}
          <div className="px-3 py-3 sm:px-4">
            {isLoadingJobs && jobs.length === 0 ? (
              <div className="flex flex-col gap-1.5" aria-busy="true">
                <Skeleton variant="text" className="w-16! h-7!" />
                <Skeleton variant="text" className="w-20! h-3!" />
              </div>
            ) : (
              <>
                <div className="ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] text-(--ds-accent-text)">
                  {telemetry.workYears}+ YRS
                </div>
                <div className="mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] text-(--ds-ink-muted)">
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
                <Skeleton variant="text" className="w-20! h-7!" />
                <Skeleton variant="text" className="w-24! h-3!" />
              </div>
            ) : (
              <>
                <div className="ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] text-(--ds-accent-text)">
                  {patents.length} PATENTS
                </div>
                <div className="mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] text-(--ds-ink-muted)">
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
                <Skeleton variant="text" className="w-20! h-7!" />
                <Skeleton variant="text" className="w-24! h-3!" />
              </div>
            ) : (
              <>
                <div className="ds-font-display ds-tabular text-[1.75rem] sm:text-[2.1rem] leading-[0.92] tracking-[0.02em] text-(--ds-accent-text)">
                  {telemetry.highestEdu
                    ? `${telemetry.highestEdu.degree.short} ${telemetry.highestEdu.field}`
                    : `${education.length} DEGREES`}
                </div>
                <div className="mt-1.5 ds-font-mono text-[10px] sm:text-[11px] uppercase leading-[1.35] tracking-[0.08em] text-(--ds-ink-muted)">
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
          className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto border-b border-(--ds-border-subtle) pb-px"
        >
          {EXPERIENCE_TABS.map((tab, idx) => {
            const isSelected = currentTab === tab.id;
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
                  isSelected
                    ? "text-(--ds-accent-text) border-(--ds-accent-solid) font-semibold"
                    : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary)"
                }`}
              >
                {tab.label}
                {tab.id !== "all" && (
                  <span className="ml-1.5 opacity-75 ds-tabular">
                    ({countForTab(tab.id)})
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
                <Divider variant="hairline" label="Work Timeline" />
              )}
              <div>
                {isLoadingJobs && jobs.length === 0 ? (
                  <>
                    <CareerTimelineItemSkeleton />
                    <CareerTimelineItemSkeleton />
                    <CareerTimelineItemSkeleton isLast />
                  </>
                ) : (
                  jobs.map((job, idx) => (
                    <CareerTimelineItem
                      key={`${job.company}-${job.start}`}
                      job={job}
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
                <Divider variant="hairline" label="Patents & Filings" />
              )}
              <div className="flex flex-col gap-3">
                {isLoadingPatents && patents.length === 0 ? (
                  <>
                    <PatentRecordCardSkeleton />
                    <PatentRecordCardSkeleton />
                  </>
                ) : (
                  patents.map((patent) => (
                    <PatentRecordCard key={patent.id} patent={patent} />
                  ))
                )}
              </div>
            </div>
          )}

          {showEducation && (
            <div className="flex flex-col gap-3">
              {currentTab === "all" && (
                <Divider variant="hairline" label="Education" />
              )}
              <div>
                {isLoadingEducation && education.length === 0 ? (
                  <>
                    <EducationCredentialSkeleton />
                    <EducationCredentialSkeleton />
                  </>
                ) : (
                  education.map((edu) => (
                    <EducationCredentialRow key={edu.id} education={edu} />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </PaperSheet>
  );
}
