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
} from "firebase/firestore";
import { getStorage, listAll, ref, uploadBytes } from "firebase/storage";
import { ArticleType } from "../data/datatypes";
import { getDocumentsFromCollection } from "./firestoreLib";

// --- Authentication ---

/**
 * Authenticates an admin user using email and password.
 */
export async function loginAdmin(
  firebaseApp: FirebaseApp,
  email: string,
  pass: string
): Promise<boolean> {
  const auth = getAuth(firebaseApp);
  try {
    await signInWithEmailAndPassword(auth, email, pass);
    return true;
  } catch (error) {
    console.error("Login failed", error);
    return false;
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
export async function loginWithGoogleAdmin(firebaseApp: FirebaseApp): Promise<boolean> {
  const auth = getAuth(firebaseApp);
  const provider = new GoogleAuthProvider();
  try {
    await signInWithPopup(auth, provider);
    return true;
  } catch (error) {
    console.error("Google login failed", error);
    return false;
  }
}

/**
 * Checks whether a user UID exists in the `admins` allowlist collection.
 */
export async function checkIsAdmin(firebaseApp: FirebaseApp, uid: string): Promise<boolean> {
  const db = getFirestore(firebaseApp);
  try {
    const adminDoc = await getDoc(doc(db, "admins", uid));
    return adminDoc.exists();
  } catch (error) {
    console.error("Error checking admin status:", error);
    return false;
  }
}

// --- Generic Collection CRUD Operations ---

/**
 * Creates a new document in the specified Firestore collection.
 */
export async function createDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  data: object
): Promise<string> {
  const db = getFirestore(firebaseApp);
  try {
    const docRef = await addDoc(collection(db, collectionName), data);
    return docRef.id;
  } catch (error) {
    console.error("Error creating document:", error);
    throw error;
  }
}

/**
 * Updates an existing document in the specified Firestore collection.
 */
export async function updateDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string,
  data: object
): Promise<boolean> {
  const db = getFirestore(firebaseApp);
  try {
    await updateDoc(doc(db, collectionName, docId), data);
    return true;
  } catch (error) {
    console.error("Error updating document:", error);
    throw error;
  }
}

/**
 * Deletes a document from the specified Firestore collection.
 */
export async function deleteDocument(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string
): Promise<boolean> {
  const db = getFirestore(firebaseApp);
  try {
    await deleteDoc(doc(db, collectionName, docId));
    return true;
  } catch (error) {
    console.error("Error deleting document:", error);
    throw error;
  }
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
  if (!docs) {
    throw new Error("Failed to load articles from Firestore.");
  }

  const map: Record<string, ArticleType> = {};
  for (const item of docs) {
    map[item.id] = item.data as ArticleType;
  }
  return map;
}

/**
 * Fetches a single article document (including unpublished drafts) by project ID.
 */
export async function fetchArticleForEdit(
  firebaseApp: FirebaseApp,
  projectId: string
): Promise<ArticleType | null> {
  const db = getFirestore(firebaseApp);
  const snapshot = await getDoc(doc(db, "articles", projectId));
  if (!snapshot.exists()) {
    return null;
  }
  return snapshot.data() as ArticleType;
}

/**
 * Writes an article payload conforming to `isValidArticle()` in firestore.rules.
 */
export async function saveArticle(
  firebaseApp: FirebaseApp,
  projectId: string,
  payload: ArticleType
): Promise<void> {
  const db = getFirestore(firebaseApp);
  await setDoc(doc(db, "articles", projectId), payload);
}

/**
 * Toggles an article's `public` visibility flag, stamping publishDate/lastUpdated.
 */
export async function toggleArticlePublish(
  firebaseApp: FirebaseApp,
  projectId: string,
  article: ArticleType
): Promise<ArticleType> {
  const today = new Date().toISOString().split("T")[0];
  const nextPublic = !article.public;
  const updatedArticle: ArticleType = {
    blocks: article.blocks,
    createdAt: article.createdAt || today,
    public: nextPublic,
    lastUpdated: today,
  };

  if (nextPublic) {
    updatedArticle.publishDate = today;
  } else if (article.publishDate) {
    updatedArticle.publishDate = article.publishDate;
  }

  await saveArticle(firebaseApp, projectId, updatedArticle);
  return updatedArticle;
}

/**
 * Deletes an article document from Firestore by project ID.
 */
export async function deleteArticle(firebaseApp: FirebaseApp, projectId: string): Promise<void> {
  const db = getFirestore(firebaseApp);
  await deleteDoc(doc(db, "articles", projectId));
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

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

const SAFE_PROJECT_ID_RE = /^[a-zA-Z0-9_-]+$/;
const SAFE_FILENAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

/**
 * Validates an image file against storage.rules raster MIME and size constraints.
 * Returns an error message string if invalid, or null when valid.
 */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return `Unsupported image type "${file.type || "unknown"}". Allowed types: JPEG, PNG, WebP, GIF, AVIF, TIFF.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `"${file.name}" exceeds the 10 MB upload limit.`;
  }
  return null;
}

/**
 * Sanitizes an uploaded filename and prefixes a timestamp to prevent overwrites.
 */
export function buildArticleImageFilename(originalName: string): string {
  const cleaned = originalName.replace(/[^a-zA-Z0-9._-]/g, "_").replace(/^[._-]+/, "");
  const safeBase = cleaned || "article_image.png";
  return `${Date.now()}_${safeBase}`;
}

/**
 * Lists uploaded image filenames stored under `proj_img/{projectId}/article/`.
 */
export async function listArticleImages(
  firebaseApp: FirebaseApp,
  projectId: string
): Promise<string[]> {
  if (!SAFE_PROJECT_ID_RE.test(projectId)) return [];
  const storage = getStorage(firebaseApp);
  const folderRef = ref(storage, `proj_img/${projectId}/article`);
  try {
    const res = await listAll(folderRef);
    return res.items.map((item) => item.name).sort((a, b) => a.localeCompare(b));
  } catch (error) {
    console.error("Error listing article images:", error);
    return [];
  }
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
  if (!SAFE_FILENAME_RE.test(storageFilename) || storageFilename.includes("..")) {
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
