/**
 * Shared, lazily loaded Firebase setup (app, Firestore, Auth).
 *
 * The SDK is only downloaded when something first needs it, so the game's
 * first load stays small, and everything switches off cleanly when the
 * VITE_FIREBASE_* variables are not set.
 */
import type { FirebaseApp } from 'firebase/app';
import type { Auth, User } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const firebaseEnabled = Boolean(config.apiKey && config.projectId && config.appId);

let corePromise: Promise<{ app: FirebaseApp; db: Firestore }> | null = null;
let authPromise: Promise<Auth> | null = null;

/** Firebase app + Firestore, without signing in (enough for public reads). */
export function getFirebase(): Promise<{ app: FirebaseApp; db: Firestore }> {
  if (!firebaseEnabled) {
    return Promise.reject(new Error('Firebase is not configured'));
  }
  if (!corePromise) {
    corePromise = Promise.all([import('firebase/app'), import('firebase/firestore')]).then(
      ([{ initializeApp }, { getFirestore }]) => {
        const app = initializeApp(config);
        return { app, db: getFirestore(app) };
      }
    );
  }
  return corePromise;
}

/** Firebase Auth with the saved session restored (kept in IndexedDB between visits). */
export function getAuthReady(): Promise<Auth> {
  if (!authPromise) {
    authPromise = Promise.all([getFirebase(), import('firebase/auth')]).then(
      async ([{ app }, { getAuth }]) => {
        const auth = getAuth(app);
        await auth.authStateReady();
        return auth;
      }
    );
    authPromise.catch(() => {
      authPromise = null;
    });
  }
  return authPromise;
}

/**
 * The current player: the signed-in account, or a fresh anonymous one.
 * Always read at call time, so signing in or out is picked up immediately.
 */
export async function ensurePlayer(): Promise<User> {
  const auth = await getAuthReady();
  if (auth.currentUser) return auth.currentUser;
  const { signInAnonymously } = await import('firebase/auth');
  return (await signInAnonymously(auth)).user;
}
