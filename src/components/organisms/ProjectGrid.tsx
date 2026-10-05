import { useState, useRef, useLayoutEffect, useMemo, useEffect } from "react";
import { where, orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import {
    getDocumentsFromCollection,
    preloadProjectHeroImages,
    backgroundLoadAllProjectCarousels,
} from "../../lib/firestoreLib";
import { ProjectType } from "../../data/datatypes";
import ProjectItem from "../molecules/ProjectItem";
import ProjectGridCard from "../molecules/ProjectGridCard";

export interface ProjectGridProps {
    projects?: ProjectType[];
    isMobile?: boolean;
    className?: string;
    publishedArticles?: Record<string, boolean>;
}

export default function ProjectGrid({
    projects: propProjects,
    isMobile = false,
    className = "",
    publishedArticles,
}: ProjectGridProps) {
    const firebaseAppContext = useFirebaseAppContext();
    const [fetchedProjects, setFetchedProjects] = useState<ProjectType[]>([]);
    const [activeIdx, setActiveIdx] = useState<number | null>(null);

    const containerRef = useRef<HTMLDivElement>(null);
    const [lockedHeight, setLockedHeight] = useState<number | null>(null);

    // Fetch spotlight projects if not provided via props (first filter spotlight, order by publishDate, max 6)
    useEffect(() => {
        if (propProjects && propProjects.length > 0) return;

        let active = true;
        const queryOptions = [
            where("spotlight", "==", true),
            orderBy("publishDate", "desc"),
        ];

        getDocumentsFromCollection(firebaseAppContext, "projects", queryOptions)
            .then(async (docs) => {
                if (!active || !docs) return;
                const spotlightProjects = docs
                    .slice(0, 6)
                    .map((d) => ({ id: d.id, ...d.data } as ProjectType));
                // Only wait for hero images before showing tiles
                await preloadProjectHeroImages(firebaseAppContext, spotlightProjects);
                if (active) {
                    setFetchedProjects(spotlightProjects);
                    // Background download carousel images
                    backgroundLoadAllProjectCarousels(firebaseAppContext, spotlightProjects);
                }
            })
            .catch((err) => {
                console.error("Failed to fetch spotlight projects for ProjectGrid:", err);
            });

        return () => {
            active = false;
        };
    }, [firebaseAppContext, propProjects]);

    // Fetch published articles if not provided via props
    const [fetchedArticles, setFetchedArticles] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (publishedArticles) return;

        let active = true;
        getDocumentsFromCollection(firebaseAppContext, "articles")
            .then((articles) => {
                if (!active || !articles) return;
                const map: Record<string, boolean> = {};
                articles.forEach((doc) => {
                    if (doc.data && doc.data.public === true) {
                        map[doc.id] = true;
                    }
                });
                setFetchedArticles(map);
            })
            .catch((err) => {
                console.error("Failed to load articles for ProjectGrid:", err);
            });

        return () => {
            active = false;
        };
    }, [firebaseAppContext, publishedArticles]);

    const activeArticles = publishedArticles || fetchedArticles;

    // Active project list capped at max 6 items
    const displayProjects = useMemo(() => {
        const source = propProjects && propProjects.length > 0 ? propProjects : fetchedProjects;
        return source.slice(0, 6);
    }, [propProjects, fetchedProjects]);

    // Grid configuration: max 3 items per row on desktop
    const gapPx = 8;
    const cols = Math.min(3, Math.max(1, displayProjects.length));
    const defaultRows = Math.max(1, Math.ceil(displayProjects.length / cols));

    // Starting cell aspect ratio (height / width): shorter landscape height rather than square
    const cellHeightRatio = 0.68;

    // Lock container height based on starting cell dimensions to prevent vertical page jitter
    useLayoutEffect(() => {
        const el = containerRef.current;
        if (!el || displayProjects.length === 0) return;

        const updateHeight = () => {
            const width = el.clientWidth;
            if (width === 0) return;

            const totalGaps = gapPx * (cols - 1);
            const cellWidth = Math.floor((width - totalGaps) / cols);
            const cellHeight = Math.floor(cellWidth * cellHeightRatio);
            const innerHeight = defaultRows * cellHeight + gapPx * (defaultRows - 1);
            setLockedHeight(Math.round(innerHeight));
        };

        updateHeight();

        const observer = new ResizeObserver(() => {
            updateHeight();
        });
        observer.observe(el);

        return () => {
            observer.disconnect();
        };
    }, [cols, defaultRows, gapPx, displayProjects.length]);

    // Fluid track morph weights calculation (3x2 landscape expansion on hover)
    const { colTemplate, rowTemplate } = useMemo(() => {
        if (activeIdx === null || activeIdx >= displayProjects.length) {
            return {
                colTemplate: Array(cols).fill("minmax(0, 1fr)").join(" "),
                rowTemplate: Array(defaultRows).fill("minmax(0, 1fr)").join(" "),
            };
        }

        const hCol = activeIdx % cols;
        const hRow = Math.floor(activeIdx / cols);

        // 3x2 landscape expansion: active column is 2.1x, active row is 1.4x (2.1 / 1.4 = 1.5 = 3/2)
        const colFactor = 2.1;
        const rowFactor = 1.4;

        const colWeights = Array.from({ length: cols }, (_, i) => (i === hCol ? colFactor : 1.0));
        const rowWeights = Array.from({ length: defaultRows }, (_, i) => (i === hRow ? rowFactor : 1.0));

        return {
            colTemplate: colWeights.map((w) => `minmax(0, ${w.toFixed(2)}fr)`).join(" "),
            rowTemplate: rowWeights.map((w) => `minmax(0, ${w.toFixed(2)}fr)`).join(" "),
        };
    }, [activeIdx, cols, defaultRows, displayProjects.length]);

    if (displayProjects.length === 0) {
        return null;
    }

    // Mobile fallback: render the established project tiles as used on the projects page
    if (isMobile) {
        return (
            <div className={`flex flex-col gap-3 w-full ${className}`}>
                {displayProjects.map((project, idx) => (
                    <div key={project.id || idx} data-sprite-platform>
                        <ProjectItem
                            project={project}
                            hasFirestoreArticle={!!activeArticles[project.id]}
                            showHeroBg={true}
                            hideStar={true}
                            hideSubtitle={true}
                            hideBorder={false}
                            collapsible={true}
                        />
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div
            ref={containerRef}
            onMouseLeave={() => setActiveIdx(null)}
            className={`relative mx-auto grid transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] overflow-visible ${className}`}
            style={{
                height: lockedHeight ? `${lockedHeight}px` : "auto",
                maxHeight: lockedHeight ? `${lockedHeight}px` : undefined,
                gridTemplateColumns: colTemplate,
                gridTemplateRows: rowTemplate,
                gap: `${gapPx}px`,
            }}
        >
            {displayProjects.map((project, idx) => {
                const isActive = activeIdx === idx;
                const isOtherResized = activeIdx !== null && !isActive;

                return (
                    <ProjectGridCard
                        key={project.id}
                        project={project}
                        index={idx}
                        isActive={isActive}
                        isOtherResized={isOtherResized}
                        onMouseEnter={() => setActiveIdx(idx)}
                        hasArticle={!!activeArticles[project.id]}
                    />
                );
            })}
        </div>
    );
}
