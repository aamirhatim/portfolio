import { useEffect, useState } from "react";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { Divider, Skeleton } from "../../design/components";

const ABOUT_TIMEOUT_MS = 4500;

// Cache about paragraphs in memory so switching back to /about renders synchronously in view transitions
let cachedAboutParagraphs: string[] | null = null;

/**
 * Right-column editorial About panel rendered at `/about` inside HomeSplitLayout.
 */
export function AboutPage() {
  const firebaseAppContext = useFirebaseAppContext();

  const [paragraphs, setParagraphs] = useState<string[]>(
    () => cachedAboutParagraphs ?? []
  );
  const [isLoading, setIsLoading] = useState(() => cachedAboutParagraphs === null);

  useEffect(() => {
    if (cachedAboutParagraphs !== null) return;

    let active = true;
    let timeoutId: number | undefined;

    const queryPromise = getDocumentsFromCollection(firebaseAppContext, "aboutme", [
      orderBy("order"),
    ]);
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutId = window.setTimeout(() => resolve(null), ABOUT_TIMEOUT_MS);
    });

    Promise.race([queryPromise, timeoutPromise])
      .then((docs) => {
        if (!active) return;
        const parsed = (docs || [])
          .map((doc) => doc.data.text)
          .filter((text): text is string => typeof text === "string" && text.trim().length > 0);
        if (docs !== null) {
          cachedAboutParagraphs = parsed;
        }
        setParagraphs(parsed);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load about details:", err);
        if (active) {
          setIsLoading(false);
        }
      })
      .finally(() => {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
      });

    return () => {
      active = false;
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [firebaseAppContext]);

  return (
    <article aria-labelledby="about-heading" className="ds-home-about w-full flex flex-col gap-5">
      <h2
        id="about-heading"
        tabIndex={-1}
        className="ds-font-display text-3xl sm:text-4xl font-normal tracking-[0.02em] text-(--ds-raw-bg-surface-light) m-0 focus:outline-none focus-visible:outline-2 focus-visible:outline-(--ds-raw-bg-surface-light) rounded-[var(--ds-radius-xs)] w-fit"
      >
        About
      </h2>

      <Divider variant="hairline" tone="on-accent" />

      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-4 pt-1 max-w-[58ch]">
          <div className="flex flex-col gap-2">
            <Skeleton surface="accent" className="w-full" />
            <Skeleton surface="accent" className="w-11/12" />
            <Skeleton surface="accent" className="w-4/5" />
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton surface="accent" className="w-full" />
            <Skeleton surface="accent" className="w-3/4" />
          </div>
        </div>
      ) : paragraphs.length === 0 ? (
        <p className="ds-font-sans text-sm text-(--ds-raw-bg-surface-light)/80 m-0">
          About details are currently unavailable.
        </p>
      ) : (
        <div className="flex flex-col gap-4 max-w-[58ch]">
          {paragraphs.map((text, idx) => (
            <p
              key={idx}
              className="ds-font-sans text-base sm:text-[1.0625rem] leading-[1.7] text-(--ds-raw-bg-surface-light)/95 m-0"
            >
              {text}
            </p>
          ))}
        </div>
      )}
    </article>
  );
}
