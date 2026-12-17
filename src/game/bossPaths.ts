/**
 * Flight paths shared by boss AI (engine) and boss drawing (renderer),
 * so what you see is exactly where the hitbox is.
 */
import { RuntimeGorillaBoss } from './runtime';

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
