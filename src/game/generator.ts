/**
 * Stage generator, shared by scripts/generate-levels.ts (fixed stages) and the
 * daily challenge (one stage per day, built in the browser).
 *
 * Every jump on the main route is checked with a copy of the engine's movement
 * physics (gravity, jump/double-jump/wall-jump speeds, collision rules) before
 * it is accepted, with a take-off margin that depends on difficulty. Keep the
 * constants below in sync with src/game/engine.ts.
 *
 * Determinism: the same spec (seed) always gives the same stage. New features
 * only draw random numbers in tiers that use them, so older tiers keep
 * producing exactly the stages they did before.
 */
import type { ThemeKey } from './themes';

// ---- Engine physics ----
const GRAVITY = 1950;
const MAX_FALL_SPEED = 980;
const MAX_RUN_SPEED = 335;
const MOVE_ACCEL_AIR = 1750;
const JUMP_VELOCITY = -695;
const DOUBLE_JUMP_VELOCITY = -615;
const WALL_SLIDE_SPEED = 150;
const WALL_JUMP_VY = -660;
const WALL_JUMP_VX = 370;
const WALL_JUMP_LOCK = 0.16;
const MIN_WALL_HEIGHT = 60;
const MW = 28;
const MH = 44;
const DT = 1 / 60;

export type Kind = 'earth' | 'wood' | 'stone';
export type Tier = 'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water';
interface Rect { x: number; y: number; w: number; h: number }
interface Plat extends Rect { kind: Kind }

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Simulates a running jump to the right; true if it lands on `target`. */
function jumpLands(
  start: { x: number; feetY: number },
  target: Rect,
  solids: Rect[],
  doubleAt: number | null
): boolean {
  let x = start.x;
  let y = start.feetY - MH;
  let vx = MAX_RUN_SPEED;
  let vy = JUMP_VELOCITY;
  for (let f = 0; f < 240; f++) {
    // Double tap: releasing first cuts the rise (variable jump height), then the second jump
    if (doubleAt !== null && f === doubleAt - 1 && vy < -240) vy *= 0.56;
    if (doubleAt !== null && f === doubleAt) vy = DOUBLE_JUMP_VELOCITY;
    vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * DT);
    x += vx * DT;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s)) {
        if (vx > 0) { x = s.x - MW; vx = 0; }
      }
    }
    const prevBottom = y + MH;
    y += vy * DT;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s)) {
        if (vy >= 0 && prevBottom <= s.y + 18) {
          // Landed on s. Require room to stop: at full speed the monkey must not
          // touch down on the last pixels of the target (it would slide off).
          return s === target && x <= target.x + target.w - MW - 18;
        } else if (vy < 0 && y >= s.y + s.h - 18) {
          y = s.y + s.h; vy = 0;
        }
      }
    }
    if (y > 2000) return false;
    vx = MAX_RUN_SPEED;
  }
  return false;
}

/**
 * Wall climb: jump at the target's wall, slide, wall-jump off it, steer back
 * and finish with the double jump the wall jump gives back.
 */
function wallClimbLands(
  start: { x: number; feetY: number },
  target: Rect,
  solids: Rect[],
  slideFrames: number,
  doubleAfter: number
): boolean {
  let x = start.x;
  let y = start.feetY - MH;
  let vx = MAX_RUN_SPEED;
  let vy = JUMP_VELOCITY;
  let phase: 'jump' | 'slide' | 'kicked' = 'jump';
  let slideCount = 0;
  let sinceKick = 0;
  let lock = 0;
  let doubled = false;
  for (let f = 0; f < 300; f++) {
    if (phase === 'kicked') {
      sinceKick++;
      if (!doubled && sinceKick === doubleAfter) {
        if (vy < -240) vy *= 0.56; // release before the second tap
        vy = DOUBLE_JUMP_VELOCITY;
        doubled = true;
      }
    }
    vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * DT);
    // Steering: hold right, except during the lock after the kick
    if (lock > 0) lock -= DT;
    else vx = Math.min(MAX_RUN_SPEED, vx + MOVE_ACCEL_AIR * DT);
    x += vx * DT;
    let touched = false;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s) && vx > 0) {
        x = s.x - MW;
        vx = 0;
        if (s.h >= MIN_WALL_HEIGHT) touched = true;
      }
    }
    if (touched && vy > WALL_SLIDE_SPEED) vy = WALL_SLIDE_SPEED;
    if (touched && vy > 0 && phase === 'jump') phase = 'slide';
    if (phase === 'slide') {
      if (touched) slideCount++;
      if (slideCount > slideFrames) {
        phase = 'kicked';
        vy = WALL_JUMP_VY;
        vx = -WALL_JUMP_VX;
        lock = WALL_JUMP_LOCK;
        sinceKick = 0;
      }
    }
    const prevBottom = y + MH;
    y += vy * DT;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s)) {
        if (vy >= 0 && prevBottom <= s.y + 18) {
          return s === target && x <= target.x + target.w - MW - 18;
        } else if (vy < 0 && y >= s.y + s.h - 18) {
          y = s.y + s.h; vy = 0;
        }
      }
    }
    if (y > 2000) return false;
  }
  return false;
}

/**
 * Can the player get from `from` (standing near its right edge) onto `target`?
 * Must work both from `margin` px before the edge and from the very edge.
 * Returns the double-jump frame used (-1 = single jump) or null if impossible.
 */
