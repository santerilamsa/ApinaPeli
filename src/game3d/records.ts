/** Saved results of the 3D levels, kept on this device. */
const KEY = 'apinarata_3d_records_v1';

export interface LevelRecord {
  /** Best clear time in seconds. */
  time: number;
  bananas: number;
  crates: number;
}

export type Records = Record<number, LevelRecord>;

export function loadRecords(): Records {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<LevelRecord>>;
    const out: Records = {};
    for (const [id, r] of Object.entries(parsed ?? {})) {
      const n = Number(id);
      if (!Number.isInteger(n) || !r) continue;
      const time = Number(r.time);
      const bananas = Number(r.bananas);
      const crates = Number(r.crates);
      if (![time, bananas, crates].every(Number.isFinite) || time <= 0) continue;
      out[n] = { time, bananas: Math.max(0, bananas), crates: Math.max(0, crates) };
    }
    return out;
  } catch {
    return {};
  }
}

/** Keeps the fastest time and the most bananas and crates ever. Returns the stored record and whether the time improved. */
export function saveResult(id: number, result: LevelRecord): { record: LevelRecord; newBest: boolean } {
  const all = loadRecords();
  const prev = all[id];
  const newBest = !prev || result.time < prev.time;
  const record: LevelRecord = {
    time: prev ? Math.min(prev.time, result.time) : result.time,
    bananas: Math.max(prev?.bananas ?? 0, result.bananas),
    crates: Math.max(prev?.crates ?? 0, result.crates),
  };
  all[id] = record;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage full or blocked: the result just is not kept
  }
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
