import { getApp, getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { getAnalytics, isSupported } from 'firebase/analytics';

const requiredConfig = {
  VITE_FIREBASE_API_KEY: import.meta.env.VITE_FIREBASE_API_KEY,
  VITE_FIREBASE_AUTH_DOMAIN: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  VITE_FIREBASE_PROJECT_ID: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  VITE_FIREBASE_STORAGE_BUCKET: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  VITE_FIREBASE_MESSAGING_SENDER_ID: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  VITE_FIREBASE_APP_ID: import.meta.env.VITE_FIREBASE_APP_ID
};

const config = {
  apiKey: requiredConfig.VITE_FIREBASE_API_KEY,
  authDomain: requiredConfig.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: requiredConfig.VITE_FIREBASE_PROJECT_ID,
  storageBucket: requiredConfig.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: requiredConfig.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: requiredConfig.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const missingFirebaseConfig = Object.entries(requiredConfig)
  .filter(([, value]) => typeof value !== 'string' || value.trim() === '')
  .map(([name]) => name);
export const firebaseReady = missingFirebaseConfig.length === 0;
const useEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';

if (useEmulators && import.meta.env.PROD) {
  throw new Error('Firebase emulators are development-only and cannot be enabled in a production build.');
}

export const app = firebaseReady
  ? (getApps().some(({ name }) => name === '[DEFAULT]') ? getApp() : initializeApp(config))
  : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const analytics = app && config.measurementId
  ? isSupported().then((supported) => (supported ? getAnalytics(app) : null))
  : Promise.resolve(null);

if (app && auth && db && useEmulators) {
  const authUrl = new URL(import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL || 'http://127.0.0.1:9099');
  const firestoreHost = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
  const firestorePort = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080);
  const localHosts = ['localhost', '127.0.0.1', '[::1]'];

  if (authUrl.protocol !== 'http:' || !localHosts.includes(authUrl.host.split(':')[0])
    || !localHosts.includes(firestoreHost) || !Number.isInteger(firestorePort)) {
    throw new Error('Firebase emulator configuration must point to local emulator endpoints.');
  }

  connectAuthEmulator(auth, authUrl.toString(), { disableWarnings: true });
  connectFirestoreEmulator(db, firestoreHost, firestorePort);
}