function reachable(from: Rect, target: Rect, solids: Rect[], margin: number, allowDouble: boolean): number | null {
  const early = { x: from.x + from.w - MW * 0.5 - margin, feetY: from.y };
  const late = { x: from.x + from.w - MW * 0.5, feetY: from.y };
  const works = (d: number | null) => jumpLands(early, target, solids, d) && jumpLands(late, target, solids, d);
  if (works(null)) return -1;
  if (!allowDouble) return null;
  for (let d = 4; d < 60; d += 2) {
    if (works(d)) return d;
  }
  return null;
}

/** True if the target can be reached with a wall climb from both take-off spots. */
export function wallClimbable(from: Rect, target: Rect, solids: Rect[], margin: number): boolean {
  const starts = [
    { x: from.x + from.w - MW * 0.5 - margin, feetY: from.y },
    { x: from.x + from.w - MW * 0.5, feetY: from.y },
  ];
  // A single jump must NOT already get there: the point is to use the wall.
  if (reachable(from, target, solids, 0, true) !== null) return false;
  for (const slide of [2, 6, 10]) {
    for (let d = 6; d <= 36; d += 2) {
      if (starts.every((s) => wallClimbLands(s, target, solids, slide, d))) return true;
    }
  }
  return false;
}

// ---- Seeded RNG ----
function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo: number, hi: number) => Math.round(lo + (hi - lo) * next()),
    chance: (p: number) => next() < p,
  };
}

export interface GenSpec {
  id: number;
  seed: number;
  name: string;
  subtitle: string;
  difficulty: string;
  theme: ThemeKey;
  kind: Kind;
  tier: Tier;
  blocks: number;
  boss: { name: string; variant: string; speedScale: number; hp: number };
  /** Denser version of the tier: more hazards and enemies per block (newer stages). */
  busy?: boolean;
}

interface TierParams {
  gap: readonly [number, number];
  up: number;
  down: number;
  w: readonly [number, number];
  margin: number;
  double: boolean;
  crumble: number;
  mover: number;
  beetle: number;
  thorn: number;
  coconut: number;
  toucan: number;
  mushroom: number;
  ledge: number;
  // Newer features: only tiers that set these draw random numbers for them.
  wallStep?: number;
  hedgehog?: number;
  spider?: number;
  bat?: number;
}

const TIER: Record<Tier, TierParams> = {
  easy: { gap: [90, 170], up: 70, down: 90, w: [300, 520], margin: 70, double: false, crumble: 0, mover: 0, beetle: 0.35, thorn: 0.1, coconut: 0.12, toucan: 0, mushroom: 0.35, ledge: 0.3 },
  medium: { gap: [130, 230], up: 105, down: 120, w: [240, 440], margin: 45, double: true, crumble: 0.18, mover: 0.2, beetle: 0.45, thorn: 0.25, coconut: 0.2, toucan: 0.25, mushroom: 0.25, ledge: 0.3 },
  // Hard: narrower blocks, more crumbles and rafts, and hedgehogs and bats on top of the usual hazards
  hard: {
    gap: [185, 305], up: 150, down: 140, w: [190, 340], margin: 18, double: true,
    crumble: 0.36, mover: 0.28, beetle: 0.55, thorn: 0.45, coconut: 0.3, toucan: 0.5, mushroom: 0.15, ledge: 0.25,
    hedgehog: 0.3, bat: 0.3,
  },
  expert: {
    gap: [170, 280], up: 120, down: 200, w: [230, 380], margin: 22, double: true,
    crumble: 0.22, mover: 0.15, beetle: 0.2, thorn: 0.3, coconut: 0.15, toucan: 0.25, mushroom: 0.1, ledge: 0.2,
    wallStep: 0.7, hedgehog: 0.35, spider: 0.4, bat: 0.35,
  },
  // Volcano (5th world): everything at once, wall climbs included
  legend: {
    gap: [180, 290], up: 130, down: 190, w: [210, 360], margin: 18, double: true,
    crumble: 0.3, mover: 0.2, beetle: 0.45, thorn: 0.4, coconut: 0.25, toucan: 0.3, mushroom: 0.1, ledge: 0.2,
    wallStep: 0.55, hedgehog: 0.35, spider: 0.15, bat: 0.45,
  },
  // Climb world (up-and-down stages): enemy mix for the blocks; the layout has its own generator
  climb: {
    gap: [130, 220], up: 100, down: 120, w: [260, 420], margin: 28, double: true,
    crumble: 0.3, mover: 0, beetle: 0.45, thorn: 0.3, coconut: 0.2, toucan: 0.35, mushroom: 0, ledge: 0,
    hedgehog: 0.2, spider: 0.35, bat: 0.25,
  },
  // Dark cave: like Hard, a little gentler since you only see near the monkey and torches
  dark: {
    gap: [160, 260], up: 120, down: 130, w: [240, 400], margin: 26, double: true,
    crumble: 0.25, mover: 0.18, beetle: 0.5, thorn: 0.35, coconut: 0.2, toucan: 0.2, mushroom: 0.15, ledge: 0.2,
    hedgehog: 0.25, spider: 0.35, bat: 0.4,
  },
  // Coral reef: block enemies only; the layout (pools to swim, walls to dive under) has its own generator
  water: {
    gap: [120, 210], up: 40, down: 40, w: [260, 420], margin: 30, double: true,
    crumble: 0, mover: 0, beetle: 0.5, thorn: 0.3, coconut: 0.2, toucan: 0.35, mushroom: 0, ledge: 0,
  },
  // Ice cave (6th world): slippery floors, so wider blocks and slightly shorter gaps
  mythic: {
    gap: [160, 260], up: 120, down: 150, w: [300, 480], margin: 24, double: true,
    crumble: 0.25, mover: 0.18, beetle: 0.5, thorn: 0.4, coconut: 0.35, toucan: 0.35, mushroom: 0.2, ledge: 0.25,
    hedgehog: 0.3, spider: 0.2, bat: 0.3,
  },
};

