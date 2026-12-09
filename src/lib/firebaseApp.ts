import { FirebaseApp, getApp, getApps, initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getStorage } from "firebase/storage";
import { firebaseConfig } from "../context/firebaseAppContext";

let emulatorsConnected = false;

/**
 * Returns a shared FirebaseApp instance, connecting local emulators once when running on localhost.
 */
export function getFirebaseApp(): FirebaseApp {
  const alreadyInitialized = getApps().length > 0;
  const app = alreadyInitialized ? getApp() : initializeApp(firebaseConfig);
  const isLocal =
    window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";

  if (isLocal && !emulatorsConnected && !alreadyInitialized) {
    console.warn("Running locally. Connecting to emulators");
    connectFirestoreEmulator(getFirestore(app), "127.0.0.1", 5001);
    connectStorageEmulator(getStorage(app), "127.0.0.1", 5002);
    connectAuthEmulator(getAuth(app), "http://127.0.0.1:5004", { disableWarnings: true });
    emulatorsConnected = true;
  }

  return app;
}
