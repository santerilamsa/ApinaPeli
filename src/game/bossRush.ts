/**
 * Boss rush ("Pomokisa"): every world's boss back to back, on the same hearts.
 *
 * Each fight is the world's last stage (its mega boss) with the monkey placed
 * at the edge of the boss arena. Hearts carry over, with one back after each
 * win. The run is timed; the fastest clear goes to its own leaderboard.
 */
import { CATEGORIES } from './levels';
import { getStageRecord, Progress } from './progress';
import { StageDefinition } from './types';

/** Stage index of each fight, in world order (Easy first, Diving last). */
export const RUSH_STAGES: readonly number[] = CATEGORIES.map((c) => c.stages[c.stages.length - 1]);

export const RUSH_FIGHTS = RUSH_STAGES.length;

/** Hearts given back after each won fight (never above the normal maximum). */
export const RUSH_HEAL = 1;

/** Seconds between a boss falling and the next arena loading (the clock is stopped). */
export const RUSH_BREAK = 2.2;

/** Shortest believable run, in ms; same floor as the leaderboard rule in firestore.rules. */
export const RUSH_MIN_MS = 30000;

/** Open once the player has cleared at least one stage in every world (so has met every boss). */
export function isBossRushUnlocked(progress: Progress): boolean {
  return CATEGORIES.every((c) => c.stages.some((i) => getStageRecord(progress, i).cleared));
}

/** Worlds with at least one cleared stage, for the "x/9" hint on the locked card. */
export function rushWorldsReady(progress: Progress): number {
  return CATEGORIES.filter((c) => c.stages.some((i) => getStageRecord(progress, i).cleared)).length;
}

/** Hearts for the next fight after a win. */
export function heartsAfterFight(hearts: number, maxHearts: number): number {
  return Math.max(hearts, Math.min(maxHearts, hearts + RUSH_HEAL));
}

/** The fight after `fight` (0-based), or null when the rush is won. */
export function nextRushFight(fight: number): number | null {
  return fight + 1 < RUSH_FIGHTS ? fight + 1 : null;
}

/**
 * Where the monkey starts a fight: the left end of the arena floor (feet on y).
 * The boss wakes once the monkey walks a few steps right (`triggerX`), so each
 * fight starts on the player's move rather than on arrival.
 */
export function rushSpawn(stage: StageDefinition): { x: number; y: number; triggerX: number } {
  const b = stage.boss;
  if (!b) return { ...stage.spawn, triggerX: Infinity };
  const floor = stage.platforms.find((p) => p.y === b.y && p.x <= b.arenaMinX && p.x + p.w >= b.arenaMaxX);
  const x = Math.round(floor ? floor.x + 24 : b.arenaMinX);
  return { x, y: b.y, triggerX: x + 14 + 60 };
}

// ---- Best run on this device (kept in Stats, so the cloud save carries it) ----

/** Keeps the faster of two best times; 0 means "no clear yet". */
export function fasterRush(a: number, b: number): number {
  if (a <= 0) return Math.max(0, b);
  if (b <= 0) return a;
  return Math.min(a, b);
}
