/**
 * Lifetime stats and achievements.
 *
 * Stats are counters fed by game events (bananas, stomps, bosses…). An
 * achievement is a rule over stats + stage progress + time trial bests;
 * `evaluateAchievements` returns every one that is currently met. Unlocked
 * achievements are remembered, so they stay even if the rule changes.
 */
import { fasterRush } from './bossRush';
import { CATEGORIES, STAGES } from './levels';
import { getStageRecord, Progress, totalStars } from './progress';
import { TrialBests } from './timeTrials';

export interface Stats {
  bananas: number;
  stomps: number;
  bosses: number;
  wallJumps: number;
  shieldBlocks: number;
  /** Days (YYYYMMDD) on which the daily challenge was cleared. */
  dailyDays: string[];
  /** Boss rush wins, and the fastest one in ms (0 = none yet). */
  rushClears: number;
  rushBestMs: number;
}

export const EMPTY_STATS: Stats = { bananas: 0, stomps: 0, bosses: 0, wallJumps: 0, shieldBlocks: 0, dailyDays: [], rushClears: 0, rushBestMs: 0 };

export type AchievementId =
  | 'firstClear'
  | 'bananas100'
  | 'bananas1000'
  | 'stomps50'
  | 'bosses5'
  | 'perfectStage'
  | 'easyDone'
  | 'mediumDone'
  | 'hardDone'
  | 'expertDone'
  | 'legendDone'
  | 'mythicDone'
  | 'climbDone'
  | 'darkDone'
  | 'waterDone'
  | 'treasure1'
  | 'treasuresWorld'
  | 'wallJumps25'
  | 'shieldBlock'
  | 'daily1'
  | 'daily3'
  | 'trialRecord'
  | 'stars30'
  | 'starsAll';

interface Ctx {
  stats: Stats;
  progress: Progress;
  trials: TrialBests;
}

interface AchievementDef {
  id: AchievementId;
  /** [current, target] for a progress bar. */
  progress: (c: Ctx) => [number, number];
}

const clearedCount = (p: Progress) => STAGES.filter((_, i) => getStageRecord(p, i).cleared).length;
const categoryCleared = (p: Progress, id: string) => {
  const stages = CATEGORIES.find((c) => c.id === id)?.stages ?? [];
  return [stages.filter((i) => getStageRecord(p, i).cleared).length, stages.length] as [number, number];
};
const treasureCount = (p: Progress) => STAGES.filter((_, i) => getStageRecord(p, i).treasure).length;
const perfectCount = (p: Progress) =>
  STAGES.filter((_, i) => {
    const r = getStageRecord(p, i);
    return r.cleared && r.allBananas && r.noHit;
  }).length;

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'firstClear', progress: (c) => [Math.min(1, clearedCount(c.progress)), 1] },
  { id: 'bananas100', progress: (c) => [Math.min(100, c.stats.bananas), 100] },
  { id: 'bananas1000', progress: (c) => [Math.min(1000, c.stats.bananas), 1000] },
  { id: 'stomps50', progress: (c) => [Math.min(50, c.stats.stomps), 50] },
  { id: 'bosses5', progress: (c) => [Math.min(5, c.stats.bosses), 5] },
  { id: 'perfectStage', progress: (c) => [Math.min(1, perfectCount(c.progress)), 1] },
  { id: 'easyDone', progress: (c) => categoryCleared(c.progress, 'easy') },
  { id: 'mediumDone', progress: (c) => categoryCleared(c.progress, 'medium') },
  { id: 'hardDone', progress: (c) => categoryCleared(c.progress, 'hard') },
  { id: 'expertDone', progress: (c) => categoryCleared(c.progress, 'expert') },
  { id: 'legendDone', progress: (c) => categoryCleared(c.progress, 'legend') },
  { id: 'mythicDone', progress: (c) => categoryCleared(c.progress, 'mythic') },
  { id: 'climbDone', progress: (c) => categoryCleared(c.progress, 'climb') },
  { id: 'darkDone', progress: (c) => categoryCleared(c.progress, 'dark') },
  { id: 'waterDone', progress: (c) => categoryCleared(c.progress, 'water') },
  { id: 'treasure1', progress: (c) => [Math.min(1, treasureCount(c.progress)), 1] },
  {
    id: 'treasuresWorld',
    progress: (c) => [Math.max(...CATEGORIES.map((k) => k.stages.filter((i) => getStageRecord(c.progress, i).treasure).length)), 8],
  },
  { id: 'wallJumps25', progress: (c) => [Math.min(25, c.stats.wallJumps), 25] },
  { id: 'shieldBlock', progress: (c) => [Math.min(1, c.stats.shieldBlocks), 1] },
  { id: 'daily1', progress: (c) => [Math.min(1, c.stats.dailyDays.length), 1] },
  { id: 'daily3', progress: (c) => [Math.min(3, c.stats.dailyDays.length), 3] },
  { id: 'trialRecord', progress: (c) => [Math.min(1, Object.keys(c.trials).length), 1] },
  { id: 'stars30', progress: (c) => [Math.min(30, totalStars(c.progress)), 30] },
  { id: 'starsAll', progress: (c) => [totalStars(c.progress), STAGES.length * 3] },
];

