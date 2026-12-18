import { describe, expect, it } from 'vitest';
import {
  crocLogVolley,
  findSafeLedge,
  floodDuration,
  floodTimes,
  LAVA_HEIGHT,
  lavaLevel,
  ledgeReachTime,
  LOG_RADIUS,
  swoopPoint,
  SWOOP_CLEARANCE,
} from './bossPaths';
import { CATEGORIES, STAGES } from './levels';
import { roomierArena } from './stageSetup';
import { GRAVITY, JUMP_VELOCITY, MAX_RUN_SPEED } from './tuning';

describe("great bat's swoop", () => {
  const floor = 400;
  const h = 70;
  const from = 100;
  const to = 700;
  const monkeyX = 380;
  const top = 0;
  const low = floor - SWOOP_CLEARANCE - h;
  const ground = floor - h;
  const at = (u: number) => swoopPoint(from, to, monkeyX, top, low, ground, u);

  it('starts at the perch and lands on the floor at the far end', () => {
    expect(at(0)).toEqual([from, top]);
    expect(at(1)).toEqual([to, ground]);
  });

  it('passes over a standing monkey with room to spare', () => {
    const u = (monkeyX - from) / (to - from);
    const [x, y] = at(u);
    expect(x).toBeCloseTo(monkeyX);
    expect(y).toBeCloseTo(low);
    // Bat's feet 70 px over the floor, monkey is 44 px tall
    expect(floor - (y + h)).toBeGreaterThan(44);
  });

  it('never dips below the floor', () => {
    for (let k = 0; k <= 100; k++) expect(at(k / 100)[1]).toBeLessThanOrEqual(ground);
  });
});

describe("crocodile's log volley", () => {
  const airtime = (2 * -JUMP_VELOCITY) / GRAVITY;

  it('throws more logs as the level grows, and three when enraged', () => {
    expect(crocLogVolley(0, false, false)).toHaveLength(1);
    expect(crocLogVolley(2, false, false)).toHaveLength(2);
    expect(crocLogVolley(4, false, true)).toHaveLength(2);
    expect(crocLogVolley(4, true, true)).toHaveLength(3);
  });

  it('spaces the logs so the monkey can land between them', () => {
    for (let level = 0; level <= 4; level++) {
      for (const phase2 of [false, true]) {
        const v = crocLogVolley(level, phase2, level === 4);
        for (let i = 1; i < v.length; i++) {
          // Same speed from the same spot: they pass every point LOG_GAP apart
          expect(v[i].speed).toBe(v[0].speed);
          expect(v[i].delay - v[i - 1].delay).toBeGreaterThan(airtime);
        }
      }
    }
  });

  it('rolls logs low enough to jump over', () => {
    const apex = JUMP_VELOCITY ** 2 / (2 * GRAVITY);
    expect(LOG_RADIUS * 2 + 44).toBeLessThan(apex);
  });
});

describe("fire serpent's lava flood", () => {
  const ft = floodTimes(1, false, 1.5);

  it('rises after the warning, holds, then drains away', () => {
    expect(lavaLevel(0, ft)).toBe(0);
    expect(lavaLevel(ft.warn, ft)).toBe(0);
    expect(lavaLevel(ft.warn + ft.rise / 2, ft)).toBeCloseTo(0.5);
    expect(lavaLevel(ft.warn + ft.rise + ft.hold / 2, ft)).toBe(1);
    expect(lavaLevel(floodDuration(ft), ft)).toBe(0);
  });

  it('never warns for less time than the run to the ledge takes', () => {
    for (let level = 0; level <= 4; level++) {
      expect(floodTimes(level, true, 2.4).warn).toBeGreaterThanOrEqual(2.4);
    }
  });

  const legend = CATEGORIES.find((c) => c.id === 'legend')!;
  it.each(legend.stages.map((i) => [STAGES[i].name, i] as const))('has a reachable dry ledge in %s', (_, i) => {
    const stage = roomierArena(STAGES[i]);
    const b = stage.boss!;
    const ledge = findSafeLedge(stage.platforms, b.arenaMinX, b.arenaMaxX, b.y);
    expect(ledge).not.toBeNull();
    // Over the lava with room to stand, and low enough for one jump
    expect(b.y - ledge!.y).toBeGreaterThan(LAVA_HEIGHT + 44 - 20);
    expect(b.y - ledge!.y).toBeLessThan(JUMP_VELOCITY ** 2 / (2 * GRAVITY));
    // Running from the far end of the arena fits in the warning
    const far = Math.max(ledge!.x - b.arenaMinX, b.arenaMaxX - (ledge!.x + ledge!.w));
    const reach = ledgeReachTime(b.arenaMinX, b.arenaMaxX, ledge!, MAX_RUN_SPEED);
    expect(reach).toBeGreaterThan(far / MAX_RUN_SPEED);
    expect(floodTimes(3, true, reach).warn).toBeGreaterThanOrEqual(reach);
  });

  it('skips the flood when no ledge fits', () => {
    expect(findSafeLedge([{ x: 0, y: 380, w: 900, h: 40 }], 0, 900, 400)).toBeNull();
    expect(findSafeLedge([{ x: 100, y: 200, w: 150, h: 28 }], 0, 900, 400)).toBeNull();
  });
});
