import { useCallback, useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ProjectType } from "../../data/datatypes";
import { useAppContext } from "../../context/appContext";
import ParallaxWrapper from "../atoms/ParallaxWrapper";
import Chip from "../atoms/Chip";
import ProjectCardCarouselBg from "./ProjectCardCarouselBg";

export interface ProjectGridCardProps {
    project: ProjectType;
    index: number;
    isActive: boolean;
    isOtherResized: boolean;
    onMouseEnter: () => void;
}

export default function ProjectGridCard({
    project,
    isActive,
    isOtherResized,
    onMouseEnter,
}: ProjectGridCardProps) {
    const navigate = useNavigate();
    const { setNavSelect } = useAppContext();

    // Delay details appearance until the tile has finished its 3x2 track morph expansion (~320ms)
    const [isExpanded, setIsExpanded] = useState(false);
    const [prevActive, setPrevActive] = useState(isActive);

    // Sync state during render so details immediately disappear when hover ends to avoid text squish during collapse
    if (isActive !== prevActive) {
        setPrevActive(isActive);
        if (!isActive) {
            setIsExpanded(false);
        }
    }

    useEffect(() => {
        if (!isActive) return;

        const timer = setTimeout(() => {
            setIsExpanded(true);
        }, 320);

        return () => clearTimeout(timer);
    }, [isActive]);

    // Direct card click routes to the project article
    const handleCardClick = useCallback(() => {
        setNavSelect(`projects/${project.id}`);
        navigate(`/projects/${project.id}`);
    }, [project.id, setNavSelect, navigate]);

    // Keyboard support for accessibility
    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleCardClick();
            }
        },
        [handleCardClick]
    );

    return (
        <div data-sprite-platform className={`min-h-0 min-w-0 relative ${isActive ? "z-20" : "hover:z-30 z-1"}`}>
            <div
                role="button"
                tabIndex={0}
                onMouseEnter={onMouseEnter}
                onClick={handleCardClick}
                onKeyDown={handleKeyDown}
                aria-expanded={isActive}
                aria-label={`View project ${project.title}`}
                className={`group relative w-full h-full transition-all duration-300 ease-out cursor-pointer rounded overflow-hidden min-h-0 min-w-0 select-none ${isActive
                    ? "bg-(--bg-card) shadow-2xl shadow-emerald-950/25"
                    : isOtherResized
                        ? "bg-(--bg-card)/80 opacity-75 hover:opacity-95"
                        : "bg-(--bg-card)"
                    }`}
            >
                <ParallaxWrapper
                    multiplier={isActive ? 10 : 8}
                    className="!w-full !h-full relative overflow-hidden"
                    innerClassName="absolute inset-0"
                    overlay={
                        <>
                            {/* Card Content Area anchored to bottom over the gradient */}
                            <div className="relative z-10 flex flex-col justify-end w-full h-full p-4 sm:p-5 pointer-events-none">
                                <div className="pointer-events-auto">
                                    {project.subtitle && (
                                        <div className={`expand-grid-row ${isExpanded ? "expanded" : ""}`}>
                                            <div className="overflow-hidden">
                                                <span className="text-[11px] text-(--color-accent-solid) font-medium tracking-wide uppercase pb-1 block max-w-[65%]">
                                                    {project.subtitle}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                    <h3
                                        className={`font-bold transition-all duration-300 max-w-[65%] leading-snug break-words text-(--txt-title-color) ${isExpanded ? "text-lg sm:text-xl md:text-2xl mb-1.5" : "text-sm sm:text-base"
                                            }`}
                                    >
                                        {project.title}
                                    </h3>

                                    {project.description && (
                                        <div className={`expand-grid-row ${isExpanded ? "expanded" : ""}`}>
                                            <div className="overflow-hidden">
                                                <p className="text-xs sm:text-sm text-(--txt-body-color)/90 leading-relaxed line-clamp-3 pt-1.5 pb-0.5 max-w-[75%]">
                                                    {project.description}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Skill Chips: Vertically stacked and aligned to the bottom right side of the card */}
                            {project.skills && project.skills.length > 0 && (
                                <div className="absolute right-4 bottom-4 sm:right-5 sm:bottom-5 z-20 flex flex-col items-end justify-end gap-1.5 pointer-events-auto">
                                    {project.skills.map((skill) => (
                                        <Chip
                                            key={skill}
                                            text={skill}
                                            size="sm"
                                            classes="bg-(--bg-secondary-color)/80 backdrop-blur-xs text-(--txt-highlight-color) border border-(--border-color)/60"
                                        />
                                    ))}
                                </div>
                            )}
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
