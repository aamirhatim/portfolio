import { RefObject, useCallback, useEffect } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import { ArticleNavLink, ProjectArticleSheet } from "./ProjectArticleSheet";

export interface ProjectArticlePanelProps {
  projectId: string;
  initialProject?: ProjectType;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  previousProject?: ArticleNavLink | null;
  nextProject?: ArticleNavLink | null;
}

/**
 * Firebase-connected editorial article viewer for `/projects/:projectId`.
 * Loads project metadata and public Firestore article blocks with in-memory caching
 * (silently treating private drafts as unavailable), then renders through `ProjectArticleSheet`.
 */
export function ProjectArticlePanel({
  projectId,
  initialProject,
  headingRef,
  previousProject = null,
  nextProject = null,
}: ProjectArticlePanelProps) {
  const firebaseAppContext = useFirebaseAppContext();

  const fetchProject = useCallback(async () => {
    const result = await getDocumentFromId(firebaseAppContext, "projects", projectId);
    return result ? ({ id: result.id, ...result.data } as ProjectType) : null;
  }, [firebaseAppContext, projectId]);

  const fetchArticle = useCallback(async () => {
    const result = await getDocumentFromId(firebaseAppContext, "articles", projectId, {
      nullOnPermissionDenied: true,
    });
    if (!result) return null;
    const data = result.data as ArticleType;
    return data.public ? data : null;
  }, [firebaseAppContext, projectId]);

  const { data: project = null, isLoading: isLoadingProject } = useCachedQuery<ProjectType | null>(
    `project:${projectId}`,
    fetchProject,
    { initialData: initialProject }
  );

  const { data: article = null, isLoading: isLoadingArticle } = useCachedQuery<ArticleType | null>(
    `article:${projectId}`,
    fetchArticle
  );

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
      fullBleedMobile
      previousProject={previousProject}
      nextProject={nextProject}
    />
  );
}
