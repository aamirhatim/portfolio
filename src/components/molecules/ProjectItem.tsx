import { ProjectType } from '../../data/datatypes'
import ChipGroup from './ChipGroup'
import ProjectLink from '../atoms/ProjectLink'
import useIsMobile from '../../lib/hooks/useIsMobile';
import ArrowBtn from '../atoms/ArrowBtn';
import ProjectPopup from './ProjectPopup';
import { useRef, useState, useEffect, useCallback } from 'react';
import { Star } from 'lucide-react';
import { useFirebaseAppContext } from '../../context/firebaseAppContext';
import { getCachedProjectHeroImage, resolveAndPreloadHeroImage } from '../../lib/firestoreLib';

export interface ProjectItemProps {
    project: ProjectType;
    hasFirestoreArticle?: boolean;
    showHeroBg?: boolean;
    hideStar?: boolean;
    hideSubtitle?: boolean;
    hideBorder?: boolean;
    collapsible?: boolean;
    defaultExpanded?: boolean;
}

export default function ProjectItem(props: ProjectItemProps) {
    // Get context
    const isMobile = useIsMobile();
    const project = props.project;

    // Check if an article exists for the project
    const hasArticle = props.hasFirestoreArticle;

    const hasLinks = project.code || project.video || hasArticle;

    // Create refs
    const projectItemRef = useRef<HTMLDivElement>(null);

    const firebaseAppContext = useFirebaseAppContext();
    const [heroImg, setHeroImg] = useState<string | null>(
        () => getCachedProjectHeroImage(project.id) || project.img || null
    );

    useEffect(() => {
        if (!props.showHeroBg) return;
        if (heroImg) return;
        let active = true;
        resolveAndPreloadHeroImage(firebaseAppContext, project).then((url) => {
            if (active && url) {
                setHeroImg(url);
            }
        });
        return () => {
            active = false;
        };
    }, [firebaseAppContext, project, props.showHeroBg, heroImg]);

    const [isExpanded, setIsExpanded] = useState<boolean>(() => Boolean(props.defaultExpanded));

    const handleCardClick = useCallback(() => {
        if (props.collapsible) {
            setIsExpanded((prev) => !prev);
        }
    }, [props.collapsible]);

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (props.collapsible && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                setIsExpanded((prev) => !prev);
            }
        },
        [props.collapsible]
    );

    const desktopLayout = (
        <div
            id={project.id}
            ref={projectItemRef}
            className={`relative w-full flex hover:z-50`}
        >
            <ProjectPopup refDiv={projectItemRef} projectId={project.id} />

            <div className='relative z-10 flex flex-col w-full gap-1 transition-all duration-200 ease-out'>
                <div className='flex flex-wrap items-center gap-6'>
                    <div className='relative'>
                        <h3 className={'title text-2xl font-medium'}>{project.title}</h3>
                    </div>

                    <div className='flex gap-2 pr-10 items-center'>
                        {project.spotlight && (
                            <div className="p-1 flex items-center justify-center" title="Featured Project">
                                <Star size={16} className='text-(--txt-highlight-color)' />
                            </div>
                        )}
                        {project.code && <ProjectLink value='Code' url={project.code} newTab={true} showText={true} />}
                        {project.video && <ProjectLink value='Video' url={project.video} newTab={true} showText={true} />}
                        {hasArticle && <ProjectLink value='Article' url={`/projects/${project.id}`} showText={true} />}
                    </div>
                </div>

                <div className={'text-lg italic text-(--txt-subtitle-color) mb-4'}>{project.subtitle}</div>

                <div className='text-xl text-(--txt-subtitle-color) w-full mb-4'>{project.description}</div>
                {hasArticle && <ArrowBtn text="Read the article" link={`/projects/${project.id}`} className="mb-4 text-lg" />}
                <ChipGroup list={project.skills} />
            </div>
        </div>
    );

    const mobileLayout = (
        <div
            role={props.collapsible ? "button" : undefined}
            tabIndex={props.collapsible ? 0 : undefined}
            aria-expanded={props.collapsible ? isExpanded : undefined}
            onClick={props.collapsible ? handleCardClick : undefined}
            onKeyDown={props.collapsible ? handleKeyDown : undefined}
            className={`p-4 flex flex-col ${props.collapsible ? 'cursor-pointer select-none' : 'gap-6'} ${props.hideBorder ? '' : 'border border-(--border-color)'
                } rounded-xl relative overflow-hidden bg-(--bg-card) transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--border-focus)`}
        >
            {props.showHeroBg && heroImg && (
                <div
                    className="absolute inset-0 bg-cover bg-center pointer-events-none rounded-xl opacity-20"
                    style={{ backgroundImage: `url("${heroImg}")` }}
                />
            )}

            <div className="relative z-10 flex flex-col w-full">
                {/* Header row: Title and optional Star */}
                <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex-1 min-w-0">
                        <h3 className="title text-2xl font-medium leading-snug">{project.title}</h3>
                        {!props.collapsible && !props.hideSubtitle && project.subtitle && (
                            <div className="text-lg italic text-(--txt-subtitle-color) mt-1">{project.subtitle}</div>
                        )}
                    </div>

                    {project.spotlight && !props.hideStar && (
                        <div className="p-1 flex items-center justify-center shrink-0 pt-1" title="Featured Project">
                            <Star size={20} className="text-(--txt-highlight-color)" />
                        </div>
                    )}
                </div>

                {/* Skill Chips */}
                <ChipGroup list={project.skills} />

                {/* Collapsible Content or Always-Visible Content */}
                {props.collapsible ? (
                    <div className={`expand-grid-row ${isExpanded ? "expanded" : ""}`}>
                        <div className={`${isExpanded ? "overflow-visible" : "overflow-hidden"} flex flex-col gap-4 pt-4`}>
                            {!props.hideSubtitle && project.subtitle && (
                                <div className="text-lg italic text-(--txt-subtitle-color)">{project.subtitle}</div>
                            )}
                            <div className="text-lg leading-relaxed text-(--txt-body-color)/90">{project.description}</div>

                            {hasLinks && (
                                <div className="flex gap-3 justify-center items-center pt-2 flex-wrap">
                                    {project.code && <ProjectLink value="Code" url={project.code} newTab={true} showText={true} />}
                                    {project.video && <ProjectLink value="Video" url={project.video} newTab={true} showText={true} />}
                                    {hasArticle && <ProjectLink value="Article" url={`/projects/${project.id}`} showText={true} />}
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-6 pt-6">
                        <div className="text-lg">{project.description}</div>

                        {hasLinks && (
                            <div className="flex gap-3 justify-center items-center">
                                {project.code && <ProjectLink value="Code" url={project.code} newTab={true} showText={true} />}
                                {project.video && <ProjectLink value="Video" url={project.video} newTab={true} showText={true} />}
                                {hasArticle && <ProjectLink value="Article" url={`/projects/${project.id}`} showText={true} />}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <>
            {isMobile ? mobileLayout : desktopLayout}
        </>
    )
}