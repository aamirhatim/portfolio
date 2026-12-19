import { MouseEvent, useRef, useState } from "react";
import type { EducationType, JobType, PatentType } from "../../../data/datatypes";
import { GrainLevel } from "../../tokens/grain";
import { Divider } from "../atoms/Divider";
import { PaperSheet } from "../atoms/PaperSheet";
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

export type ExperienceTabId = "work" | "patents" | "education";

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

const EXPERIENCE_SECTIONS: { id: ExperienceTabId; label: string }[] = [
  { id: "work", label: "Work" },
  { id: "patents", label: "Patents" },
  { id: "education", label: "Education" },
];

/**
 * Editorial Experience organism unifying career timeline, IP patent ledger,
 * and academic credentials inside a shared bottom-flush PaperSheet with
 * smooth in-page anchor navigation.
 */
export function ExperienceDossier({
  jobs,
  patents,
  education,
  isLoadingJobs = false,
  isLoadingPatents = false,
  isLoadingEducation = false,
  grain = "low",
  defaultTab = "work",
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

  const sectionRefs = useRef<Partial<Record<ExperienceTabId, HTMLDivElement | null>>>({});

  const handleAnchorClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: ExperienceTabId
  ) => {
    event.preventDefault();
    setTab(sectionId);

    const target = sectionRefs.current[sectionId];
    if (!target) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    target.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  };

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

        {/* 2. Section Anchor Navigation (matching Projects tab styling) */}
        <nav
          aria-label="Experience sections"
          className="flex items-center gap-3 sm:gap-5 overflow-x-auto pb-px"
        >
          {EXPERIENCE_SECTIONS.map((section) => {
            const isSelected = currentTab === section.id;
            return (
              <a
                key={section.id}
                href={`#${section.id}`}
                aria-current={isSelected ? "location" : undefined}
                onClick={(event) => handleAnchorClick(event, section.id)}
                className={`relative py-2 no-underline border-0 border-b-2 -mb-px ds-font-mono text-[11px] uppercase tracking-[0.11em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-(--ds-accent-solid) ${
                  isSelected
                    ? "text-(--ds-accent-text) border-(--ds-accent-solid) font-semibold"
                    : "text-(--ds-ink-muted) border-transparent hover:text-(--ds-ink-primary)"
                }`}
              >
                {section.label}
              </a>
            );
          })}
        </nav>

        {/* 3. Full Dossier Sections */}
        <div className="flex flex-col gap-7">
          <div
            id="work"
            ref={(el) => {
              sectionRefs.current.work = el;
            }}
            className="flex flex-col gap-4 scroll-mt-6"
          >
            <Divider variant="hairline" label="Work Timeline" />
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

          <div
            id="patents"
            ref={(el) => {
              sectionRefs.current.patents = el;
            }}
            className="flex flex-col gap-4 scroll-mt-6"
          >
            <Divider variant="hairline" label="Patents & Filings" />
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

          <div
            id="education"
            ref={(el) => {
              sectionRefs.current.education = el;
            }}
            className="flex flex-col gap-3 scroll-mt-6"
          >
            <Divider variant="hairline" label="Education" />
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
        </div>
      </div>
    </PaperSheet>
  );
}
