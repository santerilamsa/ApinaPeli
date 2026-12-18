import { CATEGORIES, categoryOf, CategoryId, STAGES } from './levels';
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
  /** The stage's hidden treasure has been found (on a cleared run). */
  treasure: boolean;
  /**
   * Most bananas collected in one clear of this stage. The shop's banana
   * wallet earns the sum of these, so replaying only pays for new bananas.
   */
  bestBananas: number;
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
  treasure: false,
  bestBananas: 0,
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

/**
 * The first stage of each category (Easy, Medium, Hard) is always open; every
 * later stage opens once the one before it in the same category is cleared.
 */
export function isStageUnlocked(progress: Progress, stageIndex: number): boolean {
  const order = categoryOf(stageIndex).stages;
  const pos = order.indexOf(stageIndex);
  // A stage already cleared stays open even if newer stages were added before it.
  return pos <= 0 || getStageRecord(progress, stageIndex).cleared || getStageRecord(progress, order[pos - 1]).cleared;
}

/** The first uncleared stage of a category (or its last stage once all are cleared). */
export function nextStageInCategory(progress: Progress, category: CategoryId): number {
  const order = CATEGORIES.find((c) => c.id === category)!.stages;
  return order.find((i) => !getStageRecord(progress, i).cleared) ?? order[order.length - 1];
}

/** Where to pick up: the first category that still has an uncleared stage. */
export function nextStageToPlay(progress: Progress): number {
  for (const c of CATEGORIES) {
    const open = c.stages.find((i) => !getStageRecord(progress, i).cleared);
    if (open !== undefined) return open;
  }
  const last = CATEGORIES[CATEGORIES.length - 1].stages;
  return last[last.length - 1];
}

/** Treasures found in a world (category), out of its 5 stages. */
export function categoryTreasures(progress: Progress, category: CategoryId): number {
  const order = CATEGORIES.find((c) => c.id === category)!.stages;
  return order.filter((i) => getStageRecord(progress, i).treasure).length;
}

/** Worlds whose every treasure has been found (they unlock an outfit each). */
export function treasureWorlds(progress: Progress): CategoryId[] {
  return CATEGORIES.filter((c) => c.stages.every((i) => getStageRecord(progress, i).treasure)).map((c) => c.id);
}

export function categoryStars(progress: Progress, category: CategoryId): number {
  const order = CATEGORIES.find((c) => c.id === category)!.stages;
  return order.reduce((sum, i) => sum + countStars(getStageRecord(progress, i)), 0);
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
      treasure: prev.treasure || Boolean(summary.treasureFound),
      bestBananas: Math.max(prev.bestBananas, clampBananas(summary.stageIndex, summary.bananasCollected)),
    },
  };
}

/** Bananas a stage holds (the most one clear can collect). */
export function stageBananaCount(stageIndex: number): number {
  return STAGES[stageIndex]?.bananas.length ?? 0;
}

function clampBananas(stageIndex: number, n: number): number {
  return Math.max(0, Math.min(Math.floor(n), stageBananaCount(stageIndex)));
}

function sanitizeRecord(raw: unknown, stageIndex: number): StageRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  const allBananas = r.allBananas === true;
  // Saves from before the shop have no banana count: a stage whose banana
  // star is earned counts as all bananas, any other as none yet.
  const saved = num(r.bestBananas);
  const bestBananas = clampBananas(stageIndex, saved ?? (allBananas ? stageBananaCount(stageIndex) : 0));
  return {
    cleared: r.cleared === true,
    allBananas,
    noHit: r.noHit === true,
    bestScore: num(r.bestScore) ?? 0,
    bestTime: num(r.bestTime),
    treasure: r.treasure === true,
    bestBananas,
  };
}

/** Turns untrusted data (localStorage, cloud save) into a valid Progress. */
export function sanitizeProgress(parsed: unknown): Progress {
  if (!parsed || typeof parsed !== 'object') return {};
  const out: Progress = {};
  for (let i = 0; i < STAGES.length; i++) {
    const rec = sanitizeRecord((parsed as Record<string, unknown>)[i], i);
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
      treasure: x.treasure || y.treasure,
      bestBananas: Math.max(x.bestBananas, y.bestBananas),
    };
  }
  return out;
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
