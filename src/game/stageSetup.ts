/**
 * Extras added to a stage when it loads: spike traps, hidden treasure,
 * and a roomier boss arena.
 */
import { t } from '../i18n';
import { Rect, rectsOverlap } from './geometry';
import { RuntimeSpikeTrap, RuntimeTreasure } from './runtime';
import { SPIKE_CYCLE } from './tuning';
import { StageDefinition } from './types';

/** Small deterministic random generator for placing gadgets (same stage = same layout). */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Temple floors get spike traps: one strip in the middle of each long stretch
 * of ground, away from the start, checkpoints and the boss arena.
 */
export function placeSpikeTraps(stage: StageDefinition, fire = false, ice = false): RuntimeSpikeTrap[] {
  const out: RuntimeSpikeTrap[] = [];
  const arenaStart = stage.boss ? stage.boss.arenaMinX - 160 : stage.width;
  const cps = stage.checkpoints ?? [stage.checkpoint];
  for (const p of stage.platforms) {
    const ground = p.y + p.h >= stage.height - 2;
    if (!ground || p.w < 320) continue;
    const x = Math.round(p.x + p.w / 2 - 30);
    if (x < 450 || x + 60 > arenaStart) continue;
    if (cps.some((c) => Math.abs(c.x - (x + 30)) < 140)) continue;
    out.push({ x, y: p.y, w: 60, t: (out.length * 0.9) % SPIKE_CYCLE, fire, ice });
    if (out.length >= 7) break;
  }
  return out;
}

/**
 * Hand-placed secret ledges for stages without a good chasm (by stage id):
 * high up, reachable only along one route.
 */
const SECRET_LEDGES: Record<number, { x: number; y: number }> = {
  // Breeze Meadow: ride the last updraft to the top, then jump back left
  1: { x: 3925, y: 150 },
  // Sunlit Canopy: from the high branch ledge, a double jump up and left
  3: { x: 760, y: 180 },
  // Sky Ledges: above the highest ledge
  7: { x: 2075, y: 100 },
};

/** How far below the ground the treasure ledge sits, per world: deeper = harder to get back out. */
const TREASURE_DEPTH: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', number> = {
  easy: 95,
  medium: 130,
  hard: 160,
  expert: 180,
  legend: 185,
  mythic: 170,
  climb: 150,
  dark: 170,
  water: 120,
};

/**
 * Hides the stage's golden idol on a tiny ledge down in a chasm between two
 * stretches of ground: you have to drop onto it precisely and jump back out
 * (a double jump reaches about 220 px, so the deepest ledges still allow it).
 * Prefers a chasm about 220 px wide, away from the start, rafts and the boss.
 * A stage without such a chasm keeps the idol high above its highest ground.
 */
