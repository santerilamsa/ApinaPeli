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
  doubleAt: number | null,
  launchVy = JUMP_VELOCITY,
  runSpeed = MAX_RUN_SPEED
): boolean {
  let x = start.x;
  let y = start.feetY - MH;
  let vx = runSpeed;
  let vy = launchVy;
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
    vx = runSpeed;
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

/**
 * A careful hop for set pieces (small stones, rafts, lifts): from either
 * take-off spot the player may also ease off the direction key, flying right
 * at a lower steady speed, and pick their own double-jump timing.
 */
function hopReachable(from: Rect, target: Rect, solids: Rect[], margin: number, allowDouble: boolean): boolean {
  const starts = [
    { x: from.x + from.w - MW * 0.5 - margin, feetY: from.y },
    { x: from.x + from.w - MW * 0.5, feetY: from.y },
  ];
  return starts.every((s) => {
    for (const v of [MAX_RUN_SPEED, 260, 190]) {
      if (jumpLands(s, target, solids, null, JUMP_VELOCITY, v)) return true;
      if (allowDouble) for (let d = 4; d < 60; d += 2) if (jumpLands(s, target, solids, d, JUMP_VELOCITY, v)) return true;
    }
    return false;
  });
}

/**
 * Mushroom bounce: does a bounce from anywhere on the mushroom (holding right,
 * double jump allowed if the tier uses it) land on `target`?
 */
function launchable(mush: Rect, power: number, target: Rect, solids: Rect[], allowDouble: boolean): boolean {
  const starts = [
    { x: mush.x - MW / 2, feetY: mush.y },
    { x: mush.x + mush.w - MW / 2, feetY: mush.y },
  ];
  const works = (d: number | null) => starts.every((s) => jumpLands(s, target, solids, d, -power));
  if (works(null)) return true;
  if (!allowDouble) return false;
  for (let d = 10; d < 70; d += 2) if (works(d)) return true;
  return false;
}

// ---- Updrafts and vines (engine.ts: updateUpdrafts, updateVines, updateMonkey) ----
const AIR_FRICTION = 2300 * 0.45;
const LIFT_ACCEL = 3050;
const LIFT_SPEED = 430;
const VINE_GRAVITY = 13.5;
const VINE_DAMPING = 0.65;
const VINE_PUMP = 3.8;
const VINE_MAX_ANGLE = 0.92;
const VINE_GRAB_RADIUS = 28;
const VINE_JUMP_VY = -650;
const VINE_JUMP_KICK = 145;
const VINE_MAX_VX = 390;
const VINE_COOLDOWN = 0.36;

interface Updraft extends Rect { liftSpeed: number }
interface Vine { x: number; y: number; length: number }

/** Everything the engine tracks while the monkey is airborne, swinging or riding the wind. */
interface Sim {
  x: number;
  y: number;
  vx: number;
  vy: number;
  jumps: number;
  /** Index of the vine held, -1 if none. */
  vine: number;
  cooldown: number;
  angles: number[];
  angVels: number[];
  frame: number;
}
interface Controls { dir: -1 | 0 | 1; jump?: boolean }
type Outcome = { kind: 'landed'; on: Rect; x: number } | { kind: 'grabbed'; vine: number } | { kind: 'lost' };

const cloneSim = (s: Sim): Sim => ({ ...s, angles: [...s.angles], angVels: [...s.angVels] });

/**
 * One airborne stretch with the engine's own update order: vines swing (and
 * may be grabbed), the monkey moves, then updrafts lift. Ends on landing, on
 * grabbing a vine (when `stopOnGrab`), on falling below `floorY` (top edge;
 * nothing down there can save it) or after `maxFrames`. Mutates `s`.
 */
function simulate(
  s: Sim,
  solids: Rect[],
  updrafts: Updraft[],
  vines: Vine[],
  control: (s: Sim) => Controls,
  stopOnGrab: boolean,
  floorY: number,
  maxFrames = 420
): Outcome {
  for (let f = 0; f < maxFrames; f++, s.frame++) {
    let grabbed = -1;
    vines.forEach((v, i) => {
      s.angVels[i] += -VINE_GRAVITY * Math.sin(s.angles[i]) * DT;
      s.angVels[i] *= Math.exp(-VINE_DAMPING * DT);
      s.angles[i] += s.angVels[i] * DT;
      if (s.vine >= 0 || s.cooldown > 0) return;
      const cx = s.x + MW / 2;
      const cy = s.y + MH * 0.45;
      for (const t of [0.55, 0.78, 0.96]) {
        const px = v.x + Math.sin(s.angles[i]) * v.length * t;
        const py = v.y + Math.cos(s.angles[i]) * v.length * t;
        if (Math.hypot(cx - px, cy - py) < VINE_GRAB_RADIUS) {
          s.vine = i;
          grabbed = i;
          s.angVels[i] = Math.max(-2.8, Math.min(2.8, s.vx / v.length + s.angVels[i] * 0.4));
          s.vx = 0;
          s.vy = 0;
          break;
        }
      }
    });
    const c = control(s);
    s.cooldown = Math.max(0, s.cooldown - DT);
    if (s.vine >= 0) {
      const i = s.vine;
      const v = vines[i];
      if (c.dir !== 0) s.angVels[i] += c.dir * VINE_PUMP * DT;
      s.angles[i] = Math.max(-VINE_MAX_ANGLE, Math.min(VINE_MAX_ANGLE, s.angles[i]));
      s.x = v.x + Math.sin(s.angles[i]) * v.length - MW / 2;
      s.y = v.y + Math.cos(s.angles[i]) * v.length - MH * 0.45;
      s.vx = s.angVels[i] * v.length;
      s.vy = 0;
      s.jumps = 1;
      if (c.jump) {
        s.vine = -1;
        s.cooldown = VINE_COOLDOWN;
        s.vy = VINE_JUMP_VY;
        s.vx = Math.max(-VINE_MAX_VX, Math.min(VINE_MAX_VX, s.angVels[i] * v.length * 0.95 + c.dir * VINE_JUMP_KICK));
      }
    } else {
      if (c.dir !== 0) {
        s.vx += c.dir * MOVE_ACCEL_AIR * DT;
        if (Math.abs(s.vx) > MAX_RUN_SPEED) s.vx = Math.sign(s.vx) * MAX_RUN_SPEED;
      } else {
        s.vx = Math.abs(s.vx) <= AIR_FRICTION * DT ? 0 : s.vx - Math.sign(s.vx) * AIR_FRICTION * DT;
      }
      if (c.jump && s.jumps > 0) {
        s.vy = DOUBLE_JUMP_VELOCITY;
        s.jumps = 0;
      }
      s.vy = Math.min(MAX_FALL_SPEED, s.vy + GRAVITY * DT);
      s.x += s.vx * DT;
      for (const b of solids) {
        // Feet only just inside the top: a floor, left to the vertical pass
        if (!overlap({ x: s.x, y: s.y, w: MW, h: MH }, b) || s.y + MH - b.y <= 12) continue;
        if (s.vx > 0) { s.x = b.x - MW; s.vx = 0; }
        else if (s.vx < 0) { s.x = b.x + b.w; s.vx = 0; }
      }
      const prevBottom = s.y + MH;
      s.y += s.vy * DT;
      for (const b of solids) {
        if (!overlap({ x: s.x, y: s.y, w: MW, h: MH }, b)) continue;
        if (s.vy >= 0 && prevBottom <= b.y + 18) return { kind: 'landed', on: b, x: s.x };
        if (s.vy < 0 && s.y >= b.y + b.h - 18) { s.y = b.y + b.h; s.vy = 0; }
      }
    }
    if (s.vine < 0) {
      for (const u of updrafts) {
        if (overlap({ x: s.x, y: s.y, w: MW, h: MH }, u)) {
          s.vy = Math.max(-u.liftSpeed, s.vy - LIFT_ACCEL * DT);
          s.jumps = Math.max(s.jumps, 1);
        }
      }
    }
    if (grabbed >= 0 && stopOnGrab) { s.frame++; return { kind: 'grabbed', vine: grabbed }; }
    if (s.y > floorY) return { kind: 'lost' };
  }
  return { kind: 'lost' };
}

const takeoffs = (from: Rect, margin: number) => [
  { x: from.x + from.w - MW * 0.5 - margin, feetY: from.y },
  { x: from.x + from.w - MW * 0.5, feetY: from.y },
];
const jumpOff = (start: { x: number; feetY: number }, vines: Vine[], phase: { a: number; v: number }[] = []): Sim => ({
  x: start.x,
  y: start.feetY - MH,
  vx: MAX_RUN_SPEED,
  vy: JUMP_VELOCITY,
  jumps: 1,
  vine: -1,
  cooldown: 0,
  angles: vines.map((_, i) => phase[i]?.a ?? 0),
  angVels: vines.map((_, i) => phase[i]?.v ?? 0),
  frame: 0,
});
const nearby = (solids: Rect[], x0: number, x1: number) => solids.filter((b) => b.x + b.w > x0 - 80 && b.x < x1 + 80);
const landsOn = (o: Outcome, target: Rect) => o.kind === 'landed' && o.on === target && o.x <= target.x + target.w - MW - 18;

/**
 * Updraft: jump into the column, let go of the direction key to hover up in
 * it, then steer right to the target (double jump allowed if the tier uses
 * it). One way of playing it must work from both take-off spots, with some
 * slack: steering out at either of two neighbouring heights must both work.
 */
export function updraftReachable(from: Rect, target: Rect, solids: Rect[], ud: Updraft, margin: number, allowDouble: boolean): boolean {
  const local = nearby(solids, from.x + from.w, target.x + target.w);
  const center = ud.x + ud.w / 2;
  const doubles: (number | null)[] = [null];
  if (allowDouble) for (let d = 4; d <= 36; d += 4) doubles.push(d);
  for (const off of [-60, -40, -20, 0]) {
    for (const d of doubles) {
      let run = 0;
      for (const resume of [-20, 0, 25, 50, 90]) {
        const works = takeoffs(from, margin).every((start) => {
          let phase: 'run' | 'hover' | 'go' = 'run';
          let since = 0;
          const o = simulate(jumpOff(start, []), local, [ud], [], (s) => {
            if (phase === 'run' && s.x + MW / 2 >= center + off) { phase = 'hover'; since = 0; }
            if (phase === 'hover' && (s.y + MH <= ud.y + resume || since > 180)) { phase = 'go'; since = 0; }
            since++;
            if (phase === 'hover') return { dir: 0 };
            return { dir: 1, jump: phase === 'go' && d !== null && since === d };
          }, false, ud.y + ud.h + 10, 600);
          return landsOn(o, target);
        });
        run = works ? run + 1 : 0;
        if (run >= 2) return true;
      }
    }
  }
  return false;
}

/**
 * Vine chain: jump onto the first vine, swing from vine to vine and let go
 * onto the target. Each let-go must have a timing window of at least four
 * frames, from both take-off spots and with the vines swaying a little
 * (they start the stage with a small swing that dies down).
 */
export function vineChainReachable(from: Rect, vines: Vine[], target: Rect, solids: Rect[], margin: number, allowDouble: boolean): boolean {
  const local = nearby(solids, from.x + from.w, target.x + target.w);
  const doubles: (number | null)[] = [null];
  if (allowDouble) for (let d = 6; d <= 30; d += 4) doubles.push(d);
  const phases = [
    [{ a: 0, v: 0 }, { a: 0, v: 0 }],
    [{ a: 0.06, v: 0 }, { a: -0.06, v: 0 }],
    [{ a: -0.06, v: 0 }, { a: 0.06, v: 0 }],
    [{ a: 0, v: 0.22 }, { a: 0, v: -0.22 }],
    [{ a: 0, v: -0.22 }, { a: 0, v: 0.22 }],
  ];
  const floorY = Math.max(from.y, target.y) + 120;
  const reaches = (o: Outcome, goal: number) => (goal < vines.length ? o.kind === 'grabbed' && o.vine === goal : landsOn(o, target));
  return phases.every((phase) =>
    takeoffs(from, margin).every((start) => {
      // Onto the first vine: a running jump, holding right
      let state: Sim | null = null;
      for (const d of doubles) {
        const s = jumpOff(start, vines, phase);
        if (reaches(simulate(s, local, [], vines, (q) => ({ dir: 1, jump: d !== null && q.vine < 0 && q.frame === d }), true, floorY, 150), 0)) { state = s; break; }
      }
      if (!state) return false;
      for (let goal = 1; goal <= vines.length; goal++) {
        const on = state;
        const tryRelease = (k: number): Sim | null => {
          for (const d of doubles) {
            const s = cloneSim(on);
            const f0 = s.frame;
            const o = simulate(s, local, [], vines, (q) => ({ dir: 1, jump: q.frame - f0 === k || (d !== null && q.frame - f0 === k + d) }), true, floorY, k + 150);
            if (reaches(o, goal)) return s;
          }
          return null;
        };
        let run = 0;
        let pick = -1;
        for (let k = 0; k < 100 && pick < 0; k++) {
          run = tryRelease(k) ? run + 1 : 0;
          if (run >= 4) pick = k - 2;
        }
        if (pick < 0) return false;
        if (goal === vines.length) return true;
        state = tryRelease(pick);
        if (!state) return false;
      }
      return true;
    })
  );
}

/** True if one vine alone already carries the monkey from `from` to the target (then a second one is pointless). */
function oneVineDoes(from: Rect, vine: Vine, target: Rect, solids: Rect[]): boolean {
  const local = nearby(solids, from.x + from.w, target.x + target.w);
  const floorY = Math.max(from.y, target.y) + 120;
  return takeoffs(from, 40).some((start) => {
    const s = jumpOff(start, [vine]);
    if (simulate(s, local, [], [vine], () => ({ dir: 1 }), true, floorY, 150).kind !== 'grabbed') return false;
    for (let k = 0; k < 100; k++) {
      for (const d of [null, 6, 12, 18, 24, 30]) {
        const q = cloneSim(s);
        const f0 = q.frame;
        const o = simulate(q, local, [], [vine], (z) => ({ dir: 1, jump: z.frame - f0 === k || (d !== null && z.frame - f0 === k + d) }), true, floorY, k + 150);
        if (o.kind === 'landed' && o.on === target) return true;
      }
    }
    return false;
  });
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
  /** The stage's main idea; picked from the seed if not given (daily challenge). */
  idea?: StageIdea;
}

/**
 * Each stage leans on one main idea instead of an even mix of everything:
 * its own mechanic shows up more often (and others less), and most of its
 * set pieces are the ones that show that idea off.
 */
export type StageIdea = 'stones' | 'bounce' | 'rafts' | 'crumble' | 'heights' | 'gauntlet' | 'flyers' | 'walls';

/** Hand-made set pieces, each checked with the jump physics before it is used. */
type Piece = 'stones' | 'stairs' | 'valley' | 'crumbleBridge' | 'raftChain' | 'elevator' | 'launch' | 'corridor' | 'updraft' | 'vineChain' | 'tower';

const IDEA_PIECES: Record<StageIdea, Piece[]> = {
  stones: ['stones', 'stones', 'stairs', 'vineChain'],
  bounce: ['launch', 'launch', 'stones', 'updraft'],
  rafts: ['raftChain', 'elevator', 'raftChain'],
  crumble: ['crumbleBridge', 'crumbleBridge', 'stones'],
  heights: ['updraft', 'stairs', 'valley', 'elevator', 'updraft'],
  gauntlet: ['corridor', 'corridor', 'valley'],
  flyers: ['corridor', 'vineChain', 'corridor'],
  walls: ['tower', 'stairs', 'valley', 'updraft'],
};
const ALL_PIECES: Piece[] = ['stones', 'stairs', 'valley', 'crumbleBridge', 'raftChain', 'elevator', 'launch', 'corridor', 'updraft', 'vineChain', 'tower'];

/** Tier parameters tuned towards the stage's idea. */
function withIdea(base: TierParams, idea: StageIdea, tier: Tier): TierParams {
  const t = { ...base };
  const add = (v: number | undefined, d: number) => (v === undefined ? undefined : Math.min(0.85, v + d));
  // The idea's own mechanic stays, the others are toned down
  if (idea !== 'crumble') t.crumble *= 0.5;
  if (idea !== 'rafts') t.mover *= 0.5;
  if (idea !== 'walls' && t.wallStep !== undefined) t.wallStep *= 0.6;
  switch (idea) {
    case 'stones':
      t.w = [Math.max(170, t.w[0] - 60), Math.max(240, t.w[1] - 120)];
      break;
    case 'bounce':
      t.mushroom = Math.min(0.85, t.mushroom + 0.35);
      t.ledge = Math.min(0.85, t.ledge + 0.25);
      break;
    case 'rafts':
      t.mover = Math.max(t.mover, tier === 'easy' ? 0.25 : 0.35);
      break;
    case 'crumble':
      t.crumble = Math.max(t.crumble, tier === 'easy' ? 0.25 : 0.4);
      break;
    case 'heights':
      t.up += 30;
      t.down += 40;
      // Fewer plain wall steps: the tower and updrafts do the climbing here
      if (t.wallStep !== undefined) t.wallStep *= 0.8;
      break;
    case 'gauntlet':
      t.beetle = Math.min(0.85, t.beetle + 0.2);
      t.thorn = Math.min(0.85, t.thorn + 0.15);
      t.coconut = Math.min(0.85, t.coconut + 0.1);
      t.hedgehog = add(t.hedgehog, 0.15);
      t.toucan *= 0.6;
      break;
    case 'flyers':
      t.toucan = Math.min(0.85, t.toucan + 0.3);
      t.bat = add(t.bat, 0.25);
      t.spider = add(t.spider, 0.15);
      t.beetle *= 0.6;
      break;
    case 'walls':
      t.wallStep = add(t.wallStep, 0.2);
      break;
  }
  return t;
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

/** The daily challenge has no idea of its own: pick one the tier can show. */
function ideaFromSeed(seed: number, t: TierParams): StageIdea {
  const ideas: StageIdea[] = ['stones', 'bounce', 'rafts', 'crumble', 'heights', 'gauntlet', 'flyers'];
  if ((t.wallStep ?? 0) > 0) ideas.push('walls');
  return ideas[(seed >>> 0) % ideas.length];
}

/** A generated stage: StageDefinition fields, with the theme as a key. */
export type GeneratedStage = ReturnType<typeof generateStage>['stage'];

export function generateStage(spec: GenSpec, worldH: number) {
  const r = rng(spec.seed);
  const base = spec.busy ? busyParams(spec.tier) : TIER[spec.tier];
  const idea = spec.idea ?? ideaFromSeed(spec.seed, base);
  const t = withIdea(base, idea, spec.tier);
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
  const updrafts: Updraft[] = [];
  const vines: Vine[] = [];
  const wallBlocks = new Set<Plat>();
  /** Expert stages get at least this many wall steps. */
  const MIN_WALL_STEPS = (t.wallStep ?? 0) > 0 ? (idea === 'walls' ? 3 : 2) : 0;
  const log: string[] = [`  idea: ${idea}`];
  /** Gauntlet corridors: long blocks that get a row of enemies instead of the usual roll. */
  const corridors = new Map<Plat, 'ground' | 'air'>();
  /** Blocks that must stay clear (a mushroom launch pad). */
  const bare = new Set<Plat>();

  let cur: Plat = { x: 0, y: 600, w: 560, h: groundH(600), kind: spec.kind };
  route.push(cur);
  platforms.push(cur);
  const allSolids = () => [...platforms, ...crumbles, ...movers.map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h }))];

  // ---- Set pieces ----
  // Each builds its parts off to the right of `cur`, checks every hop and
  // only then commits them. A failed try changes nothing but the RNG.
  const STEP_MARGIN = Math.min(t.margin, 30);
  const Y_HIGH = 270;
  const valleyMax = worldH - 120;
  const block = (x: number, y: number, w: number): Plat => ({ x, y, w, h: groundH(y), kind: spec.kind });
  const ledgeAt = (x: number, y: number, w: number): Plat => ({ x, y, w, h: 26, kind: 'wood' });
  const hop = (from: Rect, to: Rect, solids: Rect[], margin = STEP_MARGIN) => hopReachable(from, to, solids, margin, t.double);
  const chain = (parts: Rect[], solids: Rect[]) => {
    for (let k = 0; k + 1 < parts.length; k++) if (!hop(parts[k], parts[k + 1], solids, k === 0 ? t.margin : STEP_MARGIN)) return false;
    return true;
  };
  const enter = (next: Plat) => {
    platforms.push(next);
    route.push(next);
    cur = next;
  };
  const piecesAllowed = (p: Piece) => {
    if (spec.tier !== 'easy') return true;
    // Easy stages only get rafts and crumbles when that is the stage's idea
    if (p === 'crumbleBridge') return idea === 'crumble';
    if (p === 'raftChain' || p === 'elevator') return idea === 'rafts';
    return true;
  };
  // The tower is two wall steps: only in tiers that climb walls
  const pieceFits = (p: Piece) => (p === 'tower' ? (t.wallStep ?? 0) > 0 : piecesAllowed(p));

  const buildPiece = (piece: Piece): boolean => {
    const curEnd = cur.x + cur.w;
    const w = r.range(t.w[0], t.w[1]);
    switch (piece) {
      case 'stones': {
        // A row of small stones over a long chasm, up and down a little
        const n = r.range(3, 5);
        const stones: Plat[] = [];
        let prev: Rect = cur;
        for (let k = 0; k < n; k++) {
          const sw = spec.tier === 'easy' ? r.range(120, 150) : r.range(90, 130);
          const sy = Math.max(Y_MIN - 40, Math.min(Y_MAX, prev.y + r.range(-50, 50)));
          const s = ledgeAt(prev.x + prev.w + r.range(Math.max(70, t.gap[0] - 30), t.gap[0] + 50), sy, sw);
          s.kind = spec.kind === 'wood' ? 'wood' : 'stone';
          stones.push(s);
          prev = s;
        }
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, prev.y + r.range(-40, 60)));
        const next = block(prev.x + prev.w + r.range(Math.max(70, t.gap[0] - 30), t.gap[0] + 40), ny, w);
        const solids = [...allSolids(), ...stones, next];
        if (!chain([cur, ...stones, next], solids)) return false;
        platforms.push(...stones);
        stones.forEach((s) => bananas.push({ x: Math.round(s.x + s.w / 2), y: s.y - 40 }));
        log.push(`  piece stones x${n}`);
        enter(next);
        return true;
      }
      case 'stairs': {
        // Floating steps up to a high block
        const n = r.range(3, 4);
        const maxRise = spec.tier === 'easy' ? 75 : Math.min(110, t.up);
        const steps: Plat[] = [];
        let prev: Rect = cur;
        for (let k = 0; k < n; k++) {
          const sy = prev.y - r.range(50, maxRise);
          if (sy < Y_HIGH + 40) break;
          const s = ledgeAt(prev.x + prev.w + r.range(60, Math.max(90, t.gap[0])), sy, r.range(110, 150));
          steps.push(s);
          prev = s;
        }
        if (steps.length < 2) return false;
        const ny = Math.max(Y_HIGH, prev.y - r.range(40, maxRise));
        const next = block(prev.x + prev.w + r.range(60, Math.max(90, t.gap[0])), ny, w);
        const solids = [...allSolids(), ...steps, next];
        if (!chain([cur, ...steps, next], solids)) return false;
        platforms.push(...steps);
        steps.forEach((s) => bananas.push({ x: Math.round(s.x + s.w / 2), y: s.y - 40 }));
        log.push(`  piece stairs x${steps.length} up ${cur.y - ny}`);
        enter(next);
        return true;
      }
      case 'valley': {
        // Drop into a low valley and climb out over a step on the far side
        const ly = Math.min(valleyMax, cur.y + r.range(140, 220));
        if (ly - cur.y < 110) return false;
        const low = block(curEnd + r.range(110, 190), ly, r.range(380, 520));
        const step = ledgeAt(low.x + low.w + r.range(60, 100), ly - r.range(70, spec.tier === 'easy' ? 85 : 105), r.range(120, 140));
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, step.y - r.range(50, spec.tier === 'easy' ? 75 : 100)));
        const next = block(step.x + step.w + r.range(60, 100), ny, w);
        const solids = [...allSolids(), low, step, next];
        if (!chain([cur, low, step, next], solids)) return false;
        platforms.push(low, step);
        route.push(low);
        bananas.push(
          { x: Math.round(curEnd + (low.x - curEnd) / 2), y: cur.y - 60 },
          { x: Math.round(low.x + 60), y: Math.round((cur.y + ly) / 2) },
          { x: Math.round(step.x + step.w / 2), y: step.y - 40 }
        );
        log.push(`  piece valley down ${ly - cur.y}`);
        enter(next);
        return true;
      }
      case 'crumbleBridge': {
        // A long bridge of crumbling stones: keep moving
        const n = r.range(4, 5);
        const by = Math.max(Y_MIN, cur.y - r.range(0, 30));
        const parts: Rect[] = [];
        let x = curEnd + r.range(70, 110);
        for (let k = 0; k < n; k++) {
          const cw = r.range(95, 115);
          parts.push({ x, y: by + r.range(-12, 12), w: cw, h: 26 });
          x += cw + r.range(50, 95);
        }
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, by + r.range(-30, 50)));
        const next = block(x + r.range(0, 30), ny, w);
        const solids = [...allSolids(), ...parts, next];
        if (!chain([cur, ...parts, next], solids)) return false;
        crumbles.push(...parts);
        parts.forEach((c) => bananas.push({ x: Math.round(c.x + c.w / 2), y: c.y - 40 }));
        log.push(`  piece crumble bridge x${n}`);
        enter(next);
        return true;
      }
      case 'raftChain': {
        // Raft, a rock to wait on, another raft
        const my = Math.min(Y_MAX, cur.y + r.range(0, 20));
        const near1 = { x: curEnd + 60, y: my, w: 130, h: 26 };
        const far1 = { x: near1.x + r.range(200, 280), y: my, w: 130, h: 26 };
        const rock = ledgeAt(far1.x + far1.w + r.range(80, 120), my - r.range(0, 30), 120);
        rock.kind = 'stone';
        const near2 = { x: rock.x + rock.w + 60, y: rock.y + r.range(-10, 10), w: 130, h: 26 };
        const far2 = { x: near2.x + r.range(200, 280), y: near2.y, w: 130, h: 26 };
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, far2.y + r.range(-40, 30)));
        const next = block(far2.x + far2.w + 60, ny, w);
        const solids = [...allSolids(), near1, rock, next];
        if (!hop(cur, near1, solids, t.margin) || !hop(far1, rock, solids) || !hop(rock, near2, [...solids, near2]) || !hop(far2, next, [...solids, far2])) return false;
        movers.push(
          { ...near1, dx: far1.x - near1.x, dy: 0, speed: r.range(9, 12) / 10, phase: r.range(0, 30) / 10 },
          { ...near2, dx: far2.x - near2.x, dy: 0, speed: r.range(10, 13) / 10, phase: r.range(0, 30) / 10 }
        );
        platforms.push(rock);
        bananas.push(
          { x: Math.round((near1.x + far1.x) / 2 + 65), y: my - 45 },
          { x: Math.round(rock.x + rock.w / 2), y: rock.y - 40 },
          { x: Math.round((near2.x + far2.x) / 2 + 65), y: near2.y - 45 }
        );
        log.push('  piece raft chain');
        enter(next);
        return true;
      }
      case 'elevator': {
        // A lift that rises from below the ledge to a high block
        const lift = { x: curEnd + r.range(70, 110), w: 120, h: 24 };
        const bottomY = Math.min(Y_MAX + 20, cur.y + r.range(0, 30));
        const ny = Math.max(Y_HIGH, cur.y - r.range(190, 260));
        if (cur.y - ny < 150) return false; // already up high: no room for a real lift
        const topY = ny + r.range(-10, 15);
        const next = block(lift.x + lift.w + r.range(60, 100), ny, w);
        const atBottom = { ...lift, y: bottomY };
        const atTop = { ...lift, y: topY };
        if (!hop(cur, atBottom, [...allSolids(), atBottom, next], t.margin) || !hop(atTop, next, [...allSolids(), atTop, next])) return false;
        movers.push({ x: lift.x, y: topY, w: lift.w, h: lift.h, dx: 0, dy: bottomY - topY, speed: r.range(8, 11) / 10, phase: r.range(0, 30) / 10 });
        for (let k = 1; k <= 3; k++) bananas.push({ x: lift.x + 60, y: Math.round(bottomY - 40 - ((bottomY - topY) * k) / 3) });
        log.push(`  piece elevator up ${cur.y - ny}`);
        enter(next);
        return true;
      }
      case 'launch': {
        // A pad with a mushroom that throws you up to a block too high to jump to
        const pad = block(curEnd + r.range(Math.max(90, t.gap[0] - 40), t.gap[0] + 20), Math.max(Y_MIN, Math.min(Y_MAX, cur.y + r.range(-20, 40))), r.range(260, 320));
        const power = r.range(1000, 1080);
        const mush = { x: pad.x + pad.w - 100, y: pad.y - 22, w: 54, h: 22, power };
        const ny = Math.max(Y_HIGH, pad.y - r.range(230, 290));
        const next = block(pad.x + pad.w + r.range(60, 110), ny, w);
        const solids = [...allSolids(), pad, next];
        if (!hop(cur, pad, solids, t.margin)) return false;
        // The mushroom must be the way up: no plain jump gets there
        if (reachable(pad, next, solids, 0, true) !== null) return false;
        if (!launchable(mush, power, next, solids, t.double)) return false;
        platforms.push(pad);
        route.push(pad);
        bare.add(pad);
        mushrooms.push(mush);
        for (let k = 1; k <= 3; k++) bananas.push({ x: Math.round(mush.x + 27 + k * 30), y: Math.round(pad.y - 60 - k * 70) });
        log.push(`  piece launch up ${pad.y - ny}`);
        enter(next);
        return true;
      }
      case 'corridor': {
        // A long block lined with enemies (or flyers overhead)
        const gap = r.range(t.gap[0], Math.round((t.gap[0] + t.gap[1]) / 2));
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, cur.y + r.range(-40, 40)));
        const next = block(curEnd + gap, ny, r.range(760, 940));
        if (!hop(cur, next, [...allSolids(), next], t.margin)) return false;
        corridors.set(next, idea === 'flyers' ? 'air' : 'ground');
        bananas.push({ x: Math.round(curEnd + gap / 2), y: Math.min(cur.y, ny) - 80 });
        log.push(`  piece corridor (${corridors.get(next)})`);
        enter(next);
        return true;
      }
      case 'updraft': {
        // A warm wind column in a gap: hover up in it to a block too high (or
        // too far) to jump to
        const high = cur.y - 200 >= Y_HIGH && r.chance(0.6);
        const udW = r.range(90, 110);
        const gap = high ? r.range(190, 250) : r.range(400, 470);
        const ny = high ? Math.max(Y_HIGH, cur.y - r.range(200, 270)) : Math.max(Y_MIN, Math.min(Y_MAX, cur.y + r.range(-40, 40)));
        const next = block(curEnd + gap, ny, w);
        const udX = Math.round(curEnd + (gap - udW) / 2 + r.range(-15, 15));
        const top = (high ? ny : Math.min(cur.y, ny) - 130) + r.range(-10, 30);
        const bottom = Math.max(cur.y, ny) + 160;
        const ud: Updraft = { x: udX, y: top, w: udW, h: bottom - top, liftSpeed: LIFT_SPEED };
        const solids = [...allSolids(), next];
        // The wind must be the way across: no plain jump gets there
        if (reachable(cur, next, solids, 0, true) !== null) return false;
        if (!updraftReachable(cur, next, solids, ud, t.margin, t.double)) return false;
        updrafts.push(ud);
        for (let k = 1; k <= 3; k++) bananas.push({ x: udX + Math.round(udW / 2), y: Math.round(bottom - 160 - ((bottom - 160 - top) * k) / 3) });
        log.push(`  piece updraft ${high ? 'up ' + (cur.y - ny) : 'across ' + gap}`);
        enter(next);
        return true;
      }
      case 'vineChain': {
        // Two swinging vines over a chasm too wide to jump
        const len1 = r.range(140, 160);
        const len2 = r.range(140, 160);
        const v1: Vine = { x: curEnd + r.range(110, 150), y: cur.y - r.range(230, 270), length: len1 };
        const v2: Vine = { x: v1.x + r.range(285, 330), y: v1.y + r.range(-20, 20), length: len2 };
        const ny = Math.max(Y_MIN, Math.min(Y_MAX, cur.y + r.range(-30, 50)));
        const next = block(v2.x + r.range(295, 340), ny, w);
        const solids = [...allSolids(), next];
        if (reachable(cur, next, solids, 0, true) !== null || oneVineDoes(cur, v1, next, solids)) return false;
        if (!vineChainReachable(cur, [v1, v2], next, solids, t.margin, t.double)) return false;
        vines.push(v1, v2);
        bananas.push(
          { x: v1.x, y: v1.y + len1 + 30 },
          { x: Math.round((v1.x + v2.x) / 2), y: Math.round((v1.y + v2.y) / 2 + 90) },
          { x: v2.x, y: v2.y + len2 + 30 }
        );
        log.push('  piece vine chain');
        enter(next);
        return true;
      }
      case 'tower': {
        // Drop to a low base, then climb two walls in a row
        const baseY = Math.min(valleyMax, Y_MIN_WALL + 470 + r.range(0, 40));
        if (baseY - cur.y < 60) return false;
        const base = block(curEnd + r.range(110, 180), baseY, r.range(300, 380));
        const rise1 = r.range(230, 250);
        const step = block(base.x + base.w + r.range(40, 70), baseY - rise1, r.range(170, 230));
        const rise2 = r.range(230, Math.min(260, step.y - Y_MIN_WALL));
        if (rise2 < 230) return false;
        const next = block(step.x + step.w + r.range(40, 70), step.y - rise2, w);
        const solids = [...allSolids(), base, step, next];
        if (!hop(cur, base, solids, t.margin)) return false;
        if (!wallClimbable(base, step, solids, t.margin) || !wallClimbable(step, next, solids, STEP_MARGIN)) return false;
        platforms.push(base, step);
        route.push(base, step);
        wallBlocks.add(step);
        wallBlocks.add(next);
        bananas.push(
          { x: step.x - 22, y: Math.round(step.y + rise1 * 0.45) },
          { x: next.x - 22, y: Math.round(next.y + rise2 * 0.45) },
          { x: next.x - 40, y: next.y - 30 }
        );
        log.push(`  piece tower up ${baseY - next.y}`);
        enter(next);
        return true;
      }
    }
  };

  const ideaPieces = IDEA_PIECES[idea].filter(pieceFits);
  const anyPieces = ALL_PIECES.filter(pieceFits);
  const minPieces = spec.blocks >= 11 ? 3 : 2;
  let pieceCount = 0;
  let lastPieceAt = -9;

  for (let i = 1; i < spec.blocks; i++) {
    let placed = false;
    // A set piece now and then (never two in a row): mostly the idea's own
    const owed = pieceCount < minPieces && spec.blocks - i <= (minPieces - pieceCount) * 2;
    if (i >= 2 && i - lastPieceAt > 1 && (owed || r.chance(0.34))) {
      for (let k = 0; k < 8 && !placed; k++) {
        // The first set piece shows the idea's own signature piece (if it fits here)
        const signature = pieceCount === 0 && k < 4 && ideaPieces.length > 0;
        const list = signature ? [ideaPieces[0]] : r.chance(0.75) && ideaPieces.length ? ideaPieces : anyPieces;
        if (buildPiece(list[Math.floor(r.next() * list.length)])) placed = true;
      }
      if (placed) {
        pieceCount++;
        lastPieceAt = i;
        continue;
      }
    }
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
    const corridor = corridors.get(b);
    if (corridor) {
      // Clear by the entrance (a checkpoint may stand there), then a row of trouble
      const x0 = b.x + 260;
      const x1 = b.x + b.w - 60;
      const midX = Math.round((x0 + x1) / 2);
      if (corridor === 'ground') {
        const tw = r.range(50, 60);
        thorns.push({ x: midX - Math.round(tw / 2), y: b.y - 20, w: tw, h: 20 });
        const speed = () => r.range(spec.tier === 'easy' ? 60 : 85, spec.tier === 'easy' ? 85 : 115);
        const left = { minX: x0, maxX: Math.round(midX - tw / 2 - 50) };
        const right = { minX: Math.round(midX + tw / 2 + 40), maxX: x1 - 30 };
        const walker = (seg: { minX: number; maxX: number }) => {
          const x = Math.round((seg.minX + seg.maxX) / 2);
          if ((t.hedgehog ?? 0) > 0 && r.chance(0.4)) hedgehogs.push({ x, y: b.y, ...seg, speed: r.range(70, 110) });
          else beetles.push({ x, y: b.y, ...seg, speed: speed() });
        };
        walker(left);
        if (spec.tier !== 'easy' || r.chance(0.5)) walker(right);
      } else {
        toucans.push({ x: Math.round(x0 + 120), y: b.y - 190, swoopDistance: r.range(320, 400), direction: -1, cycleOffset: 0 });
        toucans.push({ x: Math.round(x1), y: b.y - 200, swoopDistance: r.range(340, 420), direction: -1, cycleOffset: r.range(8, 15) / 10 });
        if ((t.bat ?? 0) > 0) bats.push({ x: midX, y: b.y - 220 });
        if ((t.spider ?? 0) > 0) spiders.push({ x: Math.round(x0 + 60), y: b.y - 250, drop: 210, speed: r.range(14, 20) / 10, phase: r.range(0, 60) / 10 });
      }
      bananas.push({ x: midX, y: b.y - 110, bunch: true });
      return;
    }
    if (safe.has(i) || b.w < 240 || bare.has(b)) return;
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
  if (vines.length) extras.vines = vines;
  if (updrafts.length) extras.updrafts = updrafts;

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
        vines?: typeof vines;
        updrafts?: typeof updrafts;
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
