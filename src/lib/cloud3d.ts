/**
 * Cloud save of the 3D game: players3d/{uid} = { records, rushBestMs, updatedAt }.
 *
 * It is a document of its own beside players/{uid} (src/lib/account.ts), because that one
 * is written whole: a device still running an older version would wipe the 3D results.
 * Results only ever get better, so a sync merges both ways and can run at any time: when
 * the front page opens and after a win in the 3D game.
 */
import { fasterRush } from '../game/bossRush';
import { loadRushBest, saveRushBest } from '../game3d/challenges';
import { loadRecords, mergeRecords, Records, sanitizeRecords, saveRecords } from '../game3d/records';
import { getAuthReady, getFirebase } from './firebase';

export interface Save3D {
  records: Records;
  /** Fastest boss rush in ms, 0 when it has not been won. */
  rushBestMs: number;
}

/** A day; same limit as in firestore.rules. */
const MAX_RUSH_MS = 86_400_000;

/** Turns untrusted data into a valid save. */
export function sanitizeSave3d(raw: unknown): Save3D {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const ms = typeof r.rushBestMs === 'number' ? Math.round(r.rushBestMs) : 0;
  return { records: sanitizeRecords(r.records), rushBestMs: ms > 0 && ms <= MAX_RUSH_MS ? ms : 0 };
}

export const mergeSave3d = (a: Save3D, b: Save3D): Save3D => ({
  records: mergeRecords(a.records, b.records),
  rushBestMs: fasterRush(a.rushBestMs, b.rushBestMs),
});

export function isSameSave3d(a: Save3D, b: Save3D): boolean {
  const ids = Object.keys(a.records);
  return (
    a.rushBestMs === b.rushBestMs &&
    ids.length === Object.keys(b.records).length &&
    ids.every((id) => {
      const [x, y] = [a.records[Number(id)], b.records[Number(id)]];
      return y !== undefined && x.time === y.time && x.bananas === y.bananas && x.crates === y.crates;
    })
  );
}

const loadDevice = (): Save3D => ({ records: loadRecords(), rushBestMs: loadRushBest() });

/**
 * Merges this device and the cloud and keeps the result on both.
 * Returns false when nobody is signed in to an account (then nothing is done).
 */
export async function syncSave3d(): Promise<boolean> {
  const auth = await getAuthReady();
  const user = auth.currentUser;
  if (!user || user.isAnonymous) return false;
  const [{ db }, { doc, runTransaction, serverTimestamp }] = await Promise.all([getFirebase(), import('firebase/firestore')]);
  const ref = doc(db, `players3d/${user.uid}`);
  // A transaction, so that two devices syncing at once cannot overwrite each other
  const merged = await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const cloud = sanitizeSave3d(snap.exists() ? snap.data() : null);
    const next = mergeSave3d(sanitizeSave3d(loadDevice()), cloud);
    if (!snap.exists() || !isSameSave3d(next, cloud)) tx.set(ref, { ...next, updatedAt: serverTimestamp() });
    return next;
  });
  if (auth.currentUser?.uid !== user.uid) return false;
  // Read the device again: a level may have been cleared meanwhile
  const all = mergeSave3d(loadDevice(), merged);
  saveRecords(all.records);
  if (all.rushBestMs > 0) saveRushBest(all.rushBestMs);
  return true;
}
