/**
 * Time trial bests, kept on this device: the best time per stage and the
 * recorded run behind it (replayed as the ghost).
 */
import { STAGES } from './levels';
import { GhostRun } from './types';

const TRIALS_KEY = 'canopy_dash_trials_v2';
const OLD_TRIALS_KEY = 'canopy_dash_trials_v1';

/**
 * Stages whose layout was rebuilt in v2 (stage ideas and set pieces). Their old
 * ghosts would run through walls, so only the other stages' bests carry over.
 */
const rebuiltInV2 = (id: number) => (id >= 8 && id <= 48) || (id >= 57 && id <= 64);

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
    const raw = current ?? window.localStorage.getItem(OLD_TRIALS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: TrialBests = {};
    for (let i = 0; i < STAGES.length; i++) {
      if (!current && rebuiltInV2(STAGES[i].id)) continue;
      if (isGhost(parsed[i], i)) out[i] = parsed[i] as GhostRun;
    }
    if (!current) {
      window.localStorage.setItem(TRIALS_KEY, JSON.stringify(out));
      window.localStorage.removeItem(OLD_TRIALS_KEY);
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
