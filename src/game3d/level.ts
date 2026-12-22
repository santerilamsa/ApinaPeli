/**
 * Level 1 for the 3D game: "Jungle Path". Pure data, so it can be tested.
 * The path runs from z = +10 to the goal at about z = -125.
 */
import type { Box } from './player';

export interface Slab {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
}

export interface CrateDef {
  x: number;
  /** Height of the crate's bottom. */
  y: number;
  z: number;
  kind: 'wood' | 'banana';
}

export interface CrabDef {
  x: number;
  y: number;
  z: number;
  /** How far it scuttles to each side. */
  range: number;
  speed: number;
  phase: number;
}

/** A platform that slides back and forth (along x or z only, so it can carry the player). */
export interface MoverDef {
  /** Centre of its travel. */
  x: number;
  z: number;
  top: number;
  w: number;
  d: number;
  axis: 'x' | 'z';
  range: number;
  speed: number;
  phase: number;
}

/** A strip of spikes: hurts anyone who touches it on the ground. */
export interface SpikeDef {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export interface LevelDef {
  name: string;
  slabs: Slab[];
  /** Solid decoration along the path that also keeps the player on it. */
  walls: Box[];
  crates: CrateDef[];
  crabs: CrabDef[];
  movers: MoverDef[];
  spikes: SpikeDef[];
  bananas: Point3[];
  checkpoints: Point3[];
  start: Point3;
  goal: Point3;
  /** Falling below this means the player fell off the path. */
  deathY: number;
}

export function slabBox(s: Slab, thick = 3): Box {
  return { x0: s.x0, x1: s.x1, y0: s.top - thick, y1: s.top, z0: s.z0, z1: s.z1 };
}

export const MOVER_THICK = 0.8;

/** The box of a mover at time `t` (seconds). */
export function moverBox(m: MoverDef, t: number): Box {
  const off = Math.sin(t * m.speed + m.phase) * m.range;
  const cx = m.x + (m.axis === 'x' ? off : 0);
  const cz = m.z + (m.axis === 'z' ? off : 0);
  return {
    x0: cx - m.w / 2,
    x1: cx + m.w / 2,
    y0: m.top - MOVER_THICK,
    y1: m.top,
    z0: cz - m.d / 2,
    z1: cz + m.d / 2,
  };
}

export function crateBox(c: CrateDef): Box {
  return { x0: c.x - 0.5, x1: c.x + 0.5, y0: c.y, y1: c.y + 1, z0: c.z - 0.5, z1: c.z + 0.5 };
}

const HALF = 4; // the path is 8 wide

function path(z0: number, z1: number, top: number): Slab {
  return { x0: -HALF, x1: HALF, z0: Math.min(z0, z1), z1: Math.max(z0, z1), top };
}

function wallsFor(z0: number, z1: number): Box[] {
  const lo = Math.min(z0, z1);
  const hi = Math.max(z0, z1);
  return [
    { x0: -HALF - 1.5, x1: -HALF, y0: -3, y1: 4, z0: lo, z1: hi },
    { x0: HALF, x1: HALF + 1.5, y0: -3, y1: 4, z0: lo, z1: hi },
  ];
}

/** A row of bananas along z at height y. */
function line(x: number, y: number, zFrom: number, zTo: number, step = 1.6): Point3[] {
  const out: Point3[] = [];
  const dir = zTo < zFrom ? -1 : 1;
  for (let z = zFrom; dir < 0 ? z >= zTo : z <= zTo; z += dir * step) out.push({ x, y, z });
  return out;
}

/** A hump of bananas that peaks over the path (a hint to jump). */
function arc(x: number, z: number, length: number, peak: number, count = 6): Point3[] {
  const out: Point3[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    out.push({ x, y: 0.7 + Math.sin(t * Math.PI) * peak, z: z - t * length });
  }
  return out;
}

export function buildLevel1(): LevelDef {
  const slabs: Slab[] = [
    path(10, -42, 0), // A: first stretch
    path(-47.5, -72, 0), // B: after the first pit
    { x0: -3, x1: 0, z0: -77.5, z1: -74.5, top: 0.5 }, // stepping stones over the second gap
    { x0: -3, x1: 0, z0: -88.5, z1: -85.5, top: 1 },
    path(-92, -106, 0), // C1
    path(-106, -132, 1), // C2, one step higher
  ];
  // A small ledge in the middle of stretch A that must be jumped onto.
  slabs.push({ x0: -HALF, x1: HALF, z0: -39.5, z1: -37, top: 1 });

  const walls = [...wallsFor(10, -42), ...wallsFor(-47.5, -62), ...wallsFor(-92, -106)];

  const movers: MoverDef[] = [{ x: 0, z: -81.5, top: 1.5, w: 3, d: 3, axis: 'x', range: 1.6, speed: 1.3, phase: 0 }];

  const spikes: SpikeDef[] = [
    { x0: -4, x1: 0.5, z0: -24.5, z1: -23, y: 0 },
    { x0: -4, x1: 1, z0: -70.5, z1: -69, y: 0 },
    { x0: -1, x1: 4, z0: -103.5, z1: -102, y: 0 },
    { x0: -4, x1: 0, z0: -120.5, z1: -119, y: 1 },
  ];

  const crates: CrateDef[] = [
    { x: -2, y: 0, z: -8, kind: 'wood' },
    { x: 0, y: 0, z: -8, kind: 'wood' },
    { x: 2, y: 0, z: -8, kind: 'wood' },
    { x: 0, y: 1, z: -8, kind: 'banana' },
    { x: -2.5, y: 0, z: -26, kind: 'wood' },
    { x: 2.5, y: 0, z: -30, kind: 'wood' },
    { x: 0, y: 0, z: -33, kind: 'banana' },
    // pyramid after the first checkpoint
    { x: -1, y: 0, z: -58, kind: 'wood' },
    { x: 0, y: 0, z: -58, kind: 'wood' },
    { x: 1, y: 0, z: -58, kind: 'wood' },
    { x: -0.5, y: 1, z: -58, kind: 'wood' },
    { x: 0.5, y: 1, z: -58, kind: 'wood' },
    { x: 0, y: 2, z: -58, kind: 'banana' },
    { x: 2.5, y: 0, z: -67, kind: 'wood' },
    // last stretch
    { x: -2, y: 0, z: -96, kind: 'wood' },
    { x: 2, y: 0, z: -100, kind: 'banana' },
    { x: 0, y: 1, z: -112, kind: 'wood' },
    { x: -2, y: 1, z: -116, kind: 'wood' },
    { x: 2, y: 1, z: -116, kind: 'banana' },
  ];

  const crabs: CrabDef[] = [
    { x: 0, y: 0, z: -19, range: 2.6, speed: 1.6, phase: 0 },
    { x: 0, y: 0, z: -35, range: 3, speed: 2.1, phase: 1.3 },
    { x: 0, y: 0, z: -52, range: 2.8, speed: 1.8, phase: 0.4 },
    { x: 0, y: 0, z: -64, range: 3, speed: 2.4, phase: 2.2 },
    { x: 0, y: 0, z: -99, range: 2.6, speed: 2, phase: 0.9 },
    { x: 0, y: 1, z: -109, range: 3, speed: 2.5, phase: 2.8 },
    { x: 0, y: 1, z: -121, range: 3, speed: 2.8, phase: 0.2 },
  ];

  const bananas: Point3[] = [
    ...line(0, 0.7, 4, -3),
    ...arc(0, -12, 6, 1.6),
    ...line(-2, 0.7, -22, -30),
    ...arc(0, -39, 4, 1.6, 5),
    ...arc(0, -42.5, 6, 2.4, 6), // over the first pit
    ...line(0, 0.7, -50, -56),
    ...line(2.5, 0.7, -60, -66),
    { x: -1.5, y: 1.3, z: -76 },
    { x: 0, y: 2.4, z: -81.5 },
    { x: -1.5, y: 1.8, z: -87 },
    ...line(0, 0.7, -94, -104),
    ...line(-2.5, 1.7, -108, -118),
  ];

  return {
    name: 'Jungle Path',
    slabs,
    walls,
    crates,
    crabs,
    movers,
    spikes,
    bananas,
    checkpoints: [{ x: 0, y: 0, z: -52 }, { x: 0, y: 0, z: -94 }],
    start: { x: 0, y: 0, z: 6 },
    goal: { x: 0, y: 1, z: -127 },
    deathY: -10,
  };
}
