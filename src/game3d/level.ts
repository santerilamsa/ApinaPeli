/**
 * Level 1 for the 3D game: "Jungle Path". Pure data, so it can be tested.
 * The path runs from z = +10 to the goal at about z = -125.
 */
import type { BossSpecies } from './boss';
import type { Box } from './player';
import { generateLevel } from './generator';
import { ThemeId, WORLD_NAMES, WORLD_ORDER } from './themes3d';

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

/** A spiked stone block that sweeps across the corridor along x. Touching it hurts. */
export interface CrusherDef {
  x: number;
  z: number;
  y: number;
  w: number;
  h: number;
  d: number;
  range: number;
  speed: number;
  phase: number;
}

export interface Point3 {
  x: number;
  y: number;
  z: number;
}

export interface BossDef {
  species: BossSpecies;
  /** Where the boss starts. */
  x: number;
  z: number;
  /** Floor height of the arena. */
  top: number;
  arena: { x0: number; x1: number; z0: number; z1: number };
}

export interface LevelDef {
  id: number;
  name: string;
  theme: ThemeId;
  /** Height of the side walls above the path. */
  wallHeight: number;
  slabs: Slab[];
  /** Solid decoration along the path that also keeps the player on it. */
  walls: Box[];
  crates: CrateDef[];
  crabs: CrabDef[];
  movers: MoverDef[];
  spikes: SpikeDef[];
  crushers: CrusherDef[];
  bananas: Point3[];
  checkpoints: Point3[];
  start: Point3;
  goal: Point3;
  /** Falling below this means the player fell off the path. */
  deathY: number;
  /** Set on the last level of a world: the goal opens when the boss is beaten. */
  boss?: BossDef;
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

function wallsFor(z0: number, z1: number, height = 4): Box[] {
  const lo = Math.min(z0, z1);
  const hi = Math.max(z0, z1);
  return [
    { x0: -HALF - 1.5, x1: -HALF, y0: -3, y1: height, z0: lo, z1: hi },
    { x0: HALF, x1: HALF + 1.5, y0: -3, y1: height, z0: lo, z1: hi },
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
    id: 1,
    name: 'Jungle Path',
    theme: 'jungle',
    wallHeight: 4,
    slabs,
    walls,
    crates,
    crabs,
    movers,
    spikes,
    crushers: [],
    bananas,
    checkpoints: [{ x: 0, y: 0, z: -52 }, { x: 0, y: 0, z: -94 }],
    start: { x: 0, y: 0, z: 6 },
    goal: { x: 0, y: 1, z: -127 },
    deathY: -10,
  };
}

export function crusherBox(c: CrusherDef, t: number): Box {
  const cx = c.x + Math.sin(t * c.speed + c.phase) * c.range;
  return { x0: cx - c.w / 2, x1: cx + c.w / 2, y0: c.y, y1: c.y + c.h, z0: c.z - c.d / 2, z1: c.z + c.d / 2 };
}

/** Level 2: an Egyptian-style temple hall with sweeping blocks, slalom spikes and moving stones. */
export function buildLevel2(): LevelDef {
  const H = 7;
  const slabs: Slab[] = [
    path(10, -32, 0), // A
    path(-37.5, -62, 0), // B
    path(-84.5, -110, 0), // C
    path(-110, -122, 1.5), // D, steps up
    path(-122, -140, 3), // E, the top
  ];
  const movers: MoverDef[] = [
    { x: 0, z: -66.5, top: 0.5, w: 3, d: 3, axis: 'x', range: 1.5, speed: 1.2, phase: 0 },
    { x: 0, z: -73, top: 1, w: 3, d: 3, axis: 'x', range: 1.5, speed: 1.5, phase: 2 },
    { x: 0, z: -79.5, top: 0.5, w: 3, d: 3, axis: 'x', range: 1.5, speed: 1.3, phase: 4 },
  ];
  const spikes: SpikeDef[] = [
    { x0: -4, x1: 1, z0: -28.5, z1: -27, y: 0 },
    { x0: -1, x1: 4, z0: -50.5, z1: -49, y: 0 },
    { x0: -4, x1: 0, z0: -94.5, z1: -93, y: 0 },
    { x0: 0, x1: 4, z0: -99.5, z1: -98, y: 0 },
    { x0: -4, x1: 0, z0: -104.5, z1: -103, y: 0 },
    { x0: -4, x1: 0.5, z0: -128.5, z1: -127, y: 3 },
  ];
  const crushers: CrusherDef[] = [
    { x: 0, z: -18, y: 0, w: 1.4, h: 1.2, d: 1.4, range: 2.4, speed: 1.8, phase: 0 },
    { x: 0, z: -56, y: 0, w: 1.4, h: 1.2, d: 1.4, range: 2.4, speed: 2.0, phase: 0 },
    { x: 0, z: -58.5, y: 0, w: 1.4, h: 1.2, d: 1.4, range: 2.4, speed: 2.0, phase: Math.PI },
    { x: 0, z: -114, y: 1.5, w: 1.4, h: 1.2, d: 1.4, range: 2.4, speed: 2.2, phase: 1 },
  ];
  const crates: CrateDef[] = [
    { x: -2, y: 0, z: -6, kind: 'wood' },
    { x: 2, y: 0, z: -6, kind: 'wood' },
    { x: 0, y: 0, z: -9, kind: 'banana' },
    { x: 2.5, y: 0, z: -24, kind: 'wood' },
    { x: -2.5, y: 0, z: -24, kind: 'wood' },
    { x: -1, y: 0, z: -44, kind: 'wood' },
    { x: 0, y: 0, z: -44, kind: 'wood' },
    { x: 1, y: 0, z: -44, kind: 'wood' },
    { x: 0, y: 1, z: -44, kind: 'banana' },
    { x: 2.5, y: 0, z: -54, kind: 'wood' },
    { x: -2.5, y: 0, z: -90, kind: 'wood' },
    { x: 2, y: 0, z: -96, kind: 'banana' },
    { x: -2, y: 0, z: -101, kind: 'wood' },
    { x: 2.5, y: 0, z: -107, kind: 'wood' },
    { x: 0, y: 1.5, z: -118, kind: 'banana' },
    { x: -2.5, y: 3, z: -124, kind: 'wood' },
    { x: 2.5, y: 3, z: -124, kind: 'wood' },
    { x: 0, y: 3, z: -132, kind: 'banana' },
  ];
  const crabs: CrabDef[] = [
    { x: 0, y: 0, z: -13, range: 2.8, speed: 1.9, phase: 0.5 },
    { x: 0, y: 0, z: -22, range: 3, speed: 2.3, phase: 2 },
    { x: 0, y: 0, z: -46, range: 2.8, speed: 2.0, phase: 1 },
    { x: 0, y: 0, z: -90, range: 3, speed: 2.4, phase: 0 },
    { x: 0, y: 0, z: -108, range: 3, speed: 2.6, phase: 2.5 },
    { x: 0, y: 3, z: -134, range: 3, speed: 2.8, phase: 1.5 },
  ];
  const bananas: Point3[] = [
    ...line(0, 0.7, 4, -3),
    ...arc(0, -12, 6, 1.6),
    ...line(-2, 0.7, -26, -30),
    ...arc(0, -31, 6, 2.4, 6),
    ...line(0, 0.7, -40, -43),
    ...line(-2.5, 0.7, -50, -56),
    { x: 0, y: 1.6, z: -66.5 },
    { x: 0, y: 2.1, z: -73 },
    { x: 0, y: 1.6, z: -79.5 },
    ...line(2, 0.7, -86, -92),
    ...line(-2, 0.7, -96, -102),
    ...line(0, 2.2, -111, -121, 2),
    ...line(0, 3.7, -126, -138, 2),
  ];
  return {
    id: 2,
    name: 'Temple Hall',
    theme: 'temple',
    wallHeight: H,
    slabs,
    walls: [
      ...wallsFor(10, -32, H),
      ...wallsFor(-37.5, -62, H),
      ...wallsFor(-62, -84.5, H),
      ...wallsFor(-84.5, -140, H),
    ],
    crates,
    crabs,
    movers,
    spikes,
    crushers,
    bananas,
    checkpoints: [{ x: 0, y: 0, z: -41 }, { x: 0, y: 0, z: -88 }],
    start: { x: 0, y: 0, z: 6 },
    goal: { x: 0, y: 3, z: -136 },
    deathY: -10,
  };
}

export interface LevelEntry {
  id: number;
  world: ThemeId;
  /** 0-4 inside the world. */
  number: number;
  name: { fi: string; en: string };
  build: () => LevelDef;
}

/** Hand-made levels take the first slot of their world; the rest are generated. */
const HANDMADE: Partial<Record<ThemeId, () => LevelDef>> = {
  jungle: buildLevel1,
  temple: buildLevel2,
};

export const LEVELS_PER_WORLD = 5;

export const LEVELS: LevelEntry[] = WORLD_ORDER.flatMap((world, w) =>
  Array.from({ length: LEVELS_PER_WORLD }, (_, number): LevelEntry => {
    const id = w * LEVELS_PER_WORLD + number + 1;
    const handmade = number === 0 ? HANDMADE[world] : undefined;
    const names = WORLD_NAMES[world];
    return {
      id,
      world,
      number,
      name: { fi: `${names.fi} ${number + 1}`, en: `${names.en} ${number + 1}` },
      build: handmade
        ? () => ({ ...handmade(), id })
        : () => ({ ...generateLevel(world, number, id) }),
    };
  })
);
