import { Video, Newspaper, Link as LinkIcon, GitBranch } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useAppContext } from '../../context/appContext';
import ParallaxWrapper from './ParallaxWrapper';
import { openSafeExternalUrl } from '../../lib/urlUtils';

/**
 * Props for the ProjectLink component.
 */
export interface ProjectLinkProps {
    /** Label/type of the link, e.g. 'Code', 'Video', 'Article' */
    value: string;
    /** Target URL */
    url: string;
    /** Open in a new tab if true */
    newTab?: boolean;
    /** Render as a full-sized boxed button with label text if true */
    showText?: boolean;
}

/**
 * An interactive link button for project resources (code, article, video) with subtle parallax.
 */
export default function ProjectLink(props: ProjectLinkProps) {
    const { setNavSelect } = useAppContext();
    const navigate = useNavigate();

    const navigateToLink = () => {
        if (props.newTab) {
            openSafeExternalUrl(props.url);
        } else {
            setNavSelect(props.url);
            navigate(props.url);
        }
    };

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        navigateToLink();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            navigateToLink();
        }
    };

    /**
     * Maps the project link type to the corresponding Lucide icon component.
     */
    const renderIcon = () => {
        const className = "text-(--txt-subtitle-color) w-4 h-4";
        switch (props.value.toLowerCase()) {
            case "code":
                return <GitBranch className={className} />;
            case "video":
                return <Video className={className} />;
            case "blog":
            case "article":
                return <Newspaper className={className} />;
            default:
                return <LinkIcon className={className} />;
        }
    };

    const isBoxed = props.showText;
    const containerClasses = isBoxed 
        ? `flex items-center justify-center h-10 border border-(--border-color) rounded-lg px-4 hover:bg-(--color-accent-bg-subtle)`
        : 'p-1.5 rounded-md hover:bg-(--bg-interactive-hover)';

    return (
        <ParallaxWrapper multiplier={6}>
            <div
                onClick={handleClick}
                onKeyDown={handleKeyDown}
                role="button"
                tabIndex={0}
                aria-label={props.value}
                className={`cursor-pointer select-none focus:outline-none focus-visible:ring-1 focus-visible:ring-(--border-focus) ${containerClasses}`}
            >
                <div className='flex items-center gap-2'>
                    {renderIcon()}
                    {isBoxed && (
                        <span className='text-base text-(--txt-subtitle-color) font-medium'>{props.value}</span>
                    )}
                </div>
            </div>
        </ParallaxWrapper>
    );
}