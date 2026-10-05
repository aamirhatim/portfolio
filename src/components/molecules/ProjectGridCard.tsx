import { useState, useEffect } from "react";
import { ProjectType } from "../../data/datatypes";
import ParallaxWrapper from "../atoms/ParallaxWrapper";
import ChipGroup from "./ChipGroup";
import ProjectLink from "../atoms/ProjectLink";
import ProjectCardCarouselBg from "./ProjectCardCarouselBg";

/**
 * Props for the ProjectGridCard component.
 */
export interface ProjectGridCardProps {
    /** The project data to display. */
    project: ProjectType;
    /** Optional index in the parent grid. */
    index?: number;
    /** Whether this tile is the currently active/expanded card. */
    isActive: boolean;
    /** Whether another card in the grid is active (triggers dimmed state). */
    isOtherResized: boolean;
    /** Callback when user hovers or interacts with the card. */
    onMouseEnter: () => void;
    /** Whether a published Firestore article exists for this project. */
    hasArticle?: boolean;
}

/**
 * An individual interactive project tile within the 3-column desktop ProjectGrid.
 * Displays a centered frosted title and chip group when inactive, and morphs
 * to reveal full project details, actions, and background preview carousel when active.
 */
export default function ProjectGridCard({
    project,
    isActive,
    isOtherResized,
    onMouseEnter,
    hasArticle,
}: ProjectGridCardProps) {
    // Delay details appearance until the tile has finished its 3x2 track morph expansion (~320ms)
    const [isExpanded, setIsExpanded] = useState(false);

    useEffect(() => {
        if (!isActive) return;

        const timer = setTimeout(() => {
            setIsExpanded(true);
        }, 320);

        return () => {
            clearTimeout(timer);
            setIsExpanded(false);
        };
    }, [isActive]);

    // Content is only visible when both active and the expansion settling timer has fired
    const isContentVisible = isActive && isExpanded;
    const hasAnyLink = Boolean(hasArticle || project.code || project.video);

    return (
        <div data-sprite-platform className={`min-h-0 min-w-0 relative ${isActive ? "z-20" : "hover:z-30 z-1"}`}>
            <div
                onMouseEnter={onMouseEnter}
                className={`relative w-full h-full transition-all duration-300 ease-out rounded overflow-hidden select-none ${isActive
                    ? "bg-(--bg-card) shadow-2xl shadow-emerald-950/25"
                    : isOtherResized
                        ? "bg-(--bg-card)/80 opacity-75 hover:opacity-95"
                        : "bg-(--bg-card)"
                    }`}
            >
                <ParallaxWrapper
                    multiplier={isActive ? 10 : 8}
                    disableActiveScale={true}
                    className="w-full h-full relative overflow-hidden"
                    innerClassName="absolute inset-0"
                    overlay={
                        <>
                            {/* Inactive State: Centered title with frosted glass blurred background */}
                            <div
                                className={`absolute inset-0 z-10 flex items-center justify-center p-4 pointer-events-none transition-all duration-300 ease-out ${isActive
                                    ? "opacity-0 scale-95"
                                    : "opacity-100 scale-100"
                                    }`}
                            >
                                <div className="px-4 py-3 rounded-xl bg-(--bg-card)/15 backdrop-blur-md max-w-[85%] flex flex-col items-center justify-center text-center gap-2">
                                    <h3 className="font-bold text-sm sm:text-base md:text-lg text-(--txt-title-color) leading-snug break-words">
                                        {project.title}
                                    </h3>
                                    {project.skills && project.skills.length > 0 && (
                                        <ChipGroup list={project.skills} size="sm" className="justify-center" />
                                    )}
                                </div>
                            </div>

                            {/* Active State: Card Content Area anchored to bottom */}
                            <div
                                className={`relative z-10 flex flex-col justify-end w-full h-full p-4 pb-5 sm:p-5 sm:pb-6 pointer-events-none transition-all duration-300 ease-out ${isContentVisible
                                    ? "opacity-100 translate-y-0"
                                    : "opacity-0 translate-y-2"
                                    }`}
                            >
                                <div
                                    className="pointer-events-auto w-[60%]"
                                    inert={!isContentVisible}
                                >
                                    {project.subtitle && (
                                        <div className={`expand-grid-row ${isContentVisible ? "expanded" : ""}`}>
                                            <div className={isContentVisible ? "overflow-visible" : "overflow-hidden"}>
                                                <span className="text-[11px] text-(--color-accent-solid) font-medium tracking-wide uppercase pb-1 block">
                                                    {project.subtitle}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    <h3 className="font-bold text-lg sm:text-xl md:text-2xl mb-1.5 leading-snug break-words text-(--txt-title-color)">
                                        {project.title}
                                    </h3>

                                    {/* Chip Group, Description, and Dedicated Action Buttons */}
                                    <div className={`expand-grid-row ${isContentVisible ? "expanded" : ""}`}>
                                        <div className={isContentVisible ? "overflow-visible" : "overflow-hidden"}>
                                            {project.skills && project.skills.length > 0 && (
                                                <div className="pt-1 pb-2">
                                                    <ChipGroup list={project.skills} size="sm" />
                                                </div>
                                            )}

                                            {project.description && (
                                                <p className="text-xs sm:text-sm text-(--txt-body-color)/90 leading-relaxed pt-0.5 pb-0.5">
                                                    {project.description}
                                                </p>
                                            )}

                                            {hasAnyLink && (
                                                <div className="flex items-center gap-2 pt-2 flex-wrap">
                                                    {hasArticle && (
                                                        <ProjectLink
                                                            value="Article"
                                                            url={`/projects/${project.id}`}
                                                            showText={true}
                                                        />
                                                    )}
                                                    {project.code && (
                                                        <ProjectLink
                                                            value="Code"
                                                            url={project.code}
                                                            newTab={true}
                                                            showText={true}
                                                        />
                                                    )}
                                                    {project.video && (
                                                        <ProjectLink
                                                            value="Video"
                                                            url={project.video}
                                                            newTab={true}
                                                            showText={true}
                                                        />
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    }
                >
                    {/* Dynamic Background Image: Full color hero unhovered -> Rotating full-color carousel on hover */}
                    <ProjectCardCarouselBg
                        projectId={project.id}
                        fallbackImg={project.img}
                        isHovered={isActive}
                    />
                </ParallaxWrapper>
            </div>
        </div>
    );
}
