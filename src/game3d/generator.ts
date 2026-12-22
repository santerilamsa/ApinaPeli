/**
 * Builds the 3D levels of every world from a seed, the same idea as the 2D game's
 * stage generator: a list of segments (runs with hazards, pits, stepping stones,
 * steps) whose size and mix depend on the world and on the level number 1-5.
 * The same world and number always give the same level.
 *
 * Distances stay inside what the player physics can do: pits up to 5.2 wide,
 * stone gaps up to 3.4, steps up to 1.5, and a hazard-free landing after every jump.
 */
import { BOSS_OF_WORLD } from './boss';
import type { BossDef, CrabDef, CrateDef, CrusherDef, LevelDef, MoverDef, Point3, Slab, SpikeDef } from './level';
import { THEMES, ThemeId } from './themes3d';
import type { Box } from './player';

const HALF = 4;

type SegKind = 'run' | 'pit' | 'stones' | 'steps';
type HazardKind = 'crab' | 'spikes' | 'crusher' | 'crates';

interface Profile {
  seg: Record<SegKind, number>;
  hazard: Record<HazardKind, number>;
}

const PROFILES: Record<ThemeId, Profile> = {
  jungle: { seg: { run: 5, pit: 2, stones: 1, steps: 1 }, hazard: { crab: 3, spikes: 1, crusher: 0, crates: 3 } },
  swamp: { seg: { run: 4, pit: 1, stones: 3, steps: 0 }, hazard: { crab: 4, spikes: 1, crusher: 0, crates: 2 } },
  mountain: { seg: { run: 4, pit: 3, stones: 1, steps: 3 }, hazard: { crab: 2, spikes: 2, crusher: 1, crates: 2 } },
  temple: { seg: { run: 5, pit: 2, stones: 2, steps: 1 }, hazard: { crab: 2, spikes: 3, crusher: 3, crates: 2 } },
  volcano: { seg: { run: 4, pit: 3, stones: 2, steps: 1 }, hazard: { crab: 2, spikes: 3, crusher: 3, crates: 1 } },
  ice: { seg: { run: 4, pit: 2, stones: 2, steps: 2 }, hazard: { crab: 3, spikes: 3, crusher: 1, crates: 2 } },
  garden: { seg: { run: 3, pit: 2, stones: 3, steps: 3 }, hazard: { crab: 3, spikes: 2, crusher: 0, crates: 3 } },
  dark: { seg: { run: 5, pit: 2, stones: 1, steps: 1 }, hazard: { crab: 4, spikes: 3, crusher: 2, crates: 2 } },
  reef: { seg: { run: 4, pit: 1, stones: 4, steps: 2 }, hazard: { crab: 3, spikes: 2, crusher: 0, crates: 3 } },
};

export function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T extends string>(rand: () => number, weights: Record<T, number>): T {
  const entries = Object.entries(weights) as [T, number][];
  const total = entries.reduce((n, [, w]) => n + w, 0);
  let r = rand() * total;
  for (const [k, w] of entries) {
    if ((r -= w) < 0) return k;
  }
  return entries[0][0];
}

interface Ctx {
  rand: () => number;
  n: number; // level number 0..4
  profile: Profile;
  z: number; // front edge of the built path (goes negative)
  top: number;
  slabs: Slab[];
  crates: CrateDef[];
  crabs: CrabDef[];
  movers: MoverDef[];
  spikes: SpikeDef[];
  crushers: CrusherDef[];
  bananas: Point3[];
  checkpoints: Point3[];
  sinceCheckpoint: number;
  nextSide: number;
  /** Slots that got only bananas: room for more animals. */
  quiet: Point3[];
}

function slab(c: Ctx, len: number): { zFrom: number; zTo: number } {
  const zFrom = c.z;
  const zTo = c.z - len;
  c.slabs.push({ x0: -HALF, x1: HALF, z0: zTo, z1: zFrom, top: c.top });
  c.z = zTo;
  return { zFrom, zTo };
}

function arc(c: Ctx, x: number, zCenter: number, length: number, peak: number, y0: number): void {
  const count = 5;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    c.bananas.push({ x, y: y0 + 0.7 + Math.sin(t * Math.PI) * peak, z: zCenter + length / 2 - t * length });
  }
}

