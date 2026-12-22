/**
 * Turning the camera in a boss fight. The angle is 0 when looking down the path (-z)
 * and grows when the camera moves to the right of the monkey. Pure logic, no three.js.
 */
import type { PlayerInput } from './player';

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** The boss may be this far from the middle of the picture before the camera follows. */
export const LOOSE = 0.42;
/** This close the direction to the boss jumps around, so the camera stays still. */
export const TOO_CLOSE = 2.6;
/** After turning by hand the camera is left alone for this long. */
export const HAND_TIME = 2.5;
const FOLLOW = 2.6;
const FASTEST = 2.8;

/** Camera angle that has the boss straight ahead of the monkey. */
export function angleTo(p: { x: number; z: number }, boss: { x: number; z: number }): number {
  return Math.atan2(p.x - boss.x, p.z - boss.z);
}

/** Turns towards the boss when it is about to leave the picture. */
export function followBoss(angle: number, p: { x: number; z: number }, boss: { x: number; z: number }, dt: number): number {
  if (Math.hypot(p.x - boss.x, p.z - boss.z) < TOO_CLOSE) return angle;
  const off = wrap(angleTo(p, boss) - angle);
  if (Math.abs(off) <= LOOSE) return angle;
  const rest = off - Math.sign(off) * LOOSE;
  const step = Math.max(-FASTEST * dt, Math.min(FASTEST * dt, rest * Math.min(1, FOLLOW * dt)));
  return wrap(angle + step);
}

/** Back to looking down the path. */
export function straighten(angle: number, dt: number): number {
  const next = angle * Math.max(0, 1 - 3 * dt);
  return Math.abs(next) < 0.002 ? 0 : next;
}

/** "Forward" on the stick means away from the camera, wherever it is. */
export function turnInput(input: PlayerInput, angle: number): PlayerInput {
  if (angle === 0) return input;
  const [s, c] = [Math.sin(angle), Math.cos(angle)];
  return { ...input, moveX: input.moveX * c - input.moveZ * s, moveZ: input.moveX * s + input.moveZ * c };
}
