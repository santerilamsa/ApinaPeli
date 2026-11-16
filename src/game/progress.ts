import { STAGES } from './levels';
import { StageSummary } from './types';

/**
 * Saved per-stage progress. Each star is earned independently and kept once
 * earned, so a player can collect them over several attempts:
 *  1. clear the stage
 *  2. collect every banana in one clear
 *  3. clear without taking a hit
 */
export interface StageRecord {
  cleared: boolean;
  allBananas: boolean;
  noHit: boolean;
  bestScore: number;
  bestTime: number | null;
}

export type Progress = Record<number, StageRecord>;

export interface RunStars {
  cleared: boolean;
  allBananas: boolean;
  noHit: boolean;
}

const PROGRESS_KEY = 'canopy_dash_progress_v1';

const EMPTY_RECORD: StageRecord = {
  cleared: false,
  allBananas: false,
  noHit: false,
  bestScore: 0,
  bestTime: null,
};

export function getStageRecord(progress: Progress, stageIndex: number): StageRecord {
  return progress[stageIndex] ?? EMPTY_RECORD;
}

export function countStars(record: StageRecord): number {
  return Number(record.cleared) + Number(record.allBananas) + Number(record.noHit);
}

export function totalStars(progress: Progress): number {
  return STAGES.reduce((sum, _, idx) => sum + countStars(getStageRecord(progress, idx)), 0);
}

export const MAX_STARS = STAGES.length * 3;

/** Stage 1 is always open; every later stage opens once the one before it is cleared. */
export function isStageUnlocked(progress: Progress, stageIndex: number): boolean {
  return stageIndex === 0 || getStageRecord(progress, stageIndex - 1).cleared;
}

/** The furthest unlocked stage that has not been cleared yet (or the last stage). */
export function nextStageToPlay(progress: Progress): number {
  for (let i = 0; i < STAGES.length; i++) {
    if (!getStageRecord(progress, i).cleared) return i;
  }
  return STAGES.length - 1;
}

export function starsForRun(summary: StageSummary): RunStars {
  return {
    cleared: true,
    allBananas: summary.bananasCollected >= summary.bananasTotal,
    noHit: summary.hitsTaken === 0,
  };
}

/** Pure: returns a new Progress with this clear merged into the saved record. */
export function recordStageClear(progress: Progress, summary: StageSummary): Progress {
  const prev = getStageRecord(progress, summary.stageIndex);
  const run = starsForRun(summary);
  return {
    ...progress,
    [summary.stageIndex]: {
      cleared: true,
      allBananas: prev.allBananas || run.allBananas,
      noHit: prev.noHit || run.noHit,
      bestScore: Math.max(prev.bestScore, summary.stageScore),
      bestTime:
        prev.bestTime === null ? summary.elapsedSeconds : Math.min(prev.bestTime, summary.elapsedSeconds),
    },
  };
}

function sanitizeRecord(raw: unknown): StageRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  return {
    cleared: r.cleared === true,
    allBananas: r.allBananas === true,
    noHit: r.noHit === true,
    bestScore: num(r.bestScore) ?? 0,
    bestTime: num(r.bestTime),
  };
}

/** Turns untrusted data (localStorage, cloud save) into a valid Progress. */
export function sanitizeProgress(parsed: unknown): Progress {
  if (!parsed || typeof parsed !== 'object') return {};
  const out: Progress = {};
  for (let i = 0; i < STAGES.length; i++) {
    const rec = sanitizeRecord((parsed as Record<string, unknown>)[i]);
    if (rec) out[i] = rec;
  }
  return out;
}

/**
 * Combines two saves (e.g. this device and the cloud) without losing anything:
 * a star earned in either counts, best score is the higher, best time the lower.
 */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const out: Progress = {};
  for (let i = 0; i < STAGES.length; i++) {
    if (!a[i] && !b[i]) continue;
    const x = getStageRecord(a, i);
    const y = getStageRecord(b, i);
    const times = [x.bestTime, y.bestTime].filter((t): t is number => t !== null);
    out[i] = {
      cleared: x.cleared || y.cleared,
      allBananas: x.allBananas || y.allBananas,
      noHit: x.noHit || y.noHit,
      bestScore: Math.max(x.bestScore, y.bestScore),
      bestTime: times.length ? Math.min(...times) : null,
    };
  }
  return out;
}

export function progressEquals(a: Progress, b: Progress): boolean {
  return JSON.stringify(sanitizeProgress(a)) === JSON.stringify(sanitizeProgress(b));
}

export function loadProgress(): Progress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? sanitizeProgress(JSON.parse(raw)) : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress: Progress): void {
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors in restricted environments (private mode etc.)
  }
}