/** A stretch of path with hazards in slots 5 apart, a free zone at both ends. */
function run(c: Ctx, len: number, endMargin = 3.5): void {
  const { zFrom, zTo } = slab(c, len);
  const hz = c.profile.hazard;
  const chance = Math.min(0.92, 0.4 + 0.12 * c.n + 0.05 * c.sinceCheckpoint);

  c.sinceCheckpoint += 1;
  if (c.sinceCheckpoint >= 3 && len >= 14) {
    c.checkpoints.push({ x: 0, y: c.top, z: zFrom - 1.5 });
    c.sinceCheckpoint = 0;
  }

  for (let sz = zFrom - 4; sz > zTo + endMargin; sz -= 5) {
    if (c.rand() > chance) {
      for (let i = 0; i < 3; i++) c.bananas.push({ x: 0, y: c.top + 0.7, z: sz + 1.6 - i * 1.6 });
      c.quiet.push({ x: 0, y: c.top, z: sz });
      continue;
    }
    const kind = pick(c.rand, hz);
    switch (kind) {
      case 'crab':
        c.crabs.push({
          x: 0,
          y: c.top,
          z: sz,
          range: 2.4 + c.rand() * 0.7,
          speed: 1.6 + c.rand() * 0.5 + c.n * 0.25,
          phase: c.rand() * 6.28,
        });
        for (let i = 0; i < 3; i++) c.bananas.push({ x: c.rand() < 0.5 ? -3 : 3, y: c.top + 0.7, z: sz + 1.4 - i * 1.4 });
        break;
      case 'spikes': {
        const left = c.nextSide < 0;
        c.nextSide = -c.nextSide;
        c.spikes.push({
          x0: left ? -HALF : -0.5,
          x1: left ? 0.5 : HALF,
          z0: sz - 0.75,
          z1: sz + 0.75,
          y: c.top,
        });
        arc(c, left ? -1.5 : 1.5, sz, 5, 1.5, c.top);
        break;
      }
      case 'crusher':
        c.crushers.push({
          x: 0,
          z: sz,
          y: c.top,
          w: 1.4,
          h: 1.2,
          d: 1.4,
          range: 2.4,
          speed: 1.6 + c.rand() * 0.5 + c.n * 0.2,
          phase: c.rand() * 6.28,
        });
        arc(c, 0, sz, 4.5, 1.5, c.top);
        break;
      case 'crates': {
        const pattern = Math.floor(c.rand() * 3);
        const t = c.top;
        if (pattern === 0) {
          for (const x of [-1, 0, 1]) c.crates.push({ x, y: t, z: sz, kind: 'wood' });
          c.crates.push({ x: 0, y: t + 1, z: sz, kind: 'banana' });
        } else if (pattern === 1) {
          c.crates.push({ x: -2.5, y: t, z: sz, kind: 'wood' }, { x: 2.5, y: t, z: sz, kind: 'wood' });
          c.crates.push({ x: 0, y: t, z: sz, kind: 'banana' });
        } else {
          for (const x of [-1, 0, 1]) c.crates.push({ x, y: t, z: sz, kind: 'wood' });
          c.crates.push({ x: -0.5, y: t + 1, z: sz, kind: 'wood' }, { x: 0.5, y: t + 1, z: sz, kind: 'wood' });
          c.crates.push({ x: 0, y: t + 2, z: sz, kind: 'banana' });
        }
        arc(c, 0, sz, 4, 2.6, t);
        break;
      }
    }
  }
}

function pit(c: Ctx): void {
  const width = Math.min(5.2, 4 + 0.3 * c.n + c.rand() * 0.5);
  arc(c, 0, c.z - width / 2, width + 2, 2.2, c.top);
  c.z -= width;
  c.sinceCheckpoint += 1;
  // A hazard-free landing
  slab(c, 7);
}