export function placeTreasure(
  stage: StageDefinition,
  world: 'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water'
): { treasure: RuntimeTreasure; ledge: StageDefinition['platforms'][number] | null } {
  const secret = SECRET_LEDGES[stage.id];
  if (secret) {
    const ledge = { ...secret, w: 64, h: 20, kind: 'stone' as const };
    return { treasure: { x: ledge.x + 32, y: ledge.y - 30, collected: false }, ledge };
  }
  const arenaStart = stage.boss ? stage.boss.arenaMinX - 160 : stage.width;
  const grounds = stage.platforms
    .filter((p) => p.y + p.h >= stage.height - 2)
    .sort((a, b) => a.x - b.x);
  const others: Rect[] = [
    ...stage.platforms.filter((p) => p.y + p.h < stage.height - 2),
    ...stage.crumblePlatforms,
    ...stage.movingPlatforms.map((m) => ({
      x: Math.min(m.x, m.x + m.dx),
      y: Math.min(m.y, m.y + m.dy),
      w: m.w + Math.abs(m.dx),
      h: m.h + Math.abs(m.dy),
    })),
  ];
  const depth = TREASURE_DEPTH[world];
  const LW = 64;
  // Any two fixed surfaces with a chasm between them: ground blocks, or the wooden
  // ledges that bridge the long gaps of the hand-made stages.
  const surfaces = stage.platforms.filter((p) => p.w >= 80).sort((a, b) => a.x - b.x);
  const solids: Rect[] = [...stage.platforms, ...others];
  let best: { ledge: StageDefinition['platforms'][number]; gap: number } | null = null;
  for (const a of surfaces) {
    for (const b of surfaces) {
      const gap = b.x - (a.x + a.w);
      if (gap < 110 || gap > 300 || a.x + a.w < 450 || b.x > arenaStart) continue;
      if (Math.abs(a.y - b.y) > 140) continue;
      // Shallower if the chasm is short (never closer than 100 px to the bottom), but at least 80 deep
      const y = Math.min(Math.max(a.y, b.y) + depth, stage.height - 100);
      if (y - Math.max(a.y, b.y) < 80) continue;
      const ledge = { x: Math.round(a.x + a.w + gap / 2 - LW / 2), y, w: LW, h: 20, kind: 'stone' as const };
      // The chasm column must be empty from just above the rims down to below the ledge
      const top = Math.min(a.y, b.y) - 60;
      const zone = { x: ledge.x - 40, y: top, w: LW + 80, h: y + 40 - top };
      if (solids.some((o) => o !== a && o !== b && rectsOverlap(zone, o))) continue;
      // Prefer a chasm about 220 px wide: wide enough to need care, narrow enough to land in
      if (!best || Math.abs(gap - 220) < Math.abs(best.gap - 220)) best = { ledge, gap };
    }
  }
  if (best) {
    return { treasure: { x: best.ledge.x + LW / 2, y: best.ledge.y - 30, collected: false }, ledge: best.ledge };
  }
  const usable = grounds.filter((p) => p.x > 400 && p.x + p.w < arenaStart);
  const g = usable.length ? usable.reduce((m, p) => (p.y < m.y ? p : m), usable[0]) : stage.platforms[0];
  return { treasure: { x: Math.round(g.x + g.w / 2), y: g.y - 165, collected: false }, ledge: null };
}

/** Extra arena width added at load time, so every boss fight has room to move. */
const ARENA_EXTRA = 300;

/**
 * Returns a copy of the stage with a wider boss arena (everything past it moves
 * right) and one escape ledge to jump onto, a bit past the middle.
 *
 * keepClearW: width of a boss that stays where it spawns (the octopus). The ledge
 * then goes to the boss's left, so the boss is never stuck under it.
 */
export function roomierArena(stage: StageDefinition, keepClearW = 0): StageDefinition {
  const b = stage.boss;
  if (!b) return stage;
  const arena = stage.platforms.find((p) => p.y === b.y && p.x <= b.arenaMinX && p.x + p.w >= b.arenaMaxX);
  if (!arena) return stage;
  const maxX = b.arenaMaxX + ARENA_EXTRA;
  const platforms = stage.platforms.map((p) =>
    p === arena ? { ...p, w: p.w + ARENA_EXTRA } : p.x >= b.arenaMaxX ? { ...p, x: p.x + ARENA_EXTRA } : p
  );
  const ledge = (x: number, rise: number) => ({ x: Math.round(x), y: b.y - rise, w: 150, h: 28, kind: 'stone' as const });
  // One ledge a bit past the middle: not at the far end, where the boss could pin
  // the monkey under it against the arena edge.
  let ledgeX = b.arenaMinX + (maxX - b.arenaMinX) * 0.6 - 75;
  if (keepClearW > 0 && ledgeX < b.x + keepClearW + 40 && ledgeX + 150 > b.x - 40) {
    ledgeX = Math.max(b.arenaMinX + 60, b.x - 60 - 150);
  }
  platforms.push(ledge(ledgeX, 105));
  return {
    ...stage,
    width: stage.width + ARENA_EXTRA,
    goal: { ...stage.goal, x: stage.goal.x + ARENA_EXTRA },
    platforms,
    boss: { ...b, arenaMaxX: maxX },
  };
}
