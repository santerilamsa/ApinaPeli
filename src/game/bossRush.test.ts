import { describe, expect, it } from 'vitest';
import { SPECIES_BY_CATEGORY } from './bosses/catalog';
import {
  fasterRush,
  heartsAfterFight,
  isBossRushUnlocked,
  nextRushFight,
  RUSH_FIGHTS,
  RUSH_STAGES,
  rushSpawn,
  rushWorldsReady,
} from './bossRush';
import { bossLevelFor, CATEGORIES, categoryOf, STAGES } from './levels';
import { Progress, StageRecord } from './progress';
import { roomierArena } from './stageSetup';

const cleared: StageRecord = { cleared: true, allBananas: false, noHit: false, bestScore: 1, bestTime: 1, treasure: false, bestBananas: 0 };

describe('boss rush order', () => {
  it('has one fight per world, in world order', () => {
    expect(RUSH_FIGHTS).toBe(CATEGORIES.length);
    expect(RUSH_STAGES.map((i) => categoryOf(i).id)).toEqual(CATEGORIES.map((c) => c.id));
  });

  it('meets all nine different bosses, each the mega version', () => {
    const species = RUSH_STAGES.map((i) => SPECIES_BY_CATEGORY[categoryOf(i).id]);
    expect(new Set(species).size).toBe(9);
    for (const i of RUSH_STAGES) {
      expect(STAGES[i].boss).toBeDefined();
      expect(bossLevelFor(i).mega).toBe(true);
    }
  });

  it('walks from one fight to the next and ends after the last', () => {
    const seen = [0];
    let f: number | null = 0;
    while ((f = nextRushFight(f)) !== null) seen.push(f);
    expect(seen).toEqual(RUSH_STAGES.map((_, i) => i));
  });
});

describe('boss rush hearts', () => {
  it('gives one heart back, up to the maximum', () => {
    expect(heartsAfterFight(1, 3)).toBe(2);
    expect(heartsAfterFight(3, 3)).toBe(3);
    expect(heartsAfterFight(2, 5)).toBe(3);
  });

  it('never takes away bonus hearts above the maximum', () => {
    expect(heartsAfterFight(4, 3)).toBe(4);
  });
});

describe('boss rush unlock', () => {
  it('is locked on a fresh save', () => {
    expect(isBossRushUnlocked({})).toBe(false);
    expect(rushWorldsReady({})).toBe(0);
  });

  it('opens once one stage of every world is cleared', () => {
    const p: Progress = {};
    for (const c of CATEGORIES) p[c.stages[0]] = cleared;
    expect(isBossRushUnlocked(p)).toBe(true);
    expect(rushWorldsReady(p)).toBe(CATEGORIES.length);
  });

  it('stays locked while one world is untouched', () => {
    const p: Progress = {};
    for (const c of CATEGORIES.slice(1)) p[c.stages[2]] = cleared;
    expect(isBossRushUnlocked(p)).toBe(false);
    expect(rushWorldsReady(p)).toBe(CATEGORIES.length - 1);
  });
});

describe('boss rush arena start', () => {
  it.each(RUSH_STAGES.map((i) => [STAGES[i].name, i] as const))('stands on the arena floor before the boss wakes in %s', (_, i) => {
    const stage = roomierArena(STAGES[i]);
    const b = stage.boss!;
    const spot = rushSpawn(stage);
    // Feet on a platform top
    const under = stage.platforms.find((p) => p.y === spot.y && p.x <= spot.x && p.x + p.w >= spot.x + 28);
    expect(under).toBeDefined();
    // The fight starts when the monkey walks right, not on arrival, and well before the boss
    expect(spot.x + 14).toBeLessThan(spot.triggerX);
    expect(spot.triggerX).toBeLessThan(b.x - 120);
    expect(spot.x).toBeGreaterThanOrEqual(b.arenaMinX - 80);
  });
});

describe('boss rush best time', () => {
  it('keeps the faster run and treats 0 as none', () => {
    expect(fasterRush(0, 90000)).toBe(90000);
    expect(fasterRush(80000, 0)).toBe(80000);
    expect(fasterRush(80000, 90000)).toBe(80000);
    expect(fasterRush(0, 0)).toBe(0);
  });
});
