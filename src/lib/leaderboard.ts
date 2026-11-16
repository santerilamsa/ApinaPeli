/**
 * Per-stage online leaderboard on Firebase (Firestore + anonymous auth).
 *
 * Data: leaderboards/stage-{index}/scores/{uid} = { name, score, time, updatedAt }
 * One document per player per stage, holding that player's best stage score.
 * Security rules live in /firestore.rules.
 *
 * The Firebase SDK is loaded lazily on first use, so it does not slow down the
 * game's first load, and the whole feature switches off cleanly when the
 * VITE_FIREBASE_* variables are not set.
 */
import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

export const leaderboardEnabled = Boolean(config.apiKey && config.projectId && config.appId);

export interface LeaderboardEntry {
  uid: string;
  name: string;
  score: number;
  time: number;
}

export interface SubmitResult {
  /** 1-based position on the stage leaderboard, based on the player's best score. */
  rank: number;
  bestScore: number;
  improved: boolean;
}

interface Session {
  db: Firestore;
  uid: string;
}

let appPromise: Promise<{ app: FirebaseApp; db: Firestore }> | null = null;
let sessionPromise: Promise<Session> | null = null;

/** Firebase app + Firestore, without signing in. Enough for reading (rules allow public reads). */
function getDb(): Promise<{ app: FirebaseApp; db: Firestore }> {
  if (!leaderboardEnabled) {
    return Promise.reject(new Error('Leaderboard is not configured'));
  }
  if (!appPromise) {
    appPromise = Promise.all([import('firebase/app'), import('firebase/firestore')]).then(
      ([{ initializeApp }, { getFirestore }]) => {
        const app = initializeApp(config);
        return { app, db: getFirestore(app) };
      }
    );
  }
  return appPromise;
}

/** Signed-in (anonymous) player; needed only for writing scores. */
function getSession(): Promise<Session> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const [{ app, db }, { getAuth, signInAnonymously }] = await Promise.all([
        getDb(),
        import('firebase/auth'),
      ]);
      const auth = getAuth(app);
      // Restores the same anonymous player across visits (stored in IndexedDB).
      await auth.authStateReady();
      const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
      return { db, uid: user.uid };
    })();
    // Let a failed attempt (e.g. offline) be retried later.
    sessionPromise.catch(() => {
      sessionPromise = null;
    });
  }
  return sessionPromise;
}

const stagePath = (stageIndex: number) => `leaderboards/stage-${stageIndex}/scores`;

export async function getMyUid(): Promise<string | null> {
  try {
    return (await getSession()).uid;
  } catch {
    return null;
  }
}

/**
 * Saves the player's result for a stage, keeping their best score. Also updates
 * the shown name, so a nickname change carries over to existing entries.
 */
export async function submitStageScore(
  stageIndex: number,
  name: string,
  score: number,
  time: number
): Promise<SubmitResult> {
  const { db, uid } = await getSession();
  const { doc, runTransaction, serverTimestamp, collection, query, where, getCountFromServer } =
    await import('firebase/firestore');

  const ref = doc(db, stagePath(stageIndex), uid);
  const { bestScore, improved } = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? (snap.data() as { score: number; time: number }) : null;
    const better = !prev || score > prev.score;
    const next = {
      name,
      score: better ? score : prev.score,
      time: better ? time : prev.time,
      updatedAt: serverTimestamp(),
    };
    tx.set(ref, next);
    return { bestScore: next.score, improved: better };
  });

  const higher = await getCountFromServer(
    query(collection(db, stagePath(stageIndex)), where('score', '>', bestScore))
  );
  return { rank: higher.data().count + 1, bestScore, improved };
}

export async function fetchTopScores(stageIndex: number, max = 10): Promise<LeaderboardEntry[]> {
  const { db } = await getDb();
  const { collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
  const snap = await getDocs(
    query(collection(db, stagePath(stageIndex)), orderBy('score', 'desc'), limit(max))
  );
  return snap.docs.map((d) => {
    const data = d.data() as { name: string; score: number; time: number };
    return { uid: d.id, name: data.name, score: data.score, time: data.time };
  });
}

// --- Nickname (kept on this device) ---

const NICKNAME_KEY = 'canopy_dash_nickname_v1';

/** 2–16 letters, digits, spaces, _ or -. Must stay in line with firestore.rules. */
export function normalizeNickname(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ');
  return /^[\p{L}\p{N} _-]{2,16}$/u.test(name) ? name : null;
}

export function loadNickname(): string | null {
  try {
    const raw = window.localStorage.getItem(NICKNAME_KEY);
    return raw ? normalizeNickname(raw) : null;
  } catch {
    return null;
  }
}

export function saveNickname(name: string): void {
  try {
    window.localStorage.setItem(NICKNAME_KEY, name);
  } catch {
    // Ignore storage errors (private mode etc.)
  }
}
