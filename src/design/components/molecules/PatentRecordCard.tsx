import { FileCheck2, Clock3 } from "lucide-react";
import { PatentType } from "../../../data/datatypes";
import { ActionLink } from "../atoms/ActionLink";
import { Badge } from "../atoms/Badge";
import { Skeleton } from "../atoms/Skeleton";
import type { ExperienceSurface } from "./CareerTimelineItem";

function getSafeExternalUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

export interface PatentRecordCardProps {
  patent: PatentType;
  surface?: ExperienceSurface;
  className?: string;
}

/**
 * Archival IP ledger row displaying patent grant/submission status, USPTO filing
 * number, filing year, title, abstract, and verified external PDF action when available.
 */
export function PatentRecordCard({
  patent,
  surface = "paper",
  className = "",
}: PatentRecordCardProps) {
  const isAccent = surface === "accent";
  const isGranted = patent.status.toLowerCase() === "granted";
  const safeUrl = getSafeExternalUrl(patent.url);

  const cardSurfaceClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/20 bg-(--ds-raw-bg-surface-light)/6"
    : "border-(--ds-border-subtle) bg-(--ds-bg-subtle)/35";

  const metaClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/75"
    : "text-(--ds-ink-muted)";

  const titleClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)"
    : "text-(--ds-ink-primary)";

  const bodyClass = isAccent
    ? "text-(--ds-raw-bg-surface-light)/88"
    : "text-(--ds-ink-secondary)";

  return (
    <article
      className={`rounded-[var(--ds-radius-sm)] border p-4 sm:p-5 transition-colors ${cardSurfaceClass} ${className}`}
    >
      {/* Top registry metadata strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-current/12">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={isGranted ? "success" : "warning"}
            size="sm"
            icon={
              isGranted ? (
                <FileCheck2 size={11} aria-hidden="true" />
              ) : (
                <Clock3 size={11} aria-hidden="true" />
              )
            }
          >
            {isGranted ? "Granted" : "Submitted"}
          </Badge>

          {isGranted && patent.number && (
            <span
              className={`ds-font-mono ds-tabular text-[11px] font-medium tracking-[0.06em] ${metaClass}`}
            >
              US {patent.number}
            </span>
          )}
        </div>

        <span
          className={`ds-font-mono ds-tabular text-[11px] uppercase tracking-[0.12em] ${metaClass}`}
        >
          {patent.year}
        </span>
      </div>

      <h4
        className={`ds-font-serif text-[1.075rem] sm:text-[1.15rem] font-semibold leading-snug tracking-tight ${titleClass}`}
      >
        {patent.title}
      </h4>

      <p
        className={`mt-1.5 ds-font-sans text-sm leading-relaxed max-w-[65ch] ${bodyClass}`}
      >
        {patent.description}
      </p>

      {safeUrl && (
        <div className="mt-3 pt-1">
          <ActionLink
            href={safeUrl}
            external
            variant="inline"
            surface={surface}
            className="text-xs ds-font-mono uppercase tracking-[0.08em]"
          >
            USPTO Patent Document
          </ActionLink>
        </div>
      )}
    </article>
  );
}

export interface PatentRecordCardSkeletonProps {
  surface?: ExperienceSurface;
  className?: string;
}

/**
 * Geometric loading skeleton matching PatentRecordCard.
 */
export function PatentRecordCardSkeleton({
  surface = "paper",
  className = "",
}: PatentRecordCardSkeletonProps) {
  const isAccent = surface === "accent";
  const cardSurfaceClass = isAccent
    ? "border-(--ds-raw-bg-surface-light)/20 bg-(--ds-raw-bg-surface-light)/6"
    : "border-(--ds-border-subtle) bg-(--ds-bg-subtle)/35";

  return (
    <div
      aria-busy="true"
      aria-label="Loading patent record"
      className={`rounded-[var(--ds-radius-sm)] border p-4 sm:p-5 flex flex-col gap-3 ${cardSurfaceClass} ${className}`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/12">
        <div className="flex items-center gap-2">
          <Skeleton surface={surface} variant="block" className="w-20! h-5!" />
          <Skeleton surface={surface} variant="text" className="w-24! h-3!" />
        </div>
        <Skeleton surface={surface} variant="text" className="w-10! h-3!" />
      </div>
      <Skeleton surface={surface} variant="text" className="w-11/12! h-5!" />
      <Skeleton surface={surface} variant="text" className="w-full! max-w-[50ch] h-3.5!" />
    </div>
  );
}
