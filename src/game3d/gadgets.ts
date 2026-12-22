/**
 * The moving things that make levels differ: vines to swing on, bounce pads, platforms
 * that fall, rolling boulders, fire jets, swinging maces and falling icicles.
 * Pure logic (no three.js): the engine, the tests and the autopilot all use it.
 */
import { Box, Mods, NO_MODS, PLAYER, PlayerState } from './player';

const TAU = Math.PI * 2;
const mod = (v: number, m: number) => ((v % m) + m) % m;

// --- Vines ---

/** Hangs from (x, y, z) and swings along the path. */
export interface VineDef {
  x: number;
  y: number;
  z: number;
  len: number;
  amp: number;
  speed: number;
  phase: number;
}

/** The hands hold on this far above the vine's end, and the feet hang this far below the hands. */
const GRIP_UP = 0.5;
export const HANG = 1.45;

export function vineAngle(v: VineDef, t: number): number {
  return v.amp * Math.sin(t * v.speed + v.phase);
}

/** Where the hands hold, and how fast that point moves along z. */
export function vineGrip(v: VineDef, t: number): { x: number; y: number; z: number; vz: number } {
  const a = vineAngle(v, t);
  const r = v.len - GRIP_UP;
  const turn = v.amp * v.speed * Math.cos(t * v.speed + v.phase);
  return { x: v.x, y: v.y - Math.cos(a) * r, z: v.z + Math.sin(a) * r, vz: Math.cos(a) * r * turn };
}

export function canGrab(v: VineDef, t: number, p: PlayerState): boolean {
  if (p.onGround) return false;
  const g = vineGrip(v, t);
  const hands = p.y + HANG;
  return Math.abs(p.x - g.x) < 1.5 && Math.abs(p.z - g.z) < 1.8 && hands > g.y - 1.3 && hands < g.y + 2.2;
}

/** Holds the monkey on the vine for this moment. */
export function hangOn(v: VineDef, t: number, p: PlayerState): void {
  const g = vineGrip(v, t);
  p.x += (g.x - p.x) * 0.3;
  p.y = g.y - HANG;
  p.z = g.z;
  p.vx = p.vy = 0;
  p.vz = g.vz;
  p.onGround = false;
  p.jumpsLeft = 1;
  p.facing = 0;
}

/** Jumps off, forwards unless the player pulls back. One double jump is left. */
export function letGo(p: PlayerState, back: boolean): void {
  p.vy = 11;
  p.boosted = true;
  p.vz = back ? PLAYER.speed : -PLAYER.speed;
  p.jumpsLeft = 1;
  p.sinceGround = 99;
  p.sinceJumpPress = 99;
}

// --- Bounce pads ---

export interface PadDef {
  x: number;
  y: number;
  z: number;
  r: number;
  power: number;
}

export function onPad(d: PadDef, p: PlayerState): boolean {
  return p.vy <= 0.01 && Math.abs(p.x - d.x) < d.r + 0.25 && Math.abs(p.z - d.z) < d.r + 0.25 && p.y > d.y - 0.3 && p.y < d.y + 0.45;
}

export function bounce(d: PadDef, p: PlayerState, mods: Mods = NO_MODS): void {
  p.vy = d.power * mods.jump;
  p.boosted = true;
  p.onGround = false;
  p.jumpsLeft = 1;
  p.sinceGround = 99;
}

// --- Platforms that fall ---

export interface CrumbleDef {
  x: number;
  z: number;
  top: number;
  w: number;
  d: number;
}

export const CRUMBLE_HOLD = 0.75;
export const CRUMBLE_AWAY = 2.6;

/** Seconds since someone stepped on it, or -1 when it is untouched. */
export type CrumbleTimer = number;

export function stepCrumble(timer: CrumbleTimer, stoodOn: boolean, dt: number): CrumbleTimer {
  if (timer < 0) return stoodOn ? 0 : -1;
  const next = timer + dt;
  return next > CRUMBLE_HOLD + CRUMBLE_AWAY ? -1 : next;
}

export const crumbleSolid = (timer: CrumbleTimer) => timer < CRUMBLE_HOLD;

export function crumbleBox(c: CrumbleDef): Box {
  return { x0: c.x - c.w / 2, x1: c.x + c.w / 2, y0: c.top - 0.6, y1: c.top, z0: c.z - c.d / 2, z1: c.z + c.d / 2 };
}

// --- Boulders ---

/** Boulders that keep rolling down one stretch towards the player, each in one of the lanes. */
export interface BoulderDef {
  /** Far end, where they appear, and near end, where they are gone. */
  zFrom: number;
  zTo: number;
  y: number;
  r: number;
  lanes: number[];
  speed: number;
  every: number;
  phase: number;
}

export function boulderCount(d: BoulderDef): number {
  return Math.ceil((d.zTo - d.zFrom) / d.speed / d.every) + 1;
}

