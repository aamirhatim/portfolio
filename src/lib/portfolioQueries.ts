import { FirebaseApp } from "firebase/app";
import { orderBy } from "firebase/firestore";
import { EducationType, JobType, PatentType, ProjectType } from "../data/datatypes";
import { getDocumentsFromCollection } from "./firestoreLib";
import { prefetchQuery } from "./hooks/useCachedQuery";

/** Maximum number of spotlight projects displayed on the Home rail. */
export const MAX_SPOTLIGHT_PROJECTS = 5;

/** Shared cache keys for public Firestore queries. */
export const QUERY_KEYS = {
  spotlight: "projects:spotlight",
  allProjects: "projects:all",
  about: "aboutme",
  jobs: "experience:jobs",
  patents: "experience:patents",
  education: "experience:education",
} as const;

function getOptionalOrder(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Orders projects by numeric `order` ascending (lower numbers appear first).
 * Projects without an `order` come after ordered projects, sorted by `publishDate` descending.
 * Shared across `/`, `/projects`, and the Admin Projects tab so ordering stays identical.
 */
export function compareProjectOrder(
  a: { order?: unknown; publishDate?: unknown },
  b: { order?: unknown; publishDate?: unknown }
): number {
  const orderA = getOptionalOrder(a.order);
  const orderB = getOptionalOrder(b.order);
  if (orderA !== null && orderB !== null && orderA !== orderB) {
    return orderA - orderB;
  }
  if (orderA !== null && orderB === null) return -1;
  if (orderA === null && orderB !== null) return 1;
  return String(b.publishDate ?? "").localeCompare(String(a.publishDate ?? ""));
}

/**
 * Fetches all projects ordered by optional `order` ascending, then `publishDate` descending.
 * Sorts client-side so projects missing `order` are never dropped by Firestore `orderBy`.
 * Throws on Firestore errors so `useCachedQuery` never caches transient failures as empty lists.
 */
export async function fetchAllProjects(app: FirebaseApp): Promise<ProjectType[]> {
  const docs = await getDocumentsFromCollection(app, "projects", [
    orderBy("publishDate", "desc"),
  ]);
  return docs
    .map((d) => ({ id: d.id, ...d.data }) as ProjectType)
    .sort(compareProjectOrder);
}

/**
 * Returns spotlight projects derived from the shared `projects:all` fetch so the Home rail
 * and `/projects` share one network read and require no composite Firestore index.
 */
export function selectSpotlightProjects(projects: ProjectType[]): ProjectType[] {
  return projects
    .filter((p) => Boolean(p.spotlight) && !p.archived)
    .slice(0, MAX_SPOTLIGHT_PROJECTS);
}

/**
 * Fetches ordered biography paragraphs displayed on `/about`.
 */
export async function fetchAboutParagraphs(app: FirebaseApp): Promise<string[]> {
  const docs = await getDocumentsFromCollection(app, "aboutme", [orderBy("order")]);
  return docs
    .map((doc) => doc.data.text)
    .filter((text): text is string => typeof text === "string" && text.trim().length > 0);
}

/**
 * Fetches work history entries ordered by `order` descending for `/experience`.
 */
export async function fetchJobs(app: FirebaseApp): Promise<JobType[]> {
  const docs = await getDocumentsFromCollection(app, "jobs", [orderBy("order", "desc")]);
  return docs.map((d) => d.data as JobType);
}

/**
 * Fetches patent records ordered by status ascending, then year descending for deterministic sorting.
 */
export async function fetchPatents(app: FirebaseApp): Promise<PatentType[]> {
  const docs = await getDocumentsFromCollection(app, "patents", [orderBy("status")]);
  return docs
    .map((d) => ({ id: d.id, ...d.data }) as PatentType)
    .sort((a, b) => {
      const statusCmp = (a.status ?? "").localeCompare(b.status ?? "");
      if (statusCmp !== 0) return statusCmp;
      return (b.year ?? 0) - (a.year ?? 0);
    });
}

/**
 * Fetches academic credentials ordered by graduation year descending for `/experience`.
 */
export async function fetchEducation(app: FirebaseApp): Promise<EducationType[]> {
  const docs = await getDocumentsFromCollection(app, "education", [orderBy("end", "desc")]);
  return docs.map((d) => ({ id: d.id, ...d.data }) as EducationType);
}

/**
 * Pre-warms the in-memory query cache for a given route path (handles trailing slashes).
 */
export function prefetchRouteData(app: FirebaseApp, href: string): void {
  const normalized = href.length > 1 ? href.replace(/\/+$/, "") : href;
  if (normalized === "/" || normalized === "/projects") {
    prefetchQuery(QUERY_KEYS.allProjects, () => fetchAllProjects(app));
  } else if (normalized === "/about") {
    prefetchQuery(QUERY_KEYS.about, () => fetchAboutParagraphs(app));
  } else if (normalized === "/experience") {
    prefetchQuery(QUERY_KEYS.jobs, () => fetchJobs(app));
    prefetchQuery(QUERY_KEYS.patents, () => fetchPatents(app));
    prefetchQuery(QUERY_KEYS.education, () => fetchEducation(app));
  }
}
