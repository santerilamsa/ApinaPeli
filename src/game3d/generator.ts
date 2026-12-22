/**
 * Builds the 3D levels of every world from a seed. A level is a chain: a stretch of path
 * with hazards, then a feature (vines, falling platforms, boulders...), and so on. Every
 * world has three features of its own, and every level number arranges them differently.
 * The same world and number always give the same level.
 *
 * Distances stay inside what the player physics can do: pits up to 5.2 wide, stone gaps
 * up to 3.4, steps up to 1.5, and a hazard-free landing after every jump. Wider pits and
 * higher cliffs always come with a vine or a bounce pad.
 */
import { BOSS_OF_WORLD } from './boss';
import type { BossDef, CrabDef, CrateDef, CrusherDef, LevelDef, MoverDef, Point3, Slab, SpikeDef } from './level';
import { THEMES, ThemeId } from './themes3d';
import { Gadgets, noGadgets } from './gadgets';
import type { Box } from './player';

const HALF = 4;

type Basic = 'pit' | 'stones' | 'steps';
type Feature = Basic | 'vine' | 'beam' | 'bounce' | 'hop' | 'crumble' | 'split' | 'boulders';
type HazardKind = 'crab' | 'spikes' | 'crusher' | 'crates' | 'jets' | 'mace' | 'icicles';

interface Profile {
  /** What this world is known for: A, B and C in ORDERS. */
  own: [Feature, Feature, Feature];
  basic: Record<Basic, number>;
  hazard: Partial<Record<HazardKind, number>>;
}

const PROFILES: Record<ThemeId, Profile> = {
  jungle: { own: ['vine', 'beam', 'bounce'], basic: { pit: 1, stones: 2, steps: 2 }, hazard: { crab: 4, spikes: 1, crates: 3 } },
  swamp: { own: ['crumble', 'vine', 'beam'], basic: { pit: 1, stones: 3, steps: 0 }, hazard: { crab: 4, spikes: 1, crates: 2 } },
  mountain: { own: ['boulders', 'beam', 'bounce'], basic: { pit: 2, stones: 1, steps: 3 }, hazard: { crab: 4, spikes: 1, crates: 2, icicles: 1 } },
  temple: { own: ['split', 'boulders', 'crumble'], basic: { pit: 2, stones: 2, steps: 1 }, hazard: { crab: 3, spikes: 2, crusher: 2, crates: 1, mace: 3 } },
  volcano: { own: ['crumble', 'boulders', 'split'], basic: { pit: 3, stones: 2, steps: 1 }, hazard: { crab: 3, spikes: 1, crusher: 1, crates: 1, jets: 4 } },
  ice: { own: ['beam', 'boulders', 'split'], basic: { pit: 2, stones: 2, steps: 2 }, hazard: { crab: 4, spikes: 1, crates: 2, icicles: 4 } },
  garden: { own: ['bounce', 'hop', 'vine'], basic: { pit: 1, stones: 3, steps: 2 }, hazard: { crab: 4, spikes: 1, crates: 3 } },
  dark: { own: ['vine', 'crumble', 'split'], basic: { pit: 2, stones: 1, steps: 1 }, hazard: { crab: 4, spikes: 2, crates: 1, mace: 2, icicles: 2 } },
  reef: { own: ['hop', 'split', 'bounce'], basic: { pit: 1, stones: 3, steps: 2 }, hazard: { crab: 4, spikes: 1, crates: 3, jets: 2 } },
};

/** Order of the features per level number; x is one of the basic jumps. */
const ORDERS = ['AxAxA', 'BABxBA', 'CBCACxC', 'ABCxACBA', 'CABxCAB'];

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

