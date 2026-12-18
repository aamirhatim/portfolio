import { useCallback } from "react";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { Divider, PaperSheet, Skeleton } from "../../design/components";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";

/**
 * Right-column editorial About panel rendered at `/about` inside HomeSplitLayout.
 */
export function AboutPage() {
  const firebaseAppContext = useFirebaseAppContext();

  const fetchAbout = useCallback(async () => {
    const docs = await getDocumentsFromCollection(firebaseAppContext, "aboutme", [
      orderBy("order"),
    ]);
    return (docs || [])
      .map((doc) => doc.data.text)
      .filter((text): text is string => typeof text === "string" && text.trim().length > 0);
  }, [firebaseAppContext]);

  const { data: paragraphs = [], isLoading } = useCachedQuery("aboutme", fetchAbout);

  return (
    <PaperSheet as="article" aria-labelledby="about-heading" className="ds-home-about">
      <div className="w-full flex flex-col gap-5">
        <h2
          id="about-heading"
          tabIndex={-1}
          className="ds-font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-(--ds-ink-primary) m-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-accent-solid) rounded-[var(--ds-radius-xs)] w-fit"
        >
          About
        </h2>

        <Divider variant="hairline" />

        {isLoading ? (
          <div aria-busy="true" className="flex flex-col gap-4 pt-1">
            <div className="flex flex-col gap-2">
              <Skeleton className="w-full" />
              <Skeleton className="w-11/12" />
              <Skeleton className="w-4/5" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="w-full" />
              <Skeleton className="w-3/4" />
            </div>
          </div>
        ) : paragraphs.length === 0 ? (
          <p className="ds-font-sans text-sm text-(--ds-ink-muted) m-0">
            About details are currently unavailable.
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {paragraphs.map((text, idx) => (
              <p
                key={idx}
                className="ds-font-sans text-base sm:text-[1.0625rem] leading-[1.7] text-(--ds-ink-secondary) m-0"
              >
                {text}
              </p>
            ))}
          </div>
        )}
      </div>
    </PaperSheet>
  );
}