/**
 * The busy version of a tier (newer stages): more of every hazard, toucans
 * everywhere, crumbles and rafts from Easy on, hedgehogs and bats from Medium on.
 */
function busyParams(tier: Tier): TierParams {
  const t = TIER[tier];
  const more = (v: number, add: number) => Math.min(0.85, v + add);
  return {
    ...t,
    crumble: more(t.crumble, tier === 'easy' ? 0.12 : 0.08),
    mover: more(t.mover, tier === 'easy' ? 0.1 : 0.06),
    beetle: more(t.beetle, 0.15),
    thorn: more(t.thorn, 0.15),
    coconut: more(t.coconut, 0.12),
    toucan: more(t.toucan, 0.2),
    ledge: more(t.ledge, 0.1),
    hedgehog: tier === 'easy' ? t.hedgehog : more(t.hedgehog ?? 0, 0.2),
    bat: tier === 'easy' ? t.bat : more(t.bat ?? 0, 0.2),
  };
}

const Y_MIN = 360;
const Y_MAX = 640;
/** Wall steps may go higher than normal blocks. */
const Y_MIN_WALL = 240;

/** A generated stage: StageDefinition fields, with the theme as a key. */
export type GeneratedStage = ReturnType<typeof generateStage>['stage'];

export function generateStage(spec: GenSpec, worldH: number) {
  const r = rng(spec.seed);
  const t = spec.busy ? busyParams(spec.tier) : TIER[spec.tier];
  const groundH = (y: number) => worldH - y;

  const route: Plat[] = [];
  const platforms: Plat[] = [];
  const crumbles: Rect[] = [];
  const movers: { x: number; y: number; w: number; h: number; dx: number; dy: number; speed: number; phase: number }[] = [];
  const mushrooms: { x: number; y: number; w: number; h: number; power: number }[] = [];
  const thorns: Rect[] = [];
  const beetles: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const toucans: { x: number; y: number; swoopDistance: number; direction: -1; cycleOffset: number }[] = [];
  const coconuts: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const hedgehogs: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const spiders: { x: number; y: number; drop: number; speed: number; phase: number }[] = [];
  const bats: { x: number; y: number }[] = [];
  const bananas: { x: number; y: number; bunch?: boolean }[] = [];
  const wallBlocks = new Set<Plat>();
  /** Expert stages get at least this many wall steps. */
  const MIN_WALL_STEPS = (t.wallStep ?? 0) > 0 ? 2 : 0;
  const log: string[] = [];

  let cur: Plat = { x: 0, y: 600, w: 560, h: groundH(600), kind: spec.kind };
  route.push(cur);
  platforms.push(cur);
  const allSolids = () => [...platforms, ...crumbles, ...movers.map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h }))];

  for (let i = 1; i < spec.blocks; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 60 && !placed; attempt++) {
      // Wall step (newer tiers only): a block too high to jump onto; climb its wall.
      const wallsShort = wallBlocks.size < MIN_WALL_STEPS && i >= 2;
      if ((t.wallStep ?? 0) > 0 && i > 1 && cur.y - 230 >= Y_MIN_WALL && (wallsShort || r.chance(t.wallStep!))) {
        const rise = r.range(230, Math.min(280, cur.y - Y_MIN_WALL));
        const ny = cur.y - rise;
        const w = r.range(t.w[0], t.w[1]);
        const gap = r.range(40, 70);
        const next: Plat = { x: cur.x + cur.w + gap, y: ny, w, h: groundH(ny), kind: spec.kind };
        if (wallClimbable(cur, next, [...allSolids(), next], t.margin)) {
          platforms.push(next);
          route.push(next);
          wallBlocks.add(next);
          bananas.push({ x: next.x - 22, y: Math.round(ny + rise * 0.45) }, { x: next.x - 40, y: ny - 30 });
          log.push(`  ${i}: wall step up ${rise}`);
          cur = next;
          placed = true;
          continue;
        }
      }

      const useCrumble = t.crumble > 0 && i > 2 && r.chance(t.crumble);
      const useMover = !useCrumble && t.mover > 0 && i > 2 && r.chance(t.mover);
      // Still owed a wall step but standing too high for one: head downhill first.
      const needDown = wallBlocks.size < MIN_WALL_STEPS && cur.y - 230 < Y_MIN_WALL;
      const dyUp = needDown ? false : r.chance(0.5);
      const dy = dyUp ? -r.range(20, t.up) : r.range(needDown ? 80 : 10, t.down);
      const ny = Math.max(Y_MIN, Math.min(Y_MAX, cur.y + dy));
      const w = r.range(t.w[0], t.w[1]);
      const curEnd = cur.x + cur.w;

      if (useMover) {
        const mw = 130;
        const my = Math.min(cur.y, ny) + 10;
        const gapTotal = r.range(360, 470);
        const nx = curEnd + gapTotal;
        const next: Plat = { x: nx, y: ny, w, h: groundH(ny), kind: spec.kind };
        const near = { x: curEnd + 60, y: my, w: mw, h: 26 };
        const far = { x: nx - 60 - mw, y: my, w: mw, h: 26 };
        if (far.x <= near.x + 40) continue;
        const okIn = reachable(cur, near, [...allSolids(), near, next], t.margin, t.double);
        const okOut = reachable(far, next, [...allSolids(), far, next], t.margin, t.double);
        if (okIn === null || okOut === null) continue;
        movers.push({ ...near, dx: far.x - near.x, dy: 0, speed: r.range(9, 13) / 10, phase: r.range(0, 30) / 10 });
        platforms.push(next);
        route.push(next);
        bananas.push({ x: Math.round((near.x + far.x) / 2 + mw / 2), y: my - 45 });
        log.push(`  ${i}: raft ${near.x}->${far.x}`);
        cur = next;
        placed = true;
        continue;
      }

      if (useCrumble) {
        const cw = r.range(120, 135);
        const c1y = Math.max(Y_MIN, cur.y - r.range(0, 40));
        const c2y = Math.max(Y_MIN, Math.min(c1y, ny) - r.range(0, 30));
        const c1 = { x: curEnd + r.range(t.gap[0] - 40, t.gap[0] + 30), y: c1y, w: cw, h: 26 };
        const c2 = { x: c1.x + cw + r.range(t.gap[0] - 40, t.gap[0] + 20), y: c2y, w: cw, h: 26 };
        const next: Plat = { x: c2.x + cw + r.range(t.gap[0] - 40, t.gap[0] + 20), y: ny, w, h: groundH(ny), kind: spec.kind };
        const solids = [...allSolids(), c1, c2, next];
        const a = reachable(cur, c1, solids, t.margin, t.double);
        const b = a === null ? null : reachable(c1, c2, solids, Math.min(t.margin, 25), t.double);
        const c = b === null ? null : reachable(c2, next, solids, Math.min(t.margin, 25), t.double);
        if (a === null || b === null || c === null) continue;
        crumbles.push(c1, c2);
        platforms.push(next);
        route.push(next);
        bananas.push({ x: c1.x + cw / 2, y: c1.y - 40 }, { x: c2.x + cw / 2, y: c2.y - 40 });
        log.push(`  ${i}: crumbles at ${c1.x}, ${c2.x}`);
        cur = next;
        placed = true;
        continue;
      }

      const gap = r.range(t.gap[0], t.gap[1]);
      const next: Plat = { x: curEnd + gap, y: ny, w, h: groundH(ny), kind: spec.kind };
      const d = reachable(cur, next, [...allSolids(), next], t.margin, t.double);
      if (d === null) continue;
      platforms.push(next);
      route.push(next);
      bananas.push({ x: Math.round(curEnd + gap / 2), y: Math.min(cur.y, ny) - (d === -1 ? 70 : 110) });
      log.push(`  ${i}: gap ${gap} dy ${ny - cur.y} ${d === -1 ? 'single' : 'double@' + d}`);
      cur = next;
      placed = true;
    }
    if (!placed) throw new Error(`${spec.name}: could not place block ${i}`);
  }

  const cpIdx = [Math.round(route.length / 3), Math.round((route.length * 2) / 3)];
  const safe = new Set<number>([0, ...cpIdx]);
  const checkpoints = cpIdx.map((i) => ({ x: route[i].x + Math.min(110, route[i].w / 2), y: route[i].y }));

  route.forEach((b, i) => {
    const n = b.w >= 360 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      bananas.push({ x: Math.round(b.x + b.w * ((k + 1) / (n + 1))), y: b.y - 45 });
    }
    if (safe.has(i) || b.w < 240) return;
    const mid = b.x + b.w / 2;
    // No ground enemies where the player lands after a wall climb.
    const landing = wallBlocks.has(b);
    // Hedgehog (newer tiers): replaces the regular ground hazard on this block.
    if (landing) {
      // keep the top of the wall clear
    } else if ((t.hedgehog ?? 0) > 0 && b.w >= 280 && r.chance(t.hedgehog!)) {
      hedgehogs.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 60, speed: r.range(70, 110) });
    } else {
      const roll = r.next();
      if (roll < t.beetle) {
        beetles.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 70, speed: r.range(spec.tier === 'easy' ? 60 : 85, spec.tier === 'hard' ? 125 : 100) });
      } else if (roll < t.beetle + t.thorn && b.w >= 300) {
        const tw = r.range(50, 64);
        thorns.push({ x: Math.round(mid - tw / 2), y: b.y - 20, w: tw, h: 20 });
      } else if (roll < t.beetle + t.thorn + t.coconut && b.w >= 320) {
        coconuts.push({ x: Math.round(mid), y: b.y, minX: b.x + 50, maxX: b.x + b.w - 80, speed: r.range(90, spec.tier === 'hard' ? 135 : 110) });
      }
    }
    if (t.toucan && r.chance(t.toucan) && i > 1) {
      toucans.push({ x: Math.round(b.x + b.w - 30), y: b.y - 190, swoopDistance: r.range(340, 420), direction: -1, cycleOffset: r.range(0, 15) / 10 });
    }
    if ((t.spider ?? 0) > 0 && r.chance(t.spider!)) {
      spiders.push({ x: Math.round(b.x + b.w * 0.62), y: b.y - 250, drop: 210, speed: r.range(14, 20) / 10, phase: r.range(0, 60) / 10 });
    }
    if ((t.bat ?? 0) > 0 && !wallBlocks.has(b) && r.chance(t.bat!)) {
      bats.push({ x: Math.round(b.x + b.w * 0.35), y: b.y - 220 });
    }
    if (b.w >= 340 && r.chance(t.ledge)) {
      const lw = 150;
      const ledge: Plat = { x: Math.round(mid - lw / 2), y: b.y - 175, w: lw, h: 26, kind: 'wood' };
      platforms.push(ledge);
      bananas.push({ x: Math.round(mid), y: ledge.y - 40, bunch: true });
      if (r.chance(t.mushroom * 2)) {
        mushrooms.push({ x: Math.round(ledge.x - 70), y: b.y - 22, w: 54, h: 22, power: 900 });
      }
    }
  });

  const last = route[route.length - 1];
  const arenaY = Math.max(380, Math.min(500, last.y - r.range(0, 40)));
  const arena: Plat = { x: last.x + last.w + 160, y: arenaY, w: 900, h: groundH(arenaY), kind: spec.kind };
  const dA = reachable(last, arena, [...allSolids(), arena], t.margin, t.double);
  if (dA === null) {
    arena.x = last.x + last.w + 110;
    arena.y = Math.max(last.y - 60, arena.y);
    arena.h = groundH(arena.y);
    if (reachable(last, arena, [...allSolids(), arena], t.margin, t.double) === null) {
      throw new Error(`${spec.name}: arena unreachable`);
    }
  }
  platforms.push(arena);
  const width = arena.x + arena.w;
  const boss = {
    name: spec.boss.name,
    variant: spec.boss.variant,
    speedScale: spec.boss.speedScale,
    x: arena.x + 470,
    y: arena.y,
    arenaMinX: arena.x + 45,
    arenaMaxX: arena.x + 640,
    triggerX: arena.x - 20,
    hp: spec.boss.hp,
  };
  const goal = { x: arena.x + 790, y: arena.y };
  const powerUps = [{ x: arena.x + 70, y: arena.y - 42, kind: 'shield' as const }];

  const extras: Record<string, unknown> = {};
  if (hedgehogs.length) extras.hedgehogs = hedgehogs;
  if (spiders.length) extras.spiders = spiders;
  if (bats.length) extras.bats = bats;

  return {
    stage: {
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      difficulty: spec.difficulty,
      theme: spec.theme,
      width,
      height: worldH,
      spawn: { x: 110, y: 540 },
      checkpoint: checkpoints[0],
      checkpoints,
      goal,
      platforms,
      movingPlatforms: movers,
      crumblePlatforms: crumbles,
      mushrooms,
      thorns,
      beetles,
      toucans,
      bananas,
      coconuts,
      powerUps,
      ...(extras as {
        hedgehogs?: typeof hedgehogs;
        spiders?: typeof spiders;
        bats?: typeof bats;
      }),
      boss,
    },
    log,
  };
}

