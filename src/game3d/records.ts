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

/** Level 1 is always open; every other level opens when the one before it is cleared. */
export function isLevelUnlocked(index: number, ids: number[], records: Records): boolean {
  return index === 0 || records[ids[index - 1]] !== undefined;
}
