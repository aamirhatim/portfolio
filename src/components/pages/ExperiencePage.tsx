import { useEffect, useState } from "react";
import { orderBy } from "firebase/firestore";
import { useFirebaseAppContext } from "../../context/firebaseAppContext";
import { EducationType, JobType, PatentType } from "../../data/datatypes";
import { getDocumentsFromCollection } from "../../lib/firestoreLib";
import { ExperienceDossier } from "../../design/components";

const EXPERIENCE_TIMEOUT_MS = 4500;

// Cache experience collections in memory so route transitions render synchronously
let cachedJobs: JobType[] | null = null;
let cachedPatents: PatentType[] | null = null;
let cachedEducation: EducationType[] | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise((resolve, reject) => {
    const timeoutId = window.setTimeout(() => resolve(null), ms);
    promise
      .then((value) => {
        window.clearTimeout(timeoutId);
        resolve(value);
      })
      .catch((error) => {
        window.clearTimeout(timeoutId);
        reject(error);
      });
  });
}

/**
 * Right-column Experience dossier rendered at `/experience` inside HomeSplitLayout.
 * Fetches work history, patents, and education from Firestore and renders with
 * staggered View Transition entry/exit blocks.
 */
export function ExperiencePage() {
  const firebaseAppContext = useFirebaseAppContext();

  const [jobs, setJobs] = useState<JobType[]>(() => cachedJobs ?? []);
  const [patents, setPatents] = useState<PatentType[]>(
    () => cachedPatents ?? []
  );
  const [education, setEducation] = useState<EducationType[]>(
    () => cachedEducation ?? []
  );

  const [isLoadingJobs, setIsLoadingJobs] = useState(
    () => cachedJobs === null
  );
  const [isLoadingPatents, setIsLoadingPatents] = useState(
    () => cachedPatents === null
  );
  const [isLoadingEducation, setIsLoadingEducation] = useState(
    () => cachedEducation === null
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    let active = true;

    if (cachedJobs === null) {
      withTimeout(
        getDocumentsFromCollection(firebaseAppContext, "jobs", [
          orderBy("order", "desc"),
        ]),
        EXPERIENCE_TIMEOUT_MS
      )
        .then((docs) => {
          if (!active) return;
          const parsed = (docs || []).map((d) => d.data as JobType);
          if (docs !== null) {
            cachedJobs = parsed;
          }
          setJobs(parsed);
          setIsLoadingJobs(false);
        })
        .catch((err) => {
          console.error("Failed to load jobs:", err);
          if (active) setIsLoadingJobs(false);
        });
    }

    if (cachedPatents === null) {
      withTimeout(
        getDocumentsFromCollection(firebaseAppContext, "patents", [
          orderBy("status"),
        ]),
        EXPERIENCE_TIMEOUT_MS
      )
        .then((docs) => {
          if (!active) return;
          const parsed = (docs || []).map(
            (d) => ({ id: d.id, ...d.data }) as PatentType
          );
          if (docs !== null) {
            cachedPatents = parsed;
          }
          setPatents(parsed);
          setIsLoadingPatents(false);
        })
        .catch((err) => {
          console.error("Failed to load patents:", err);
          if (active) setIsLoadingPatents(false);
        });
    }

    if (cachedEducation === null) {
      withTimeout(
        getDocumentsFromCollection(firebaseAppContext, "education", [
          orderBy("end", "desc"),
        ]),
        EXPERIENCE_TIMEOUT_MS
      )
        .then((docs) => {
          if (!active) return;
          const parsed = (docs || []).map(
            (d) => ({ id: d.id, ...d.data }) as EducationType
          );
          if (docs !== null) {
            cachedEducation = parsed;
          }
          setEducation(parsed);
          setIsLoadingEducation(false);
        })
        .catch((err) => {
          console.error("Failed to load education:", err);
          if (active) setIsLoadingEducation(false);
        });
    }

    return () => {
      active = false;
    };
  }, [firebaseAppContext]);

  return (
    <div className="ds-home-experience w-full">
      <ExperienceDossier
        jobs={jobs}
        patents={patents}
        education={education}
        isLoadingJobs={isLoadingJobs}
        isLoadingPatents={isLoadingPatents}
        isLoadingEducation={isLoadingEducation}
        surface="paper"
        className="lg:min-h-[86vh] lg:rounded-b-none lg:border-b-0 lg:pb-16"
      />
    </div>
  );
}
