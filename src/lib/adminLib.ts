import { FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { deleteObject, getStorage, listAll, ref, uploadBytes } from "firebase/storage";
import { ArticleType } from "../data/datatypes";
import { getDocumentsFromCollection } from "./firestoreLib";
import { isSafeStorageFilename } from "./urlUtils";

/**
 * Formats the current local calendar date as `YYYY-MM-DD` (avoids UTC evening day-rollover).
 */
export function getLocalDateStamp(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getFirebaseErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

// --- Authentication ---

/**
 * Authenticates an admin user using email and password.
 * Returns a safe, user-facing error message without leaking account enumeration details.
 */
export async function loginAdmin(
  firebaseApp: FirebaseApp,
  email: string,
  pass: string
): Promise<AuthActionResult> {
  const auth = getAuth(firebaseApp);
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    return { ok: true };
  } catch (error) {
    const code = getFirebaseErrorCode(error);
    if (code === "auth/too-many-requests") {
      return { ok: false, error: "Too many failed attempts. Please wait and try again." };
    }
    if (code === "auth/network-request-failed") {
      return { ok: false, error: "Network error. Check your connection and try again." };
    }
    return { ok: false, error: "Invalid credentials. Please try again." };
  }
}

/**
 * Signs out the currently authenticated admin user.
 */
export async function logoutAdmin(firebaseApp: FirebaseApp): Promise<void> {
  const auth = getAuth(firebaseApp);
  await signOut(auth);
}

/**
 * Authenticates an admin user using a Google Sign-In popup.
 */
export async function loginWithGoogleAdmin(firebaseApp: FirebaseApp): Promise<AuthActionResult> {
  const auth = getAuth(firebaseApp);
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
    return { ok: true };
  } catch (error) {
    const code = getFirebaseErrorCode(error);
    if (code === "auth/popup-closed-by-user") {
      return { ok: false, error: "Sign-in popup was closed before completing." };
    }
    if (code === "auth/popup-blocked") {
      return { ok: false, error: "Popup was blocked by your browser. Allow popups and try again." };
    }
    if (code === "auth/network-request-failed") {
      return { ok: false, error: "Network error. Check your connection and try again." };
    }
    return { ok: false, error: "Google login failed. Please try again." };
  }
}

export type AdminCheckResult = "admin" | "denied" | "error";

/**
 * Checks whether a user UID exists in the `admins` allowlist collection.
 * Distinguishes transient network/service errors from missing allowlist entries so
 * legitimate admins are never falsely signed out.
 */
export async function checkIsAdmin(
  firebaseApp: FirebaseApp,
  uid: string
): Promise<AdminCheckResult> {
  const db = getFirestore(firebaseApp);
  try {
    const adminDoc = await getDoc(doc(db, "admins", uid));
    return adminDoc.exists() ? "admin" : "denied";
  } catch (error) {
    const code = getFirebaseErrorCode(error);
    if (code === "permission-denied") {
      return "denied";
    }
    console.error("Error verifying admin status:", error);
    return "error";
  }
}

// --- Generic Collection CRUD Operations ---

/**
 * Creates a new document in the specified Firestore collection and returns its ID.
 * Rejects on Firestore/permission errors; callers handle logging and UI messaging.
 */
export async function createDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  data: object
): Promise<string> {
  const db = getFirestore(firebaseApp);
  const docRef = await addDoc(collection(db, collectionName), data);
  return docRef.id;
}

/**
 * Updates an existing document in the specified Firestore collection.
 * Rejects on Firestore/permission errors; callers handle logging and UI messaging.
 */
export async function updateDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string,
  data: object
): Promise<void> {
  const db = getFirestore(firebaseApp);
  await updateDoc(doc(db, collectionName, docId), data);
}

const MAX_BATCH_WRITES = 500;

/**
 * Atomically applies partial field updates to multiple documents in one Firestore batch.
 * Used for inline reordering so list order changes either all succeed or all fail together.
 * Throws if `updates.length` exceeds Firestore's 500-write atomic batch limit.
 */
export async function batchUpdateDocuments(
  firebaseApp: FirebaseApp,
  collectionName: string,
  updates: Array<{ id: string; data: object }>
): Promise<void> {
  if (updates.length === 0) return;
  if (updates.length > MAX_BATCH_WRITES) {
    throw new Error(
      `Cannot atomically update ${updates.length} documents (Firestore batch limit is ${MAX_BATCH_WRITES}).`
    );
  }
  const db = getFirestore(firebaseApp);
  const batch = writeBatch(db);
  for (const entry of updates) {
    batch.update(doc(db, collectionName, entry.id), entry.data);
  }
  await batch.commit();
}

/**
 * Deletes a document from the specified Firestore collection.
 * Rejects on Firestore/permission errors; callers handle logging and UI messaging.
 */
export async function deleteDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string
): Promise<void> {
  const db = getFirestore(firebaseApp);
  await deleteDoc(doc(db, collectionName, docId));
}

// --- Article CRUD Operations ---

/**
 * Fetches all articles (published and drafts) keyed by project ID.
 * Requires an authenticated admin session per firestore.rules.
 */
export async function fetchAllArticles(
  firebaseApp: FirebaseApp
): Promise<Record<string, ArticleType>> {
  const docs = await getDocumentsFromCollection(firebaseApp, "articles");
  const map: Record<string, ArticleType> = {};
  for (const item of docs) {
    map[item.id] = item.data as ArticleType;
  }
  return map;
}

