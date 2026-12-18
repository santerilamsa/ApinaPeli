/**
 * Flight paths shared by boss AI (engine) and boss drawing (renderer),
 * so what you see is exactly where the hitbox is.
 */
import { RuntimeGorillaBoss } from './runtime';
import { MAX_RUN_SPEED } from './tuning';

/** The great bat's swoop passes this far over the floor: stay on your feet and it misses. */
export const SWOOP_CLEARANCE = 70;

/**
 * Point u (0..1) along the great bat's swoop: down from its perch to the low point
 * over the monkey, then on to land on the floor past it.
 */
export function swoopPoint(fromX: number, toX: number, lowX: number, topY: number, lowY: number, groundY: number, u: number): [number, number] {
  // Low point where the monkey stood, unless that is not between the two ends
  const span = toX - fromX;
  const k = span === 0 ? 0.5 : Math.max(0.25, Math.min(0.75, (lowX - fromX) / span));
  const x = fromX + span * u;
  const y = u <= k ? topY + (lowY - topY) * Math.sin((u / k) * (Math.PI / 2)) : lowY + (groundY - lowY) * ((u - k) / (1 - k)) ** 2;
  return [x, y];
}

// ---------------- Fire serpent ----------------
/** Body segments trailing the head along the arc, and their spacing (arc fraction). */
export const SERPENT_SEGMENTS = 11;

export const SERPENT_SEG_STEP = 0.032;

/** Where the serpent's head is during an arc (k 0..1), and its arc height. */
export function serpentArcPoint(boss: RuntimeGorillaBoss, k: number): { x: number; y: number } {
  const x = boss.targetX + (boss.targetY - boss.targetX) * k;
  const h = boss.mega ? 270 : 235;
  return { x, y: boss.floorY - 16 - 4 * h * k * (1 - k) };
}

// ---------------- Crocodile logs ----------------
/** Radius of a rolling log: 30 px tall, well under a jump (about 124 px). */
export const LOG_RADIUS = 15;

/**
 * Seconds between two logs of one volley. All logs of a volley roll at the same
 * speed from the same spot, so they pass any point this far apart: more than a
 * full jump (about 0.71 s), so the monkey can land between them.
 */
export const LOG_GAP = 0.8;

/** The logs the crocodile rolls in one go: when each leaves its jaws and how fast it rolls. */
export function crocLogVolley(level: number, phase2: boolean, mega: boolean): { delay: number; speed: number }[] {
  const count = phase2 ? 3 : level >= 2 || mega ? 2 : 1;
  const speed = 250 + level * 25 + (phase2 ? 30 : 0);
  return Array.from({ length: count }, (_, i) => ({ delay: i * LOG_GAP, speed }));
}

// ---------------- Fire serpent's lava flood ----------------
/** How high the lava rises over the arena floor: over a standing monkey's head (44 px). */
export const LAVA_HEIGHT = 46;

/** Highest ledge the monkey can reach with one jump from the floor (jump apex is about 124 px). */
export const LEDGE_REACH = 115;

export interface FloodTimes {
  /** The floor glows and the safe ledge is shown: run to it. */
  warn: number;
  rise: number;
  hold: number;
  drain: number;
}

type Box = { x: number; y: number; w: number; h: number };

/**
 * The ledge to stand on during a flood: inside the arena, over the lava and low
 * enough to reach with one jump. The widest one wins. Null when there is none
 * (then the serpent does not flood).
 */
export function findSafeLedge(platforms: Box[], arenaMinX: number, arenaMaxX: number, floorY: number): Box | null {
  let best: Box | null = null;
  for (const p of platforms) {
    const rise = floorY - p.y;
    if (rise < LAVA_HEIGHT + 30 || rise > LEDGE_REACH) continue;
    if (p.x < arenaMinX || p.x + p.w > arenaMaxX) continue;
    if (!best || p.w > best.w) best = p;
  }
  return best ? { x: best.x, y: best.y, w: best.w, h: best.h } : null;
}

/** Time to run from the arena spot farthest from the ledge onto it, with a margin to react and jump up. */
export function ledgeReachTime(arenaMinX: number, arenaMaxX: number, ledge: Box, runSpeed: number): number {
  const far = Math.max(ledge.x + 20 - arenaMinX, arenaMaxX - (ledge.x + ledge.w - 20), 0);
  return far / runSpeed + 0.9;
}

/** Flood timing for a level: the warning is never shorter than the run to the ledge. */
export function floodTimes(level: number, phase2: boolean, reachTime: number): FloodTimes {
  return {
    warn: Math.max(reachTime, 2.1 - level * 0.1 - (phase2 ? 0.2 : 0)),
    rise: 0.35,
    hold: 1.4 + level * 0.15 + (phase2 ? 0.4 : 0),
    drain: 0.5,
  };
}

export function floodDuration(ft: FloodTimes): number {
  return ft.warn + ft.rise + ft.hold + ft.drain;
}

/** Lava level 0..1 (of LAVA_HEIGHT) t seconds into a flood. */
export function lavaLevel(t: number, ft: FloodTimes): number {
  if (t <= ft.warn) return 0;
  let u = t - ft.warn;
  if (u < ft.rise) return u / ft.rise;
  u -= ft.rise;
  if (u < ft.hold) return 1;
  u -= ft.hold;
  return Math.max(0, 1 - u / ft.drain);
}

/** Flood timing for this serpent and its safe ledge (AI and drawing both use it). */
export function serpentFloodTimes(boss: RuntimeGorillaBoss, ledge: Box): FloodTimes {
  return floodTimes(boss.level, boss.phase2, ledgeReachTime(boss.arenaMinX, boss.arenaMaxX, ledge, MAX_RUN_SPEED));
}
