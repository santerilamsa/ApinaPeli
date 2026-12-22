/**
 * Boss fight logic for the 3D game: a small state machine that picks attacks from
 * a pattern, telegraphs them, and reports what it spawns (thrown fruit, shockwaves,
 * falling rocks). No three.js here, so it can be tested. The engine moves the
 * projectiles and checks hits.
 *
 * The boss is beaten by stomping on its head; after each stomp it is safe for a
 * moment (the guard) and flinches. The player is hurt by touching its body, its
 * shots, its shockwaves and the rocks.
 */

import type { ThemeId } from './themes3d';

export type BossSpecies = 'gorilla' | 'croc' | 'eagle' | 'golem' | 'serpent' | 'mammoth' | 'bee' | 'bigbat' | 'octopus';
export type BossStyle = 'thrower' | 'brawler' | 'storm';
export type BossAttack = 'throw' | 'leap' | 'charge' | 'rain';

export interface BossSpec {
  species: BossSpecies;
  style: BossStyle;
  hp: number;
  /** Body radius on the ground and height, for hits and stomps. */
  radius: number;
  height: number;
  /** Floats above the ground when drawn (flyers). */
  hover: number;
}

export const BOSS_SPECS: Record<BossSpecies, BossSpec> = {
  gorilla: { species: 'gorilla', style: 'thrower', hp: 3, radius: 1.1, height: 2.1, hover: 0 },
  croc: { species: 'croc', style: 'brawler', hp: 4, radius: 1.6, height: 1.1, hover: 0 },
  eagle: { species: 'eagle', style: 'storm', hp: 4, radius: 1.2, height: 1.5, hover: 0.5 },
  golem: { species: 'golem', style: 'brawler', hp: 5, radius: 1.3, height: 2.8, hover: 0 },
  serpent: { species: 'serpent', style: 'storm', hp: 5, radius: 1.5, height: 1.3, hover: 0 },
  mammoth: { species: 'mammoth', style: 'brawler', hp: 6, radius: 1.9, height: 2.7, hover: 0 },
  bee: { species: 'bee', style: 'thrower', hp: 4, radius: 1.1, height: 1.3, hover: 0.6 },
  bigbat: { species: 'bigbat', style: 'storm', hp: 5, radius: 1.3, height: 1.5, hover: 0.5 },
  octopus: { species: 'octopus', style: 'storm', hp: 6, radius: 1.6, height: 2.3, hover: 0 },
};

export const BOSS_OF_WORLD: Record<ThemeId, BossSpecies> = {
  jungle: 'gorilla',
  swamp: 'croc',
  mountain: 'eagle',
  temple: 'golem',
  volcano: 'serpent',
  ice: 'mammoth',
  garden: 'bee',
  dark: 'bigbat',
  reef: 'octopus',
};

export const BOSS_NAMES: Record<BossSpecies, { fi: string; en: string }> = {
  gorilla: { fi: 'Gorilla', en: 'Gorilla' },
  croc: { fi: 'Krokotiili', en: 'Crocodile' },
  eagle: { fi: 'Kotka', en: 'Eagle' },
  golem: { fi: 'Kivigolem', en: 'Stone golem' },
  serpent: { fi: 'Tulikäärme', en: 'Fire serpent' },
  mammoth: { fi: 'Mammutti', en: 'Mammoth' },
  bee: { fi: 'Mehiläiskuningatar', en: 'Queen bee' },
  bigbat: { fi: 'Jättilepakko', en: 'Giant bat' },
  octopus: { fi: 'Mustekala', en: 'Octopus' },
};

export const BOSS_PATTERNS: Record<BossStyle, { normal: BossAttack[]; phase2?: BossAttack[] }> = {
  thrower: { normal: ['throw', 'leap', 'throw', 'throw'] },
  brawler: { normal: ['charge', 'leap', 'throw', 'leap', 'charge'] },
  storm: {
    normal: ['leap', 'charge', 'throw', 'leap'],
    phase2: ['rain', 'leap', 'charge', 'rain', 'throw'],
  },
};

export type BossPhase = 'idle' | 'windup' | 'attack' | 'recover' | 'hurt' | 'dead';

export interface BossState {
  spec: BossSpec;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  attack: BossAttack | null;
  patternIdx: number;
  timer: number;
  /** After a stomp the boss cannot be hit for a moment. */
  guard: number;
  /** Direction of a charge, fixed at the end of the wind-up. */
  dirX: number;
  dirZ: number;
  /** Seconds the fight has lasted (for animation). */
  clock: number;
}

