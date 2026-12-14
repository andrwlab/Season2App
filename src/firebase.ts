import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";
import { connectFirestoreEmulator, initializeFirestore } from "firebase/firestore";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectStorageEmulator, getStorage } from "firebase/storage";

// Firebase web configuration for Season2App.
const firebaseConfig = {
  apiKey: "AIzaSyBnCUSs7kB_vM7Pg_-Ib9CWvPJ99pxGYQk",
  authDomain: "webtorneitoapp.firebaseapp.com",
  projectId: "webtorneitoapp",
  storageBucket: "webtorneitoapp.firebasestorage.app",
  messagingSenderId: "1044341561885",
  appId: "1:1044341561885:web:a8d456248a9209668184f4",
  measurementId: "G-3FGSQNXL5N",
};

export const season3Rehearsal = import.meta.env.VITE_SEASON3_EMULATOR === "true";
export const app = initializeApp(season3Rehearsal ? {
  projectId: "demo-season3",
  apiKey: "demo-season3",
  appId: "1:123:web:demo",
  storageBucket: "demo-season3.appspot.com",
} : firebaseConfig);

export const db = initializeFirestore(app, {
  ignoreUndefinedProperties: true,
});
export const auth = getAuth(app);
export const storage = getStorage(app);

if (season3Rehearsal) {
  connectFirestoreEmulator(db, "127.0.0.1", 8185);
  connectAuthEmulator(auth, "http://127.0.0.1:9198", { disableWarnings: true });
  connectStorageEmulator(storage, "127.0.0.1", 9298);
}

// Do not leave the scorer stuck in an upload retry loop for Firebase Storage's
// default 10-minute retry window. The composer surfaces the concrete error and
// lets the operator retry instead.
storage.maxUploadRetryTime = 15_000;
storage.maxOperationRetryTime = 10_000;

// Analytics is optional at runtime (for example, some browsers/ad blockers disable it).
// Audience heartbeat tracking still works through Firestore when GA4 is unavailable.
export const analyticsPromise: Promise<Analytics | null> =
  season3Rehearsal || typeof window === "undefined"
    ? Promise.resolve(null)
    : isSupported()
        .then((supported) => (supported ? getAnalytics(app) : null))
        .catch((error) => {
          console.warn("Firebase Analytics is unavailable in this browser.", error);
          return null;
        });
