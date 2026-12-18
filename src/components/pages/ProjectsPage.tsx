import { lazy, Suspense, useCallback, useEffect, useMemo, useRef } from "react";
import { useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import { orderBy, where } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ProjectType } from "../../data/datatypes";
import { ProjectHighlightEntry, ProjectHighlightList } from "../../design/components";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import { ArticleSheetSkeleton } from "../organisms/ArticleSheetSkeleton";

const MAX_SPOTLIGHT_PROJECTS = 6;

const ProjectArticlePanel = lazy(() =>
  import("../organisms/ProjectArticlePanel").then((m) => ({
    default: m.ProjectArticlePanel,
  }))
);

export interface ProjectsPageProps {
  /** Renders only spotlight project highlights (used on `/`) with identical rail positioning. */
  highlightsOnly?: boolean;
}

interface ProjectNavLocationState {
  staggerEnter?: boolean;
}

/**
 * Shared project list rail and lazy-loaded article viewer rendered on
 * `/` (`highlightsOnly`), `/projects`, and `/projects/:projectId` inside HomeSplitLayout.
 */
export function ProjectsPage({ highlightsOnly = false }: ProjectsPageProps) {
  const firebaseAppContext = useFirebaseAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const outletContext = useOutletContext<{ isClosingArticle?: boolean } | null>();
  const isClosingArticle = Boolean(outletContext?.isClosingArticle);

  const isArticleOpen = Boolean(projectId);
  const articleHeadingRef = useRef<HTMLHeadingElement>(null);
  const listRailRef = useRef<HTMLDivElement>(null);

  const fetchProjects = useCallback(async () => {
    const constraints = highlightsOnly
      ? [where("spotlight", "==", true), orderBy("publishDate", "desc")]
      : [orderBy("publishDate", "desc")];
    const docs = await getDocumentsFromCollection(
      firebaseAppContext,
      "projects",
      constraints
    );
    const list = (docs || []).map((d) => ({ id: d.id, ...d.data }) as ProjectType);
    return highlightsOnly ? list.slice(0, MAX_SPOTLIGHT_PROJECTS) : list;
  }, [firebaseAppContext, highlightsOnly]);

  const { data: projects = [], isLoading } = useCachedQuery(
    highlightsOnly ? "projects:spotlight" : "projects:all",
    fetchProjects
  );

  const staggerEnter = Boolean(
    (location.state as ProjectNavLocationState | null)?.staggerEnter
  );

  // Reset scroll to top and focus heading cleanly when opening/switching/exiting projects
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });

    if (!projectId) {
      listRailRef.current?.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }

    const focusDelay = staggerEnter ? 430 : 40;
    const focusTimer = window.setTimeout(() => {
      articleHeadingRef.current?.focus({ preventScroll: true });
    }, focusDelay);

    return () => window.clearTimeout(focusTimer);
  }, [projectId, staggerEnter]);

  const projectItems = useMemo<ProjectHighlightEntry[]>(
    () =>
      projects.map((project) => ({
        id: project.id,
        title: project.title,
        subtitle: project.subtitle,
        href: `/projects/${project.id}`,
        onClick: (event) => {
          event.preventDefault();
          if (projectId === project.id) return;
          if (highlightsOnly) {
            navigate(`/projects/${project.id}`);
            return;
          }
          navigate(`/projects/${project.id}`, {
            state: { staggerEnter: !isArticleOpen } satisfies ProjectNavLocationState,
          });
        },
      })),
    [highlightsOnly, isArticleOpen, navigate, projectId, projects]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projectId, projects]
  );

  const enterClass = staggerEnter ? "ds-sheet-enter-delayed" : "ds-sheet-enter-quick";

  return (
    <div className="relative w-full flex-1 flex flex-col lg:block lg:h-dvh lg:overflow-hidden">
      {/* Left/right gliding project list rail */}
      <div
        className={`lg:absolute lg:inset-0 w-full lg:pointer-events-none z-20 ${
          isArticleOpen ? "hidden lg:block" : ""
        }`}
      >
        <div
          ref={listRailRef}
          data-testid="projects-list-rail"
          className={`pointer-events-auto h-[calc(100dvh-24rem)] min-h-[16rem] overflow-y-auto overscroll-contain pr-2 ds-scroll-accent lg:transition-[translate,width,margin-top,height] lg:duration-[450ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0 ${
            isArticleOpen
              ? "lg:mt-24 lg:h-[calc(100dvh-6rem)] lg:w-[35%] lg:translate-x-0 lg:delay-0"
              : "lg:mt-0 lg:h-dvh lg:w-[calc(50%-1.5rem)] xl:w-[calc(50%-2rem)] lg:translate-x-[calc(100%+3rem)] xl:translate-x-[calc(100%+4rem)] lg:delay-0"
          }`}
        >
          <div className={isArticleOpen ? "lg:pt-[12vh] pb-8" : "lg:pt-[24vh] pb-8"}>
            <ProjectHighlightList
              surface="accent"
              isLoading={isLoading}
              skeletonCount={highlightsOnly ? 4 : 6}
              items={projectItems}
              ariaLabel={highlightsOnly ? "Project highlights" : "All projects"}
              emptyMessage="No projects available."
              itemViewTransitionPrefix={
                highlightsOnly
                  ? "home-project"
                  : isArticleOpen
                    ? undefined
                    : "all-project"
              }
              itemViewTransitionMax={highlightsOnly ? MAX_SPOTLIGHT_PROJECTS : 10}
            />
          </div>
        </div>
      </div>

      {/* Right-side independently scrollable article viewer spanning full viewport height */}
      {projectId && (
        <div
          key={projectId}
          data-testid="project-article-view"
          className={`relative z-10 w-full flex-1 flex flex-col lg:block lg:ml-[35%] lg:w-[65%] lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pl-10 xl:pl-12 lg:pr-2 ${
            isClosingArticle ? "ds-sheet-exit pointer-events-none" : enterClass
          }`}
        >
          <div className="w-full flex-1 flex flex-col lg:flex-none lg:min-h-full pt-2 pb-0 lg:pt-[calc(6rem+12vh)] lg:pb-0">
            <Suspense fallback={<ArticleSheetSkeleton showHeader showFooter />}>
              <ProjectArticlePanel
                projectId={projectId}
                initialProject={selectedProject}
                headingRef={articleHeadingRef}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
