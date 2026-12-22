/** Saved results of the 3D levels, kept on this device (and in the cloud save, see src/lib/cloud3d.ts). */
import { LEVELS } from './level';

const KEY = 'apinarata_3d_records_v1';

export interface LevelRecord {
  /** Best clear time in seconds. */
  time: number;
  bananas: number;
  crates: number;
}

export type Records = Record<number, LevelRecord>;

/** Turns untrusted data (localStorage, cloud save) into valid records of the levels there are. */
export function sanitizeRecords(raw: unknown): Records {
  const out: Records = {};
  if (!raw || typeof raw !== 'object') return out;
  const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  for (const { id } of LEVELS) {
    const r = (raw as Record<string, unknown>)[id] as Partial<Record<keyof LevelRecord, unknown>> | null | undefined;
    if (!r || typeof r !== 'object') continue;
    // Without a time the level has not been cleared
    if (typeof r.time !== 'number' || !Number.isFinite(r.time) || r.time <= 0) continue;
    out[id] = { time: r.time, bananas: count(r.bananas), crates: count(r.crates) };
  }
  return out;
}

const better = (a: LevelRecord, b: LevelRecord): LevelRecord => ({
  time: Math.min(a.time, b.time),
  bananas: Math.max(a.bananas, b.bananas),
  crates: Math.max(a.crates, b.crates),
});

/** Combines two saves (this device and the cloud) without losing anything. */
export function mergeRecords(a: Records, b: Records): Records {
  const out: Records = { ...a };
  for (const { id } of LEVELS) if (b[id]) out[id] = a[id] ? better(a[id], b[id]) : b[id];
  return out;
}

export function loadRecords(): Records {
  try {
    return sanitizeRecords(JSON.parse(window.localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function saveRecords(records: Records): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(records));
  } catch {
    // storage full or blocked: the result just is not kept
  }
}

/** Keeps the fastest time and the most bananas and crates ever. Returns the stored record and whether the time improved. */
export function saveResult(id: number, result: LevelRecord): { record: LevelRecord; newBest: boolean } {
  const all = loadRecords();
  const prev = all[id];
  const newBest = !prev || result.time < prev.time;
  const record = prev ? better(prev, result) : result;
  saveRecords({ ...all, [id]: record });
  return { record, newBest };
}

/**
 * The first level of a world is always open; every other one opens when the one before it is
 * cleared. A level that is cleared itself (or has a later cleared one in its world) stays open.
 */
export function isLevelUnlocked(numberInWorld: number, previousId: number | undefined, records: Records, perWorld = 5): boolean {
  if (numberInWorld === 0) return true;
  if (previousId === undefined) return false;
  for (let i = 0; i <= perWorld - numberInWorld; i++) if (records[previousId + i]) return true;
  return false;
}

const LAST_KEY = 'apinarata_3d_last_level_v1';

/** The level played last, so that the menu opens there. */
export function loadLastLevel(): number | null {
  try {
    const n = Number(window.localStorage.getItem(LAST_KEY));
    return Number.isInteger(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function saveLastLevel(id: number): void {
  try {
    window.localStorage.setItem(LAST_KEY, String(id));
  } catch {
    // ignore
  }
}