/** World height used for a tier. */
export function worldHeightFor(tier: Tier): number {
  if (tier === 'climb') return CLIMB_WORLD_H;
  return tier === 'hard' || tier === 'expert' || tier === 'legend' || tier === 'mythic' ? 900 : 860;
}

// =====================================================================
// Up-and-down stages (Climb world)
// =====================================================================

/** Climb stages are tall: the route climbs to high plateaus and drops into valleys. */
export const CLIMB_WORLD_H = 1800;
const CLIMB_Y_MIN = 420;
const CLIMB_Y_MAX = 1500;

/**
 * Builds a stage out of "rooms" that go up and down instead of only right:
 *  - stairs: a staircase of small floating steps (some crumble) up to a plateau
 *  - drop:   the ground ends in a cliff; walk off and fall to a valley far below
 *  - cave:   a low stretch with a rock ceiling over it (spiders hang from it)
 *  - gap:    an ordinary jump to the next block
 * Every hop on the route is checked with the same jump physics as other stages.
 */
export function generateClimbStage(spec: GenSpec) {
  const worldH = CLIMB_WORLD_H;
  const r = rng(spec.seed);
  const t = TIER[spec.tier];
  const groundH = (y: number) => worldH - y;

  const route: Plat[] = [];
  const platforms: Plat[] = [];
  const crumbles: Rect[] = [];
  const thorns: Rect[] = [];
  const beetles: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const toucans: { x: number; y: number; swoopDistance: number; direction: -1; cycleOffset: number }[] = [];
  const coconuts: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const hedgehogs: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const spiders: { x: number; y: number; drop: number; speed: number; phase: number }[] = [];
  const bats: { x: number; y: number }[] = [];
  const bananas: { x: number; y: number; bunch?: boolean }[] = [];
  const caves = new Set<Plat>();
  const log: string[] = [];
  const allSolids = () => [...platforms, ...crumbles];

  const startY = 1200;
  let cur: Plat = { x: 0, y: startY, w: 520, h: groundH(startY), kind: spec.kind };
  route.push(cur);
  platforms.push(cur);
  let lastType = '';

  for (let i = 1; i < spec.blocks; i++) {
    // Keep the route moving up and down: high up -> prefer a drop, low down -> prefer stairs
    let type: 'stairs' | 'drop' | 'cave' | 'gap';
    if (cur.y > CLIMB_Y_MAX - 250) type = 'stairs';
    else if (cur.y < CLIMB_Y_MIN + 300) type = r.chance(0.7) ? 'drop' : 'gap';
    else {
      const roll = r.next();
      type = roll < 0.4 ? 'stairs' : roll < 0.65 ? 'drop' : roll < 0.85 ? 'cave' : 'gap';
    }
    if (type === lastType && type !== 'stairs') type = 'stairs';
    let placed = false;

    for (let attempt = 0; attempt < 40 && !placed; attempt++) {
      const curEnd = cur.x + cur.w;
      const w = r.range(t.w[0], t.w[1]);

      if (type === 'stairs') {
        // Floating steps rising to the right, each one clear of the one above
        const rise = Math.min(r.range(300, 470), cur.y - CLIMB_Y_MIN);
        if (rise < 200) { type = 'gap'; continue; }
        const n = Math.ceil(rise / 100);
        const stepH = rise / n;
        const steps: Rect[] = [];
        let from: Rect = cur;
        let ok = true;
        const solidsNow = allSolids();
        for (let k = 1; k < n; k++) {
          const sw = r.range(120, 145);
          // A running jump that climbs ~100 px lands about 100-230 px past the take-off edge
          const sx = (k === 1 ? curEnd : from.x + from.w) + r.range(85, 115);
          const step: Rect = { x: Math.round(sx), y: Math.round(cur.y - k * stepH), w: sw, h: 22 };
          if (reachable(from, step, [...solidsNow, ...steps, step], Math.min(t.margin, 22), t.double) === null) { ok = false; break; }
          steps.push(step);
          from = step;
        }
        if (!ok) continue;
        const ny = cur.y - rise;
        const next: Plat = { x: from.x + from.w + r.range(85, 115), y: Math.round(ny), w, h: groundH(Math.round(ny)), kind: spec.kind };
        if (reachable(from, next, [...solidsNow, ...steps, next], Math.min(t.margin, 22), t.double) === null) continue;
        steps.forEach((st, k) => {
          // Every third step (not the first) may crumble under you
          const crumble = k > 0 && k % 3 === 1 && r.chance(t.crumble * 2);
          if (crumble) crumbles.push({ ...st, h: 26 });
          else platforms.push({ ...st, kind: 'wood' });
          bananas.push({ x: Math.round(st.x + st.w / 2), y: st.y - 40 });
        });
        platforms.push(next);
        route.push(next);
        log.push(`  ${i}: stairs up ${Math.round(rise)} in ${n} hops`);
        cur = next;
        placed = true;
      } else if (type === 'drop') {
        // A cliff: the next block starts right at the edge, far below
        const drop = Math.min(r.range(280, 460), CLIMB_Y_MAX - cur.y);
        if (drop < 200) { type = 'stairs'; continue; }
        const ny = cur.y + drop;
        const next: Plat = { x: curEnd, y: Math.round(ny), w: w + 120, h: groundH(Math.round(ny)), kind: spec.kind };
        platforms.push(next);
        route.push(next);
        // A trail of bananas down the drop shows the way
        for (let k = 1; k <= 3; k++) bananas.push({ x: curEnd + 30 + k * 18, y: Math.round(cur.y + (drop * k) / 4) });
        log.push(`  ${i}: drop ${Math.round(drop)}`);
        cur = next;
        placed = true;
      } else {
        // gap or cave: an ordinary jump to the next block
        const dyUp = r.chance(0.5);
        const dy = dyUp ? -r.range(10, t.up) : r.range(10, t.down);
        const ny = Math.max(CLIMB_Y_MIN, Math.min(CLIMB_Y_MAX, cur.y + dy));
        const gap = r.range(t.gap[0], t.gap[1]);
        const next: Plat = { x: curEnd + gap, y: ny, w: type === 'cave' ? Math.max(w, 380) : w, h: groundH(ny), kind: spec.kind };
        const d = reachable(cur, next, [...allSolids(), next], t.margin, t.double);
        if (d === null) continue;
        platforms.push(next);
        route.push(next);
        bananas.push({ x: Math.round(curEnd + gap / 2), y: Math.min(cur.y, ny) - (d === -1 ? 70 : 110) });
        if (type === 'cave') {
          // Rock ceiling over the block (high enough for a full single jump)
          const ceil: Plat = { x: next.x + 60, y: next.y - 300, w: next.w - 120, h: 60, kind: spec.kind };
          platforms.push(ceil);
          caves.add(next);
          spiders.push({ x: Math.round(next.x + next.w / 2), y: ceil.y + ceil.h + 10, drop: 150, speed: r.range(14, 20) / 10, phase: r.range(0, 60) / 10 });
        }
        log.push(`  ${i}: ${type} ${gap} dy ${ny - cur.y}`);
        cur = next;
        placed = true;
      }
    }
    if (!placed) throw new Error(`${spec.name}: could not place room ${i}`);
    lastType = type;
  }

  // Enemies and bananas on the blocks
  const cpIdx = [Math.round(route.length / 3), Math.round((route.length * 2) / 3)];
  const safe = new Set<number>([0, ...cpIdx]);
  const checkpoints = cpIdx.map((i) => ({ x: route[i].x + Math.min(110, route[i].w / 2), y: route[i].y }));
  route.forEach((b, i) => {
    const n = b.w >= 360 ? 3 : 2;
    for (let k = 0; k < n; k++) bananas.push({ x: Math.round(b.x + b.w * ((k + 1) / (n + 1))), y: b.y - 45 });
    if (safe.has(i) || b.w < 240) return;
    const mid = b.x + b.w / 2;
    const roll = r.next();
    if ((t.hedgehog ?? 0) > 0 && b.w >= 300 && r.chance(t.hedgehog!)) {
      hedgehogs.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 60, speed: r.range(70, 100) });
    } else if (roll < t.beetle) {
      beetles.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 70, speed: r.range(70, 100) });
    } else if (roll < t.beetle + t.thorn && b.w >= 300) {
      const tw = r.range(50, 64);
      thorns.push({ x: Math.round(mid - tw / 2), y: b.y - 20, w: tw, h: 20 });
    } else if (roll < t.beetle + t.thorn + t.coconut && b.w >= 320) {
      coconuts.push({ x: Math.round(mid), y: b.y, minX: b.x + 50, maxX: b.x + b.w - 80, speed: r.range(90, 110) });
    }
    if (!caves.has(b) && r.chance(t.toucan) && i > 1) {
      toucans.push({ x: Math.round(b.x + b.w - 30), y: b.y - 190, swoopDistance: r.range(320, 400), direction: -1, cycleOffset: r.range(0, 15) / 10 });
    }
    if (!caves.has(b) && (t.bat ?? 0) > 0 && r.chance(t.bat!)) bats.push({ x: Math.round(b.x + b.w * 0.35), y: b.y - 220 });
  });

  // Boss arena at the end
  const last = route[route.length - 1];
  const arenaY = Math.max(CLIMB_Y_MIN, Math.min(1300, last.y - r.range(0, 40)));
  const arena: Plat = { x: last.x + last.w + 140, y: arenaY, w: 900, h: groundH(arenaY), kind: spec.kind };
  if (reachable(last, arena, [...allSolids(), arena], t.margin, t.double) === null) {
    arena.x = last.x + last.w + 100;
    arena.y = last.y;
    arena.h = groundH(arena.y);
    if (reachable(last, arena, [...allSolids(), arena], t.margin, t.double) === null) throw new Error(`${spec.name}: arena unreachable`);
  }
  platforms.push(arena);
  const boss = {
    name: spec.boss.name,
    variant: spec.boss.variant,
    speedScale: spec.boss.speedScale,
    x: arena.x + 470,
    y: arena.y,
    arenaMinX: arena.x + 45,
    arenaMaxX: arena.x + 640,
    triggerX: arena.x - 20,
    hp: spec.boss.hp,
  };

  return {
    stage: {
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      difficulty: spec.difficulty,
      theme: spec.theme,
      width: arena.x + arena.w,
      height: worldH,
      spawn: { x: 110, y: startY - 60 },
      checkpoint: checkpoints[0],
      checkpoints,
      goal: { x: arena.x + 790, y: arena.y },
      platforms,
      movingPlatforms: [] as { x: number; y: number; w: number; h: number; dx: number; dy: number; speed: number; phase: number }[],
      crumblePlatforms: crumbles,
      mushrooms: [] as { x: number; y: number; w: number; h: number; power: number }[],
      thorns,
      beetles,
      toucans,
      bananas,
      coconuts,
      powerUps: [{ x: arena.x + 70, y: arena.y - 42, kind: 'shield' as const }],
      ...(hedgehogs.length ? { hedgehogs } : {}),
      ...(spiders.length ? { spiders } : {}),
      ...(bats.length ? { bats } : {}),
      boss,
    },
    log,
  };
}

