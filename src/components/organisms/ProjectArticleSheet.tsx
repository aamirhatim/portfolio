import { RefObject, useMemo } from "react";
import { ArticleType, ProjectType } from "../../data/datatypes";
import {
  ActionLink,
  Badge,
  Callout,
  Divider,
  Skeleton,
} from "../../design/components";
import { getSurfaceGrainProps, GrainLevel } from "../../design/tokens/grain";
import { ArticleBlockRenderer } from "../molecules/ArticleBlockRenderer";
import { ArticleBodySkeleton, ArticleSheetSkeleton } from "./ArticleSheetSkeleton";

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

export interface ProjectArticleSheetProps {
  project: ProjectType | null;
  article: ArticleType | null;
  isLoadingProject?: boolean;
  isLoadingArticle?: boolean;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  grain?: GrainLevel;
  titleId?: string;
  className?: string;
}

/**
 * Newspaper-styled editorial article sheet shared between the live `/projects/:projectId`
 * view and Storybook specimens.
 */
export function ProjectArticleSheet({
  project,
  article,
  isLoadingProject = false,
  isLoadingArticle = false,
  headingRef,
  grain = "low",
  titleId = "project-article-title",
  className = "",
}: ProjectArticleSheetProps) {
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    grain,
    "surface",
    true
  );

  const sortedBlocks = useMemo(() => {
    if (!article?.blocks) return [];
    return [...article.blocks].sort((a, b) => a.order - b.order);
  }, [article]);

  const safeCodeUrl = getSafeExternalUrl(project?.code);
  const safeVideoUrl = getSafeExternalUrl(project?.video);
  const displayDate = project?.publishDate || article?.publishDate;
  const hasFullWriteup = Boolean(article && sortedBlocks.length > 0);

  if (isLoadingProject && !project && isLoadingArticle) {
    return (
      <ArticleSheetSkeleton
        grain={grain}
        showHeader
        showFooter
        className={className}
      />
    );
  }

  return (
    <article
      aria-labelledby={titleId}
      {...grainAttrs}
      className={`w-full rounded-[var(--ds-radius-md)] bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-lift)] px-6 py-7 sm:px-10 sm:py-9 lg:px-12 lg:py-10 ${grainClass} ${className}`}
    >
      <div className="mx-auto w-full max-w-[65ch] flex flex-col gap-6">
        {isLoadingProject && !project ? (
          <header aria-busy="true" className="flex flex-col gap-4">
            <div className="py-2 border-t-2 border-b border-(--ds-border-ink) flex items-center justify-between gap-2">
              <Skeleton variant="text" className="!w-32 !h-3" />
              <Skeleton variant="text" className="!w-36 !h-3" />
            </div>
            <div className="flex flex-col gap-2 pt-1 max-w-[16ch] w-full">
              <Skeleton variant="text" className="!h-10 !w-full" />
              <Skeleton variant="text" className="!h-10 !w-3/4" />
            </div>
            <Skeleton variant="text" className="!h-4 !w-11/12" />
          </header>
        ) : !project && !isLoadingArticle && !article ? (
          <Callout variant="warning" title="Project not found">
            The requested project could not be found or is unavailable.
          </Callout>
        ) : (
          <header className="flex flex-col gap-4">
            {/* Editorial newspaper dateline strip matching Storybook masthead */}
            <div className="py-2 border-t-2 border-b border-(--ds-border-ink) flex flex-wrap items-center justify-between gap-2 ds-font-mono text-xs uppercase tracking-[0.12em] text-(--ds-ink-muted)">
              <span>
                {displayDate ? `ARTICLE // ${displayDate}` : "ARTICLE"}
              </span>
              {project?.subtitle && (
                <span className="text-(--ds-accent-text)">
                  {project.subtitle}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-3 pt-1">
              <h1
                id={titleId}
                ref={headingRef}
                tabIndex={-1}
                className="ds-font-serif text-[clamp(2.1rem,1.65rem+1.8vw,3.15rem)] font-semibold leading-[1.06] tracking-tight text-(--ds-ink-primary) m-0 break-words focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-text) rounded-[var(--ds-radius-xs)] w-fit max-w-[16ch]"
              >
                {project?.title ?? "Untitled Project"}
              </h1>

              {project?.description && (
                <p className="ds-font-serif text-[length:var(--ds-text-lead)] leading-relaxed text-(--ds-ink-secondary) m-0">
                  {project.description}
                </p>
              )}

              {(safeCodeUrl || safeVideoUrl) && (
                <div className="flex flex-wrap items-center gap-5 pt-1">
                  {safeCodeUrl && (
                    <ActionLink variant="cta" surface="paper" href={safeCodeUrl} external>
                      Source Code
                    </ActionLink>
                  )}
                  {safeVideoUrl && (
                    <ActionLink variant="cta" surface="paper" href={safeVideoUrl} external>
                      Video Demo
                    </ActionLink>
                  )}
                </div>
              )}
            </div>
          </header>
        )}

        <Divider variant="double" />

        {isLoadingArticle ? (
          <ArticleBodySkeleton showImage />
        ) : hasFullWriteup ? (
          <div className="flex flex-col gap-5">
            {sortedBlocks.map((block, idx) => (
              <ArticleBlockRenderer key={`${block.order}-${idx}`} block={block} />
            ))}
          </div>
        ) : (
          <Callout variant="editorial" title="Full Write-Up Pending">
            A detailed engineering case study for this project hasn&apos;t been published yet.
            Reach out directly if you&apos;d like to walk through the architecture or source code.
          </Callout>
        )}

        {project?.skills && project.skills.length > 0 && (
          <footer className="pt-2 flex flex-col gap-4">
            <Divider variant="hairline" label="Keywords" />
            <div className="flex flex-wrap gap-2">
              {project.skills.map((skill) => (
                <Badge key={skill} variant="neutral" size="sm">
                  {skill}
                </Badge>
              ))}
            </div>
            <div className="pt-3 border-t border-(--ds-border-subtle) flex flex-wrap items-center justify-between gap-2 ds-font-mono text-[11px] uppercase tracking-[0.12em] text-(--ds-ink-muted)">
              <span>{project.title}</span>
            </div>
          </footer>
        )}
      </div>
    </article>
  );
}
