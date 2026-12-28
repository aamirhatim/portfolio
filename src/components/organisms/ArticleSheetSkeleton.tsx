import { Divider, ImageSkeleton, PaperSheet, Skeleton } from "../../design/components";
import { GrainLevel } from "../../design/tokens/grain";

export interface ArticleBodySkeletonProps {
  /** Include an embedded archival figure placeholder in the body skeleton. */
  showImage?: boolean;
  className?: string;
}

/**
 * Editorial article body loading skeleton matching ArticleBlockRenderer rhythm
 * (intro prose, figure placeholder, section heading, inset callout, and closing prose).
 */
export function ArticleBodySkeleton({
  showImage = true,
  className = "",
}: ArticleBodySkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading article content"
      aria-busy="true"
      className={`flex flex-col gap-5 py-1 ${className}`}
    >
      <div aria-hidden="true" className="flex flex-col gap-5">
      {/* Intro paragraph lines */}
      <div className="flex flex-col gap-2.5">
        <Skeleton variant="text" className="!w-full" />
        <Skeleton variant="text" className="!w-11/12" />
        <Skeleton variant="text" className="!w-4/5" />
      </div>

      {/* Archival figure placeholder */}
      {showImage && <ImageSkeleton size="xl" showCaption />}

      {/* Section heading + prose */}
      <div className="pt-3 mt-1 border-t border-(--ds-border-subtle) flex flex-col gap-3">
        <Skeleton variant="text" className="!h-7 !w-2/5" />
        <div className="flex flex-col gap-2.5">
          <Skeleton variant="text" className="!w-full" />
          <Skeleton variant="text" className="!w-10/12" />
          <Skeleton variant="text" className="!w-3/4" />
        </div>
      </div>

      {/* Bordered inset / code block placeholder */}
      <div className="w-full rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) border-l-3 border-l-(--ds-accent-solid)/50 bg-(--ds-bg-subtle)/45 px-5 py-4 flex flex-col gap-2.5">
        <Skeleton variant="text" className="!w-1/3 !h-3.5" />
        <Skeleton variant="text" className="!w-full" />
        <Skeleton variant="text" className="!w-5/6" />
      </div>
      </div>
    </div>
  );
}

export interface ArticleSheetSkeletonProps {
  grain?: GrainLevel;
  showHeader?: boolean;
  showFooter?: boolean;
  /** Removes top corner radius and side borders below `lg` for edge-to-edge mobile sheets. */
  fullBleedMobile?: boolean;
  className?: string;
}

/**
 * Full newspaper-styled article sheet skeleton matching ProjectArticleSheet 1-to-1
 * for direct-URL and cold Firestore loads.
 */
export function ArticleSheetSkeleton({
  grain = "low",
  showHeader = true,
  showFooter = true,
  fullBleedMobile = false,
  className = "",
}: ArticleSheetSkeletonProps) {
  return (
    <PaperSheet
      as="div"
      aria-busy
      aria-label="Loading project article"
      grain={grain}
      padding="editorial"
      fullBleedMobile={fullBleedMobile}
      className={className}
    >
      <div
        role="status"
        aria-label="Loading project article"
        className="w-full"
      >
        <div aria-hidden="true" className="w-full flex flex-col gap-6">
        {showHeader && (
          <header className="w-full flex flex-col gap-4">
            <div className="py-2 border-t-2 border-b border-(--ds-border-ink) flex items-center justify-between gap-2">
              <Skeleton variant="text" className="!w-32 !h-3" />
              <Skeleton variant="text" className="!w-36 !h-3" />
            </div>

            <div className="ds-article-width flex flex-col gap-3 pt-1">
              <div className="flex flex-col gap-2 max-w-[16ch] w-full">
                <Skeleton variant="text" className="!h-10 !w-full" />
                <Skeleton variant="text" className="!h-10 !w-3/4" />
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <Skeleton variant="text" className="!h-4 !w-full" />
                <Skeleton variant="text" className="!h-4 !w-5/6" />
              </div>

              <div className="flex items-center gap-5 pt-1">
                <Skeleton variant="text" className="!h-4 !w-24" />
                <Skeleton variant="text" className="!h-4 !w-24" />
              </div>
            </div>
          </header>
        )}

        <div className="ds-article-width flex flex-col gap-6">
          <Divider variant="double" />

          <ArticleBodySkeleton showImage />

          {showFooter && (
            <footer className="pt-2 flex flex-col gap-4">
              <Divider variant="hairline" label="Keywords" />
              <div className="flex flex-wrap gap-2">
                <Skeleton variant="text" className="!h-6 !w-16 !rounded-[var(--ds-radius-xs)]" />
                <Skeleton variant="text" className="!h-6 !w-14 !rounded-[var(--ds-radius-xs)]" />
                <Skeleton variant="text" className="!h-6 !w-20 !rounded-[var(--ds-radius-xs)]" />
                <Skeleton variant="text" className="!h-6 !w-24 !rounded-[var(--ds-radius-xs)]" />
                <Skeleton variant="text" className="!h-6 !w-16 !rounded-[var(--ds-radius-xs)]" />
              </div>
            </footer>
          )}
        </div>

        {showFooter && (
          <div className="w-full pt-5 mt-2 border-t border-(--ds-border-subtle) flex items-start justify-between gap-4">
            <div className="flex flex-col gap-1.5 py-1">
              <Skeleton variant="text" className="!h-3 !w-16" />
              <Skeleton variant="text" className="!h-4 !w-36 sm:!w-44" />
            </div>
            <div className="flex flex-col items-end gap-1.5 py-1 ml-auto">
              <Skeleton variant="text" className="!h-3 !w-12" />
              <Skeleton variant="text" className="!h-4 !w-36 sm:!w-44" />
            </div>
          </div>
        )}
        </div>
      </div>
    </PaperSheet>
  );
}
