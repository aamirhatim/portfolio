import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ProjectType } from "../../data/datatypes";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { ProjectHighlightEntry, ProjectHighlightList } from "../../design/components";
import { GithubContributionTracker } from "../organisms/GithubContributionTracker";
import { ProjectArticlePanel } from "../organisms/ProjectArticlePanel";

const PROJECTS_TIMEOUT_MS = 4500;

// Cache full project list in memory so navigating back renders synchronously in view transitions
let cachedAllProjects: ProjectType[] | null = null;

interface ProjectNavLocationState {
  staggerEnter?: boolean;
}

/**
 * Projects archive and full-page article viewer rendered at `/projects` and `/projects/:projectId`
 * inside HomeSplitLayout.
 */
export function ProjectsPage() {
  const firebaseAppContext = useFirebaseAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const outletContext = useOutletContext<{ isClosingArticle?: boolean } | null>();
  const isClosingArticle = Boolean(outletContext?.isClosingArticle);

  const isArticleOpen = Boolean(projectId);
  const articleHeadingRef = useRef<HTMLHeadingElement>(null);
  const listRailRef = useRef<HTMLDivElement>(null);

  const [projects, setProjects] = useState<ProjectType[]>(
    () => cachedAllProjects ?? []
  );
  const [isLoading, setIsLoading] = useState(() => cachedAllProjects === null);

  useEffect(() => {
    if (cachedAllProjects !== null) return;

    let active = true;
    let timeoutId: number | undefined;

    const queryPromise = getDocumentsFromCollection(firebaseAppContext, "projects", [
      orderBy("publishDate", "desc"),
    ]);
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutId = window.setTimeout(() => resolve(null), PROJECTS_TIMEOUT_MS);
    });

    Promise.race([queryPromise, timeoutPromise])
      .then((docs) => {
        if (!active) return;
        const list = (docs || []).map((d) => ({ id: d.id, ...d.data } as ProjectType));
        if (docs !== null) {
          cachedAllProjects = list;
        }
        setProjects(list);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load projects:", err);
        if (active) {
          setIsLoading(false);
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
      });

    return () => {
      active = false;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [firebaseAppContext]);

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
          navigate(`/projects/${project.id}`, {
            state: { staggerEnter: !isArticleOpen } satisfies ProjectNavLocationState,
          });
        },
      })),
    [isArticleOpen, navigate, projectId, projects]
  );

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projectId, projects]
  );

  const enterClass = staggerEnter
    ? "ds-article-enter-delayed"
    : "ds-article-enter-quick";

  return (
    <div className="relative w-full lg:h-dvh lg:overflow-hidden">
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
            <GithubContributionTracker
              viewTransitionName={isArticleOpen ? undefined : "projects-github"}
              className="mb-8"
            />
            <ProjectHighlightList
              surface="accent"
              activeId={projectId}
              isLoading={isLoading}
              skeletonCount={6}
              items={projectItems}
              ariaLabel="All projects"
              emptyMessage="No projects available."
              itemViewTransitionPrefix={isArticleOpen ? undefined : "all-project"}
              itemViewTransitionMax={10}
            />
          </div>
        </div>
      </div>

      {/* Right-side independently scrollable article viewer spanning full viewport height */}
      {projectId && (
        <div
          key={projectId}
          data-testid="project-article-view"
          className={`relative z-10 w-full lg:ml-[35%] lg:w-[65%] lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pl-10 xl:pl-12 lg:pr-2 ${
            isClosingArticle ? "ds-article-exit pointer-events-none" : enterClass
          }`}
        >
          <div className="w-full pt-2 pb-16 lg:pt-[calc(6rem+12vh)] lg:pb-16">
            <ProjectArticlePanel
              projectId={projectId}
              initialProject={selectedProject}
              headingRef={articleHeadingRef}
            />
          </div>
        </div>
      )}
    </div>
  );
}
