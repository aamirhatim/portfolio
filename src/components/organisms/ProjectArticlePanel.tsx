import { RefObject, useEffect, useState } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { ProjectArticleSheet } from "./ProjectArticleSheet";

const ARTICLE_TIMEOUT_MS = 4500;

const cachedProjectById = new Map<string, ProjectType | null>();
const cachedArticleById = new Map<string, ArticleType | null>();

export interface ProjectArticlePanelProps {
  projectId: string;
  initialProject?: ProjectType;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

/**
 * Firebase-connected editorial article viewer for `/projects/:projectId`.
 * Loads project metadata and public Firestore article blocks with in-memory caching,
 * then renders through the shared ProjectArticleSheet organism.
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

  return (
    <ProjectArticleSheet
      project={project}
      article={article}
      isLoadingProject={isLoadingProject}
      isLoadingArticle={isLoadingArticle}
      headingRef={headingRef}
    />
  );
}
