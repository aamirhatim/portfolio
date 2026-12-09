import { useEffect, useState } from "react";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { Divider, Skeleton } from "../../design/components";
import { getSurfaceGrainProps } from "../../design/tokens/grain";

const ABOUT_TIMEOUT_MS = 4500;

// Cache about paragraphs in memory so switching back to /about renders synchronously in view transitions
let cachedAboutParagraphs: string[] | null = null;

/**
 * Right-column editorial About panel rendered at `/about` inside HomeSplitLayout.
 */
export function AboutPage() {
  const firebaseAppContext = useFirebaseAppContext();
  const { className: grainClass, ...grainAttrs } = getSurfaceGrainProps(
    "low",
    "surface",
    true
  );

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
    <article
      aria-labelledby="about-heading"
      {...grainAttrs}
      className={`ds-home-about w-full lg:min-h-[86vh] rounded-[var(--ds-radius-md)] lg:rounded-b-none bg-(--ds-bg-surface) text-(--ds-ink-primary) border border-(--ds-border-subtle) lg:border-b-0 shadow-[var(--ds-shadow-lift)] px-6 py-7 sm:px-9 sm:py-8 lg:pb-16 ${grainClass}`}
    >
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
    </article>
  );
}
