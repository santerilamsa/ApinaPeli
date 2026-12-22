/**
 * The animals of the 3D worlds: who lives where and how each one moves. The same animals
 * and habits as in the 2D game. No three.js here, so it can be tested.
 *
 * An animal belongs to a spot in the level (CrabDef). Generated levels keep 5 units between
 * hazards and 4 free at the start of a run, so nothing may stray more than REACH from its spot.
 */
import type { CrabDef } from './level';
import type { ThemeId } from './themes3d';

export type AnimalKind =
  | 'beetle' | 'scarab' | 'salamander' | 'snail' | 'crab' | 'hedgehog' | 'penguin'
  | 'frog' | 'goat' | 'toucan' | 'dragonfly' | 'bat' | 'spider' | 'jellyfish';

type Habit = 'walk' | 'hop' | 'charge' | 'swoop' | 'drop' | 'float';

export interface AnimalSpec {
  habit: Habit;
  /** Times the walking speed of the spot. */
  pace: number;
  radius: number;
  height: number;
  /** Spiky on top: landing on it hurts, only the spin works. */
  spiky?: boolean;
  /** Colour of the burst when it is beaten. */
  color: number;
}

export const ANIMALS: Record<AnimalKind, AnimalSpec> = {
  beetle: { habit: 'walk', pace: 1, radius: 0.55, height: 0.65, color: 0x3a8a3a },
  scarab: { habit: 'walk', pace: 1.1, radius: 0.55, height: 0.65, color: 0x2a6fd8 },
  salamander: { habit: 'walk', pace: 1.2, radius: 0.6, height: 0.5, color: 0xff6a1a },
  snail: { habit: 'walk', pace: 0.55, radius: 0.55, height: 0.9, color: 0xf2a0c0 },
  crab: { habit: 'walk', pace: 1, radius: 0.65, height: 0.7, color: 0xff8a3d },
  hedgehog: { habit: 'walk', pace: 0.8, radius: 0.55, height: 0.75, spiky: true, color: 0x7a5a3a },
  penguin: { habit: 'walk', pace: 1.5, radius: 0.55, height: 0.6, color: 0x2a3a55 },
  frog: { habit: 'hop', pace: 1, radius: 0.5, height: 0.6, color: 0x6ac04a },
  goat: { habit: 'charge', pace: 0.8, radius: 0.65, height: 1.05, color: 0xd8d0c0 },
  toucan: { habit: 'swoop', pace: 1, radius: 0.5, height: 0.6, color: 0xffa020 },
  dragonfly: { habit: 'swoop', pace: 1.2, radius: 0.45, height: 0.45, color: 0x3ad0c0 },
  bat: { habit: 'swoop', pace: 1.1, radius: 0.5, height: 0.55, color: 0x6a4a9a },
  spider: { habit: 'drop', pace: 1, radius: 0.5, height: 0.6, color: 0x4a3a5a },
  jellyfish: { habit: 'float', pace: 1, radius: 0.55, height: 0.8, color: 0xff9ad0 },
};

/** The ground walker and the second animal of each world. */
export const WORLD_ANIMALS: Record<ThemeId, [AnimalKind, AnimalKind]> = {
  jungle: ['beetle', 'toucan'],
  swamp: ['frog', 'dragonfly'],
  mountain: ['goat', 'hedgehog'],
  temple: ['scarab', 'spider'],
  volcano: ['salamander', 'bat'],
  ice: ['penguin', 'bat'],
  garden: ['snail', 'hedgehog'],
  dark: ['bat', 'spider'],
  reef: ['crab', 'jellyfish'],
};

/** Every level starts with the walker, then the two mix: walker, second, walker, walker, second... */
export function animalFor(world: ThemeId, index: number): AnimalKind {
  const [walker, second] = WORLD_ANIMALS[world];
  return index % 3 === 1 ? second : walker;
}

export const REACH = 3.4;
const LANE = 3.4;
const FLY_HEIGHT = 2.3;
const SPIDER_TOP = 3.8;

export interface Animal {
  kind: AnimalKind;
  spec: AnimalSpec;
  def: CrabDef;
  x: number;
  /** Height of its feet. */
  y: number;
  z: number;
  /** Heading, in the same sense as the monkey: 0 looks along -z. */
  facing: number;
  mode: 'move' | 'windup' | 'strike' | 'rest' | 'return';
  timer: number;
  /** Where a strike started and where it goes. */
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
}