export interface Projectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

export interface Shockwave {
  x: number;
  z: number;
  speed: number;
  maxRadius: number;
}

export interface RockDrop {
  x: number;
  z: number;
  /** Seconds until it starts to fall. */
  delay: number;
}

export interface BossEvents {
  projectiles: Projectile[];
  shockwaves: Shockwave[];
  rocks: RockDrop[];
  /** Sound / effect cues: 'roar' on wind-up, 'slam' on a landing, 'throw'. */
  cues: ('roar' | 'slam' | 'throw')[];
}

export interface Arena {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export const BOSS_GUARD = 1.3;
export const BOSS_HURT_TIME = 0.6;
const GRAVITY = -30;

export function newBoss(spec: BossSpec, x: number, z: number): BossState {
  return {
    spec,
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    hp: spec.hp,
    maxHp: spec.hp,
    phase: 'idle',
    attack: null,
    patternIdx: 0,
    timer: 1.6, // a short breather before the first attack
    guard: 0,
    dirX: 0,
    dirZ: 1,
    clock: 0,
  };
}

/** Fights speed up as the boss gets hurt (like the 2D game). */
function tempo(b: BossState): number {
  return 1 + 0.12 * (b.maxHp - b.hp);
}

function pickAttack(b: BossState): BossAttack {
  const pat = BOSS_PATTERNS[b.spec.style];
  const list = b.hp * 2 <= b.maxHp && pat.phase2 ? pat.phase2 : pat.normal;
  const a = list[b.patternIdx % list.length];
  b.patternIdx += 1;
  return a;
}

const empty = (): BossEvents => ({ projectiles: [], shockwaves: [], rocks: [], cues: [] });

export function stepBoss(b: BossState, target: { x: number; z: number }, dt: number, arena: Arena, rand: () => number): BossEvents {
  const ev = empty();
  b.clock += dt;
  b.guard = Math.max(0, b.guard - dt);
  if (b.phase === 'dead') return ev;

  const k = tempo(b);
  b.timer -= dt;

  switch (b.phase) {
    case 'idle':
      b.vx = b.vz = 0;
      if (b.timer <= 0) {
        b.attack = pickAttack(b);
        b.phase = 'windup';
        b.timer = (b.attack === 'rain' ? 1.0 : 0.8) / k;
        ev.cues.push('roar');
      }
      break;

    case 'windup':
      // Face the player while winding up; the charge direction is locked at the end
      if (b.timer <= 0) {
        const dx = target.x - b.x;
        const dz = target.z - b.z;
        const len = Math.hypot(dx, dz) || 1;
        b.dirX = dx / len;
        b.dirZ = dz / len;
        startAttack(b, target, ev, arena, rand, k);
      }
      break;

    case 'attack':
      runAttack(b, target, dt, ev, arena);
      break;

    case 'recover':
      b.vx = b.vz = 0;
      if (b.timer <= 0) {
        b.phase = 'idle';
        b.attack = null;
        b.timer = 0.9 / k;
      }
      break;

    case 'hurt':
      b.vx = b.vz = 0;
      if (b.timer <= 0) {
        b.phase = 'idle';
        b.attack = null;
        b.timer = 0.8 / k;
      }
      break;
  }

  // Ballistic motion (the leap) and keeping inside the arena
  b.x += b.vx * dt;
  b.z += b.vz * dt;
  if (b.y > 0 || b.vy > 0) {
    b.vy += GRAVITY * dt;
    b.y += b.vy * dt;
    if (b.y <= 0) {
      b.y = 0;
      b.vy = 0;
      if (b.phase === 'attack' && b.attack === 'leap') {
        b.vx = b.vz = 0;
        ev.shockwaves.push({ x: b.x, z: b.z, speed: 9 * Math.min(1.5, k), maxRadius: 13 });
        ev.cues.push('slam');
        b.phase = 'recover';
        b.timer = 0.9 / k;
      }
    }
  }
  const r = b.spec.radius;
  b.x = Math.max(arena.x0 + r, Math.min(arena.x1 - r, b.x));
  b.z = Math.max(arena.z0 + r, Math.min(arena.z1 - r, b.z));
  return ev;
}

function startAttack(b: BossState, target: { x: number; z: number }, ev: BossEvents, arena: Arena, rand: () => number, k: number): void {
  b.phase = 'attack';
  switch (b.attack) {
    case 'throw': {
      const fan = b.hp * 2 <= b.maxHp ? [-0.35, 0, 0.35] : [0];
      for (const a of fan) {
        const c = Math.cos(a);
        const s = Math.sin(a);
        const speed = 9 * Math.min(1.4, k);
        ev.projectiles.push({
          x: b.x,
          y: 0.9 + b.spec.hover,
          z: b.z,
          vx: (b.dirX * c - b.dirZ * s) * speed,
          vz: (b.dirX * s + b.dirZ * c) * speed,
        });
      }
      ev.cues.push('throw');
      b.phase = 'recover';
      b.timer = 0.7 / k;
      break;
    }
    case 'leap': {
      // Hop to where the player stands; landing makes a shockwave
      const flight = 0.85 / Math.sqrt(k);
      b.vy = (-GRAVITY * flight) / 2;
      b.y = 0.001;
      const tx = Math.max(arena.x0 + 2, Math.min(arena.x1 - 2, target.x));
      const tz = Math.max(arena.z0 + 2, Math.min(arena.z1 - 2, target.z));
      b.vx = (tx - b.x) / flight;
      b.vz = (tz - b.z) / flight;
      break;
    }
    case 'charge':
      b.timer = 1.3;
      b.vx = b.dirX * 12 * Math.min(1.4, k);
      b.vz = b.dirZ * 12 * Math.min(1.4, k);
      break;
    case 'rain': {
      const n = 5;
      for (let i = 0; i < n; i++) {
        ev.rocks.push({
          x: target.x + (rand() - 0.5) * 8,
          z: target.z + (rand() - 0.5) * 6,
          delay: i * 0.35,
        });
      }
      b.phase = 'recover';
      b.timer = 1.8 / k;
      break;
    }
    default:
      b.phase = 'recover';
      b.timer = 0.5;
  }
}

function runAttack(b: BossState, _target: { x: number; z: number }, _dt: number, ev: BossEvents, arena: Arena): void {
  if (b.attack === 'charge') {
    const r = b.spec.radius;
    const atWall = b.x <= arena.x0 + r + 0.01 || b.x >= arena.x1 - r - 0.01 || b.z <= arena.z0 + r + 0.01 || b.z >= arena.z1 - r - 0.01;
    if (b.timer <= 0 || atWall) {
      if (atWall) ev.cues.push('slam');
      b.vx = b.vz = 0;
      b.phase = 'recover';
      b.timer = 1.4; // stunned: a good moment for a spin or a stomp
    }
  }
}

/** True if a player at (x, y, z) touching the boss is on its head (a stomp) rather than its side. */
export function isStomp(b: BossState, py: number, pvy: number): boolean {
  return pvy < 0 && py > b.y + b.spec.hover + b.spec.height * 0.55;
}

/** Whether the body is dangerous right now (not while flinching or dead). */
export function bodyHurts(b: BossState): boolean {
  return b.phase !== 'dead' && b.phase !== 'hurt';
}

/** Does the player at (px, py, pz) with radius pr overlap the boss body? */
export function touchesBoss(b: BossState, px: number, py: number, pz: number, pr = 0.4): boolean {
  if (b.phase === 'dead') return false;
  const bottom = b.y + b.spec.hover;
  return Math.hypot(px - b.x, pz - b.z) < b.spec.radius + pr && py < bottom + b.spec.height && py + 1.3 > bottom;
}

/** A stomp (or a spin while stunned) lands. Returns true if it counted. */
export function hitBoss(b: BossState): boolean {
  if (b.phase === 'dead' || b.guard > 0) return false;
  b.hp -= 1;
  b.guard = BOSS_GUARD;
  b.vx = b.vz = 0;
  b.vy = 0;
  b.y = 0;
  if (b.hp <= 0) {
    b.hp = 0;
    b.phase = 'dead';
    b.attack = null;
    b.timer = 0;
  } else {
    b.phase = 'hurt';
    b.attack = null;
    b.timer = BOSS_HURT_TIME;
  }
  return true;
}

/** Spin attack: only works while the boss is stunned after a charge or a landing. */
export function canSpinHit(b: BossState): boolean {
  return b.phase === 'recover' && (b.attack === 'charge' || b.attack === 'leap');
}