/** Place of each boulder; `size` grows and shrinks at the ends so none pops in at full size. */
export function bouldersAt(d: BoulderDef, t: number): { x: number; z: number; size: number }[] {
  const life = (d.zTo - d.zFrom) / d.speed;
  const time = t + d.phase;
  const newest = Math.floor(time / d.every);
  const out: { x: number; z: number; size: number }[] = [];
  for (let i = 0; i < boulderCount(d); i++) {
    const n = newest - i;
    const age = time - n * d.every;
    if (age >= life) continue;
    out.push({
      // Steps of 2 through 3 lanes: every lane gets its turn and the next one is never the same
      x: d.lanes[mod(n * 2 + Math.floor(n / d.lanes.length), d.lanes.length)],
      z: d.zFrom + d.speed * age,
      size: Math.min(1, age / 0.35, (life - age) / 0.25),
    });
  }
  return out;
}

export function boulderHits(d: BoulderDef, t: number, p: PlayerState): boolean {
  if (p.z < d.zFrom - 2 || p.z > d.zTo + 2) return false;
  return bouldersAt(d, t).some((b) => b.size > 0.7 && Math.hypot(b.x - p.x, b.z - p.z) < d.r + 0.2 && p.y < d.y + d.r * 1.8);
}

// --- Fire jets ---

export interface JetDef {
  x: number;
  y: number;
  z: number;
  period: number;
  phase: number;
}

export const JET_HEIGHT = 3.4;

/** Off, then a short warning, then on. */
export function jetState(j: JetDef, t: number): 'off' | 'warn' | 'on' {
  const k = mod(t + j.phase, j.period) / j.period;
  return k < 0.45 ? 'off' : k < 0.63 ? 'warn' : 'on';
}

export function jetHits(j: JetDef, t: number, p: PlayerState): boolean {
  return Math.hypot(p.x - j.x, p.z - j.z) < 0.95 && p.y < j.y + JET_HEIGHT && p.y > j.y - 1 && jetState(j, t) === 'on';
}

// --- Swinging maces ---

export interface MaceDef {
  x: number;
  /** Height of the pivot. */
  y: number;
  z: number;
  len: number;
  amp: number;
  speed: number;
  phase: number;
}

export function maceBall(m: MaceDef, t: number): { x: number; y: number; angle: number } {
  const angle = m.amp * Math.sin(t * m.speed + m.phase);
  return { x: m.x + Math.sin(angle) * m.len, y: m.y - Math.cos(angle) * m.len, angle };
}

export function maceHits(m: MaceDef, t: number, p: PlayerState): boolean {
  if (Math.abs(p.z - m.z) > 1.2) return false;
  const b = maceBall(m, t);
  return Math.hypot(b.x - p.x, b.y - (p.y + 0.65), m.z - p.z) < 1.15;
}

// --- Icicles ---

export interface IcicleDef {
  x: number;
  y: number;
  z: number;
  /** Seconds it waits after the player comes close. */
  delay: number;
}

export const ICICLE_UP = 6.5;
const ICICLE_WARN = 0.35;
const ICICLE_FALL = 0.42;
const ICICLE_AWAY = 3;

/** Seconds since it was woken, or -1 while it hangs. */
export function stepIcicle(d: IcicleDef, timer: number, playerZ: number, dt: number): number {
  if (timer < 0) return playerZ - d.z > 0.5 && playerZ - d.z < 5.5 ? 0 : -1;
  const next = timer + dt;
  return next > d.delay + ICICLE_WARN + ICICLE_FALL + ICICLE_AWAY ? -1 : next;
}

/** Height of the tip above the ground, whether it shakes, and whether it lies in pieces. */
export function icicleLook(d: IcicleDef, timer: number): { up: number; shaking: boolean; gone: boolean } {
  if (timer < 0) return { up: ICICLE_UP, shaking: false, gone: false };
  const fall = timer - d.delay - ICICLE_WARN;
  if (fall < 0) return { up: ICICLE_UP, shaking: true, gone: false };
  if (fall > ICICLE_FALL) return { up: 0, shaking: false, gone: true };
  const k = fall / ICICLE_FALL;
  return { up: ICICLE_UP * (1 - k * k), shaking: false, gone: false };
}

export function icicleHits(d: IcicleDef, timer: number, p: PlayerState): boolean {
  const l = icicleLook(d, timer);
  if (l.gone || l.up === ICICLE_UP) return false;
  return Math.hypot(p.x - d.x, p.z - d.z) < 0.85 && d.y + l.up < p.y + PLAYER.height;
}

/** Everything of this kind in a level. */
export interface Gadgets {
  vines: VineDef[];
  pads: PadDef[];
  crumbles: CrumbleDef[];
  boulders: BoulderDef[];
  jets: JetDef[];
  maces: MaceDef[];
  icicles: IcicleDef[];
}

export const noGadgets = (): Gadgets => ({ vines: [], pads: [], crumbles: [], boulders: [], jets: [], maces: [], icicles: [] });

export const vinePeriod = (v: VineDef) => TAU / v.speed;