// =====================================================================
// Coral reef stages (Diving world)
// =====================================================================

const WATER_WORLD_H = 900;
/** Water surface: everything below it is water. */
export const WATER_Y = 660;
const SEABED_Y = 860;

/**
 * Blocks just above the water with pools between them:
 *  - hop:  an ordinary jump over a narrow pool (checked with the jump physics)
 *  - swim: a pool too wide to jump; swim across and leap out at the far side
 *  - dive: a wide pool with a rock wall hanging into the water: dive under it
 * Pools have a sandy seabed, fish, jellyfish and bubble vents for air.
 */
export function generateWaterStage(spec: GenSpec) {
  const worldH = WATER_WORLD_H;
  const r = rng(spec.seed);
  const t = TIER[spec.tier];
  const groundH = (y: number) => worldH - y;
  const route: Plat[] = [];
  const platforms: Plat[] = [];
  const thorns: Rect[] = [];
  const beetles: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const toucans: { x: number; y: number; swoopDistance: number; direction: -1; cycleOffset: number }[] = [];
  const coconuts: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const bananas: { x: number; y: number; bunch?: boolean }[] = [];
  const fish: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const jellyfish: { x: number; y: number; amp: number }[] = [];
  const bubbleVents: { x: number; y: number }[] = [];
  const log: string[] = [];

  let cur: Plat = { x: 0, y: 600, w: 520, h: groundH(600), kind: spec.kind };
  route.push(cur);
  platforms.push(cur);
  let lastType = '';
  for (let i = 1; i < spec.blocks; i++) {
    const roll = r.next();
    let type: 'hop' | 'swim' | 'dive' = roll < 0.35 ? 'hop' : roll < 0.7 ? 'swim' : 'dive';
    if (i === 1) type = 'hop';
    if (type === lastType && type !== 'hop') type = 'hop';
    let placed = false;
    for (let attempt = 0; attempt < 40 && !placed; attempt++) {
      const curEnd = cur.x + cur.w;
      const w = r.range(t.w[0], t.w[1]);
      const ny = r.range(580, 625);
      if (type === 'hop') {
        const gap = r.range(t.gap[0], t.gap[1]);
        const next: Plat = { x: curEnd + gap, y: ny, w, h: groundH(ny), kind: spec.kind };
        const d = reachable(cur, next, [...platforms, next], t.margin, t.double);
        if (d === null) continue;
        platforms.push(next);
        route.push(next);
        bananas.push({ x: Math.round(curEnd + gap / 2), y: Math.min(cur.y, ny) - (d === -1 ? 70 : 110) });
        if (gap > 160) fish.push({ x: Math.round(curEnd + gap / 2), y: WATER_Y + 110, minX: curEnd + 20, maxX: curEnd + gap - 50, speed: r.range(50, 80) });
        log.push(`  ${i}: hop ${gap}`);
        cur = next;
      } else {
        const gap = type === 'swim' ? r.range(380, 560) : r.range(440, 600);
        const next: Plat = { x: curEnd + gap, y: ny, w, h: groundH(ny), kind: spec.kind };
        platforms.push(next);
        route.push(next);
        const mid = Math.round(curEnd + gap / 2);
        bubbleVents.push({ x: mid + (type === 'dive' ? 90 : 0), y: SEABED_Y });
        fish.push({ x: mid, y: WATER_Y + r.range(60, 140), minX: curEnd + 30, maxX: curEnd + gap - 60, speed: r.range(60, 95) });
        if (r.chance(0.6)) jellyfish.push({ x: mid - r.range(80, 140), y: WATER_Y + 100, amp: r.range(40, 70) });
        for (let k = 1; k <= 3; k++) {
          // In a dive pool the middle banana sits under the rock wall, not inside it
          const y = type === 'dive' && k === 2 ? WATER_Y + 150 : WATER_Y + 60 + (k % 2) * 50;
          bananas.push({ x: Math.round(curEnd + (gap * k) / 4), y });
        }
        if (type === 'dive') {
          // Rock wall hanging from far above into the water: swim under it
          platforms.push({ x: mid - 25, y: -400, w: 50, h: WATER_Y + 110 + 400, kind: spec.kind });
        }
        log.push(`  ${i}: ${type} ${gap}`);
        cur = next;
      }
      placed = true;
    }
    if (!placed) throw new Error(`${spec.name}: could not place block ${i}`);
    lastType = type;
  }

  const cpIdx = [Math.round(route.length / 3), Math.round((route.length * 2) / 3)];
  const safe = new Set<number>([0, ...cpIdx]);
  const checkpoints = cpIdx.map((i) => ({ x: route[i].x + Math.min(110, route[i].w / 2), y: route[i].y }));
  route.forEach((b, i) => {
    const n = b.w >= 360 ? 3 : 2;
    for (let k = 0; k < n; k++) bananas.push({ x: Math.round(b.x + b.w * ((k + 1) / (n + 1))), y: b.y - 45 });
    if (safe.has(i) || b.w < 240) return;
    const mid = b.x + b.w / 2;
    const roll2 = r.next();
    if (roll2 < t.beetle) beetles.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 70, speed: r.range(70, 100) });
    else if (roll2 < t.beetle + t.thorn && b.w >= 300) {
      const tw = r.range(50, 64);
      thorns.push({ x: Math.round(mid - tw / 2), y: b.y - 20, w: tw, h: 20 });
    } else if (roll2 < t.beetle + t.thorn + t.coconut && b.w >= 320) {
      coconuts.push({ x: Math.round(mid), y: b.y, minX: b.x + 50, maxX: b.x + b.w - 80, speed: r.range(90, 110) });
    }
    if (r.chance(t.toucan) && i > 1) toucans.push({ x: Math.round(b.x + b.w - 30), y: b.y - 190, swoopDistance: r.range(320, 400), direction: -1, cycleOffset: r.range(0, 15) / 10 });
  });

  const last = route[route.length - 1];
  const arena: Plat = { x: last.x + last.w + 140, y: 600, w: 900, h: groundH(600), kind: spec.kind };
  if (reachable(last, arena, [...platforms, arena], t.margin, t.double) === null) {
    arena.x = last.x + last.w + 100;
    arena.y = last.y;
    arena.h = groundH(arena.y);
  }
  platforms.push(arena);
  const width = arena.x + arena.w;
  // Sandy seabed under every pool
  platforms.push({ x: 0, y: SEABED_Y, w: width, h: worldH - SEABED_Y, kind: 'earth' });
  const boss = {
    name: spec.boss.name,
    variant: spec.boss.variant,
    speedScale: spec.boss.speedScale,
    x: arena.x + 470,
    y: arena.y,
    arenaMinX: arena.x + 45,
    arenaMaxX: arena.x + 640,
    triggerX: arena.x - 20,
    hp: spec.boss.hp,
  };
  return {
    stage: {
      id: spec.id,
      name: spec.name,
      subtitle: spec.subtitle,
      difficulty: spec.difficulty,
      theme: spec.theme,
      width,
      height: worldH,
      spawn: { x: 110, y: 540 },
      checkpoint: checkpoints[0],
      checkpoints,
      goal: { x: arena.x + 790, y: arena.y },
      platforms,
      movingPlatforms: [] as { x: number; y: number; w: number; h: number; dx: number; dy: number; speed: number; phase: number }[],
      crumblePlatforms: [] as Rect[],
      mushrooms: [] as { x: number; y: number; w: number; h: number; power: number }[],
      thorns,
      beetles,
      toucans,
      bananas,
      coconuts,
      powerUps: [{ x: arena.x + 70, y: arena.y - 42, kind: 'shield' as const }],
      waterY: WATER_Y,
      fish,
      jellyfish,
      bubbleVents,
      boss,
    },
    log,
  };
}
