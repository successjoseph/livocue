import { initializeApp } from "firebase/app";
import { initializeFirestore } from "firebase/firestore";
import { GoogleAuthProvider, getAuth } from "firebase/auth";

const env = import.meta.env;

const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
};

/** False when the Firebase settings are missing, so the app can still run in demo mode. */
export const authConfigured = Boolean(config.apiKey && config.projectId);

const app = authConfigured ? initializeApp(config) : null;

export const auth = app ? getAuth(app) : null;
/** Optional fields left undefined on a slide are dropped instead of rejected. */
export const db = app ? initializeFirestore(app, { ignoreUndefinedProperties: true }) : null;
export const googleProvider = new GoogleAuthProvider();