export function newAnimal(kind: AnimalKind, def: CrabDef): Animal {
  const at = { x: def.x, y: def.y, z: def.z };
  const a: Animal = { kind, spec: ANIMALS[kind], def, ...at, facing: Math.PI, mode: 'move', timer: 1, from: { ...at }, to: { ...at } };
  patrol(a, 0);
  return a;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** The everyday movement, a pure function of time. */
function patrol(a: Animal, clock: number): void {
  const d = a.def;
  const w = d.speed * a.spec.pace;
  const p = clock * w + d.phase;
  const sideways = Math.cos(p) >= 0 ? -Math.PI / 2 : Math.PI / 2;
  a.z = d.z;
  switch (a.spec.habit) {
    case 'walk':
    case 'charge':
      a.x = d.x + Math.sin(p) * d.range;
      a.y = d.y;
      a.facing = a.kind === 'crab' ? Math.PI : sideways;
      break;
    case 'hop': {
      // Four hops across and four back; sits for the first part of every hop
      const HOPS = 4;
      const h = (((clock * w * 0.55 + d.phase) % (HOPS * 2)) + HOPS * 2) % (HOPS * 2);
      const n = Math.floor(h);
      const air = clamp((h - n - 0.45) / 0.55, 0, 1);
      const s = n + air;
      const across = s <= HOPS ? s / HOPS : 2 - s / HOPS;
      a.x = d.x - d.range + across * 2 * d.range;
      a.y = d.y + 4 * air * (1 - air) * 1.15;
      a.facing = n < HOPS ? -Math.PI / 2 : Math.PI / 2;
      break;
    }
    case 'swoop':
      a.x = d.x + Math.sin(p * 0.6) * d.range * 0.8;
      a.y = d.y + FLY_HEIGHT + Math.sin(clock * 3 + d.phase) * 0.15;
      a.facing = Math.PI;
      break;
    case 'drop': {
      const t = 0.5 - 0.5 * Math.cos(clock * d.speed * 0.8 + d.phase);
      a.x = d.x + Math.sin(d.phase * 5) * 1.8;
      a.y = d.y + 0.25 + (SPIDER_TOP - 0.25) * (1 - Math.min(1, t * 1.15));
      a.facing = Math.PI;
      break;
    }
    case 'float':
      a.x = d.x + Math.sin(p * 0.5) * d.range;
      a.y = d.y + 1.15 + Math.sin(clock * 1.4 + d.phase) * 0.95;
      a.facing = Math.PI;
      break;
  }
}

/** Moves the animal. Goats and flyers notice the monkey, warn for a moment and then strike. */
export function stepAnimal(a: Animal, clock: number, dt: number, player: { x: number; y: number; z: number } | null): void {
  const habit = a.spec.habit;
  if (habit !== 'charge' && habit !== 'swoop') {
    patrol(a, clock);
    return;
  }
  a.timer -= dt;
  const flying = habit === 'swoop';
  switch (a.mode) {
    case 'move': {
      patrol(a, clock);
      if (!player || a.timer > 0) return;
      const ahead = player.z - a.z;
      const near = ahead > 1 && ahead < 7.5 && Math.abs(player.y - a.def.y) < 2.5;
      if (near) {
        a.mode = 'windup';
        a.timer = 0.55;
        a.from = { x: a.x, y: a.y, z: a.z };
      }
      return;
    }
    case 'windup': {
      // Shakes in place and turns to the monkey
      a.x = a.from.x + Math.sin(clock * 45) * 0.05;
      if (player) a.facing = Math.atan2(-(player.x - a.x), -(player.z - a.z));
      if (a.timer <= 0) {
        const tx = player ? clamp(player.x, a.def.x - LANE, a.def.x + LANE) : a.x;
        const tz = player ? clamp(player.z, a.def.z - REACH, a.def.z + REACH) : a.z;
        a.to = { x: tx, y: a.def.y + (flying ? 0.35 : 0), z: tz };
        a.mode = 'strike';
        a.timer = flying ? 0.75 : 0.5;
      }
      return;
    }
    case 'strike': {
      const total = flying ? 0.75 : 0.5;
      const k = clamp(1 - a.timer / total, 0, 1);
      a.x = a.from.x + (a.to.x - a.from.x) * k;
      a.z = a.from.z + (a.to.z - a.from.z) * k;
      a.y = a.from.y + (a.to.y - a.from.y) * Math.sin((k * Math.PI) / 2);
      if (k >= 1) {
        a.mode = 'rest';
        a.timer = flying ? 0.25 : 0.9;
      }
      return;
    }
    case 'rest':
      if (a.timer <= 0) {
        a.mode = 'return';
        a.timer = 1.1;
        a.from = { x: a.x, y: a.y, z: a.z };
      }
      return;
    case 'return': {
      // Back to wherever the patrol is by then, so there is no jump at the end
      const k = clamp(1 - a.timer / 1.1, 0, 1);
      patrol(a, clock);
      const e = k * k * (3 - 2 * k);
      a.x = a.from.x + (a.x - a.from.x) * e;
      a.y = a.from.y + (a.y - a.from.y) * e;
      a.z = a.from.z + (a.z - a.from.z) * e;
      if (k >= 1) {
        a.mode = 'move';
        a.timer = 1.2;
      }
      return;
    }
  }
}

export type Contact = 'none' | 'stomp' | 'spin' | 'hurt';

/** What happens when the monkey (feet at y, falling speed vy) is this close to the animal. */
export function contact(a: Animal, p: { x: number; y: number; z: number; vy: number }, spinning: boolean, radius = 0.4, height = 1.3): Contact {
  if (Math.hypot(p.x - a.x, p.z - a.z) > radius + a.spec.radius) return 'none';
  if (p.y > a.y + a.spec.height || p.y + height < a.y) return 'none';
  if (spinning) return 'spin';
  if (!a.spec.spiky && p.vy < -1 && p.y > a.y + a.spec.height * 0.4) return 'stomp';
  return 'hurt';
}
