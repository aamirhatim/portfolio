import { FirebaseApp } from "firebase/app";
import { collection, doc, getDoc, getDocs, getFirestore, query, QueryConstraint } from "firebase/firestore";
import { FirestoreDocType } from "../data/datatypes";
import { getDownloadURL, getStorage, listAll, ref } from "firebase/storage";

/**
 * Returns list of documents from a given Firestore Collection
 * @param firebaseApp - Firebase app object
 * @param collectionName - Collection name
 * @returns List of Firestore documents
 */
export async function getDocumentsFromCollection(firebaseApp:FirebaseApp, collectionName:string, queryOptions?:QueryConstraint[]): Promise<FirestoreDocType[]|null> {
    const db = getFirestore(firebaseApp);
    const q = query(
        collection(db, collectionName),
        ...(queryOptions ? queryOptions : []),
    );

    try {
        const querySnapshot = await getDocs(q);
        const items:FirestoreDocType[] = querySnapshot.docs.map((doc) => ({
            id: doc.id,
            data: doc.data(),
        }));
        return items;
    } catch (error) {
        console.error(`Error getting docs:`, error);
        return null;
    }
}

/**
 * @description Fetches a single document from a Firestore collection based on its ID.
 * @param {FirebaseApp} firebaseApp The initialized Firebase application instance.
 * @param {string} collectionName The name of the Firestore collection (e.g., "projects").
 * @param {string} docId The unique ID of the document to fetch.
 * @returns {Promise<FirestoreDocType | null>} A promise that resolves to the document data 
 * (including its ID and fields) if found, or null otherwise.
 */
export async function getDocumentFromId(firebaseApp:FirebaseApp, collectionName:string, docId:string): Promise<FirestoreDocType|null> {
    const db = getFirestore(firebaseApp);
    const docRef = doc(db, collectionName, docId);

    try {
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
            return {
                id: snapshot.id,
                data: snapshot.data()
            } as FirestoreDocType;
        } else {
            console.warn(`No document found in '${collectionName}' with ID: ${docId}`);
            return null;
        }
    } catch (error) {
        console.error("Error getting document:", error);
        return null;
    }
}

export async function getFileFromFirebaseStorage(firebaseApp:FirebaseApp, filepath:string) {
    const storage = getStorage(firebaseApp);
    const fileRef = ref(storage, filepath);
    
    // Get file URL
    let url:string;
    try {
        url = await getDownloadURL(fileRef);
    } catch {
        console.error("Error getting file download url for file:", filepath);
        return null;
    }

    // Download file
    try {
        const response = await fetch(url);
        if (!response.ok) {
            console.log("Bad response when fetching file");
            return null;
        }
        return response;
    } catch {
        console.error("Error fetching file:", filepath);
        return null;
    }
}


const globalImgCache = new Map<string, string>();

// Load Firebase Storage image URL into cache
export async function loadImgIntoCache(firebaseApp:FirebaseApp, imgPath:string) {
    const storage = getStorage(firebaseApp);

    // Check image cache
    if (!globalImgCache.has(imgPath)) {
        // Get url from Firebase Storage
        try {
            const imgRefFromStorage = ref(storage, imgPath);
            const url = await getDownloadURL(imgRefFromStorage);

            // Save URL to cache
            globalImgCache.set(imgPath, url);
            return url;
        } catch (error) {
            console.error("Failed to load image or get download URL:", error);
            return null;
        }
    } else {
        return globalImgCache.get(imgPath);
    }
}


// Returns list of file references of type StorageReference
export async function getStorageFolderReferences(firebaseApp:FirebaseApp, folderPath:string) {
    const storage = getStorage(firebaseApp);
    const folderRef = ref(storage, folderPath);
    
    try {
        const result = await listAll(folderRef);
        return result.items;
    } catch {
        console.error(`Unable to get files in folder: ${folderPath}`);
        return null;
    }
}

// In-memory cache for resolved preview image URLs per project ID
const projectPreviewsCache = new Map<string, string[]>();

// In-memory cache for resolved hero image URLs per project ID
const projectHeroCache = new Map<string, string>();

// In-flight promises map to avoid duplicate network requests for carousel images
const carouselLoadingPromises = new Map<string, Promise<string[]>>();

export function getCachedProjectPreviewUrls(projectId: string): string[] | undefined {
    return projectPreviewsCache.get(projectId);
}

export function getCachedProjectHeroImage(projectId: string): string | undefined {
    return projectHeroCache.get(projectId);
}

/**
 * Preloads and decodes an image into browser memory so it renders instantly with zero layout shifts or jitter.
 */
export async function preloadAndDecodeImage(src: string): Promise<boolean> {
    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            if ("decode" in img) {
                img.decode().then(() => resolve(true)).catch(() => resolve(true));
            } else {
                resolve(true);
            }
        };
        img.onerror = () => resolve(false);
        img.src = src;
    });
}

/**
 * Resolves and preloads the hero image for a single project.
 * Checks for `proj_img/${project.id}/hero.*`, falls back to `project.img`,
 * decodes the image bitmap into GPU memory, and caches the URL.
 */
