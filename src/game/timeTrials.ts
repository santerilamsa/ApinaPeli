/**
 * Time trial bests, kept on this device: the best time per stage and the
 * recorded run behind it (replayed as the ghost).
 */
import { STAGES } from './levels';
import { GhostRun } from './types';

const TRIALS_KEY = 'canopy_dash_trials_v3';
const V2_TRIALS_KEY = 'canopy_dash_trials_v2';
const V1_TRIALS_KEY = 'canopy_dash_trials_v1';

/**
 * Stages whose layout was rebuilt in v2 (stage ideas and set pieces). Their old
 * ghosts would run through walls, so only the other stages' bests carry over.
 */
const rebuiltInV2 = (id: number) => (id >= 8 && id <= 48) || (id >= 57 && id <= 64);

/** Stages rebuilt again in v3 (updraft shafts, vine chains and towers). */
const REBUILT_IN_V3 = new Set([
  8, 9, 11, 12, 13, 15, 16, 17, 18, 19, 20, 24, 26, 28, 29, 30, 32, 34, 35, 36, 37, 39, 40, 41, 42, 43, 45, 46, 47, 48,
  57, 58, 59, 62, 63, 64,
]);
const rebuiltInV3 = (id: number) => REBUILT_IN_V3.has(id);

export type TrialBests = Record<number, GhostRun>;

function isGhost(v: unknown, stageIndex: number): v is GhostRun {
  if (!v || typeof v !== 'object') return false;
  const g = v as GhostRun;
  return (
    g.stageIndex === stageIndex &&
    typeof g.timeMs === 'number' &&
    Number.isFinite(g.timeMs) &&
    g.timeMs > 0 &&
    Array.isArray(g.frames) &&
    g.frames.length % 3 === 0 &&
    g.frames.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

export function loadTrialBests(): TrialBests {
  try {
    const current = window.localStorage.getItem(TRIALS_KEY);
    const v2 = current ? null : window.localStorage.getItem(V2_TRIALS_KEY);
    const v1 = current || v2 ? null : window.localStorage.getItem(V1_TRIALS_KEY);
    const raw = current ?? v2 ?? v1;
    if (!raw) return {};
    // Older saves drop the bests of every stage rebuilt since they were written
    const stale = (id: number) => (current ? false : v2 ? rebuiltInV3(id) : rebuiltInV2(id) || rebuiltInV3(id));
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: TrialBests = {};
    for (let i = 0; i < STAGES.length; i++) {
      if (stale(STAGES[i].id)) continue;
      if (isGhost(parsed[i], i)) out[i] = parsed[i] as GhostRun;
    }
    if (!current) {
      window.localStorage.setItem(TRIALS_KEY, JSON.stringify(out));
      window.localStorage.removeItem(V2_TRIALS_KEY);
      window.localStorage.removeItem(V1_TRIALS_KEY);
    }
    return out;
  } catch {
    return {};
  }
}

/** Keeps the run if it beats the stored best. Returns the updated bests and whether it did. */
export function recordTrialRun(bests: TrialBests, run: GhostRun): { bests: TrialBests; improved: boolean } {
  const prev = bests[run.stageIndex];
  if (prev && prev.timeMs <= run.timeMs) return { bests, improved: false };
  const next = { ...bests, [run.stageIndex]: run };
  try {
    window.localStorage.setItem(TRIALS_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: keep the best for this session only.
  }
  return { bests: next, improved: true };
}

/** 83456 -> "1:23.45" */
export function formatTrialTime(ms: number): string {
  const totalCs = Math.floor(ms / 10);
  const minutes = Math.floor(totalCs / 6000);
  const seconds = Math.floor((totalCs % 6000) / 100);
  const cs = totalCs % 100;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}