function stones(c: Ctx): void {
  const count = 2 + Math.floor(c.rand() * 2) + (c.n >= 3 ? 1 : 0);
  const gap = Math.min(3.4, 2.2 + 0.25 * c.n + c.rand() * 0.3);
  const moverChance = 0.15 + 0.12 * c.n;
  let top = c.top;
  let lastOffset = 0;
  for (let i = 0; i < count; i++) {
    c.z -= gap;
    const dTop = i === 0 ? 0 : Math.round((c.rand() * 1.5 - 0.5) * 2) / 2;
    top = Math.max(0, Math.min(top + Math.min(dTop, 1), c.top + 3));
    const zFrom = c.z;
    const zTo = c.z - 3;
    const mover = i > 0 && i < count - 1 && c.rand() < moverChance;
    if (mover) {
      c.movers.push({
        x: 0,
        z: (zFrom + zTo) / 2,
        top,
        w: 3,
        d: 3,
        axis: 'x',
        range: 1.3,
        speed: 1.1 + c.rand() * 0.6,
        phase: c.rand() * 6.28,
      });
    } else {
      const offsets = [-1.5, 0, 1.5];
      let off = offsets[Math.floor(c.rand() * 3)];
      if (Math.abs(off - lastOffset) > 1.5) off = 0;
      lastOffset = off;
      c.slabs.push({ x0: off - 1.75, x1: off + 1.75, z0: zTo, z1: zFrom, top });
    }
    c.bananas.push({ x: mover ? 0 : lastOffset, y: top + 0.9, z: (zFrom + zTo) / 2 });
    c.z = zTo;
  }
  c.top = top;
  c.z -= gap;
  c.sinceCheckpoint += 1;
  slab(c, 7);
}

function steps(c: Ctx, endMargin: number): void {
  const up = c.top < 1 || (c.top < 5 && c.rand() < 0.65);
  const h = c.rand() < 0.5 ? 1 : 1.5;
  c.top = up ? c.top + h : Math.max(0, c.top - h);
  run(c, 14, endMargin);
}

const MIN_ANIMALS = 3;

/** Chance can leave a level without animals; then some move into its quiet slots. */
function fillAnimals(c: Ctx, seed: number): void {
  // Its own random numbers, so the rest of the level stays as it was
  const rand = mulberry32(seed ^ 0x5eed);
  while (c.crabs.length < MIN_ANIMALS && c.quiet.length > 0) {
    const [at] = c.quiet.splice(Math.floor(rand() * c.quiet.length), 1);
    c.crabs.push({ ...at, range: 2.4 + rand() * 0.7, speed: 1.6 + rand() * 0.5 + c.n * 0.25, phase: rand() * 6.28 });
  }
  c.crabs.sort((a, b) => b.z - a.z);
}

