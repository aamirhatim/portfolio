import ProjectGrid from "../organisms/ProjectGrid"
import ArrowBtn from '../atoms/ArrowBtn'
import { useFirebaseAppContext } from "../../context/firebaseAppContext"
import { useEffect, useState } from "react"
import { FirestoreDocType, ProjectType } from "../../data/datatypes"
import {
    getDocumentsFromCollection,
    preloadProjectHeroImages,
    backgroundLoadAllProjectCarousels,
} from "../../lib/firestoreLib"
import { orderBy, where } from "firebase/firestore"
import useIsMobile from "../../lib/hooks/useIsMobile"
import Sprites from "../organisms/wallpapers/Sprites"
import HeroPhoto from "../molecules/HeroPhoto"
import WhatIDoSection from "../organisms/WhatIDoSection"
import SocialsBar from "../molecules/socialsBar"

/**
 * Delay in milliseconds before mounting <Sprites /> into the DOM.
 * Allows all top-to-bottom fadeInUp entrance animations (Hero -> What I Do -> Featured Work -> Socials)
 * to settle completely (~1250ms) before the canvas and ground line appear.
 */
const SPRITES_MOUNT_DELAY_MS = 1250;

export default function HomePage() {
    // Get context
    const firebaseAppContext = useFirebaseAppContext();

    // Init state
    const isMobile = useIsMobile();
    const [isReady, setIsReady] = useState(false);
    const [introTxt, setIntroTxt] = useState<string[]>([]);
    const [projSpotlightList, setProjSpotlightList] = useState<FirestoreDocType[]>([]);
    const [publishedArticles, setPublishedArticles] = useState<Record<string, boolean>>({});

    const [showSprites, setShowSprites] = useState(false);

    // Get intro and projects in parallel to synchronize layout mounting
    useEffect(() => {
        let active = true;

        const filter = [
            where("spotlight", "==", true),
            orderBy("publishDate", "desc")
        ];

        Promise.all([
            getDocumentsFromCollection(firebaseAppContext, "intro"),
            getDocumentsFromCollection(firebaseAppContext, "projects", filter),
            getDocumentsFromCollection(firebaseAppContext, "articles", [where("public", "==", true)]),
        ])
            .then(async ([textDoc, spotlights, articles]) => {
                if (!active) return;
                if (textDoc && textDoc.length > 0) {
                    const text = textDoc[0].data.text as string;
                    setIntroTxt(text.split(" "));
                }
                const spotlightList = spotlights || [];
                setProjSpotlightList(spotlightList);

                if (articles) {
                    const map: Record<string, boolean> = {};
                    articles.forEach((doc) => {
                        if (doc.data && doc.data.public === true) {
                            map[doc.id] = true;
                        }
                    });
                    setPublishedArticles(map);
                }

                // Preload ONLY the hero images for spotlight projects before revealing the page
                if (spotlightList.length > 0) {
                    const projectsToPreload = spotlightList.slice(0, 6).map(
                        (p) => ({ id: p.id, ...p.data } as ProjectType)
                    );
                    await preloadProjectHeroImages(firebaseAppContext, projectsToPreload);

                    // In the background, continue downloading all carousel images
                    backgroundLoadAllProjectCarousels(firebaseAppContext, projectsToPreload);
                }

                if (active) {
                    setIsReady(true);
                }
            })
            .catch((err) => {
                console.error("Failed to load home page content:", err);
                if (active) {
                    setIsReady(true);
                }
            });

        return () => {
            active = false;
        };
    }, [firebaseAppContext]);

    // Only mount and spawn sprites after all page content has loaded and entrance animations have completed
    useEffect(() => {
        if (!isReady) return;
        const timer = setTimeout(() => {
            setShowSprites(true);
        }, SPRITES_MOUNT_DELAY_MS);

        return () => {
            clearTimeout(timer);
        };
    }, [isReady]);

    if (!isReady) {
        return null;
    }

    return (
        <>
            {showSprites && (
                <Sprites
                    spriteCount={6}
                    spawnDelay={0}
                    enableGroundPlatform={true}
                    showGroundLine={true}
                    showPlatforms={false}
                />
            )}

            <div className="relative box-border flex flex-col w-full gap-12 md:gap-20 overflow-x-clip">
                {/* Hero Section: Intro text with square-cropped portrait positioned at bottom-right */}
                {introTxt.length > 0 && (
                    <div className="relative w-full">
                        <HeroPhoto
                            isMobile={isMobile}
                            className="opacity-0 animate-[fadeInUp_0.6s_ease-out_forwards]"
                            style={{ animationDelay: "0.05s" }}
                        />

                        <div
                            className={`box-border feature w-full flex flex-wrap content-start text-(--txt-feature-color) relative z-10 ${isMobile
                                ? 'mb-16 text-5xl px-4 gap-x-3 gap-y-2'
                                : 'mb-36 text-6xl pl-10 pr-[24%] gap-x-4 gap-y-6'
                                }`}
                        >
                            {introTxt.map((word, idx) => (
                                <div
                                    key={idx}
                                    className="h-min opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]"
                                    style={{ animationDelay: `${idx * 0.03}s` }}
                                >
                                    {word}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Professional Expertise Section: What I Do */}
                <div
                    className="opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]"
                    style={{ animationDelay: "0.35s" }}
                >
                    <WhatIDoSection isMobile={isMobile} />
                </div>

                {/* Featured Work Section */}
                {projSpotlightList.length > 0 && (
                    <section
                        className={`flex flex-col gap-6 ${isMobile ? 'px-4' : 'px-10'} opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]`}
                        style={{ animationDelay: "0.55s" }}
                        aria-label="Featured work"
                    >
                        <h2 data-sprite-platform className="w-fit title text-3xl">Featured work</h2>

                        <ProjectGrid
                            projects={projSpotlightList.map((p) => ({ id: p.id, ...p.data } as ProjectType))}
                            isMobile={isMobile}
                            publishedArticles={publishedArticles}
                        />

                        <div className="w-full flex justify-end text-lg">
                            <ArrowBtn text="See more" link="/projects" />
                        </div>
                    </section>
                )}

                {/* GitHub Contributions Grid & Socials Bar */}
                <div
                    className="opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards] flex flex-col gap-12 md:gap-20"
                    style={{ animationDelay: "0.75s" }}
                >
                    {/* Socials Bar: Centered bottom */}
                    <div className="flex justify-center w-full pt-4 pb-12">
                        <div data-sprite-platform className="w-fit"><SocialsBar /></div>
                    </div>
                </div>
            </div>
        </>
    );
}