import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ProjectHighlightEntry, ProjectHighlightList, TabItem, Tabs } from "../../design/components";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import {
  fetchAllProjects,
  MAX_SPOTLIGHT_PROJECTS,
  QUERY_KEYS,
  selectSpotlightProjects,
} from "../../lib/portfolioQueries";
import { isModifiedClick } from "../../lib/siteNavigation";
import { ArticleSheetSkeleton } from "../organisms/ArticleSheetSkeleton";
import type { ArticleNavLink } from "../organisms/ProjectArticleSheet";
import type { HomeSplitOutletContext } from "../templates/HomeSplitLayout";

type ProjectTabId = "selected" | "projects" | "archive";

function getProjectBucket(
  project?: { archived?: boolean; spotlight?: boolean }
): ProjectTabId {
  if (project?.archived) return "archive";
  if (project?.spotlight) return "selected";
  return "projects";
}

const PROJECT_TABS: TabItem<ProjectTabId>[] = [
  { id: "selected", label: "Selected Work" },
  { id: "projects", label: "Projects" },
  { id: "archive", label: "Archive" },
];

const EMPTY_MESSAGES: Record<ProjectTabId, string> = {
  selected: "No selected work yet.",
  projects: "No projects available.",
  archive: "No archived projects yet.",
};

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
 * `/` (`highlightsOnly`), `/projects`, and `/projects/:projectId` inside `HomeSplitLayout`.
 * Shares the single `projects:all` cache entry across both Home and Projects views.
 */
