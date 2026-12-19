import { useCallback, useEffect } from "react";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { ExperienceDossier } from "../../design/components";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";
import {
  fetchEducation,
  fetchJobs,
  fetchPatents,
  QUERY_KEYS,
} from "../../lib/portfolioQueries";

/**
 * Right-column Experience dossier rendered at `/experience` inside HomeSplitLayout.
 * Fetches work history, patents, and education from Firestore using cached queries.
 */
export function ExperiencePage() {
  const firebaseAppContext = useFirebaseAppContext();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const loadJobs = useCallback(() => fetchJobs(firebaseAppContext), [firebaseAppContext]);
  const loadPatents = useCallback(() => fetchPatents(firebaseAppContext), [firebaseAppContext]);
  const loadEducation = useCallback(() => fetchEducation(firebaseAppContext), [firebaseAppContext]);

  const { data: jobs = [], isLoading: isLoadingJobs } = useCachedQuery(
    QUERY_KEYS.jobs,
    loadJobs
  );
  const { data: patents = [], isLoading: isLoadingPatents } = useCachedQuery(
    QUERY_KEYS.patents,
    loadPatents
  );
  const { data: education = [], isLoading: isLoadingEducation } = useCachedQuery(
    QUERY_KEYS.education,
    loadEducation
  );

  return (
    <ExperienceDossier
      jobs={jobs}
      patents={patents}
      education={education}
      isLoadingJobs={isLoadingJobs}
      isLoadingPatents={isLoadingPatents}
      isLoadingEducation={isLoadingEducation}
      className="ds-home-experience"
    />
  );
}
