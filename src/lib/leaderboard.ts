/**
 * Per-stage online leaderboard on Firebase (Firestore + auth).
 *
 * Data: leaderboards/stage-{index}/scores/{uid} = { name, score, time, updatedAt }
 * One document per player per stage, holding that player's best stage score.
 * Security rules live in /firestore.rules. Firebase setup is in ./firebase.ts.
 */
import { ensurePlayer, firebaseEnabled, getFirebase } from './firebase';
import { loadOutfit } from '../game/outfits';

export const leaderboardEnabled = firebaseEnabled;

export interface LeaderboardEntry {
  uid: string;
  name: string;
  score: number;
  time: number;
  /** Outfit the player wore (shown next to the name). */
  outfit?: string;
}

export interface SubmitResult {
  /** 1-based position on the stage leaderboard, based on the player's best score. */
  rank: number;
  bestScore: number;
  improved: boolean;
}

const stagePath = (stageIndex: number) => `leaderboards/stage-${stageIndex}/scores`;

export async function getMyUid(): Promise<string | null> {
  try {
    return (await ensurePlayer()).uid;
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
  return submitBestScore(stagePath(stageIndex), name, score, time);
}

/** Daily challenge: daily/{YYYYMMDD}/scores/{uid}, same shape and rules as stage scores. */
const dailyPath = (dayKey: string) => `daily/${dayKey}/scores`;

export async function submitDailyScore(
  dayKey: string,
  name: string,
  score: number,
  time: number
): Promise<SubmitResult> {
  return submitBestScore(dailyPath(dayKey), name, score, time);
}

export async function fetchDailyTop(dayKey: string, max = 10): Promise<LeaderboardEntry[]> {
  return fetchTopAt(dailyPath(dayKey), max);
}

/** Keeps the player's best score in the collection at `path`, returns their rank. */
async function submitBestScore(path: string, name: string, score: number, time: number): Promise<SubmitResult> {
  const [{ db }, { uid }] = await Promise.all([getFirebase(), ensurePlayer()]);
  const { doc, runTransaction, serverTimestamp, collection, query, where, getCountFromServer } =
    await import('firebase/firestore');

  const ref = doc(db, path, uid);
  const { bestScore, improved } = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? (snap.data() as { score: number; time: number }) : null;
    const better = !prev || score > prev.score;
    const next = {
      name,
      score: better ? score : prev.score,
      time: better ? time : prev.time,
      outfit: loadOutfit(),
      updatedAt: serverTimestamp(),
    };
    tx.set(ref, next);
    return { bestScore: next.score, improved: better };
  });

  const higher = await getCountFromServer(
    query(collection(db, path), where('score', '>', bestScore))
  );
  return { rank: higher.data().count + 1, bestScore, improved };
}

export async function fetchTopScores(stageIndex: number, max = 10): Promise<LeaderboardEntry[]> {
  return fetchTopAt(stagePath(stageIndex), max);
}

async function fetchTopAt(path: string, max: number): Promise<LeaderboardEntry[]> {
  const { db } = await getFirebase();
  const { collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
  const snap = await getDocs(
    query(collection(db, path), orderBy('score', 'desc'), limit(max))
  );
  return snap.docs.map((d) => {
    const data = d.data() as { name: string; score: number; time: number; outfit?: string };
    return { uid: d.id, name: data.name, score: data.score, time: data.time, outfit: data.outfit };
  });
}

// --- Time trial leaderboard ---
// timetrials/stage-{index}/times/{uid} = { name, timeMs, updatedAt }; lower is better.

const trialPath = (stageIndex: number) => `timetrials/stage-${stageIndex}/times`;

export interface TrialEntry {
  uid: string;
  name: string;
  timeMs: number;
  outfit?: string;
}

export interface TrialSubmitResult {
  rank: number;
  bestMs: number;
  improved: boolean;
}

/** Saves a time trial result, keeping the player's fastest time. */
export async function submitTrialTime(
  stageIndex: number,
  name: string,
  timeMs: number
): Promise<TrialSubmitResult> {
  return submitBestTime(trialPath(stageIndex), name, timeMs);
}

/** Keeps the player's fastest time in the collection at `path`, returns their rank. */
async function submitBestTime(path: string, name: string, timeMs: number): Promise<TrialSubmitResult> {
  const [{ db }, { uid }] = await Promise.all([getFirebase(), ensurePlayer()]);
  const { doc, runTransaction, serverTimestamp, collection, query, where, getCountFromServer } =
    await import('firebase/firestore');

  const ref = doc(db, path, uid);
  const { bestMs, improved } = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists() ? (snap.data() as { timeMs: number }) : null;
    const better = !prev || timeMs < prev.timeMs;
    const next = { name, timeMs: better ? timeMs : prev.timeMs, outfit: loadOutfit(), updatedAt: serverTimestamp() };
    tx.set(ref, next);
    return { bestMs: next.timeMs, improved: better };
  });

  const faster = await getCountFromServer(
    query(collection(db, path), where('timeMs', '<', bestMs))
  );
  return { rank: faster.data().count + 1, bestMs, improved };
}

