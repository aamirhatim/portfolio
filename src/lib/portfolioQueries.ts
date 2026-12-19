import { FirebaseApp } from "firebase/app";
import { orderBy, where } from "firebase/firestore";
import { EducationType, JobType, PatentType, ProjectType } from "../data/datatypes";
import { getDocumentsFromCollection } from "./firestoreLib";
import { prefetchQuery } from "./hooks/useCachedQuery";

export const MAX_SPOTLIGHT_PROJECTS = 6;

export const QUERY_KEYS = {
  spotlight: "projects:spotlight",
  allProjects: "projects:all",
  about: "aboutme",
  jobs: "experience:jobs",
  patents: "experience:patents",
  education: "experience:education",
} as const;

export async function fetchSpotlightProjects(app: FirebaseApp): Promise<ProjectType[]> {
  const docs = await getDocumentsFromCollection(app, "projects", [
    where("spotlight", "==", true),
    orderBy("publishDate", "desc"),
  ]);
  return (docs || [])
    .slice(0, MAX_SPOTLIGHT_PROJECTS)
    .map((d) => ({ id: d.id, ...d.data }) as ProjectType);
}

export async function fetchAllProjects(app: FirebaseApp): Promise<ProjectType[]> {
  const docs = await getDocumentsFromCollection(app, "projects", [
    orderBy("publishDate", "desc"),
  ]);
  return (docs || []).map((d) => ({ id: d.id, ...d.data }) as ProjectType);
}

export async function fetchAboutParagraphs(app: FirebaseApp): Promise<string[]> {
  const docs = await getDocumentsFromCollection(app, "aboutme", [orderBy("order")]);
  return (docs || [])
    .map((doc) => doc.data.text)
    .filter((text): text is string => typeof text === "string" && text.trim().length > 0);
}

export async function fetchJobs(app: FirebaseApp): Promise<JobType[]> {
  const docs = await getDocumentsFromCollection(app, "jobs", [orderBy("order", "desc")]);
  return (docs || []).map((d) => d.data as JobType);
}

export async function fetchPatents(app: FirebaseApp): Promise<PatentType[]> {
  const docs = await getDocumentsFromCollection(app, "patents", [orderBy("status")]);
  return (docs || []).map((d) => ({ id: d.id, ...d.data }) as PatentType);
}

export async function fetchEducation(app: FirebaseApp): Promise<EducationType[]> {
  const docs = await getDocumentsFromCollection(app, "education", [orderBy("end", "desc")]);
  return (docs || []).map((d) => ({ id: d.id, ...d.data }) as EducationType);
}

export function prefetchRouteData(app: FirebaseApp, href: string): void {
  if (href === "/") {
    prefetchQuery(QUERY_KEYS.spotlight, () => fetchSpotlightProjects(app));
  } else if (href === "/projects") {
    prefetchQuery(QUERY_KEYS.allProjects, () => fetchAllProjects(app));
  } else if (href === "/about") {
    prefetchQuery(QUERY_KEYS.about, () => fetchAboutParagraphs(app));
  } else if (href === "/experience") {
    prefetchQuery(QUERY_KEYS.jobs, () => fetchJobs(app));
    prefetchQuery(QUERY_KEYS.patents, () => fetchPatents(app));
    prefetchQuery(QUERY_KEYS.education, () => fetchEducation(app));
  }
}