export function ProjectsPage({ highlightsOnly = false }: ProjectsPageProps) {
  const firebaseAppContext = useFirebaseAppContext();
  const location = useLocation();
  const navigate = useNavigate();
  const { projectId } = useParams<{ projectId?: string }>();
  const outletContext = useOutletContext<HomeSplitOutletContext | null>();
  const isClosingArticle = Boolean(outletContext?.isClosingArticle);

  const isArticleOpen = Boolean(projectId);
  const articleHeadingRef = useRef<HTMLHeadingElement>(null);
  const listRailRef = useRef<HTMLDivElement>(null);
  const baseId = useId();

  const [selectedTab, setSelectedTab] = useState<ProjectTabId | null>(null);

  const fetchProjects = useCallback(
    () => fetchAllProjects(firebaseAppContext),
    [firebaseAppContext]
  );

  const { data: allProjects = [], isLoading } = useCachedQuery(
    QUERY_KEYS.allProjects,
    fetchProjects
  );

  const spotlightProjects = useMemo(
    () => selectSpotlightProjects(allProjects),
    [allProjects]
  );

  const selectedProject = useMemo(
    () => allProjects.find((p) => p.id === projectId),
    [allProjects, projectId]
  );

  const activeTab: ProjectTabId = selectedTab ?? getProjectBucket(selectedProject);

  const categorizedProjects = useMemo(
    () => ({
      selected: spotlightProjects,
      projects: allProjects.filter((p) => !p.archived && !p.spotlight),
      archive: allProjects.filter((p) => Boolean(p.archived)),
    }),
    [allProjects, spotlightProjects]
  );

  const visibleProjects = highlightsOnly ? spotlightProjects : categorizedProjects[activeTab];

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

    const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
    const focusDelay = isDesktop && staggerEnter ? 430 : 40;
    const focusTimer = window.setTimeout(() => {
      articleHeadingRef.current?.focus({ preventScroll: true });
    }, focusDelay);

    return () => window.clearTimeout(focusTimer);
  }, [projectId, staggerEnter]);

  const handleTabSelect = (tab: ProjectTabId) => {
    setSelectedTab(tab);
    listRailRef.current?.scrollTo({ top: 0, behavior: "instant" });
  };

  const projectItems = useMemo<ProjectHighlightEntry[]>(
    () =>
      visibleProjects.map((project) => {
        const href = `/projects/${encodeURIComponent(project.id)}`;
        return {
          id: project.id,
          title: project.title,
          subtitle: project.subtitle,
          href,
          onClick: (event) => {
            if (isModifiedClick(event)) {
              return;
            }
            event.preventDefault();
            if (projectId === project.id) return;
            if (highlightsOnly) {
              navigate(href);
              return;
            }
            navigate(href, {
              state: { staggerEnter: !isArticleOpen } satisfies ProjectNavLocationState,
            });
          },
        };
      }),
    [highlightsOnly, isArticleOpen, navigate, projectId, visibleProjects]
  );

  const { previousProject, nextProject } = useMemo<{
    previousProject: ArticleNavLink | null;
    nextProject: ArticleNavLink | null;
  }>(() => {
    if (!projectId) {
      return { previousProject: null, nextProject: null };
    }

    const orderedList = categorizedProjects[getProjectBucket(selectedProject)];
    const currentIdx = orderedList.findIndex((p) => p.id === projectId);
    if (currentIdx === -1) {
      return { previousProject: null, nextProject: null };
    }

    const buildNavLink = (target: (typeof orderedList)[number] | undefined): ArticleNavLink | null => {
      if (!target) return null;
      const href = `/projects/${encodeURIComponent(target.id)}`;
      return {
        title: target.title,
        href,
        onClick: (event) => {
          if (isModifiedClick(event)) {
            return;
          }
          event.preventDefault();
          navigate(href, {
            state: { staggerEnter: false } satisfies ProjectNavLocationState,
          });
        },
      };
    };

    return {
      previousProject: buildNavLink(orderedList[currentIdx - 1]),
      nextProject: buildNavLink(orderedList[currentIdx + 1]),
    };
  }, [categorizedProjects, navigate, projectId, selectedProject]);

  const enterClass = staggerEnter ? "ds-sheet-enter-delayed" : "ds-sheet-enter-quick";
  const currentTabLabel = PROJECT_TABS.find((t) => t.id === activeTab)?.label ?? "Projects";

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
          className={`pointer-events-auto ds-safe-x lg:overflow-y-auto lg:overscroll-contain lg:pr-2 ds-scroll-accent lg:transition-[translate,width,margin-top,height] lg:duration-[450ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none ${
            isArticleOpen
              ? "lg:mt-24 lg:h-[calc(100dvh-6rem)] lg:w-[35%] 2xl:w-[min(35%,var(--ds-article-rail-max))] lg:translate-x-0"
              : "lg:mt-0 lg:h-dvh lg:w-[calc(50%-1.5rem)] xl:w-[calc(50%-2rem)] 2xl:w-[calc(100%-var(--ds-masthead-col)-var(--ds-split-gap))] lg:translate-x-[calc(100%+3rem)] xl:translate-x-[calc(100%+4rem)] 2xl:translate-x-[calc(var(--ds-masthead-col)+var(--ds-split-gap))]"
          }`}
        >
          <div className={isArticleOpen ? "lg:pt-[12vh] ds-safe-bottom" : "lg:pt-[24vh] ds-safe-bottom"}>
            {highlightsOnly ? (
              <div
                style={{ viewTransitionName: "home-project-header" }}
                className="mb-3 flex items-center"
              >
                <span className="py-2 border-b-2 border-transparent ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-on-accent-muted) font-medium">
                  Selected Work
                </span>
              </div>
            ) : (
              <Tabs
                items={PROJECT_TABS}
                activeId={activeTab}
                onChange={handleTabSelect}
                ariaLabel="Filter projects by category"
                surface="accent"
                selectionMode="automatic"
                idPrefix={baseId}
                showBorder={false}
                style={isArticleOpen ? undefined : { viewTransitionName: "projects-tabs" }}
                className="mb-3"
              />
            )}

            <div
              id={highlightsOnly ? undefined : `${baseId}-panel`}
              role={highlightsOnly ? undefined : "tabpanel"}
              aria-labelledby={highlightsOnly ? undefined : `${baseId}-tab-${activeTab}`}
            >
              <ProjectHighlightList
                surface="accent"
                isLoading={isLoading}
                skeletonCount={highlightsOnly ? MAX_SPOTLIGHT_PROJECTS : 6}
                items={projectItems}
                activeId={projectId}
                ariaLabel={highlightsOnly ? "Selected Work" : currentTabLabel}
                emptyMessage={highlightsOnly ? EMPTY_MESSAGES.selected : EMPTY_MESSAGES[activeTab]}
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
      </div>

      {/* Right-side independently scrollable article viewer spanning full viewport height */}
      {projectId && (
        <div
          key={projectId}
          data-testid="project-article-view"
          className={`relative z-10 w-full flex-1 flex flex-col lg:block lg:ml-[35%] lg:w-[65%] 2xl:ml-[min(35%,var(--ds-article-rail-max))] 2xl:w-[calc(100%-min(35%,var(--ds-article-rail-max)))] lg:h-dvh lg:overflow-y-auto lg:overscroll-contain ds-scroll-accent lg:pl-10 xl:pl-12 lg:pr-2 ${
            isClosingArticle ? "ds-sheet-exit pointer-events-none" : enterClass
          }`}
        >
          <div className="w-full flex-1 flex flex-col lg:flex-none lg:min-h-full pt-2 pb-0 lg:pt-[14vh] lg:pb-0">
            <Suspense fallback={<ArticleSheetSkeleton showHeader showFooter fullBleedMobile />}>
              <ProjectArticlePanel
                projectId={projectId}
                initialProject={selectedProject}
                headingRef={articleHeadingRef}
                previousProject={previousProject}
                nextProject={nextProject}
              />
            </Suspense>
          </div>
        </div>
      )}
    </div>
  );
}
