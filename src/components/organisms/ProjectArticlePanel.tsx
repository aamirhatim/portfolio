import { RefObject, useEffect, useMemo, useState } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import {
  ActionLink,
  Badge,
  Callout,
  Divider,
  Skeleton,
} from "../../design/components";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { ArticleBlockRenderer } from "../molecules/ArticleBlockRenderer";

const ARTICLE_TIMEOUT_MS = 4500;

const cachedProjectById = new Map<string, ProjectType | null>();
const cachedArticleById = new Map<string, ArticleType | null>();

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

export interface ProjectArticlePanelProps {
  projectId: string;
  initialProject?: ProjectType;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

/**
 * Archival paper article viewer sheet for `/projects/:projectId`.
 * Loads project metadata and public Firestore article blocks with in-memory caching.
 */
export function ProjectArticlePanel({
  projectId,
  initialProject,
  headingRef,
}: ProjectArticlePanelProps) {
  const firebaseAppContext = useFirebaseAppContext();

  const [fetchedProject, setFetchedProject] = useState<{
    id: string;
    data: ProjectType | null;
  } | null>(null);
  const [fetchedArticle, setFetchedArticle] = useState<{
    id: string;
    data: ArticleType | null;
  } | null>(null);

  if (initialProject) {
    cachedProjectById.set(projectId, initialProject);
  }

  const project =
    initialProject ??
    (fetchedProject?.id === projectId
      ? fetchedProject.data
      : cachedProjectById.get(projectId) ?? null);

  const article =
    fetchedArticle?.id === projectId
      ? fetchedArticle.data
      : cachedArticleById.get(projectId) ?? null;

  const isLoadingProject =
    !initialProject &&
    !cachedProjectById.has(projectId) &&
    fetchedProject?.id !== projectId;

  const isLoadingArticle =
    !cachedArticleById.has(projectId) && fetchedArticle?.id !== projectId;

  // Fetch project metadata if not supplied (e.g., direct URL navigation to /projects/:projectId)
  useEffect(() => {
    if (initialProject || cachedProjectById.has(projectId)) return;

    let active = true;
    let timeoutId: number | undefined;

    const docPromise = getDocumentFromId(firebaseAppContext, "projects", projectId);
    const timeoutPromise = new Promise<"timeout">((resolve) => {
      timeoutId = window.setTimeout(() => resolve("timeout"), ARTICLE_TIMEOUT_MS);
    });

    Promise.race([docPromise, timeoutPromise])
      .then((result) => {
        if (!active) return;
        const resolved =
          result && result !== "timeout"
            ? ({ id: result.id, ...result.data } as ProjectType)
            : null;
        if (result !== "timeout") {
          cachedProjectById.set(projectId, resolved);
        }
        setFetchedProject({ id: projectId, data: resolved });
      })
      .catch((err) => {
        console.error(`Failed to load project ${projectId}:`, err);
        if (active) {
          setFetchedProject({ id: projectId, data: null });
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      });

    return () => {
      active = false;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [firebaseAppContext, initialProject, projectId]);

  // Fetch public article document from Firestore
  useEffect(() => {
    if (cachedArticleById.has(projectId)) return;

    let active = true;
    let timeoutId: number | undefined;

    const docPromise = getDocumentFromId(firebaseAppContext, "articles", projectId);
    const timeoutPromise = new Promise<"timeout">((resolve) => {
      timeoutId = window.setTimeout(() => resolve("timeout"), ARTICLE_TIMEOUT_MS);
    });

    Promise.race([docPromise, timeoutPromise])
      .then((result) => {
        if (!active) return;
        let resolved: ArticleType | null = null;
        if (result && result !== "timeout") {
          const data = result.data as ArticleType;
          if (data.public) {
            resolved = data;
          }
          cachedArticleById.set(projectId, resolved);
        }
        setFetchedArticle({ id: projectId, data: resolved });
      })
      .catch((err) => {
        console.error(`Failed to fetch article for ${projectId}:`, err);
        if (active) {
          setFetchedArticle({ id: projectId, data: null });
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      });

    return () => {
      active = false;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [firebaseAppContext, projectId]);

  useEffect(() => {
    document.title = project?.title
      ? `Aamir Husain | ${project.title}`
      : "Aamir Husain | Projects";
  }, [project?.title]);

  const sortedBlocks = useMemo(() => {
    if (!article?.blocks) return [];
    return [...article.blocks].sort((a, b) => a.order - b.order);
  }, [article]);

  const safeCodeUrl = getSafeExternalUrl(project?.code);
  const safeVideoUrl = getSafeExternalUrl(project?.video);
  const displayDate = project?.publishDate || article?.publishDate;

  return (
    <article
      aria-labelledby="project-article-title"
      className="w-full rounded-[var(--ds-radius-md)] bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-lift)] px-6 py-7 sm:px-10 sm:py-10"
    >
      <div className="mx-auto w-full max-w-[65ch] flex flex-col gap-6">
        {isLoadingProject && !project ? (
          <header aria-busy="true" className="flex flex-col gap-3">
            <Skeleton variant="text" className="!w-28" />
            <Skeleton variant="text" className="!h-10 !w-3/4" />
            <Skeleton variant="text" className="!w-5/6" />
          </header>
        ) : !project && !isLoadingArticle && !article ? (
          <Callout variant="warning" title="Project not found">
            The requested project could not be found or is unavailable.
          </Callout>
        ) : (
          <header className="flex flex-col gap-3">
            {displayDate && (
              <span className="ds-font-mono text-xs uppercase tracking-[0.12em] text-(--ds-accent-text)">
                {displayDate}
              </span>
            )}

            <h1
              id="project-article-title"
              ref={headingRef}
              tabIndex={-1}
              className="ds-font-display text-[clamp(2.25rem,1.8rem+1.8vw,3.5rem)] font-normal leading-[0.95] tracking-[0.02em] text-(--ds-ink-primary) m-0 break-words focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-text) rounded-[var(--ds-radius-xs)] w-fit"
            >
              {project?.title ?? "Untitled Project"}
            </h1>

            {project?.subtitle && (
              <p className="ds-font-serif text-[length:var(--ds-text-lead)] leading-relaxed text-(--ds-ink-secondary) m-0">
                {project.subtitle}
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
          </header>
        )}

        <Divider variant="hairline" />

        {isLoadingArticle ? (
          <div aria-busy="true" className="flex flex-col gap-5 py-2">
            <div className="flex flex-col gap-2.5">
              <Skeleton variant="text" className="!w-full" />
              <Skeleton variant="text" className="!w-11/12" />
              <Skeleton variant="text" className="!w-4/5" />
            </div>
            <Skeleton variant="block" className="!h-44" />
            <div className="flex flex-col gap-2.5">
              <Skeleton variant="text" className="!w-full" />
              <Skeleton variant="text" className="!w-5/6" />
              <Skeleton variant="text" className="!w-2/3" />
            </div>
          </div>
        ) : article && sortedBlocks.length > 0 ? (
          <div className="flex flex-col gap-5">
            {sortedBlocks.map((block, idx) => (
              <ArticleBlockRenderer key={`${block.order}-${idx}`} block={block} />
            ))}
          </div>
        ) : (
          <Callout variant="editorial" title="Write-up coming soon">
            {project?.description ? (
              <p className="m-0 mb-2">{project.description}</p>
            ) : null}
            <p className="m-0">
              There isn&apos;t a published write-up for this project yet. If you&apos;d like to
              learn more about how it was built, please reach out!
            </p>
          </Callout>
        )}

        {project?.skills && project.skills.length > 0 && (
          <>
            <Divider variant="hairline" />
            <footer className="flex flex-col gap-3">
              <span className="ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-ink-muted)">
                Keywords &amp; Stack
              </span>
              <div className="flex flex-wrap gap-2">
                {project.skills.map((skill) => (
                  <Badge key={skill} variant="neutral" size="sm">
                    {skill}
                  </Badge>
                ))}
              </div>
            </footer>
          </>
        )}
      </div>
    </article>
  );
}
