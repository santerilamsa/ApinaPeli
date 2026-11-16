/**
 * Generates the extra stages for Apinarata into src/game/levelsExtra.ts.
 *
 * Every jump on the main route is checked with a copy of the engine's movement
 * physics (gravity, jump/double-jump speeds, collision rules) before it is
 * accepted, with a take-off margin that depends on difficulty.
 *
 * Run from the repo root: npx tsx scripts/generate-levels.ts
 * Then check the result in the game: every stage should be clearable.
 * To add a stage, add a SPECS entry (new id, seed, tier) and list its index in
 * CATEGORIES in src/game/levels.ts.
 */
import { writeFileSync } from 'node:fs';

// ---- Engine physics (keep in sync with src/game/engine.ts) ----
const GRAVITY = 1950;
const MAX_FALL_SPEED = 980;
const MAX_RUN_SPEED = 335;
const JUMP_VELOCITY = -695;
const DOUBLE_JUMP_VELOCITY = -615;
const MW = 28;
const MH = 44;
const DT = 1 / 60;

type Kind = 'earth' | 'wood' | 'stone';
interface Rect { x: number; y: number; w: number; h: number }
interface Plat extends Rect { kind: Kind }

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
    // X move + side collisions
    x += vx * DT;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s)) {
        if (vx > 0) { x = s.x - MW; vx = 0; }
      }
    }
    // Y move + top/bottom collisions
    const prevBottom = y + MH;
    y += vy * DT;
    for (const s of solids) {
      if (overlap({ x, y, w: MW, h: MH }, s)) {
        if (vy >= 0 && prevBottom <= s.y + 18) {
          // Landed on s. Require room to stop: at full speed the monkey must not
          // touch down on the last pixels of the target (it would slide off).
          return s === target && x <= target.x + target.w - MW - 18;
        } else if (vy < 0 && y >= s.y + s.h - 18) {
          y = s.y + s.h; vy = 0; // head bump
        }
      }
    }
    if (y > 2000) return false;
    // Keep steering right in the air (engine keeps air control).
    vx = MAX_RUN_SPEED;
  }
  return false;
}

function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Can the player get from `from` (standing near its right edge) onto `target`?
 * `margin`: how many px before the very edge the player may take off and still make it.
 * Returns the double-jump frame used (-1 = single jump) or null if impossible.
 */
function reachable(from: Rect, target: Rect, solids: Rect[], margin: number, allowDouble: boolean): number | null {
  // Must work both from `margin` px before the edge and from the very edge
  // (the latest take-off, which lands furthest).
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
    pick: <T,>(arr: T[]) => arr[Math.floor(next() * arr.length)],
  };
}

// ---- Stage specs ----
interface Spec {
  id: number;
  seed: number;
  name: string;
  subtitle: string;
  difficulty: string;
  theme: string;
  kind: Kind;
  tier: 'easy' | 'medium' | 'hard';
  blocks: number;
  boss: { name: string; variant: string; speedScale: number; hp: number };
}

const SPECS: Spec[] = [
  { id: 8, seed: 8101, name: 'Banana Grove', subtitle: 'Hop between sunny groves and outrun the Grove Guardian', difficulty: 'Easy', theme: 'meadow', kind: 'earth', tier: 'easy', blocks: 9,
    boss: { name: 'Grove Guardian', variant: 'forest', speedScale: 0.84, hp: 3 } },
  { id: 9, seed: 9203, name: 'Firefly Hollow', subtitle: 'Bounce on glowing mushrooms through a quiet hollow', difficulty: 'Easy', theme: 'canopy', kind: 'earth', tier: 'easy', blocks: 9,
    boss: { name: 'Hollow Brute', variant: 'moss', speedScale: 0.9, hp: 3 } },
  { id: 10, seed: 10307, name: 'Waterfall Steps', subtitle: 'Ride drifting rafts up the misty falls', difficulty: 'Medium', theme: 'lagoon', kind: 'stone', tier: 'medium', blocks: 9,
    boss: { name: 'Falls Keeper', variant: 'jade', speedScale: 1.0, hp: 4 } },
  { id: 11, seed: 11411, name: 'Crumbling Causeway', subtitle: 'Keep moving: the old causeway falls away under you', difficulty: 'Medium', theme: 'ruins', kind: 'stone', tier: 'medium', blocks: 9,
    boss: { name: 'Causeway Colossus', variant: 'moss', speedScale: 1.05, hp: 4 } },
  { id: 12, seed: 12517, name: 'Toucan Cliffs', subtitle: 'Climb windy cliffs while toucans dive from above', difficulty: 'Medium', theme: 'sunset', kind: 'earth', tier: 'medium', blocks: 10,
    boss: { name: 'Cliff Chieftain', variant: 'ember', speedScale: 1.1, hp: 4 } },
  { id: 13, seed: 13619, name: 'Thorn Gorge', subtitle: 'Thread the thorny gorge with daring double jumps', difficulty: 'Hard', theme: 'sunset', kind: 'stone', tier: 'hard', blocks: 10,
    boss: { name: 'Gorge Tyrant', variant: 'ember', speedScale: 1.2, hp: 5 } },
  { id: 14, seed: 14723, name: 'Storm Canopy', subtitle: 'Leap crumbling boughs above the storm-dark canopy', difficulty: 'Hard', theme: 'moonlit', kind: 'earth', tier: 'hard', blocks: 10,
    boss: { name: 'Storm Ape', variant: 'jade', speedScale: 1.26, hp: 5 } },
  { id: 15, seed: 15829, name: 'Silverback Peak', subtitle: 'The final climb: every trick you know, against the Peak King', difficulty: 'Hard', theme: 'moonlit', kind: 'stone', tier: 'hard', blocks: 11,
    boss: { name: 'Peak King', variant: 'silverback', speedScale: 1.32, hp: 6 } },
];

