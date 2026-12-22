import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { JobType } from "../../../data/datatypes";
import { Badge } from "../atoms/Badge";
import { Skeleton } from "../atoms/Skeleton";

export interface CareerTimelineItemProps {
  job: JobType;
  /** Hides the trailing spine connector on the last timeline entry. */
  isLast?: boolean;
  /** Allows toggling the extended `detail` narrative when present on the role. */
  defaultExpanded?: boolean;
  className?: string;
}

/**
 * Editorial career timeline entry with milestone spine node, tenure header,
 * optional expandable role narrative (`job.detail`), and skill tags.
 */
export function CareerTimelineItem({
  job,
  isLast = false,
  defaultExpanded = false,
  className = "",
}: CareerTimelineItemProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const detailId = useId();
  const hasDetail = Boolean(job.detail?.trim());

  const periodText = job.isCurrent
    ? `${job.start} — Present`
    : job.end
      ? `${job.start} — ${job.end}`
      : job.start;

  const nodeClass = job.isCurrent
    ? "bg-(--ds-accent-solid) border-(--ds-accent-solid) ring-4 ring-(--ds-accent-soft)"
    : "bg-(--ds-bg-surface) border-(--ds-border-strong)";

  return (
    <article
      className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-4 ${className}`}
    >
      {/* Vertical milestone spine */}
      <div className="relative flex flex-col items-center pt-1.5" aria-hidden="true">
        <span
          className={`relative z-10 h-3 w-3 rounded-full border-2 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${nodeClass}`}
        />
        {!isLast && (
          <span className="w-px flex-1 mt-1.5 min-h-[2rem] bg-(--ds-border-subtle)" />
        )}
      </div>

      {/* Role content */}
      <div className={isLast ? "pb-1" : "pb-7"}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <span className="ds-font-mono ds-tabular text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
            {periodText}
          </span>

          {job.isCurrent && (
            <Badge variant="accent" size="sm" dot>
              Current
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h3 className="ds-font-serif text-[1.2rem] sm:text-[1.3rem] font-semibold leading-[1.2] tracking-tight text-(--ds-ink-primary)">
            {job.title}
          </h3>
          <span className="ds-font-mono text-xs font-medium tracking-[0.04em] text-(--ds-accent-text)">
            @{job.company}
          </span>
        </div>

        <p className="mt-2 ds-font-sans text-sm leading-relaxed ds-prose-width text-(--ds-ink-secondary)">
          {job.description}
        </p>

        {hasDetail && (
          <div className="mt-2.5">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailId}
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 min-h-7 [@media(pointer:coarse)]:min-h-11 bg-transparent border-0 py-1 px-0 ds-font-mono text-[11px] uppercase tracking-[0.1em] cursor-pointer rounded-[var(--ds-radius-xs)] text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--ds-accent-solid) transition-colors"
            >
              <span>{expanded ? "Hide details" : "Show details"}</span>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`transition-transform duration-200 motion-reduce:transition-none ${expanded ? "rotate-180" : "rotate-0"}`}
              />
            </button>

            {expanded && (
              <div
                id={detailId}
                className="mt-2 pl-3.5 py-2 pr-3 border-l-2 border-(--ds-border-ink) bg-(--ds-bg-subtle)/50 text-(--ds-ink-secondary) rounded-r-[var(--ds-radius-xs)] ds-font-sans text-xs sm:text-[13px] leading-relaxed ds-prose-width"
              >
                {job.detail}
              </div>
            )}
          </div>
        )}

        {job.skills && job.skills.length > 0 && (
          <ul
            aria-label={`Skills used at ${job.company}`}
            className="mt-3 flex flex-wrap gap-1.5 list-none p-0 m-0"
          >
            {job.skills.map((skill) => (
              <li key={skill}>
                <Badge variant="outline" size="sm">
                  {skill}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export interface CareerTimelineItemSkeletonProps {
  isLast?: boolean;
  className?: string;
}

/**
 * Geometric loading skeleton matching CareerTimelineItem.
 */
export function CareerTimelineItemSkeleton({
  isLast = false,
  className = "",
}: CareerTimelineItemSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading work role"
      className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-4 ${className}`}
    >
      <div className="relative flex flex-col items-center pt-1.5" aria-hidden="true">
        <Skeleton variant="circle" className="w-3! h-3!" />
        {!isLast && <span className="w-px flex-1 mt-1.5 min-h-[2rem] bg-(--ds-border-subtle)" />}
      </div>

      <div className={isLast ? "pb-1 flex flex-col gap-2" : "pb-7 flex flex-col gap-2"}>
        <Skeleton variant="text" className="w-28! h-3!" />
        <div className="flex items-center gap-2.5">
          <Skeleton variant="text" className="w-48! h-6!" />
          <Skeleton variant="text" className="w-20! h-4!" />
        </div>
        <Skeleton variant="text" className="w-full! max-w-[54ch] h-3.5!" />
        <Skeleton variant="text" className="w-4/5! max-w-[44ch] h-3.5!" />
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Skeleton variant="block" className="w-16! h-5!" />
          <Skeleton variant="block" className="w-24! h-5!" />
          <Skeleton variant="block" className="w-20! h-5!" />
        </div>
      </div>
    </div>
  );
}
