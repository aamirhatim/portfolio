import { useCallback, useEffect } from "react";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { EducationType, JobType, PatentType } from "../../data/datatypes";
import { ExperienceDossier } from "../../design/components";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { useCachedQuery } from "../../lib/hooks/useCachedQuery";

/**
 * Right-column Experience dossier rendered at `/experience` inside HomeSplitLayout.
 * Fetches work history, patents, and education from Firestore using cached queries.
 */
export function ExperiencePage() {
  const firebaseAppContext = useFirebaseAppContext();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const fetchJobs = useCallback(async () => {
    const docs = await getDocumentsFromCollection(firebaseAppContext, "jobs", [
      orderBy("order", "desc"),
    ]);
    return (docs || []).map((d) => d.data as JobType);
  }, [firebaseAppContext]);

  const fetchPatents = useCallback(async () => {
    const docs = await getDocumentsFromCollection(firebaseAppContext, "patents", [
      orderBy("status"),
    ]);
    return (docs || []).map((d) => ({ id: d.id, ...d.data }) as PatentType);
  }, [firebaseAppContext]);

  const fetchEducation = useCallback(async () => {
    const docs = await getDocumentsFromCollection(firebaseAppContext, "education", [
      orderBy("end", "desc"),
    ]);
    return (docs || []).map((d) => ({ id: d.id, ...d.data }) as EducationType);
  }, [firebaseAppContext]);

  const { data: jobs = [], isLoading: isLoadingJobs } = useCachedQuery(
    "experience:jobs",
    fetchJobs
  );
  const { data: patents = [], isLoading: isLoadingPatents } = useCachedQuery(
    "experience:patents",
    fetchPatents
  );
  const { data: education = [], isLoading: isLoadingEducation } = useCachedQuery(
    "experience:education",
    fetchEducation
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
