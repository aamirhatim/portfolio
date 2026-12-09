import { EducationType } from "../../../data/datatypes";
import { Skeleton } from "../atoms/Skeleton";
import type { ExperienceSurface } from "./CareerTimelineItem";

export interface EducationCredentialRowProps {
  education: EducationType;
  surface?: ExperienceSurface;
  className?: string;
}

/**
 * Compact editorial credential row displaying short Bebas Neue degree stamp,
 * date span, degree/field title, and institution.
 */
export function EducationCredentialRow({
  education,
  surface = "paper",
  className = "",
}: EducationCredentialRowProps) {
  const isAccent = surface === "accent";

  const borderClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/20"
    : "border-(--ds-border-subtle)";

  const stampClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-accent-text)";

  const yearClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/72"
    : "text-(--ds-ink-muted)";

  const titleClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-ink-primary)";

  const schoolClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/85"
    : "text-(--ds-ink-secondary)";

  return (
    <article
      className={`grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-4 py-3.5 border-b last:border-b-0 ${borderClass} ${className}`}
    >
      <div className="flex flex-col">
        <span
          className={`ds-font-display text-[1.85rem] sm:text-[2.1rem] leading-[0.9] tracking-[0.03em] ${stampClass}`}
        >
          {education.degree.short}
        </span>
        <span
          className={`mt-1 ds-font-mono ds-tabular text-[11px] tracking-[0.08em] ${yearClass}`}
        >
          {education.start} — {education.end}
        </span>
      </div>

      <div className="min-w-0">
        <h4
          className={`ds-font-serif text-[1.1rem] sm:text-[1.175rem] font-semibold leading-snug tracking-tight ${titleClass}`}
        >
          {education.degree.long} · {education.field}
        </h4>
        <p className={`mt-0.5 ds-font-sans text-sm ${schoolClass}`}>
          {education.school}
        </p>
      </div>
    </article>
  );
}

export interface EducationCredentialSkeletonProps {
  surface?: ExperienceSurface;
  className?: string;
}

/**
 * Geometric loading skeleton matching EducationCredentialRow.
 */
export function EducationCredentialSkeleton({
  surface = "paper",
  className = "",
}: EducationCredentialSkeletonProps) {
  const isAccent = surface === "accent";
  const borderClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/20"
    : "border-(--ds-border-subtle)";

  return (
    <div
      aria-busy="true"
      aria-label="Loading education credential"
      className={`grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-3.5 border-b last:border-b-0 ${borderClass} ${className}`}
    >
      <div className="flex flex-col gap-1.5">
        <Skeleton surface={surface} variant="text" className="w-12! h-7!" />
        <Skeleton surface={surface} variant="text" className="w-20! h-3!" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton surface={surface} variant="text" className="w-56! max-w-full h-5!" />
        <Skeleton surface={surface} variant="text" className="w-40! h-3.5!" />
      </div>
    </div>
  );
}
