import { useEffect, useState } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import {
    getCachedProjectHeroImage,
    getCachedProjectPreviewUrls,
    loadProjectCarouselImages,
    resolveAndPreloadHeroImage,
} from "../../lib/firestoreLib";

/**
 * Props for the ProjectCardCarouselBg component.
 */
export interface ProjectCardCarouselBgProps {
    /** Unique identifier of the project. */
    projectId: string;
    /** Fallback image URL or storage path if hero image is not cached. */
    fallbackImg?: string;
    /** Whether the parent tile is currently hovered / active. */
    isHovered: boolean;
    /** Additional CSS classes for styling. */
    className?: string;
}

// Delay before activating carousel: card expansion animation duration (300ms) + 500ms settling buffer
const CARD_ANIMATION_DURATION_MS = 300;
const CAROUSEL_DELAY_AFTER_ANIMATION_MS = 500;
const TOTAL_CAROUSEL_ACTIVATION_DELAY_MS = CARD_ANIMATION_DURATION_MS + CAROUSEL_DELAY_AFTER_ANIMATION_MS; // 800ms

/**
 * Renders the dynamic background layer for a project card tile.
 * Displays a dimmed hero image by default, and seamlessly rotates through
 * preview carousel screenshots in the background when hovered.
 */
export default function ProjectCardCarouselBg({
    projectId,
    fallbackImg,
    isHovered,
    className = "",
}: ProjectCardCarouselBgProps) {
    const firebaseAppContext = useFirebaseAppContext();

    // Default image is the project's hero image
    const [heroImg, setHeroImg] = useState<string | null>(
        () => getCachedProjectHeroImage(projectId) || fallbackImg || null
    );

    // Carousel state: downloads in background, only active when ALL preview images are ready
    const [carouselUrls, setCarouselUrls] = useState<string[]>(
        () => getCachedProjectPreviewUrls(projectId) || []
    );
    const [isCarouselReady, setIsCarouselReady] = useState<boolean>(() => {
        const cached = getCachedProjectPreviewUrls(projectId);
        return Boolean(cached && cached.length > 0);
    });
    const [bgImgIndex, setBgImgIndex] = useState<number>(0);
    const [isCarouselActive, setIsCarouselActive] = useState<boolean>(false);

    // Resolve and cache hero image if not already cached
    useEffect(() => {
        if (heroImg) return;
        let active = true;

        resolveAndPreloadHeroImage(firebaseAppContext, { id: projectId, img: fallbackImg })
            .then((url) => {
                if (active && url) setHeroImg(url);
            });

        return () => {
            active = false;
        };
    }, [firebaseAppContext, projectId, fallbackImg, heroImg]);

    // Background download of carousel images without blocking page render
    useEffect(() => {
        if (isCarouselReady && carouselUrls.length > 0) return;
        let active = true;

        loadProjectCarouselImages(firebaseAppContext, projectId).then((urls) => {
            if (!active) return;
            if (urls && urls.length > 0) {
                setCarouselUrls(urls);
                setIsCarouselReady(true);
            }
        });

        return () => {
            active = false;
        };
    }, [firebaseAppContext, projectId, isCarouselReady, carouselUrls.length]);

    // Manage carousel activation timer and reset on mouse leave
    useEffect(() => {
        if (!isHovered) return;

        const timer = setTimeout(() => {
            setIsCarouselActive(true);
        }, TOTAL_CAROUSEL_ACTIVATION_DELAY_MS);

        return () => {
            clearTimeout(timer);
            setIsCarouselActive(false);
            setBgImgIndex(0);
        };
    }, [isHovered]);

    // Cycle through carousel images every 1000ms ONLY when hovered, carousel is active, and multiple carousel images exist
    useEffect(() => {
        if (!isHovered || !isCarouselActive || !isCarouselReady || carouselUrls.length <= 1) return;

        const id = setInterval(() => {
            setBgImgIndex((prev) => (prev + 1) % carouselUrls.length);
        }, 1000);

        return () => clearInterval(id);
    }, [isHovered, isCarouselActive, isCarouselReady, carouselUrls.length]);

    const canShowCarousel = isHovered && isCarouselActive && isCarouselReady && carouselUrls.length > 0;
    const hasAnyImage = Boolean(heroImg || carouselUrls.length > 0);

    const imageLayerClass = "absolute inset-0 bg-center bg-cover transition-opacity duration-500 ease-in-out";

    return (
        <div className={`absolute -inset-3.5 overflow-hidden pointer-events-none ${className}`}>
            {hasAnyImage ? (
                <div
                    className={`absolute inset-0 opacity-20 transition-all duration-700 ease-out will-change-[transform,filter] ${
                        isHovered
                            ? "brightness-100 scale-105"
                            : "brightness-95 scale-100"
                    }`}
                >
                    {/* Default Hero Image: Visible by default and when carousel is not yet ready */}
                    {heroImg && (
                        <div
                            className={`${imageLayerClass} ${canShowCarousel ? "opacity-0" : "opacity-100"}`}
                            style={{
                                backgroundImage: `url("${heroImg}")`,
                            }}
                        />
                    )}

                    {/* Rotating Carousel: Only switches and rotates once ALL carousel images have completed downloading */}
                    {canShowCarousel &&
                        carouselUrls.map((url, idx) => {
                            const isCurrent = idx === bgImgIndex % carouselUrls.length;
                            return (
                                <div
                                    key={url}
                                    className={`${imageLayerClass} ${isCurrent ? "opacity-100" : "opacity-0"}`}
                                    style={{
                                        backgroundImage: `url("${url}")`,
                                    }}
                                />
                            );
                        })}
                </div>
            ) : (
                /* Fallback subtle dark aesthetic mesh if no image exists */
                <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/20 via-(--bg-card) to-transparent" />
            )}
        </div>
    );
}
