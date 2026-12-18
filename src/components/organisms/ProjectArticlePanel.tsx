import { RefObject, useCallback, useEffect } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ArticleType, ProjectType } from "../../data/datatypes";
import { getDocumentFromId } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import { ProjectArticleSheet } from "./ProjectArticleSheet";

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

  const fetchProject = useCallback(async () => {
    const result = await getDocumentFromId(firebaseAppContext, "projects", projectId);
    return result ? ({ id: result.id, ...result.data } as ProjectType) : null;
  }, [firebaseAppContext, projectId]);

  const fetchArticle = useCallback(async () => {
    const result = await getDocumentFromId(firebaseAppContext, "articles", projectId);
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
    />
  );
}
