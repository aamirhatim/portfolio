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

/**
 * Returns list of documents from a given Firestore collection.
 */
export async function getDocumentsFromCollection(
  firebaseApp: FirebaseApp,
  collectionName: string,
  queryOptions?: QueryConstraint[]
): Promise<FirestoreDocType[] | null> {
  const db = getFirestore(firebaseApp);
  const q = query(collection(db, collectionName), ...(queryOptions ?? []));

  try {
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((item) => ({
      id: item.id,
      data: item.data(),
    }));
  } catch (error) {
    console.error(`Error getting docs from '${collectionName}':`, error);
    return null;
  }
}

/**
 * Fetches a single document from a Firestore collection by ID.
 */
export async function getDocumentFromId(
  firebaseApp: FirebaseApp,
  collectionName: string,
  docId: string
): Promise<FirestoreDocType | null> {
  const db = getFirestore(firebaseApp);
  const docRef = doc(db, collectionName, docId);

  try {
    const snapshot = await getDoc(docRef);
    if (!snapshot.exists()) {
      console.warn(`No document found in '${collectionName}' with ID: ${docId}`);
      return null;
    }
    return {
      id: snapshot.id,
      data: snapshot.data(),
    } as FirestoreDocType;
  } catch (error) {
    console.error(`Error getting document '${docId}' from '${collectionName}':`, error);
    return null;
  }
}

/**
 * Resolves and caches a Firebase Storage download URL by storage path.
 */
export async function loadImgIntoCache(
  firebaseApp: FirebaseApp,
  imgPath: string
): Promise<string | null> {
  const cached = globalImgCache.get(imgPath);
  if (cached) return cached;

  try {
    const storage = getStorage(firebaseApp);
    const url = await getDownloadURL(ref(storage, imgPath));
    globalImgCache.set(imgPath, url);
    return url;
  } catch (error) {
    console.error("Failed to load image or get download URL:", error);
    return null;
  }
}
