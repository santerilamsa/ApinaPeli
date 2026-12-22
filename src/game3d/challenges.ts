/**
 * The two challenges on the front page: a new level every day, the same for everyone,
 * and all nine bosses in a row. Best results are kept on the device; the boss rush time
 * goes to the cloud save too (src/lib/cloud3d.ts).
 */
import { loadStats, saveStats } from '../game/achievements';
import { dailyKey } from '../game/daily';
import { fasterRush } from '../game/bossRush';
import { generateLevel } from './generator';
import { LevelEntry, LEVELS, LEVELS_PER_WORLD } from './level';
import type { Records } from './records';
import { ThemeId, WORLD_NAMES, WORLD_ORDER } from './themes3d';

export interface Daily3D {
  /** UTC date as YYYYMMDD. */
  key: string;
  world: ThemeId;
  entry: LevelEntry;
}

const DAILY_ID = 1000;

/** Today's level. The world changes every day, and it is never a boss level. */
export function getDaily3d(now: Date = new Date()): Daily3D {
  const key = dailyKey(now);
  const day = Math.floor(now.getTime() / 86_400_000);
  const world = WORLD_ORDER[(day * 4) % WORLD_ORDER.length];
  const number = 1 + (day % 3);
  const name = WORLD_NAMES[world];
  return {
    key,
    world,
    entry: {
      id: DAILY_ID,
      world,
      number,
      name: { fi: `Päivän haaste: ${name.fi}`, en: `Daily challenge: ${name.en}` },
      build: () => generateLevel(world, number, DAILY_ID, Number(key)),
    },
  };
}

const DAILY_KEY = 'apinarata_3d_daily_v1';
const RUSH_KEY = 'apinarata_3d_rush_v1';

/** Today's best time in seconds, or null. */
export function loadDailyTime(key: string): number | null {
  try {
    const v = JSON.parse(window.localStorage.getItem(DAILY_KEY) ?? 'null') as { key?: string; time?: number } | null;
    return v && v.key === key && typeof v.time === 'number' && v.time > 0 ? v.time : null;
  } catch {
    return null;
  }
}

/** Keeps the faster time and marks the day as cleared for the achievements. Returns whether it is a new best. */
export function saveDailyTime(key: string, time: number): boolean {
  const prev = loadDailyTime(key);
  const stats = loadStats();
  if (!stats.dailyDays.includes(key)) saveStats({ ...stats, dailyDays: [...stats.dailyDays, key] });
  if (prev !== null && prev <= time) return false;
  try {
    window.localStorage.setItem(DAILY_KEY, JSON.stringify({ key, time }));
  } catch {
    // ignore
  }
  return true;
}

/** Index in LEVELS of each fight: the last level of every world. */
export const RUSH_LEVELS: readonly number[] = LEVELS.flatMap((l, i) => (l.number === LEVELS_PER_WORLD - 1 ? [i] : []));
/** Seconds between a beaten boss and the next arena. */
export const RUSH_PAUSE = 2.2;

/** Worlds with at least one cleared level. */
export const worldsTried = (records: Records): number => WORLD_ORDER.filter((w) => LEVELS.some((l) => l.world === w && records[l.id])).length;
export const isRushOpen = (records: Records): boolean => worldsTried(records) === WORLD_ORDER.length;

/** Fastest boss rush in ms, 0 when it has not been won. */
export function loadRushBest(): number {
  try {
    const n = Number(window.localStorage.getItem(RUSH_KEY));
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveRushBest(ms: number): void {
  try {
    window.localStorage.setItem(RUSH_KEY, String(ms));
  } catch {
    // ignore
  }
}

/** Counts the win (it unlocks an outfit) and keeps the faster time. Returns whether it is a new best. */
export function saveRushWin(ms: number): boolean {
  const stats = loadStats();
  saveStats({ ...stats, rushClears: stats.rushClears + 1 });
  const prev = loadRushBest();
  const best = fasterRush(prev, Math.round(ms));
  saveRushBest(best);
  return best !== prev;
}