export function evaluateAchievements(ctx: Ctx): AchievementId[] {
  return ACHIEVEMENTS.filter((a) => {
    const [cur, max] = a.progress(ctx);
    return cur >= max;
  }).map((a) => a.id);
}

// ---- Storage ----
const STATS_KEY = 'canopy_dash_stats_v1';
const ACH_KEY = 'canopy_dash_achievements_v1';

export function sanitizeStats(raw: unknown): Stats {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const days = Array.isArray(r.dailyDays)
    ? r.dailyDays.filter((d): d is string => typeof d === 'string' && /^\d{8}$/.test(d)).slice(-60)
    : [];
  return {
    bananas: n(r.bananas),
    stomps: n(r.stomps),
    bosses: n(r.bosses),
    wallJumps: n(r.wallJumps),
    shieldBlocks: n(r.shieldBlocks),
    dailyDays: Array.from(new Set(days)),
    rushClears: n(r.rushClears),
    rushBestMs: n(r.rushBestMs),
  };
}

export function sanitizeAchievements(raw: unknown): AchievementId[] {
  const known = new Set(ACHIEVEMENTS.map((a) => a.id));
  return Array.isArray(raw) ? Array.from(new Set(raw.filter((x): x is AchievementId => known.has(x)))) : [];
}

export function loadStats(): Stats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    return raw ? sanitizeStats(JSON.parse(raw)) : { ...EMPTY_STATS, dailyDays: [] };
  } catch {
    return { ...EMPTY_STATS, dailyDays: [] };
  }
}

export function saveStats(stats: Stats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore
  }
}

export function loadAchievements(): AchievementId[] {
  try {
    const raw = window.localStorage.getItem(ACH_KEY);
    return raw ? sanitizeAchievements(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveAchievements(ids: AchievementId[]): void {
  try {
    window.localStorage.setItem(ACH_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

/** Combines two stat sets (e.g. device + cloud): higher counters, all daily days. */
export function mergeStats(a: Stats, b: Stats): Stats {
  return {
    bananas: Math.max(a.bananas, b.bananas),
    stomps: Math.max(a.stomps, b.stomps),
    bosses: Math.max(a.bosses, b.bosses),
    wallJumps: Math.max(a.wallJumps, b.wallJumps),
    shieldBlocks: Math.max(a.shieldBlocks, b.shieldBlocks),
    dailyDays: Array.from(new Set([...a.dailyDays, ...b.dailyDays])).slice(-60),
    rushClears: Math.max(a.rushClears, b.rushClears),
    rushBestMs: fasterRush(a.rushBestMs, b.rushBestMs),
  };
}
