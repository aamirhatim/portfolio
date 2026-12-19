import {
  KeyboardEvent,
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
import { orderBy, where } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ProjectType } from "../../data/datatypes";
import { ProjectHighlightEntry, ProjectHighlightList } from "../../design/components";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import { ArticleSheetSkeleton } from "../organisms/ArticleSheetSkeleton";

const MAX_SPOTLIGHT_PROJECTS = 6;

type ProjectTabId = "selected" | "projects" | "archive";

const PROJECT_TABS: { id: ProjectTabId; label: string }[] = [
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
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const baseId = useId();

  const [selectedTab, setSelectedTab] = useState<ProjectTabId | null>(null);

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

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === projectId),
    [projectId, projects]
  );

  const activeTab: ProjectTabId =
    selectedTab ?? (selectedProject?.archived ? "archive" : "projects");

  const categorizedProjects = useMemo(
    () => ({
      selected: projects.filter((p) => Boolean(p.spotlight)),
      projects: projects.filter((p) => !p.archived),
      archive: projects.filter((p) => Boolean(p.archived)),
    }),
    [projects]
  );

  const visibleProjects = highlightsOnly ? projects : categorizedProjects[activeTab];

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

  const handleTabSelect = (tab: ProjectTabId) => {
    setSelectedTab(tab);
    listRailRef.current?.scrollTo({ top: 0, behavior: "instant" });
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const keyOffsets: Record<string, number> = {
      ArrowRight: (idx + 1) % PROJECT_TABS.length,
      ArrowLeft: (idx - 1 + PROJECT_TABS.length) % PROJECT_TABS.length,
      Home: 0,
      End: PROJECT_TABS.length - 1,
    };

    const targetIdx = keyOffsets[event.key];
    if (targetIdx === undefined) return;

    event.preventDefault();
    const targetTab = PROJECT_TABS[targetIdx];
    handleTabSelect(targetTab.id);
    tabRefs.current[targetTab.id]?.focus();
  };

  const projectItems = useMemo<ProjectHighlightEntry[]>(
    () =>
      visibleProjects.map((project) => ({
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
    [highlightsOnly, isArticleOpen, navigate, projectId, visibleProjects]
  );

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
          className={`pointer-events-auto h-[calc(100dvh-24rem)] min-h-[16rem] overflow-y-auto overscroll-contain pr-2 ds-scroll-accent lg:transition-[translate,width,margin-top,height] lg:duration-[450ms] lg:ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0 ${
            isArticleOpen
              ? "lg:mt-24 lg:h-[calc(100dvh-6rem)] lg:w-[35%] lg:translate-x-0 lg:delay-0"
              : "lg:mt-0 lg:h-dvh lg:w-[calc(50%-1.5rem)] xl:w-[calc(50%-2rem)] lg:translate-x-[calc(100%+3rem)] xl:translate-x-[calc(100%+4rem)] lg:delay-0"
          }`}
        >
          <div className={isArticleOpen ? "lg:pt-[12vh] pb-8" : "lg:pt-[24vh] pb-8"}>
            {highlightsOnly ? (
              <div
                style={{ viewTransitionName: "home-project-header" }}
                className="mb-3 flex items-center border-b border-(--ds-raw-bg-surface-light)/25 pb-px"
              >
                <span className="py-2 border-b-2 border-transparent -mb-px ds-font-mono text-[11px] uppercase tracking-[0.14em] text-(--ds-raw-bg-surface-light)/85 font-semibold">
                  Selected Work
                </span>
              </div>
            ) : (
              <div
                role="tablist"
                aria-label="Filter projects by category"
                style={isArticleOpen ? undefined : { viewTransitionName: "projects-tabs" }}
                className="mb-3 flex items-center gap-3 sm:gap-5 overflow-x-auto border-b border-(--ds-raw-bg-surface-light)/25 pb-px"
              >
                {PROJECT_TABS.map((tab, idx) => {
                  const isSelected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[tab.id] = el;
                      }}
                      type="button"
                      role="tab"
                      id={`${baseId}-tab-${tab.id}`}
                      aria-selected={isSelected}
                      aria-controls={`${baseId}-panel`}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => handleTabSelect(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className={`relative py-2 bg-transparent border-0 border-b-2 -mb-px ds-font-mono text-[11px] uppercase tracking-[0.11em] whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-(--ds-raw-bg-surface-light) ${
                        isSelected
                          ? "text-(--ds-raw-bg-surface-light) border-(--ds-raw-bg-surface-light) font-semibold"
                          : "text-(--ds-raw-bg-surface-light)/65 border-transparent hover:text-(--ds-raw-bg-surface-light)"
                      }`}
                    >
                      {tab.label}
                      {!isLoading && (
                        <span className="ml-1.5 opacity-75 ds-tabular">
                          ({categorizedProjects[tab.id].length})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <div
              id={highlightsOnly ? undefined : `${baseId}-panel`}
              role={highlightsOnly ? undefined : "tabpanel"}
              aria-labelledby={highlightsOnly ? undefined : `${baseId}-tab-${activeTab}`}
            >
              <ProjectHighlightList
                surface="accent"
                isLoading={isLoading}
                skeletonCount={highlightsOnly ? 4 : 6}
                items={projectItems}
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