export async function fetchTopTimes(stageIndex: number, max = 10): Promise<TrialEntry[]> {
  return fetchTopTimesAt(trialPath(stageIndex), max);
}

// --- Boss rush leaderboard ---
// bossrush/v1/times/{uid} = { name, timeMs, outfit?, updatedAt }; lower is better.

const RUSH_PATH = 'bossrush/v1/times';

/** Saves a boss rush clear, keeping the player's fastest run. */
export async function submitRushTime(name: string, timeMs: number): Promise<TrialSubmitResult> {
  return submitBestTime(RUSH_PATH, name, timeMs);
}

export async function fetchRushTimes(max = 10): Promise<TrialEntry[]> {
  return fetchTopTimesAt(RUSH_PATH, max);
}

async function fetchTopTimesAt(path: string, max: number): Promise<TrialEntry[]> {
  const { db } = await getFirebase();
  const { collection, query, orderBy, limit, getDocs } = await import('firebase/firestore');
  const snap = await getDocs(
    query(collection(db, path), orderBy('timeMs', 'asc'), limit(max))
  );
  return snap.docs.map((d) => {
    const data = d.data() as { name: string; timeMs: number; outfit?: string };
    return { uid: d.id, name: data.name, timeMs: data.timeMs, outfit: data.outfit };
  });
}

// --- 3D leaderboards ---
// times3d/{board}/scores/{uid} = { name, timeMs, outfit?, updatedAt }; lower is better.
// Boards are apart from the 2D ones above. Raise the version when the levels change so
// much that old times are no longer comparable (firestore.rules must allow the new one).

export type Board3D =
  | { kind: 'level'; levelId: number }
  /** `day` is YYYYMMDD in UTC. */
  | { kind: 'daily'; day: string }
  | { kind: 'rush' };

const BOARDS_VERSION = 'v1';

export function boardId3d(board: Board3D): string {
  const id = board.kind === 'level' ? `level-${board.levelId}` : board.kind === 'daily' ? `daily-${board.day}` : 'rush';
  return `${BOARDS_VERSION}-${id}`;
}

/** Shortest believable times, the same as in firestore.rules (a straight run takes 25 s in the shortest level). */
export const MIN_MS_3D = { level: 15_000, daily: 15_000, rush: 30_000 } as const;
export const MAX_MS_3D = 3_600_000;

/** Whether the rules accept this time. */
export const isRankable3d = (board: Board3D, timeMs: number): boolean =>
  Number.isInteger(timeMs) && timeMs >= MIN_MS_3D[board.kind] && timeMs <= MAX_MS_3D;

const path3d = (board: Board3D) => `times3d/${boardId3d(board)}/scores`;

/** Saves a 3D result, keeping the player's fastest time. */
export async function submitTime3d(board: Board3D, name: string, timeMs: number): Promise<TrialSubmitResult> {
  return submitBestTime(path3d(board), name, timeMs);
}

export async function fetchTimes3d(board: Board3D, max = 10): Promise<TrialEntry[]> {
  return fetchTopTimesAt(path3d(board), max);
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

/** Fired on window when the player changes their nickname (App syncs it to the cloud save). */
export const NICKNAME_EVENT = 'canopy-dash:nickname-change';

export function saveNickname(name: string, opts: { silent?: boolean } = {}): void {
  try {
    window.localStorage.setItem(NICKNAME_KEY, name);
  } catch {
    // Ignore storage errors (private mode etc.)
  }
  if (!opts.silent) window.dispatchEvent(new Event(NICKNAME_EVENT));
}
