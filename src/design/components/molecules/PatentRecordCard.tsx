import { Clock3, FileCheck2 } from "lucide-react";
import { PatentType } from "../../../data/datatypes";
import { getSafeExternalUrl } from "../../../lib/urlUtils";
import { ActionLink } from "../atoms/ActionLink";
import { Badge } from "../atoms/Badge";
import { Skeleton } from "../atoms/Skeleton";

export interface PatentRecordCardProps {
  patent: PatentType;
  className?: string;
}

/**
 * Archival IP ledger row displaying patent grant/submission status, USPTO filing
 * number, filing year, title, abstract, and verified external PDF action when available.
 */
export function PatentRecordCard({ patent, className = "" }: PatentRecordCardProps) {
  const isGranted = patent.status.toLowerCase() === "granted";
  const safeUrl = getSafeExternalUrl(patent.url);

  return (
    <article
      className={`rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/35 p-4 sm:p-5 ${className}`}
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
            {isGranted ? "Granted" : "Pending"}
          </Badge>

          {isGranted && patent.number && (
            <span className="ds-font-mono ds-tabular text-[11px] font-medium tracking-[0.06em] text-(--ds-ink-muted)">
              US {patent.number}
            </span>
          )}
        </div>

        <span className="ds-font-mono ds-tabular text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
          {patent.year}
        </span>
      </div>

      <h3 className="ds-font-serif text-[1.075rem] sm:text-[1.15rem] font-semibold leading-snug tracking-tight text-(--ds-ink-primary)">
        {patent.title}
      </h3>

      <p className="mt-1.5 ds-font-sans text-sm leading-relaxed ds-prose-width text-(--ds-ink-secondary)">
        {patent.description}
      </p>

      {safeUrl && (
        <div className="mt-3 pt-1">
          <ActionLink
            href={safeUrl}
            external
            variant="cta"
            surface="paper"
            sizeClassName="min-h-8 [@media(pointer:coarse)]:min-h-11 text-xs font-medium"
            className="ds-font-mono uppercase tracking-[0.08em]"
          >
            USPTO Patent Document
          </ActionLink>
        </div>
      )}
    </article>
  );
}

export interface PatentRecordCardSkeletonProps {
  className?: string;
}

/**
 * Geometric loading skeleton matching PatentRecordCard.
 */
export function PatentRecordCardSkeleton({
  className = "",
}: PatentRecordCardSkeletonProps) {
  return (
    <div
      aria-busy="true"
      aria-label="Loading patent record"
      className={`rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-subtle)/35 p-4 sm:p-5 flex flex-col gap-3 ${className}`}
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-current/12">
        <div className="flex items-center gap-2">
          <Skeleton variant="block" className="w-20! h-5!" />
          <Skeleton variant="text" className="w-24! h-3!" />
        </div>
        <Skeleton variant="text" className="w-10! h-3!" />
      </div>
      <Skeleton variant="text" className="w-11/12! h-5!" />
      <Skeleton variant="text" className="w-full! max-w-[50ch] h-3.5!" />
    </div>
  );
}
