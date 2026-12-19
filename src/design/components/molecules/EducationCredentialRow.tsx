import { EducationType } from "../../../data/datatypes";
import { Skeleton } from "../atoms/Skeleton";

export interface EducationCredentialRowProps {
  education: EducationType;
  className?: string;
}

/**
 * Compact editorial credential row displaying short Bebas Neue degree stamp,
 * date span, degree/field title, and institution.
 */
export function EducationCredentialRow({
  education,
  className = "",
}: EducationCredentialRowProps) {
  return (
    <article
      className={`grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-4 py-3.5 border-b border-(--ds-border-subtle) last:border-b-0 ${className}`}
    >
      <div className="flex flex-col">
        <span className="ds-font-display text-[1.85rem] sm:text-[2.1rem] leading-[0.9] tracking-[0.03em] text-(--ds-accent-text)">
          {education.degree.short}
        </span>
        <span className="mt-1 ds-font-mono ds-tabular text-[11px] tracking-[0.08em] text-(--ds-ink-muted)">
          {education.start} — {education.end}
        </span>
      </div>

      <div className="min-w-0">
        <h3 className="ds-font-serif text-[1.1rem] sm:text-[1.175rem] font-semibold leading-snug tracking-tight text-(--ds-ink-primary)">
          {education.degree.long} · {education.field}
        </h3>
        <p className="mt-0.5 ds-font-sans text-sm text-(--ds-ink-secondary)">
          {education.school}
        </p>
      </div>
    </article>
  );
}

export interface EducationCredentialSkeletonProps {
  className?: string;
}

/**
 * Geometric loading skeleton matching EducationCredentialRow.
 */
export function EducationCredentialSkeleton({
  className = "",
}: EducationCredentialSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading education credential"
      className={`grid grid-cols-[5.5rem_minmax(0,1fr)] sm:grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-4 py-3.5 border-b border-(--ds-border-subtle) last:border-b-0 ${className}`}
    >
      <div className="flex flex-col gap-1.5">
        <Skeleton variant="text" className="w-12! h-7!" />
        <Skeleton variant="text" className="w-20! h-3!" />
      </div>
      <div className="flex flex-col gap-1.5">
        <Skeleton variant="text" className="w-56! max-w-full h-5!" />
        <Skeleton variant="text" className="w-40! h-3.5!" />
      </div>
    </div>
  );
}