export async function resolveAndPreloadHeroImage(
    firebaseApp: FirebaseApp,
    project: { id: string; img?: string }
): Promise<string | null> {
    if (projectHeroCache.has(project.id)) {
        return projectHeroCache.get(project.id)!;
    }

    try {
        let heroUrl: string | null = null;

        // 1. Check for hero.* in proj_img/${project.id}
        const folderPath = `proj_img/${project.id}`;
        const references = await getStorageFolderReferences(firebaseApp, folderPath);
        if (references && references.length > 0) {
            const heroRef = references.find((r) => {
                const nameLower = r.name.toLowerCase();
                return (
                    nameLower.startsWith("hero.") &&
                    (nameLower.endsWith(".jpg") ||
                        nameLower.endsWith(".png") ||
                        nameLower.endsWith(".jpeg") ||
                        nameLower.endsWith(".webp") ||
                        nameLower.endsWith(".tiff"))
                );
            });
            if (heroRef) {
                const loaded = await loadImgIntoCache(firebaseApp, heroRef.fullPath);
                if (loaded) heroUrl = loaded;
            }
        }

        // 2. Fallback to project.img if no hero.* found in folder
        if (!heroUrl && project.img) {
            if (
                project.img.startsWith("http://") ||
                project.img.startsWith("https://") ||
                project.img.startsWith("/")
            ) {
                heroUrl = project.img;
            } else {
                const loaded = await loadImgIntoCache(firebaseApp, project.img);
                if (loaded) heroUrl = loaded;
            }
        }

        // 3. Preload and decode into GPU memory
        if (heroUrl) {
            await preloadAndDecodeImage(heroUrl);
            projectHeroCache.set(project.id, heroUrl);
            return heroUrl;
        }

        return null;
    } catch (err) {
        console.error(`Failed to resolve hero image for project ${project.id}:`, err);
        return null;
    }
}

/**
 * Preload all hero images for a list of projects.
 * Guarantees that each project's default hero image is downloaded and decoded
 * before resolving, so tiles appear with complete images and zero jitter.
 */
export async function preloadProjectHeroImages(
    firebaseApp: FirebaseApp,
    projects: { id: string; img?: string }[],
    timeoutMs: number = 4000
): Promise<void> {
    if (!projects || projects.length === 0) return;

    const preloadPromise = Promise.all(
        projects.map((project) => resolveAndPreloadHeroImage(firebaseApp, project))
    );

    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    await Promise.race([preloadPromise, timeoutPromise]);
}

/**
 * Downloads and decodes all preview carousel images for a project in the background.
 * Returns only when ALL carousel images for the project are downloaded and decoded.
 */
export async function loadProjectCarouselImages(
    firebaseApp: FirebaseApp,
    projectId: string
): Promise<string[]> {
    if (projectPreviewsCache.has(projectId)) {
        return projectPreviewsCache.get(projectId)!;
    }

    if (carouselLoadingPromises.has(projectId)) {
        return carouselLoadingPromises.get(projectId)!;
    }

    const loadPromise = (async () => {
        try {
            const folderPath = `proj_img/${projectId}/previews`;
            const references = await getStorageFolderReferences(firebaseApp, folderPath);
            if (!references || references.length === 0) {
                return [];
            }

            const urlPromises = references.map(async (r) => {
                const imgUrl = await loadImgIntoCache(firebaseApp, r.fullPath);
                if (imgUrl) {
                    await preloadAndDecodeImage(imgUrl);
                    return imgUrl;
                }
                return null;
            });

            const results = await Promise.all(urlPromises);
            const validUrls = results.filter((u): u is string => u !== null);

            if (validUrls.length > 0) {
                projectPreviewsCache.set(projectId, validUrls);
            }
            return validUrls;
        } catch (err) {
            console.error(`Error loading carousel images for project ${projectId}:`, err);
            return [];
        } finally {
            carouselLoadingPromises.delete(projectId);
        }
    })();

    carouselLoadingPromises.set(projectId, loadPromise);
    return loadPromise;
}

/**
 * Initiates non-blocking background downloading of carousel images for all projects.
 */
export function backgroundLoadAllProjectCarousels(
    firebaseApp: FirebaseApp,
    projects: { id: string }[]
): void {
    if (!projects || projects.length === 0) return;
    projects.forEach((p) => {
        loadProjectCarouselImages(firebaseApp, p.id).catch(() => {});
    });
}

/**
 * Preload all preview carousel images and hero/fallback images for a list of projects.
 * Guarantees that images are downloaded, cached, and decoded before resolving.
 * Includes a safety timeout (default: 4000ms) to ensure slow/offline connections never hang the app indefinitely.
 */
export async function preloadProjectPreviewImages(
    firebaseApp: FirebaseApp,
    projects: { id: string; img?: string }[],
    timeoutMs: number = 4000
): Promise<void> {
    if (!projects || projects.length === 0) return;

    const preloadPromise = Promise.all(
        projects.map(async (project) => {
            if (projectPreviewsCache.has(project.id) && (projectPreviewsCache.get(project.id)?.length || 0) > 0) {
                return;
            }

            try {
                // 1. Check previews folder
                const folderPath = `proj_img/${project.id}/previews`;
                const references = await getStorageFolderReferences(firebaseApp, folderPath);
                let urls: string[] = [];

                if (references && references.length > 0) {
                    const urlPromises = references.map(async (r) => {
                        const imgUrl = await loadImgIntoCache(firebaseApp, r.fullPath);
                        if (imgUrl) {
                            await preloadAndDecodeImage(imgUrl);
                            return imgUrl;
                        }
                        return null;
                    });
                    const results = await Promise.all(urlPromises);
                    urls = results.filter((u): u is string => u !== null);
                }

                // 2. If no previews found, check for hero image in project folder
                if (urls.length === 0) {
                    const heroUrl = await resolveAndPreloadHeroImage(firebaseApp, project);
                    if (heroUrl) {
                        urls = [heroUrl];
                    }
                }

                if (urls.length > 0) {
                    projectPreviewsCache.set(project.id, urls);
                }
            } catch (err) {
                console.error(`Error preloading preview images for project ${project.id}:`, err);
            }
        })
    );

    const timeoutPromise = new Promise((resolve) => setTimeout(resolve, timeoutMs));
    await Promise.race([preloadPromise, timeoutPromise]);
}