function pick<T extends string>(rand: () => number, weights: Partial<Record<T, number>>): T {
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
  /** Highest floor so far: the walls must reach above it. */
  maxTop: number;
  gadgets: Gadgets;
  cliffs: Box[];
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
  c.maxTop = Math.max(c.maxTop, c.top);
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
  // After a climb the path drops back down
  if (c.top >= 4.5) c.top -= 4;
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
      case 'jets':
        // Three across the path, taking turns: there is always a cold one
        [-2.6, 0, 2.6].forEach((x, i) => c.gadgets.jets.push({ x, y: c.top, z: sz, period: 3 - 0.15 * c.n, phase: i + c.rand() * 0.3 }));
        for (const x of [-2.6, 2.6]) c.bananas.push({ x, y: c.top + 0.7, z: sz - 1.6 });
        break;
      case 'mace':
        c.gadgets.maces.push({ x: 0, y: c.top + 6, z: sz, len: 5.2, amp: 0.75, speed: 1.8 + 0.12 * c.n + c.rand() * 0.3, phase: c.rand() * 6.28 });
        for (let i = 0; i < 3; i++) c.bananas.push({ x: 0, y: c.top + 0.7, z: sz + 1.2 - i * 1.2 });
        break;
      case 'icicles':
        [-2.4, 0, 2.4].forEach((x) => c.gadgets.icicles.push({ x, y: c.top, z: sz + (c.rand() - 0.5) * 2, delay: c.rand() * 0.5 }));
        for (const x of [-2.4, 2.4]) c.bananas.push({ x, y: c.top + 0.7, z: sz });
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

/** A pit too wide to jump: swing across on one or two vines. */
function vine(c: Ctx): void {
  const two = c.n >= 2 && c.rand() < 0.5;
  const width = two ? 19 : 11;
  const speed = 1.75 + c.rand() * 0.15;
  const phase = c.rand() * 6.28;
  for (let i = 0; i < (two ? 2 : 1); i++) {
    const z = c.z - 5.5 - i * 8;
    c.gadgets.vines.push({ x: 0, y: c.top + 8.2, z, len: 6, amp: 0.58, speed, phase: phase + i * Math.PI });
    for (const dz of [-3, 0, 3]) c.bananas.push({ x: 0, y: c.top + 2.2 + Math.abs(dz) * 0.25, z: z + dz });
  }
  c.z -= width;
  c.sinceCheckpoint += 1;
  slab(c, 7);
}

/** Fallen trunks to balance on, with a gap between them. */
function beam(c: Ctx): void {
  const count = 2 + (c.n >= 2 ? 1 : 0);
  let side = c.rand() < 0.5 ? -1 : 1;
  for (let i = 0; i < count; i++) {
    if (i > 0) c.z -= 2.2;
    const len = 7 + Math.floor(c.rand() * 3);
    const x = side * (0.9 + c.rand() * 0.9);
    c.slabs.push({ x0: x - 0.8, x1: x + 0.8, z0: c.z - len, z1: c.z, top: c.top, beam: true });
    for (let k = 0; k < 3; k++) c.bananas.push({ x, y: c.top + 0.7, z: c.z - 1.5 - (k * (len - 3)) / 2 });
    c.z -= len;
    side = -side;
  }
  c.sinceCheckpoint += 1;
  slab(c, 7);
}

/** A cliff no jump can reach, with a bounce pad at its foot. */
function cliff(c: Ctx): void {
  slab(c, 9);
  c.gadgets.pads.push({ x: 0, y: c.top, z: c.z + 3.2, r: 1.1, power: 21 });
  for (let i = 0; i < 4; i++) c.bananas.push({ x: 0, y: c.top + 2 + i * 1.4, z: c.z + 3 - i * 0.5 });
  const low = c.top;
  c.top += 4.6;
  c.cliffs.push({ x0: -HALF, x1: HALF, y0: low - 3, y1: c.top - 0.02, z0: c.z - 1, z1: c.z });
  c.sinceCheckpoint += 1;
  slab(c, 9);
}

/** Bounce pads on pillars far apart. */
function hop(c: Ctx): void {
  const count = 2 + (c.n >= 1 ? 1 : 0) + (c.n >= 3 ? 1 : 0);
  c.z -= 3;
  let x = 0;
  for (let i = 0; i < count; i++) {
    const zMid = c.z - 1.4;
    c.slabs.push({ x0: x - 1.4, x1: x + 1.4, z0: c.z - 2.8, z1: c.z, top: c.top });
    c.gadgets.pads.push({ x, y: c.top, z: zMid, r: 1.2, power: 17 });
    for (let k = 0; k < 3; k++) c.bananas.push({ x, y: c.top + 2.5 + (k === 1 ? 1 : 0.4), z: zMid + 1 - k });
    c.z -= 2.8 + (i < count - 1 ? 3.8 : 3);
    x = x === 0 ? (c.rand() < 0.5 ? -1.5 : 1.5) : 0;
  }
  c.sinceCheckpoint += 1;
  slab(c, 8);
}

/** Platforms that fall soon after someone lands on them. */
function crumble(c: Ctx): void {
  const count = 3 + Math.min(3, c.n);
  let x = 0;
  for (let i = 0; i < count; i++) {
    c.z -= 1.7;
    c.gadgets.crumbles.push({ x, z: c.z - 1.4, top: c.top, w: 2.8, d: 2.8 });
    c.bananas.push({ x, y: c.top + 0.8, z: c.z - 1.4 });
    c.z -= 2.8;
    x = Math.max(-1.5, Math.min(1.5, x + (c.rand() < 0.5 ? -1.5 : 1.5)));
  }
  c.z -= 1.7;
  c.sinceCheckpoint += 1;
  slab(c, 7);
}

/** The path splits in two: spikes to jump on one side, crates and more bananas on the other. */
function split(c: Ctx): void {
  const len = 16;
  const side = c.rand() < 0.5 ? -1 : 1;
  const t = c.top;
  const lane = (s: number) => (s < 0 ? { x0: -HALF, x1: -1.2 } : { x0: 1.2, x1: HALF });
  for (const s of [-1, 1]) c.slabs.push({ ...lane(s), z0: c.z - len, z1: c.z, top: t });
  for (const dz of [4.5, 10.5]) c.spikes.push({ ...lane(side), z0: c.z - dz - 0.6, z1: c.z - dz + 0.6, y: t });
  const cx = -side * 2.6;
  for (const dz of [4, 9]) {
    c.crates.push({ x: cx - 0.5, y: t, z: c.z - dz, kind: 'wood' }, { x: cx + 0.5, y: t, z: c.z - dz, kind: 'wood' });
  }
  c.crates.push({ x: cx, y: t, z: c.z - 13, kind: 'banana' });
  for (const dz of [4.5, 10.5]) arc(c, side * 2.6, c.z - dz, 4, 1.5, t);
  for (let i = 0; i < 3; i++) c.bananas.push({ x: cx, y: t + 0.7, z: c.z - 5.5 - i * 1.2 });
  c.z -= len;
  c.sinceCheckpoint += 1;
  slab(c, 6);
}

/** A long stretch with boulders rolling towards the player. */
function boulders(c: Ctx): void {
  const { zFrom, zTo } = slab(c, 28);
  c.gadgets.boulders.push({
    zFrom: zTo + 1.5,
    zTo: zFrom - 3.5,
    y: c.top,
    r: 1.05,
    lanes: [-2.6, 0, 2.6],
    speed: 6 + 0.4 * c.n,
    every: 1.5 - 0.1 * c.n,
    phase: c.rand() * 5,
  });
  for (let i = 0; i < 9; i++) c.bananas.push({ x: [-2.6, 0, 2.6][Math.floor(i / 3) % 3], y: c.top + 0.7, z: zFrom - 5 - i * 2.2 });
  c.sinceCheckpoint += 1;
  slab(c, 6);
}

const FEATURES: Record<Exclude<Feature, 'steps'>, (c: Ctx) => void> = { pit, stones, vine, beam, bounce: cliff, hop, crumble, split, boulders };
/** Features that begin with a jump need room for a run-up. */
const JUMPS: Feature[] = ['pit', 'stones', 'vine', 'hop', 'crumble'];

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

const MIN_CRATES = 4;

/** Every level needs crates for its crate star; a level without them gets some beside the start. */
function fillCrates(c: Ctx): void {
  if (c.crates.length >= MIN_CRATES) return;
  for (const z of [-1, -3]) {
    for (const x of [-2.6, 2.6]) c.crates.push({ x, y: 0, z, kind: x > 0 && z === -3 ? 'banana' : 'wood' });
  }
}

/** Level `n` (0-4) of a world; the last one ends in a boss fight. `day` gives the layouts of the daily challenge. */
export function generateLevel(world: ThemeId, n: number, id: number, day = 0): LevelDef {
  const theme = THEMES[world];
  const seed = (WORLD_SEED[world] * 7919 + n * 104729 + 12345 + day * 31) | 0;
  const rand = mulberry32(seed);
  const c: Ctx = {
    rand,
    n,
    profile: PROFILES[world],
    z: 10,
    top: 0,
    maxTop: 0,
    gadgets: noGadgets(),
    cliffs: [],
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

  const own = { A: c.profile.own[0], B: c.profile.own[1], C: c.profile.own[2] };
  const features = [...ORDERS[n]].map((k): Feature => (k === 'x' ? pick(rand, c.profile.basic) : own[k as 'A' | 'B' | 'C']));
  for (const f of features) {
    run(c, 14 + Math.floor(rand() * 2) * 5, JUMPS.includes(f) ? 6.5 : 3.5);
    if (f === 'steps') steps(c, 3.5);
    else FEATURES[f](c);
  }

  fillAnimals(c, seed);
  fillCrates(c);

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
  const walls: Box[] = [...c.cliffs];
  if (theme.wallHeight > 0) {
    const h = theme.wallHeight + c.maxTop;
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
    wallHeight: theme.wallHeight + (theme.wallHeight > 0 ? c.maxTop : 0),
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
    gadgets: c.gadgets,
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
