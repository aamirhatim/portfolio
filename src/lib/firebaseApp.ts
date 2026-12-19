import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import { firebaseConfig } from "../context/firebaseAppContext";

let emulatorsConnected = false;

function isLocalhost(): boolean {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "::1";
}

/**
 * Returns the shared FirebaseApp instance synchronously.
 */
export function getFirebaseApp(): FirebaseApp {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

/**
 * Initializes the shared FirebaseApp and, in local dev builds only, connects Auth,
 * Firestore, and Storage emulators before the first request fires.
 * The `import.meta.env.DEV` guard ensures `firebase/auth` and emulator URLs are
 * completely tree-shaken from production entry bundles.
 */
export async function initFirebaseApp(): Promise<FirebaseApp> {
  const app = getFirebaseApp();

  if (import.meta.env.DEV && isLocalhost() && !emulatorsConnected) {
    emulatorsConnected = true;
    const [
      { connectAuthEmulator, getAuth },
      { connectFirestoreEmulator, getFirestore },
      { connectStorageEmulator, getStorage },
    ] = await Promise.all([
      import("firebase/auth"),
      import("firebase/firestore"),
      import("firebase/storage"),
    ]);
    console.warn("Running locally. Connecting to emulators");
    connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 5001);
    connectStorageEmulator(getStorage(app), "127.0.0.1", 5002);
    connectAuthEmulator(getAuth(app), "http://127.0.0.1:5004", {
      disableWarnings: true,
    });
  }

  return app;
}
