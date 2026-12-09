import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { orderBy, where } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ProjectType } from "../../data/datatypes";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { ProjectHighlightEntry, ProjectHighlightList } from "../../design/components";

const SPOTLIGHT_TIMEOUT_MS = 4500;
const MAX_SPOTLIGHT_PROJECTS = 6;

// Cache spotlight projects in memory so returning from /about avoids skeleton flash mid-transition
let cachedSpotlightProjects: ProjectType[] | null = null;

/**
 * Right-column spotlight project highlights panel rendered on `/`.
 */
export function HomePage() {
  const firebaseAppContext = useFirebaseAppContext();
  const navigate = useNavigate();

  const [projects, setProjects] = useState<ProjectType[]>(
    () => cachedSpotlightProjects ?? []
  );
  const [isLoading, setIsLoading] = useState(() => cachedSpotlightProjects === null);

  useEffect(() => {
    if (cachedSpotlightProjects !== null) return;

    let active = true;
    let timeoutId: number | undefined;

    const filter = [where("spotlight", "==", true), orderBy("publishDate", "desc")];
    const queryPromise = getDocumentsFromCollection(firebaseAppContext, "projects", filter);
    const timeoutPromise = new Promise<null>((resolve) => {
      timeoutId = window.setTimeout(() => resolve(null), SPOTLIGHT_TIMEOUT_MS);
    });

    Promise.race([queryPromise, timeoutPromise])
      .then((docs) => {
        if (!active) return;
        const spotlightList = (docs || [])
          .slice(0, MAX_SPOTLIGHT_PROJECTS)
          .map((d) => ({ id: d.id, ...d.data } as ProjectType));
        if (docs !== null) {
          cachedSpotlightProjects = spotlightList;
        }
        setProjects(spotlightList);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load spotlight projects:", err);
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

  const highlightItems = useMemo<ProjectHighlightEntry[]>(
    () =>
      projects.map((project) => ({
        id: project.id,
        title: project.title,
        subtitle: project.subtitle,
        href: `/projects/${project.id}`,
        onClick: (event) => {
          event.preventDefault();
          navigate(`/projects/${project.id}`);
        },
      })),
    [navigate, projects]
  );

  return (
    <ProjectHighlightList
      surface="accent"
      isLoading={isLoading}
      skeletonCount={4}
      items={highlightItems}
      ariaLabel="Project highlights"
      itemViewTransitionPrefix="home-project"
    />
  );
}
