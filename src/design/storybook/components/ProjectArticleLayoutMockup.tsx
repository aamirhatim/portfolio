import { useId, useMemo, useRef, useState } from "react";
import { ArrowLeft, PanelRight, RotateCcw } from "lucide-react";
import { ActionLink, ProjectHighlightEntry, ProjectHighlightList } from "../../components";
import { ThemePreviewMode } from "./DualThemeFrame";
import { MockArticleContent } from "./MockArticleContent";
import {
  ARTICLE_LAYOUT_OPTIONS,
  ArticleLayoutVariant,
  ArticleSurfaceMode,
  MOCK_ARTICLE_PROJECTS,
} from "./projectArticleMockData";

const LOGO_PATH =
  "M511.73,311.65c0-1.17-.12-2.31-.29-3.43V22.7c0-12.24-9.92-22.16-22.16-22.16s-22.16,9.92-22.16,22.16v266.79h-188.96V22.7c0-11.47-8.72-20.91-19.9-22.05-.75-.08-1.5-.11-2.27-.11H22.72c-12.24,0-22.16,9.92-22.16,22.16v285.52c-.17,1.12-.29,2.26-.29,3.43s.12,2.31.29,3.43v174.18c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-155.45h188.96v155.45c0,12.24,9.92,22.16,22.16,22.16s22.16-9.92,22.16-22.16v-174.18c.17-1.12.29-2.26.29-3.43h0ZM219.19,139.63c0,44.25-35.87,80.12-80.12,80.12s-80.12-35.87-80.12-80.12,35.87-80.12,80.12-80.12,80.12,35.87,80.12,80.12Z";

const MOCK_INTERNAL_LINKS = [
  { label: "About", href: "#project-viewer", active: false },
  { label: "Experience", href: "#project-viewer", active: false },
  { label: "Projects", href: "#project-viewer", active: true },
] as const;

const MOCK_EXTERNAL_LINKS = [
  { label: "LinkedIn", href: "https://linkedin.com/in/aamirhatim" },
  { label: "GitHub", href: "https://github.com/aamirhatim" },
] as const;

export interface ProjectArticleLayoutMockupProps {
  themeMode: ThemePreviewMode;
}

function LayoutThumbnail({ variant }: { variant: ArticleLayoutVariant }) {
  return (
    <div
      aria-hidden="true"
      className="relative h-16 w-28 shrink-0 overflow-hidden rounded-[var(--ds-radius-xs)] border border-(--ds-raw-border-strong-light)/35 bg-(--ds-accent-solid)"
    >
      {/* Persistent AH nav dot in top-left */}
      <span className="absolute top-1.5 left-1.5 h-2 w-2 rounded-full bg-(--ds-raw-bg-surface-light)" />

      {/* Left project list skeleton lines */}
      <div className="absolute top-5 left-1.5 w-[28%] flex flex-col gap-1">
        <span className="h-1 w-full rounded-full bg-(--ds-raw-bg-surface-light)/90" />
        <span className="h-1 w-5/6 rounded-full bg-(--ds-raw-bg-surface-light)/50" />
        <span className="h-1 w-4/5 rounded-full bg-(--ds-raw-bg-surface-light)/50" />
        <span className="h-1 w-full rounded-full bg-(--ds-raw-bg-surface-light)/50" />
      </div>

      {variant === "bounded-box" && (
        <div className="absolute top-1.5 right-1.5 bottom-1.5 left-[38%] rounded-[2px] bg-(--ds-raw-bg-surface-light) border border-(--ds-raw-ink-primary-light)/15 p-1.5 flex flex-col gap-1 shadow-xs">
          <span className="h-1.5 w-2/3 rounded-xs bg-(--ds-accent-solid)/80" />
          <span className="h-1 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/25" />
          <span className="h-1 w-5/6 rounded-xs bg-(--ds-raw-ink-primary-light)/20" />
          <span className="mt-auto h-2 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/10" />
        </div>
      )}

      {variant === "page-scroll" && (
        <>
          <div className="absolute top-1.5 right-1.5 -bottom-2 left-[38%] rounded-t-[2px] bg-(--ds-raw-bg-surface-light) border border-(--ds-raw-ink-primary-light)/15 p-1.5 flex flex-col gap-1">
            <span className="h-1.5 w-2/3 rounded-xs bg-(--ds-accent-solid)/80" />
            <span className="h-1 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/25" />
            <span className="h-1 w-4/5 rounded-xs bg-(--ds-raw-ink-primary-light)/20" />
            <span className="h-1 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/20" />
          </div>
          {/* Dashed fold cue showing page continues below viewport bottom */}
          <span className="absolute inset-x-0 bottom-2.5 border-t border-dashed border-(--ds-raw-bg-surface-light)/75" />
        </>
      )}

      {variant === "flush-panel" && (
        <div className="absolute inset-y-0 right-0 left-[38%] bg-(--ds-raw-bg-surface-light) border-l border-(--ds-raw-ink-primary-light)/20 p-1.5 flex flex-col gap-1">
          <span className="h-1.5 w-2/3 rounded-xs bg-(--ds-accent-solid)/80" />
          <span className="h-1 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/25" />
          <span className="h-1 w-5/6 rounded-xs bg-(--ds-raw-ink-primary-light)/20" />
          <span className="mt-auto h-3 w-full rounded-xs bg-(--ds-raw-ink-primary-light)/12" />
        </div>
      )}
    </div>
  );
}

