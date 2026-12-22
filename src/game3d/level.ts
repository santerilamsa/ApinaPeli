/** The data types of a 3D level and the list of all levels. No three.js here, so it can be tested. */
import type { BossSpecies } from './boss';
import type { Gadgets } from './gadgets';
import type { Box } from './player';
import { generateLevel } from './generator';
import { ThemeId, WORLD_NAMES, WORLD_ORDER } from './themes3d';

export interface Slab {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  top: number;
  /** Drawn as a tree trunk instead of a piece of path. */
  beam?: boolean;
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
  gadgets: Gadgets;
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

export function crusherBox(c: CrusherDef, t: number): Box {
  const cx = c.x + Math.sin(t * c.speed + c.phase) * c.range;
  return { x0: cx - c.w / 2, x1: cx + c.w / 2, y0: c.y, y1: c.y + c.h, z0: c.z - c.d / 2, z1: c.z + c.d / 2 };
}

export interface LevelEntry {
  id: number;
  world: ThemeId;
  /** 0-4 inside the world. */
  number: number;
  name: { fi: string; en: string };
  build: () => LevelDef;
}

export const LEVELS_PER_WORLD = 5;

export const LEVELS: LevelEntry[] = WORLD_ORDER.flatMap((world, w) =>
  Array.from({ length: LEVELS_PER_WORLD }, (_, number): LevelEntry => {
    const id = w * LEVELS_PER_WORLD + number + 1;
    const names = WORLD_NAMES[world];
    return {
      id,
      world,
      number,
      name: { fi: `${names.fi} ${number + 1}`, en: `${names.en} ${number + 1}` },
      build: () => generateLevel(world, number, id),
    };
  })
);
