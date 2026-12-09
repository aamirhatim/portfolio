import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { JobType } from "../../../data/datatypes";
import { Badge } from "../atoms/Badge";
import { Skeleton } from "../atoms/Skeleton";

export type ExperienceSurface = "paper" | "accent";

export interface CareerTimelineItemProps {
  job: JobType;
  surface?: ExperienceSurface;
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
  surface = "paper",
  isLast = false,
  defaultExpanded = false,
  className = "",
}: CareerTimelineItemProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const detailId = useId();
  const hasDetail = Boolean(job.detail?.trim());
  const isAccent = surface === "accent";

  const periodText = job.isCurrent
    ? `${job.start} — Present`
    : job.end
      ? `${job.start} — ${job.end}`
      : job.start;

  const spineLineClass = isAccent
    ? "bg-(--ds-raw-bg-surface-light)/25"
    : "bg-(--ds-border-subtle)";

  const nodeClass = job.isCurrent
    ? isAccent
      ? "bg-(--ds-raw-bg-surface-light) border-(--ds-raw-bg-surface-light) ring-4 ring-(--ds-raw-bg-surface-light)/20"
      : "bg-(--ds-accent-solid) border-(--ds-accent-solid) ring-4 ring-(--ds-accent-soft)"
    : isAccent
      ? "bg-transparent border-(--ds-raw-bg-surface-light)/70"
      : "bg-(--ds-bg-surface) border-(--ds-border-strong)";

  const periodClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/75"
    : "text-(--ds-ink-muted)";

  const titleClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-ink-primary)";

  const companyClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/85"
    : "text-(--ds-accent-text)";

  const bodyClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/90"
    : "text-(--ds-ink-secondary)";

  const detailBoxClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/30 bg-(--ds-raw-bg-surface-light)/8 text-(--ds-raw-bg-surface-light)/85"
    : "border-(--ds-border-ink) bg-(--ds-bg-subtle)/50 text-(--ds-ink-secondary)";

  const toggleClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/80 hover:text-(--ds-raw-bg-surface-light) focus-visible:outline-(--ds-raw-bg-surface-light)"
    : "text-(--ds-accent-text) hover:text-(--ds-accent-text-strong) focus-visible:outline-(--ds-accent-solid)";

  return (
    <article
      className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-4 ${className}`}
    >
      {/* Vertical milestone spine */}
      <div className="relative flex flex-col items-center pt-1.5" aria-hidden="true">
        <span
          className={`relative z-10 h-3 w-3 rounded-full border-2 shrink-0 transition-transform duration-150 ${nodeClass}`}
        />
        {!isLast && (
          <span className={`w-px flex-1 mt-1.5 min-h-[2rem] ${spineLineClass}`} />
        )}
      </div>

      {/* Role content */}
      <div className={isLast ? "pb-1" : "pb-7"}>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <span
            className={`ds-font-mono ds-tabular text-[11px] uppercase tracking-[0.12em] ${periodClass}`}
          >
            {periodText}
          </span>

          {job.isCurrent && (
            isAccent ? (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--ds-radius-xs)] bg-(--ds-raw-bg-surface-light)/16 border border-(--ds-raw-bg-surface-light)/35 ds-font-mono text-[10px] uppercase tracking-[0.1em] text-(--ds-raw-bg-surface-light)">
                <span className="h-1.5 w-1.5 rounded-full bg-(--ds-raw-bg-surface-light)" />
                Current
              </span>
            ) : (
              <Badge variant="accent" size="sm" dot>
                Current
              </Badge>
            )
          )}
        </div>

        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
          <h4
            className={`ds-font-serif text-[1.2rem] sm:text-[1.3rem] font-semibold leading-[1.2] tracking-tight ${titleClass}`}
          >
            {job.title}
          </h4>
          <span
            className={`ds-font-mono text-xs font-medium tracking-[0.04em] ${companyClass}`}
          >
            @{job.company}
          </span>
        </div>

        <p className={`mt-2 ds-font-sans text-sm leading-relaxed max-w-[65ch] ${bodyClass}`}>
          {job.description}
        </p>

        {hasDetail && (
          <div className="mt-2.5">
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailId}
              onClick={() => setExpanded((prev) => !prev)}
              className={`inline-flex items-center gap-1 bg-transparent border-0 p-0 ds-font-mono text-[11px] uppercase tracking-[0.1em] cursor-pointer rounded-[var(--ds-radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-2 transition-colors ${toggleClass}`}
            >
              <span>{expanded ? "Hide details" : "Show details"}</span>
              <ChevronDown
                size={13}
                aria-hidden="true"
                className={`transition-transform duration-200 ${expanded ? "rotate-180" : "rotate-0"}`}
              />
            </button>

            {expanded && (
              <div
                id={detailId}
                className={`mt-2 pl-3.5 py-2 pr-3 border-l-2 rounded-r-[var(--ds-radius-xs)] ds-font-sans text-xs sm:text-[13px] leading-relaxed max-w-[65ch] ${detailBoxClass}`}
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
                {isAccent ? (
                  <span className="inline-block px-2 py-0.5 rounded-[var(--ds-radius-xs)] border border-(--ds-raw-bg-surface-light)/25 bg-(--ds-raw-bg-surface-light)/8 ds-font-mono text-[11px] leading-tight text-(--ds-raw-bg-surface-light)/90">
                    {skill}
                  </span>
                ) : (
                  <Badge variant="outline" size="sm">
                    {skill}
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

export interface CareerTimelineItemSkeletonProps {
  surface?: ExperienceSurface;
  isLast?: boolean;
  className?: string;
}

/**
 * Geometric loading skeleton matching CareerTimelineItem.
 */
export function CareerTimelineItemSkeleton({
  surface = "paper",
  isLast = false,
  className = "",
}: CareerTimelineItemSkeletonProps) {
  const isAccent = surface === "accent";
  const spineClass = isAccent
    ? "bg-(--ds-raw-bg-surface-light)/20"
    : "bg-(--ds-border-subtle)";

  return (
    <div
      aria-busy="true"
      aria-label="Loading work role"
      className={`relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-4 ${className}`}
    >
      <div className="relative flex flex-col items-center pt-1.5" aria-hidden="true">
        <Skeleton surface={surface} variant="circle" className="w-3! h-3!" />
        {!isLast && <span className={`w-px flex-1 mt-1.5 min-h-[2rem] ${spineClass}`} />}
      </div>

      <div className={isLast ? "pb-1 flex flex-col gap-2" : "pb-7 flex flex-col gap-2"}>
        <Skeleton surface={surface} variant="text" className="w-28! h-3!" />
        <div className="flex items-center gap-2.5">
          <Skeleton surface={surface} variant="text" className="w-48! h-6!" />
          <Skeleton surface={surface} variant="text" className="w-20! h-4!" />
        </div>
        <Skeleton surface={surface} variant="text" className="w-full! max-w-[54ch] h-3.5!" />
        <Skeleton surface={surface} variant="text" className="w-4/5! max-w-[44ch] h-3.5!" />
        <div className="flex flex-wrap gap-1.5 pt-1">
          <Skeleton surface={surface} variant="block" className="w-16! h-5!" />
          <Skeleton surface={surface} variant="block" className="w-24! h-5!" />
          <Skeleton surface={surface} variant="block" className="w-20! h-5!" />
        </div>
      </div>
    </div>
  );
}
