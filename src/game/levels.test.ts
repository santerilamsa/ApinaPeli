import { describe, expect, it } from 'vitest';
import { CATEGORIES, STAGE_ORDER, STAGES } from './levels';
import { StageDefinition } from './types';

type Rect = { x: number; y: number; w: number; h: number };

/** Everything the monkey can stand on. */
function solids(s: StageDefinition): Rect[] {
  return [...s.platforms, ...s.movingPlatforms, ...s.crumblePlatforms];
}

/** Is there something to stand on at x, at or a little below y? */
function hasGroundBelow(s: StageDefinition, x: number, y: number, reach: number): boolean {
  return solids(s).some((p) => x >= p.x && x <= p.x + p.w && p.y >= y - 2 && p.y <= y + reach);
}

function inside(p: { x: number; y: number }, r: Rect): boolean {
  return p.x > r.x + 2 && p.x < r.x + r.w - 2 && p.y > r.y + 2 && p.y < r.y + r.h - 2;
}

describe('stage list', () => {
  it('has 72 stages in 9 worlds of 8', () => {
    expect(STAGES).toHaveLength(72);
    expect(CATEGORIES).toHaveLength(9);
    for (const c of CATEGORIES) expect(c.stages, c.id).toHaveLength(8);
  });

  it('lists every stage in exactly one world', () => {
    expect([...STAGE_ORDER].sort((a, b) => a - b)).toEqual(STAGES.map((_, i) => i));
  });

  it('gives every stage a unique id and name', () => {
    expect(new Set(STAGES.map((s) => s.id)).size).toBe(STAGES.length);
    expect(new Set(STAGES.map((s) => s.name)).size).toBe(STAGES.length);
  });
});

describe.each(STAGES.map((s, i) => [`${i} ${s.name}`, s] as const))('stage %s', (_, s) => {
  it('has a sensible size and theme', () => {
    expect(s.width).toBeGreaterThan(1000);
    expect(s.height).toBeGreaterThan(400);
    expect(s.theme).toBeDefined();
    expect(s.name.trim()).not.toBe('');
  });

  it('has only positive-sized platforms', () => {
    for (const p of solids(s)) {
      expect(p.w).toBeGreaterThan(0);
      expect(p.h).toBeGreaterThan(0);
    }
  });

  it('starts, saves and ends on solid ground inside the stage', () => {
    const points = [s.spawn, s.checkpoint, ...(s.checkpoints ?? []), s.goal];
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(s.width);
      expect(p.y).toBeGreaterThan(0);
      expect(p.y).toBeLessThan(s.height);
    }
    expect(hasGroundBelow(s, s.spawn.x, s.spawn.y, 200), 'spawn').toBe(true);
    for (const cp of s.checkpoints ?? [s.checkpoint]) {
      expect(hasGroundBelow(s, cp.x, cp.y, 200), `checkpoint at x=${cp.x}`).toBe(true);
    }
    expect(hasGroundBelow(s, s.goal.x, s.goal.y, 200), 'goal').toBe(true);
  });

  it('has checkpoints in order between the start and the goal', () => {
    const xs = (s.checkpoints ?? [s.checkpoint]).map((c) => c.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    for (const x of xs) {
      expect(x).toBeGreaterThan(s.spawn.x);
      expect(x).toBeLessThan(s.goal.x);
    }
  });

  it('has a boss with a working arena', () => {
    const b = s.boss!;
    expect(b).toBeDefined();
    expect(b.hp).toBeGreaterThan(0);
    expect(b.arenaMinX).toBeLessThan(b.arenaMaxX);
    expect(b.arenaMaxX).toBeLessThanOrEqual(s.width);
    expect(b.x).toBeGreaterThanOrEqual(b.arenaMinX);
    expect(b.x).toBeLessThanOrEqual(b.arenaMaxX);
    expect(b.triggerX).toBeLessThanOrEqual(b.arenaMaxX);
  });

  it('has bananas inside the stage and not buried in the ground', () => {
    expect(s.bananas.length).toBeGreaterThan(0);
    for (const banana of s.bananas) {
      expect(banana.x).toBeGreaterThanOrEqual(0);
      expect(banana.x).toBeLessThanOrEqual(s.width);
      const buried = s.platforms.find((p) => inside(banana, p));
      expect(buried, `banana at ${banana.x},${banana.y}`).toBeUndefined();
    }
  });

  it('has patrolling enemies that start on their own route', () => {
    for (const e of [...s.beetles, ...(s.hedgehogs ?? []), ...(s.coconuts ?? []), ...(s.fish ?? [])]) {
      expect(e.minX).toBeLessThanOrEqual(e.maxX);
      expect(e.x).toBeGreaterThanOrEqual(e.minX);
      expect(e.x).toBeLessThanOrEqual(e.maxX);
      expect(e.speed).toBeGreaterThan(0);
    }
  });

  it('keeps every object inside the stage', () => {
    const objects: { x: number; y: number }[] = [
      ...solids(s),
      ...s.mushrooms,
      ...s.thorns,
      ...s.beetles,
      ...s.toucans,
      ...(s.vines ?? []),
      ...(s.updrafts ?? []),
      ...(s.powerUps ?? []),
      ...(s.spiders ?? []),
      ...(s.hedgehogs ?? []),
      ...(s.bats ?? []),
    ];
    for (const o of objects) {
      expect(o.x, JSON.stringify(o)).toBeGreaterThanOrEqual(-50);
      expect(o.x, JSON.stringify(o)).toBeLessThanOrEqual(s.width + 50);
    }
  });
});
