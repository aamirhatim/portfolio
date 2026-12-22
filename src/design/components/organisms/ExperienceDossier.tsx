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

export interface ExperienceDossierProps {
  jobs: JobType[];
  patents: PatentType[];
  education: EducationType[];
  isLoadingJobs?: boolean;
  isLoadingPatents?: boolean;
  isLoadingEducation?: boolean;
  grain?: GrainLevel;
  title?: string;
  /** Removes top corner radius and side borders below `lg` for edge-to-edge mobile sheets. */
  fullBleedMobile?: boolean;
  className?: string;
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
  title = "Experience",
  fullBleedMobile = false,
  className = "",
}: ExperienceDossierProps) {
  return (
    <PaperSheet
      as="section"
      aria-label="Experience dossier"
      grain={grain}
      fullBleedMobile={fullBleedMobile}
      className={className}
    >
      <div className="w-full flex flex-col gap-5">
        {/* Title & Hairline Divider */}
        <header className="flex flex-col gap-5">
          <h2
            tabIndex={-1}
            className="ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight m-0 text-(--ds-ink-primary) focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-solid) rounded-[var(--ds-radius-xs)] w-fit"
          >
            {title}
          </h2>
          <Divider variant="hairline" />
        </header>

        {/* Full Dossier Sections */}
        <div className="flex flex-col gap-7">
          <div className="flex flex-col gap-4">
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
                    key={`${job.company}-${job.title}-${job.start}-${idx}`}
                    job={job}
                    isLast={idx === jobs.length - 1}
                  />
                ))
              )}
            </div>
          </div>

          <div className="flex flex-col gap-4">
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

          <div className="flex flex-col gap-3">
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