const TIER = {
  easy: { gap: [90, 170], up: 70, down: 90, w: [300, 520], margin: 70, double: false, crumble: 0, mover: 0, beetle: 0.35, thorn: 0.1, coconut: 0.12, toucan: 0, mushroom: 0.35, ledge: 0.3 },
  medium: { gap: [130, 230], up: 105, down: 120, w: [240, 440], margin: 45, double: true, crumble: 0.18, mover: 0.2, beetle: 0.45, thorn: 0.25, coconut: 0.2, toucan: 0.25, mushroom: 0.25, ledge: 0.3 },
  hard: { gap: [180, 300], up: 150, down: 140, w: [200, 380], margin: 20, double: true, crumble: 0.3, mover: 0.22, beetle: 0.5, thorn: 0.4, coconut: 0.25, toucan: 0.35, mushroom: 0.15, ledge: 0.25 },
} as const;

const Y_MIN = 360;
const Y_MAX = 640;

function generate(spec: Spec, worldH: number) {
  const r = rng(spec.seed);
  const t = TIER[spec.tier];
  const groundH = (y: number) => worldH - y;

  const route: Plat[] = []; // main-route ground blocks (left to right)
  const platforms: Plat[] = [];
  const crumbles: Rect[] = [];
  const movers: { x: number; y: number; w: number; h: number; dx: number; dy: number; speed: number; phase: number }[] = [];
  const mushrooms: { x: number; y: number; w: number; h: number; power: number }[] = [];
  const thorns: Rect[] = [];
  const beetles: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const toucans: { x: number; y: number; swoopDistance: number; direction: -1; cycleOffset: number }[] = [];
  const coconuts: { x: number; y: number; minX: number; maxX: number; speed: number }[] = [];
  const bananas: { x: number; y: number; bunch?: boolean }[] = [];
  const log: string[] = [];

  // Start block
  let cur: Plat = { x: 0, y: 600, w: 560, h: groundH(600), kind: spec.kind };
  route.push(cur);
  platforms.push(cur);
  const allSolids = () => [...platforms, ...crumbles, ...movers.map((m) => ({ x: m.x, y: m.y, w: m.w, h: m.h }))];

  for (let i = 1; i < spec.blocks; i++) {
    let placed = false;
    for (let attempt = 0; attempt < 60 && !placed; attempt++) {
      const useCrumble = t.crumble > 0 && i > 2 && r.chance(t.crumble);
      const useMover = !useCrumble && t.mover > 0 && i > 2 && r.chance(t.mover);
      const dyUp = r.chance(0.5);
      const dy = dyUp ? -r.range(20, t.up) : r.range(10, t.down);
      const ny = Math.max(Y_MIN, Math.min(Y_MAX, cur.y + dy));
      const w = r.range(t.w[0], t.w[1]);
      const curEnd = cur.x + cur.w;

      if (useMover) {
        // Wide gap crossed on a horizontal raft. The player can wait for it.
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
        // Two crumbling stepping stones across a pit.
        const cw = r.range(120, 135);
        const c1y = Math.max(Y_MIN, cur.y - r.range(0, 40));
        const c2y = Math.max(Y_MIN, Math.min(c1y, ny) - r.range(0, 30));
        const c1 = { x: curEnd + r.range(t.gap[0] - 40, t.gap[0] + 30), y: c1y, w: cw, h: 26 };
        const c2 = { x: c1.x + cw + r.range(t.gap[0] - 40, t.gap[0] + 20), y: c2y, w: cw, h: 26 };
        const next: Plat = { x: c2.x + cw + r.range(t.gap[0] - 40, t.gap[0] + 20), y: ny, w, h: groundH(ny), kind: spec.kind };
        const solids = [...allSolids(), c1, c2, next];
        const a = reachable(cur, c1, solids, t.margin, t.double);
        // Crumbles start falling 0.48 s after landing: jump off with little run-up.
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
      // Banana arc over the gap
      bananas.push({ x: Math.round(curEnd + gap / 2), y: Math.min(cur.y, ny) - (d === -1 ? 70 : 110) });
      log.push(`  ${i}: gap ${gap} dy ${ny - cur.y} ${d === -1 ? 'single' : 'double@' + d}`);
      cur = next;
      placed = true;
    }
    if (!placed) throw new Error(`${spec.name}: could not place block ${i}`);
  }

  // Checkpoints on route blocks around 1/3 and 2/3, kept free of hazards
  const cpIdx = [Math.round(route.length / 3), Math.round((route.length * 2) / 3)];
  const safe = new Set<number>([0, ...cpIdx]);
  const checkpoints = cpIdx.map((i) => ({ x: route[i].x + Math.min(110, route[i].w / 2), y: route[i].y }));

  // Block features
  route.forEach((b, i) => {
    // Bananas on the ground
    const n = b.w >= 360 ? 3 : 2;
    for (let k = 0; k < n; k++) {
      bananas.push({ x: Math.round(b.x + b.w * ((k + 1) / (n + 1))), y: b.y - 45 });
    }
    if (safe.has(i) || b.w < 240) return;
    const roll = r.next();
    const mid = b.x + b.w / 2;
    if (roll < t.beetle) {
      beetles.push({ x: Math.round(mid), y: b.y, minX: b.x + 40, maxX: b.x + b.w - 70, speed: r.range(t === TIER.easy ? 60 : 85, t === TIER.hard ? 125 : 100) });
    } else if (roll < t.beetle + t.thorn && b.w >= 300) {
      const tw = r.range(50, 64);
      thorns.push({ x: Math.round(mid - tw / 2), y: b.y - 20, w: tw, h: 20 });
    } else if (roll < t.beetle + t.thorn + t.coconut && b.w >= 320) {
      coconuts.push({ x: Math.round(mid), y: b.y, minX: b.x + 50, maxX: b.x + b.w - 80, speed: r.range(90, t === TIER.hard ? 135 : 110) });
    }
    if (t.toucan && r.chance(t.toucan) && i > 1) {
      toucans.push({ x: Math.round(b.x + b.w - 30), y: b.y - 190, swoopDistance: r.range(340, 420), direction: -1, cycleOffset: r.range(0, 15) / 10 });
    }
    // Bonus ledge with a bunch, reached by double jump or a mushroom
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

  // Boss arena
  const last = route[route.length - 1];
  const arenaY = Math.max(380, Math.min(500, last.y - r.range(0, 40)));
  const arena: Plat = { x: last.x + last.w + 160, y: arenaY, w: 900, h: groundH(arenaY), kind: spec.kind };
  const dA = reachable(last, arena, [...allSolids(), arena], t.margin, t.double);
  if (dA === null) {
    // Bridge with a step so the arena is always reachable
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

  // Power-ups: magnet on the start block, speed near checkpoint 1, shield at the arena edge
  const cp1Block = route[cpIdx[0]];
  const powerUps = [
    { x: 330, y: 600 - 42, kind: 'magnet' },
    { x: Math.round(cp1Block.x + cp1Block.w - 60), y: cp1Block.y - 42, kind: 'speed' },
    { x: arena.x + 70, y: arena.y - 42, kind: 'shield' },
  ];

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
      boss,
    },
    log,
  };
}

// ---- Emit TypeScript ----
function lit(v: unknown, indent: string): string {
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    return '[\n' + v.map((x) => indent + '  ' + lit(x, indent + '  ')).join(',\n') + ',\n' + indent + ']';
  }
  if (v && typeof v === 'object') {
    const entries = Object.entries(v).filter(([, x]) => x !== undefined);
    const inline = entries.every(([, x]) => typeof x !== 'object');
    if (inline) return '{ ' + entries.map(([k, x]) => `${k}: ${lit(x, indent)}`).join(', ') + ' }';
    return '{\n' + entries.map(([k, x]) => `${indent}  ${k}: ${lit(x, indent + '  ')}`).join(',\n') + ',\n' + indent + '}';
  }
  if (typeof v === 'string') return `'${v.replace(/'/g, "\\'")}'`;
  return String(v);
}

const repo = process.argv[2] ?? '.';
const out: string[] = [];
for (const spec of SPECS) {
  const worldH = spec.tier === 'hard' ? 900 : 860;
  const { stage, log } = generate(spec, worldH);
  console.log(`${spec.name} (${spec.tier}): width ${stage.width}, ${stage.bananas.length} bananas`);
  console.log(log.join('\n'));
  const { theme, ...rest } = stage;
  const body = lit(rest, '  ').replace(/^\{\n/, `{\n    theme: THEMES.${theme},\n`);
  out.push(
    `  // ${spec.name} · ${spec.difficulty} (generated, seed ${spec.seed})\n  ` + body
  );
}

const file = `/**
 * Extra stages, made by scripts/generate-levels.ts, which checks every jump on
 * the main route against the engine's movement physics. Plain data like
 * levels.ts: safe to hand-edit, but re-running the script overwrites this file.
 */
import { THEMES } from './themes';
import { StageDefinition } from './types';

export const EXTRA_STAGES: StageDefinition[] = [
${out.join(',\n')},
];
`;
writeFileSync(`${repo}/src/game/levelsExtra.ts`, file);
console.log('wrote levelsExtra.ts');