/** Level `n` (0-4) of a world; the last one ends in a boss fight. */
export function generateLevel(world: ThemeId, n: number, id: number): LevelDef {
  const theme = THEMES[world];
  const seed = (WORLD_SEED[world] * 7919 + n * 104729 + 12345) | 0;
  const rand = mulberry32(seed);
  const c: Ctx = {
    rand,
    n,
    profile: PROFILES[world],
    z: 10,
    top: 0,
    slabs: [],
    crates: [],
    crabs: [],
    movers: [],
    spikes: [],
    crushers: [],
    bananas: [],
    checkpoints: [],
    sinceCheckpoint: 0,
    nextSide: rand() < 0.5 ? -1 : 1,
    quiet: [],
  };

  // Start: a plain, safe stretch
  slab(c, 16);
  for (let i = 0; i < 4; i++) c.bananas.push({ x: 0, y: 0.7, z: 2 - i * 1.8 });

  const count = 6 + n * 2;
  // Decide the order first, so a run knows if a jump follows and leaves room for a run-up
  const kinds: SegKind[] = [];
  for (let i = 0; i < count; i++) {
    let kind = pick(rand, c.profile.seg);
    // Not the same jump twice in a row, and no steps right at the start
    if (kind !== 'run' && kind === kinds[i - 1]) kind = 'run';
    if (kind === 'steps' && i === 0) kind = 'run';
    kinds.push(kind);
  }
  for (let i = 0; i < count; i++) {
    const next = kinds[i + 1];
    const margin = next === 'pit' || next === 'stones' ? 6.5 : 3.5;
    switch (kinds[i]) {
      case 'run':
        run(c, 14 + Math.floor(rand() * 3) * 3, margin);
        break;
      case 'pit':
        pit(c);
        break;
      case 'stones':
        stones(c);
        break;
      case 'steps':
        steps(c, margin);
        break;
    }
  }

  fillAnimals(c, seed);

  // Finish: a clear stretch with the goal at its end; the last level of a world is a boss arena
  const isBoss = n === LAST_LEVEL;
  let fin: { zFrom: number; zTo: number };
  let boss: BossDef | undefined;
  let goalZ: number;
  if (isBoss) {
    // A short lead-in, then a wide arena
    const lead = slab(c, 8);
    c.checkpoints.push({ x: 0, y: c.top, z: lead.zFrom - 4 });
    const zFrom = c.z;
    const zTo = zFrom - ARENA_LEN;
    c.slabs.push({ x0: -ARENA_HALF, x1: ARENA_HALF, z0: zTo, z1: zFrom, top: c.top });
    c.z = zTo;
    fin = { zFrom, zTo };
    goalZ = zTo + 4;
    boss = {
      species: BOSS_OF_WORLD[world],
      x: 0,
      z: zTo + 8,
      top: c.top,
      arena: { x0: -ARENA_HALF, x1: ARENA_HALF, z0: zTo, z1: zFrom },
    };
    for (let i = 0; i < 4; i++) c.bananas.push({ x: 0, y: c.top + 0.7, z: lead.zFrom - 2 - i * 1.5 });
  } else {
    fin = slab(c, 20);
    goalZ = fin.zTo + 6;
    for (let i = 0; i < 5; i++) c.bananas.push({ x: 0, y: c.top + 0.7, z: fin.zFrom - 3 - i * 2 });
  }

  // Walls along the whole level for the closed worlds
  const walls: Box[] = [];
  if (theme.wallHeight > 0) {
    const h = theme.wallHeight + c.top;
    const zEnd = isBoss ? fin.zFrom : c.z;
    walls.push(
      { x0: -HALF - 1.5, x1: -HALF, y0: -3, y1: h, z0: zEnd, z1: 10 },
      { x0: HALF, x1: HALF + 1.5, y0: -3, y1: h, z0: zEnd, z1: 10 }
    );
  }
  if (isBoss) {
    // Low walls round the arena keep the fight (and the monkey) inside
    const h = c.top + 3;
    const A = ARENA_HALF;
    walls.push(
      { x0: -A - 1.5, x1: -A, y0: -3, y1: h, z0: fin.zTo - 1.5, z1: fin.zFrom },
      { x0: A, x1: A + 1.5, y0: -3, y1: h, z0: fin.zTo - 1.5, z1: fin.zFrom },
      { x0: -A, x1: A, y0: -3, y1: h + 4, z0: fin.zTo - 1.5, z1: fin.zTo },
      { x0: -A, x1: -HALF, y0: -3, y1: h, z0: fin.zFrom, z1: fin.zFrom + 1.5 },
      { x0: HALF, x1: A, y0: -3, y1: h, z0: fin.zFrom, z1: fin.zFrom + 1.5 }
    );
  }

  return {
    id,
    name: `${world} ${n + 1}`,
    theme: world,
    wallHeight: theme.wallHeight,
    slabs: c.slabs,
    walls,
    crates: c.crates,
    crabs: c.crabs,
    movers: c.movers,
    spikes: c.spikes,
    crushers: c.crushers,
    bananas: c.bananas,
    checkpoints: c.checkpoints,
    start: { x: 0, y: 0, z: 6 },
    goal: { x: 0, y: c.top, z: goalZ },
    deathY: -10,
    boss,
  };
}

const LAST_LEVEL = 4;
const ARENA_HALF = 9;
const ARENA_LEN = 26;

const WORLD_SEED: Record<ThemeId, number> = {
  jungle: 1,
  swamp: 2,
  mountain: 3,
  temple: 4,
  volcano: 5,
  ice: 6,
  garden: 7,
  dark: 8,
  reef: 9,
};