/**
 * Interactive Storybook simulator demonstrating the `/projects` -> `/projects/:id` transition:
 * masthead fades to a top-left AH circle nav button, project list shifts left, and three
 * candidate article viewer layouts can be compared side-by-side in real time.
 */
export function ProjectArticleLayoutMockup({
  themeMode,
}: ProjectArticleLayoutMockupProps) {
  const mastheadMaskId = useId();
  const navButtonMaskId = useId();

  const [layout, setLayout] = useState<ArticleLayoutVariant>("bounded-box");
  const [surface, setSurface] = useState<ArticleSurfaceMode>("paper");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    MOCK_ARTICLE_PROJECTS[0].id
  );

  const viewportRef = useRef<HTMLDivElement>(null);
  const articleScrollRef = useRef<HTMLDivElement>(null);
  const articleHeadingRef = useRef<HTMLHeadingElement>(null);

  const isArticleOpen = selectedProjectId !== null;
  const activeProject = useMemo(
    () => MOCK_ARTICLE_PROJECTS.find((p) => p.id === selectedProjectId) ?? null,
    [selectedProjectId]
  );

  const paperThemeClass =
    themeMode === "light"
      ? "ds-theme-light"
      : themeMode === "dark"
        ? "ds-theme-dark"
        : "";

  const handleOpenProject = (projectId: string) => {
    setSelectedProjectId(projectId);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
    if (articleScrollRef.current) {
      articleScrollRef.current.scrollTop = 0;
    }
    requestAnimationFrame(() => {
      articleHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const handleReturnToProjects = () => {
    setSelectedProjectId(null);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
  };

  const handleSelectLayout = (nextLayout: ArticleLayoutVariant) => {
    setLayout(nextLayout);
    if (viewportRef.current) {
      viewportRef.current.scrollTop = 0;
    }
    if (articleScrollRef.current) {
      articleScrollRef.current.scrollTop = 0;
    }
  };

  const projectEntries = useMemo<ProjectHighlightEntry[]>(
    () =>
      MOCK_ARTICLE_PROJECTS.map((project) => ({
        id: project.id,
        title: project.title,
        subtitle: project.subtitle,
        onClick: () => handleOpenProject(project.id),
      })),
    []
  );

  const isPageScrollOpen = isArticleOpen && layout === "page-scroll";

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Three-Candidate Anatomy Selector */}
      <div
        role="group"
        aria-label="Article viewer layout options"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        {ARTICLE_LAYOUT_OPTIONS.map((option) => {
          const active = layout === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectLayout(option.id)}
              className={`text-left rounded-[var(--ds-radius-md)] border p-4 flex flex-col gap-3 transition-colors cursor-pointer ${
                active
                  ? "border-(--ds-accent-solid) bg-(--ds-bg-surface) shadow-[var(--ds-shadow-paper)] ring-1 ring-(--ds-accent-solid)/35"
                  : "border-(--ds-border-subtle) bg-(--ds-bg-surface)/75 hover:border-(--ds-border-strong) hover:bg-(--ds-bg-surface)"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1 min-w-0">
                  <span
                    className={`ds-font-mono text-[11px] uppercase tracking-[0.12em] ${
                      active ? "text-(--ds-accent-text)" : "text-(--ds-ink-muted)"
                    }`}
                  >
                    {option.index}
                  </span>
                  <span className="ds-font-serif text-base font-semibold text-(--ds-ink-primary) leading-tight">
                    {option.title}
                  </span>
                </div>
                <LayoutThumbnail variant={option.id} />
              </div>

              <p className="ds-font-sans text-xs text-(--ds-ink-secondary) leading-relaxed m-0">
                {option.description}
              </p>

              <div className="mt-auto pt-2 border-t border-(--ds-border-subtle) flex items-center justify-between gap-2 ds-font-mono text-[11px] text-(--ds-ink-muted)">
                <span>{option.scrollBehavior}</span>
                {active && (
                  <span className="text-(--ds-accent-text) font-medium">Previewing</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* 2. Simulator Frame */}
      <div className="rounded-[var(--ds-radius-md)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) overflow-hidden shadow-[var(--ds-shadow-paper)]">
        {/* Simulator Chrome Toolbar */}
        <div className="border-b border-(--ds-border-subtle) bg-(--ds-bg-subtle)/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div aria-hidden="true" className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-(--ds-border-strong)/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-(--ds-border-strong)/70" />
              <span className="h-2.5 w-2.5 rounded-full bg-(--ds-border-strong)/70" />
            </div>

            <div className="ds-font-mono text-xs px-2.5 py-1 rounded-[var(--ds-radius-xs)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) text-(--ds-ink-secondary) truncate max-w-[340px] sm:max-w-[440px]">
              {selectedProjectId ? `/projects/${selectedProjectId}` : "/projects"}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Article Surface Toggle */}
            <div
              role="group"
              aria-label="Mockup article surface"
              className="inline-flex items-center rounded-[var(--ds-radius-sm)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) p-0.5"
            >
              <span className="ds-font-mono text-[10px] uppercase tracking-wider text-(--ds-ink-muted) px-2">
                Surface
              </span>
              {(
                [
                  { id: "paper", label: "Paper" },
                  { id: "accent", label: "Red Canvas" },
                ] as const
              ).map((opt) => {
                const active = surface === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSurface(opt.id)}
                    className={`px-2 py-1 rounded-[var(--ds-radius-xs)] text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-(--ds-accent-solid) text-(--ds-on-accent)"
                        : "text-(--ds-ink-muted) hover:text-(--ds-ink-primary)"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {isArticleOpen ? (
              <button
                type="button"
                onClick={handleReturnToProjects}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--ds-radius-xs)] border border-(--ds-border-subtle) bg-(--ds-bg-surface) hover:border-(--ds-border-strong) text-xs font-medium text-(--ds-ink-primary) transition-colors cursor-pointer"
              >
                <ArrowLeft size={13} aria-hidden="true" />
                <span>Back to /projects</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenProject(MOCK_ARTICLE_PROJECTS[0].id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[var(--ds-radius-xs)] bg-(--ds-accent-solid) hover:bg-(--ds-accent-solid-hover) text-xs font-medium text-(--ds-on-accent) transition-colors cursor-pointer"
              >
                <PanelRight size={13} aria-hidden="true" />
                <span>Open sample project</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. Simulated Live Portfolio Viewport */}
        <div
          ref={viewportRef}
          data-testid="article-mockup-viewport"
          className={`relative h-[680px] w-full ${paperThemeClass} ds-home-canvas text-(--ds-raw-bg-surface-light) ${
            isPageScrollOpen
              ? "overflow-y-auto overscroll-contain ds-scroll-accent"
              : "overflow-hidden"
          }`}
        >
          <div className="relative min-h-full w-full">
            {/* Stationary paper/accent grain locked to the simulated viewport bounds */}
            <div
              className={
                isPageScrollOpen
                  ? "sticky top-0 h-[680px] -mb-[680px] w-full pointer-events-none z-0 overflow-hidden"
                  : "absolute inset-0 pointer-events-none z-0 overflow-hidden"
              }
            >
              <div aria-hidden="true" className="ds-home-grain" />
            </div>

            {/* Hidden SVG masks with unique IDs */}
            <svg
              aria-hidden="true"
              className="absolute w-0 h-0 overflow-hidden pointer-events-none"
            >
              <defs>
                <mask id={mastheadMaskId} maskContentUnits="objectBoundingBox">
                  <rect width="1" height="1" fill="white" />
                  <g transform="translate(0.23, 0.23) scale(0.0010546875)">
                    <path d={LOGO_PATH} fill="black" />
                  </g>
                </mask>
                <mask id={navButtonMaskId} maskContentUnits="objectBoundingBox">
                  <rect width="1" height="1" fill="white" />
                  <g transform="translate(0.23, 0.23) scale(0.0010546875)">
                    <path d={LOGO_PATH} fill="black" />
                  </g>
                </mask>
              </defs>
            </svg>

            {/* Persistent Overlay Track (sticks during Option B outer viewport scroll) */}
            <div
              className={
                isPageScrollOpen
                  ? "sticky top-0 h-[680px] -mb-[680px] w-full pointer-events-none z-20"
                  : "absolute inset-0 pointer-events-none z-20"
              }
            >
              {/* Masthead + Links (Left 50% in resting /projects state — fades away first) */}
              <div
                aria-hidden={isArticleOpen}
                className={`absolute inset-y-0 left-0 w-1/2 flex items-center px-6 sm:px-10 motion-reduce:transition-none motion-reduce:delay-0 ${
                  isArticleOpen
                    ? "opacity-0 -translate-x-4 pointer-events-none transition-[opacity,transform] duration-200 delay-0 ease-[var(--ds-ease-out)]"
                    : "opacity-100 translate-x-0 pointer-events-auto transition-[opacity,transform] duration-250 delay-[380ms] ease-[var(--ds-ease-out)]"
                }`}
              >
                <div className="flex flex-col items-start gap-7">
                  <a
                    href="#project-viewer"
                    tabIndex={isArticleOpen ? -1 : undefined}
                    onClick={(event) => {
                      event.preventDefault();
                      handleReturnToProjects();
                    }}
                    className="group/masthead inline-block no-underline rounded-[var(--ds-radius-xs)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light)"
                  >
                    <div className="ds-font-serif text-[clamp(2.75rem,1.9rem+2.5vw,4.5rem)] font-semibold text-(--ds-raw-bg-surface-light) m-0 leading-[0.76] tracking-tight flex flex-col items-start">
                      <span>Aamir</span>
                      <span className="inline-flex items-baseline gap-[0.22em]">
                        <span className="inline-flex items-center shrink-0 translate-y-[0.04em]">
                          <span
                            role="img"
                            aria-label="Aamir Husain logo"
                            className="relative z-10 inline-block h-[0.78em] w-[0.78em] shrink-0 rounded-full bg-(--ds-raw-bg-surface-light) ds-paper-grain-red rotate-[15deg] group-hover/masthead:rotate-0 motion-safe:transition-[rotate] motion-safe:duration-300 motion-safe:ease-[var(--ds-ease-out)]"
                            style={{
                              mask: `url(#${mastheadMaskId})`,
                              WebkitMask: `url(#${mastheadMaskId})`,
                            }}
                          />
                          <span className="relative z-0 -ml-[0.14em] translate-y-[0.14em] inline-block h-[0.78em] w-[0.78em] shrink-0 rounded-full overflow-hidden bg-(--ds-raw-bg-canvas-dark)/20">
                            <img
                              src="/thumbs/aboutme.jpg"
                              alt="Aamir Husain"
                              className="w-full h-full object-cover scale-[3.6] origin-[51%_20%] block"
                            />
                          </span>
                        </span>
                        <span>Husain</span>
                      </span>
                    </div>
                  </a>

                  <nav aria-label="Mockup primary navigation" className="flex items-start gap-10">
                    <div className="flex flex-col items-start gap-1.5">
                      {MOCK_INTERNAL_LINKS.map((link) => (
                        <ActionLink
                          key={link.label}
                          variant="cta"
                          surface="accent"
                          href={link.href}
                          active={link.active}
                          onClick={(event) => event.preventDefault()}
                        >
                          {link.label}
                        </ActionLink>
                      ))}
                    </div>
                    <div className="flex flex-col items-start gap-1.5">
                      {MOCK_EXTERNAL_LINKS.map((link) => (
                        <ActionLink
                          key={link.label}
                          variant="cta"
                          surface="accent"
                          href={link.href}
                          external
                          onClick={(event) => event.preventDefault()}
                        >
                          {link.label}
                        </ActionLink>
                      ))}
                    </div>
                  </nav>
                </div>
              </div>

              {/* Top-Left AH Logo Circle Nav Button (visible when an article is active) */}
              <button
                type="button"
                data-testid="mockup-logo-back-btn"
                aria-label="Back to projects and navigation"
                title="Back to /projects navigation"
                tabIndex={isArticleOpen ? 0 : -1}
                onClick={handleReturnToProjects}
                className={`group/navlogo absolute top-6 left-6 z-30 inline-flex items-center justify-center rounded-full p-0 m-0 bg-transparent border-0 shadow-none appearance-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ds-raw-bg-surface-light) motion-reduce:transition-none motion-reduce:delay-0 ${
                  isArticleOpen
                    ? "opacity-100 scale-100 pointer-events-auto transition-[opacity,transform] duration-250 delay-[240ms] ease-[var(--ds-ease-out)]"
                    : "opacity-0 scale-90 pointer-events-none transition-[opacity,transform] duration-180 delay-0 ease-[var(--ds-ease-out)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-12 w-12 rounded-full bg-(--ds-raw-bg-surface-light) ds-paper-grain-red rotate-[15deg] group-hover/navlogo:rotate-0 motion-safe:transition-[rotate] motion-safe:duration-300 motion-safe:ease-[var(--ds-ease-out)]"
                  style={{
                    mask: `url(#${navButtonMaskId})`,
                    WebkitMask: `url(#${navButtonMaskId})`,
                  }}
                />
              </button>

              {/* Gliding Project List Rail: shifts left after masthead fades */}
              <div
                data-testid="mockup-project-rail"
                className={`pointer-events-auto h-full overflow-y-auto overscroll-contain ds-scroll-accent transition-[transform,width,padding] duration-[420ms] ease-[var(--ds-ease-out)] motion-reduce:transition-none motion-reduce:delay-0 ${
                  isArticleOpen
                    ? "w-[36%] translate-x-0 pl-6 pr-4 delay-[220ms]"
                    : "w-1/2 translate-x-full px-8 delay-[140ms]"
                }`}
              >
                <ProjectHighlightList
                  surface="accent"
                  items={projectEntries}
                  activeId={selectedProjectId}
                  ariaLabel="Mockup project list"
                  className={isArticleOpen ? "pt-24 pb-8" : "pt-[20%] pb-8"}
                />
              </div>
            </div>

            {/* Option A: Bounded Scrollable Box (margins on all 4 sides) */}
            {layout === "bounded-box" && (
              <div
                data-testid="mockup-article-container"
                className={`absolute inset-y-0 left-[36%] right-0 z-10 p-5 pl-3 transition-[opacity,transform] duration-300 ease-[var(--ds-ease-out)] motion-reduce:transition-none ${
                  isArticleOpen
                    ? "opacity-100 translate-x-0 delay-150 pointer-events-auto"
                    : "opacity-0 translate-x-6 pointer-events-none"
                }`}
              >
                <div
                  ref={articleScrollRef}
                  data-testid="mockup-article-scroller"
                  className={`h-full overflow-y-auto overscroll-contain rounded-[var(--ds-radius-md)] ds-scroll-shadow ${
                    surface === "paper"
                      ? `${paperThemeClass} bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-lift)] ds-scroll-paper`
                      : "bg-(--ds-raw-bg-canvas-dark)/15 text-(--ds-raw-bg-surface-light) border border-(--ds-raw-bg-surface-light)/30 ds-scroll-accent"
                  }`}
                >
                  <div className="px-7 py-7">
                    {activeProject && (
                      <MockArticleContent
                        project={activeProject}
                        surface={surface}
                        headingRef={articleHeadingRef}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Option B: Full-Page Scroll (flows beyond viewport bottom; outer container scrolls) */}
            {layout === "page-scroll" && isArticleOpen && activeProject && (
              <div
                data-testid="mockup-article-container"
                className="relative z-10 ml-[36%] w-[64%] min-h-[680px] pt-8 pr-6 pl-3 pb-14"
              >
                <div
                  className={
                    surface === "paper"
                      ? `${paperThemeClass} rounded-[var(--ds-radius-md)] bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) shadow-[var(--ds-shadow-lift)] px-8 py-8`
                      : "px-6 py-4"
                  }
                >
                  <MockArticleContent
                    project={activeProject}
                    surface={surface}
                    headingRef={articleHeadingRef}
                  />
                </div>
              </div>
            )}

            {/* Option C: Flush Edge-to-Edge Side Panel (touches top, right, bottom viewport edges) */}
            {layout === "flush-panel" && (
              <div
                data-testid="mockup-article-container"
                className={`absolute inset-y-0 left-[36%] right-0 z-10 p-0 transition-[opacity,transform] duration-300 ease-[var(--ds-ease-out)] motion-reduce:transition-none ${
                  isArticleOpen
                    ? "opacity-100 translate-x-0 delay-150 pointer-events-auto"
                    : "opacity-0 translate-x-8 pointer-events-none"
                }`}
              >
                <div
                  ref={articleScrollRef}
                  data-testid="mockup-article-scroller"
                  className={`h-full overflow-y-auto overscroll-contain rounded-none ds-scroll-shadow ${
                    surface === "paper"
                      ? `${paperThemeClass} bg-(--ds-bg-surface) text-(--ds-ink-primary) border-l border-(--ds-border-subtle) shadow-[-10px_0_32px_var(--ds-shadow-color)] ds-scroll-paper`
                      : "bg-(--ds-raw-bg-canvas-dark)/18 text-(--ds-raw-bg-surface-light) border-l border-(--ds-raw-bg-surface-light)/30 ds-scroll-accent"
                  }`}
                >
                  <div className="px-8 py-8">
                    {activeProject && (
                      <MockArticleContent
                        project={activeProject}
                        surface={surface}
                        headingRef={articleHeadingRef}
                      />
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Simulator Helper Caption */}
        <div className="border-t border-(--ds-border-subtle) bg-(--ds-bg-surface) px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-(--ds-ink-muted)">
          <span>
            Interactive flow: click the top-left <strong className="font-medium text-(--ds-ink-primary)">AH logo circle</strong> to restore the masthead and shift the list back right, or click any project row to switch articles.
          </span>
          <button
            type="button"
            onClick={() => handleOpenProject(MOCK_ARTICLE_PROJECTS[0].id)}
            className="inline-flex items-center gap-1 ds-font-mono text-[11px] text-(--ds-accent-text) hover:text-(--ds-accent-text-hover) bg-transparent border-0 p-0 cursor-pointer"
          >
            <RotateCcw size={11} aria-hidden="true" />
            <span>Reset scroll</span>
          </button>
        </div>
      </div>
    </div>
  );
}