/**
 * Fetches a single article document (including unpublished drafts) by project ID.
 * Returns `null` if no article exists yet.
 */
export async function fetchArticleForEdit(
  firebaseApp: FirebaseApp,
  projectId: string
): Promise<ArticleType | null> {
  return getDoc(doc(getFirestore(firebaseApp), "articles", projectId)).then((snapshot) =>
    snapshot.exists() ? (snapshot.data() as ArticleType) : null
  );
}

/**
 * Writes a full article payload conforming to `isValidArticle()` in firestore.rules.
 * When `failIfExists` is true, refuses to overwrite an article created concurrently.
 */
export async function saveArticle(
  firebaseApp: FirebaseApp,
  projectId: string,
  payload: ArticleType,
  options?: { failIfExists?: boolean }
): Promise<void> {
  const db = getFirestore(firebaseApp);
  const docRef = doc(db, "articles", projectId);
  if (options?.failIfExists) {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      throw new Error("An article for this project already exists. Reopen it to edit.");
    }
  }
  await setDoc(docRef, payload);
}

/**
 * Toggles an article's `public` visibility flag, preserving its original `publishDate`
 * when already published before and stamping `lastUpdated` with today's local date.
 */
export async function toggleArticlePublish(
  firebaseApp: FirebaseApp,
  projectId: string,
  article: ArticleType
): Promise<ArticleType> {
  const today = getLocalDateStamp();
  const nextPublic = !article.public;
  const updatedArticle: ArticleType = {
    ...article,
    blocks: article.blocks,
    createdAt: article.createdAt || today,
    public: nextPublic,
    lastUpdated: today,
  };

  if (nextPublic && !article.publishDate) {
    updatedArticle.publishDate = today;
  }

  await saveArticle(firebaseApp, projectId, updatedArticle);
  return updatedArticle;
}

/**
 * Deletes an article document from Firestore by project ID.
 * Leaves uploaded Storage images under `proj_img/{projectId}/article/` intact for reuse.
 */
export async function deleteArticle(firebaseApp: FirebaseApp, projectId: string): Promise<void> {
  await deleteDocument(firebaseApp, "articles", projectId);
}

// --- Article Image Storage Helpers ---

export const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
  "image/tiff",
]);

/** Derived `accept` attribute matching `ALLOWED_IMAGE_TYPES`. */
export const ALLOWED_IMAGE_ACCEPT = Array.from(ALLOWED_IMAGE_TYPES).join(",");

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_BASE_FILENAME_LENGTH = 120;
const SAFE_PROJECT_ID_RE = /^[a-zA-Z0-9_-]+$/;

/**
 * Validates an image file against storage.rules raster MIME and size constraints.
 * Rejects 0-byte files and unsupported types (such as SVG).
 * Returns an error message string if invalid, or `null` when valid.
 */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Unsupported image type "${file.type || "unknown"}". Allowed types: JPEG, PNG, WebP, GIF, AVIF, TIFF.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes) and cannot be uploaded.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 10 MB upload limit.`;
  }
  return null;
}

let uploadCounter = 0;

/**
 * Sanitizes an uploaded filename (collapsing `..` segments and capping length) and prefixes
 * a timestamp + monotonic counter to guarantee collision-free Storage paths.
 */
export function buildArticleImageFilename(originalName: string): string {
  uploadCounter += 1;
  const cleaned = originalName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, MAX_BASE_FILENAME_LENGTH);
  const safeBase = cleaned || "article_image.png";
  return `${Date.now()}_${uploadCounter}_${safeBase}`;
}

/**
 * Lists uploaded image filenames stored under `proj_img/{projectId}/article/`.
 * Throws on Storage errors so callers can surface partial-load warnings if desired.
 */
export async function listArticleImages(
  firebaseApp: FirebaseApp,
  projectId: string
): Promise<string[]> {
  if (!SAFE_PROJECT_ID_RE.test(projectId)) return [];
  const storage = getStorage(firebaseApp);
  const folderRef = ref(storage, `proj_img/${projectId}/article`);
  const res = await listAll(folderRef);
  return res.items.map((item) => item.name).sort((a, b) => a.localeCompare(b));
}

/**
 * Uploads a validated raster image to `proj_img/{projectId}/article/{storageFilename}`.
 */
export async function uploadArticleImage(
  firebaseApp: FirebaseApp,
  projectId: string,
  file: File,
  storageFilename: string
): Promise<string> {
  if (!SAFE_PROJECT_ID_RE.test(projectId)) {
    throw new Error("Invalid project ID for storage upload.");
  }
  if (!isSafeStorageFilename(storageFilename)) {
    throw new Error("Invalid filename for storage upload.");
  }
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const storage = getStorage(firebaseApp);
  const storagePath = `proj_img/${projectId}/article/${storageFilename}`;
  await uploadBytes(ref(storage, storagePath), file, { contentType: file.type });
  return storagePath;
}

/**
 * Removes an uploaded article image from Firebase Storage (used for rollback on failed saves).
 * Defense-in-depth: only permits paths scoped under `proj_img/` without traversal segments.
 */
export async function deleteArticleImage(
  firebaseApp: FirebaseApp,
  storagePath: string
): Promise<void> {
  if (!storagePath.startsWith("proj_img/") || storagePath.includes("..")) {
    throw new Error("Refusing to delete Storage object outside proj_img/.");
  }
  const storage = getStorage(firebaseApp);
  await deleteObject(ref(storage, storagePath));
}
