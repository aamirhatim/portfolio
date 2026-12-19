import { FirebaseApp } from "firebase/app";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  QueryConstraint,
} from "firebase/firestore";
import { getDownloadURL, getStorage, ref } from "firebase/storage";
import { FirestoreDocType } from "../data/datatypes";

const globalImgCache = new Map<string, string>();
const inFlightImgRequests = new Map<string, Promise<string | null>>();

function isPermissionDeniedError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "permission-denied"
  );
}

/**
 * Fetches documents from a Firestore collection.
 * Rejects on network/permission errors so callers can avoid caching transient failures as empty lists.
 */
export async function getDocumentsFromCollection(
  firebaseApp: FirebaseApp,
  collectionName: string,
  queryOptions?: QueryConstraint[]
): Promise<FirestoreDocType[]> {
  const db = getFirestore(firebaseApp);
  const q = query(collection(db, collectionName), ...(queryOptions ?? []));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map((item) => ({
    id: item.id,
    data: item.data(),
  }));
}

export interface GetDocumentOptions {
  /** When true, returns `null` silently on `permission-denied` (e.g. private draft articles). */
  nullOnPermissionDenied?: boolean;
}

/**
 * Fetches a single document by ID.
 * Returns `null` when the document does not exist (or on `permission-denied` when opted in).
 * Rejects on unexpected network/runtime errors.
 */
export async function getDocumentFromId(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string,
  options?: GetDocumentOptions
): Promise<FirestoreDocType | null> {
  const db = getFirestore(firebaseApp);
  const docRef = doc(db, collectionName, docId);

  try {
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      return null;
    }
    return {
      id: snapshot.id,
      data: snapshot.data(),
    };
  } catch (error) {
    if (options?.nullOnPermissionDenied && isPermissionDeniedError(error)) {
      return null;
    }
    throw error;
  }
}

/**
 * Resolves and caches a Firebase Storage download URL with in-flight deduplication.
 * Normalizes leading slashes so `"proj_img/..."` and `"/proj_img/..."` share the same cache entry.
 */
export async function loadImgIntoCache(
  firebaseApp: FirebaseApp,
  imgPath: string
): Promise<string | null> {
  const normalizedPath = imgPath.replace(/^\/+/, "");
  if (!normalizedPath) return null;

  const cached = globalImgCache.get(normalizedPath);
  if (cached) return cached;

  const pending = inFlightImgRequests.get(normalizedPath);
  if (pending) return pending;

  const request = (async () => {
    try {
      const storage = getStorage(firebaseApp);
      const url = await getDownloadURL(ref(storage, normalizedPath));
      globalImgCache.set(normalizedPath, url);
      return url;
    } catch (error) {
      console.error("Failed to load image or get download URL:", error);
      return null;
    } finally {
      inFlightImgRequests.delete(normalizedPath);
    }
  })();

  inFlightImgRequests.set(normalizedPath, request);
  return request;
}
