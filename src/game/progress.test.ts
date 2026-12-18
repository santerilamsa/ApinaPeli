import { describe, expect, it } from 'vitest';
import { CATEGORIES, STAGES } from './levels';
import {
  categoryStars,
  isStageUnlocked,
  MAX_STARS,
  mergeProgress,
  nextStageInCategory,
  nextStageToPlay,
  Progress,
  recordStageClear,
  sanitizeProgress,
  StageRecord,
  totalStars,
  stageBananaCount,
  treasureWorlds,
} from './progress';
import { StageSummary } from './types';

function summary(stageIndex: number, over: Partial<StageSummary> = {}): StageSummary {
  return {
    stageIndex,
    stageName: 'Test',
    score: 1000,
    stageScore: 500,
    bananasCollected: 10,
    bananasTotal: 10,
    heartsRemaining: 3,
    hitsTaken: 0,
    elapsedSeconds: 60,
    timeMs: 60000,
    timeTrial: false,
    ...over,
  };
}

function record(over: Partial<StageRecord> = {}): StageRecord {
  return { cleared: true, allBananas: false, noHit: false, bestScore: 0, bestTime: null, treasure: false, bestBananas: 0, ...over };
}

describe('recordStageClear', () => {
  it('gives all three stars for a perfect run', () => {
    const p = recordStageClear({}, summary(0));
    expect(p[0]).toEqual(record({ allBananas: true, noHit: true, bestScore: 500, bestTime: 60, bestBananas: 10 }));
    expect(totalStars(p)).toBe(3);
  });

  it('keeps stars earned on earlier runs', () => {
    let p = recordStageClear({}, summary(0, { bananasCollected: 10, hitsTaken: 2 }));
    p = recordStageClear(p, summary(0, { bananasCollected: 3, hitsTaken: 0 }));
    expect(p[0].allBananas).toBe(true);
    expect(p[0].noHit).toBe(true);
  });

  it('keeps the best score and the best time', () => {
    let p = recordStageClear({}, summary(0, { stageScore: 900, elapsedSeconds: 80 }));
    p = recordStageClear(p, summary(0, { stageScore: 400, elapsedSeconds: 50 }));
    expect(p[0].bestScore).toBe(900);
    expect(p[0].bestTime).toBe(50);
  });

  it('keeps a found treasure', () => {
    let p = recordStageClear({}, summary(0, { treasureFound: true }));
    p = recordStageClear(p, summary(0));
    expect(p[0].treasure).toBe(true);
  });

  it('does not change the progress it was given', () => {
    const before: Progress = {};
    recordStageClear(before, summary(0));
    expect(before).toEqual({});
  });
});

describe('mergeProgress (device + cloud)', () => {
  it('never loses a star, score or time from either side', () => {
    const device: Progress = { 0: record({ allBananas: true, bestScore: 300, bestTime: 70 }) };
    const cloud: Progress = { 0: record({ noHit: true, bestScore: 800, bestTime: 90, treasure: true }) };
    expect(mergeProgress(device, cloud)[0]).toEqual(
      record({ allBananas: true, noHit: true, bestScore: 800, bestTime: 70, treasure: true }),
    );
  });

  it('keeps stages that only one side has', () => {
    const merged = mergeProgress({ 0: record() }, { 5: record() });
    expect(Object.keys(merged).sort()).toEqual(['0', '5']);
  });

  it('ignores a missing best time', () => {
    const merged = mergeProgress({ 0: record({ bestTime: null }) }, { 0: record({ bestTime: 42 }) });
    expect(merged[0].bestTime).toBe(42);
  });

  it('gives the same result in either order', () => {
    const a: Progress = { 0: record({ allBananas: true, bestTime: 30 }), 3: record() };
    const b: Progress = { 0: record({ bestScore: 99 }), 7: record({ treasure: true }) };
    expect(mergeProgress(a, b)).toEqual(mergeProgress(b, a));
  });

  it('merging a save with itself changes nothing', () => {
    const a: Progress = { 0: record({ allBananas: true, bestScore: 10, bestTime: 30 }) };
    expect(mergeProgress(a, a)).toEqual(a);
  });
});

describe('sanitizeProgress (untrusted saves)', () => {
  it('returns an empty save for junk', () => {
    for (const junk of [null, undefined, 42, 'text', []]) expect(sanitizeProgress(junk)).toEqual({});
  });

  it('cleans up bad values', () => {
    const p = sanitizeProgress({ 0: { cleared: 'yes', allBananas: true, bestScore: -5, bestTime: Infinity } });
    expect(p[0]).toEqual({
      cleared: false,
      allBananas: true,
      noHit: false,
      bestScore: 0,
      bestTime: null,
      treasure: false,
      bestBananas: STAGES[0].bananas.length,
    });
  });

  it('drops stages that do not exist', () => {
    const p = sanitizeProgress({ 0: record(), 9999: record(), [-1]: record() });
    expect(Object.keys(p)).toEqual(['0']);
  });

  it('reads an old save written before treasures existed', () => {
    const old = { 0: { cleared: true, allBananas: true, noHit: false, bestScore: 120, bestTime: 45.5 } };
    expect(sanitizeProgress(old)[0]).toEqual(record({ allBananas: true, bestScore: 120, bestTime: 45.5, bestBananas: STAGES[0].bananas.length }));
  });

  it('survives a JSON round trip unchanged', () => {
    const p = recordStageClear(recordStageClear({}, summary(0)), summary(4, { hitsTaken: 1 }));
    expect(sanitizeProgress(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });
});

describe('unlocking', () => {
  it('opens the first stage of every world', () => {
    for (const c of CATEGORIES) expect(isStageUnlocked({}, c.stages[0])).toBe(true);
  });

  it('opens a stage once the one before it is cleared', () => {
    const [first, second, third] = CATEGORIES[0].stages;
    expect(isStageUnlocked({}, second)).toBe(false);
    const p = recordStageClear({}, summary(first));
    expect(isStageUnlocked(p, second)).toBe(true);
    expect(isStageUnlocked(p, third)).toBe(false);
  });

  it('keeps a cleared stage open even if the one before it is not', () => {
    const later = CATEGORIES[1].stages[3];
    expect(isStageUnlocked({ [later]: record() }, later)).toBe(true);
  });

  it('picks the next stage to play', () => {
    expect(nextStageToPlay({})).toBe(CATEGORIES[0].stages[0]);
    const firstWorld: Progress = Object.fromEntries(CATEGORIES[0].stages.map((i) => [i, record()]));
    expect(nextStageToPlay(firstWorld)).toBe(CATEGORIES[1].stages[0]);
    expect(nextStageInCategory(firstWorld, CATEGORIES[0].id)).toBe(CATEGORIES[0].stages.at(-1));
  });

  it('points at the very last stage when everything is cleared', () => {
    const all: Progress = Object.fromEntries(STAGES.map((_, i) => [i, record()]));
    expect(nextStageToPlay(all)).toBe(CATEGORIES.at(-1)!.stages.at(-1));
  });
});

describe('stars and treasures', () => {
  it('counts all stars when everything is perfect', () => {
    const all: Progress = Object.fromEntries(
      STAGES.map((_, i) => [i, record({ allBananas: true, noHit: true, treasure: true })]),
    );
    expect(totalStars(all)).toBe(MAX_STARS);
    expect(categoryStars(all, CATEGORIES[0].id)).toBe(CATEGORIES[0].stages.length * 3);
    expect(treasureWorlds(all)).toEqual(CATEGORIES.map((c) => c.id));
  });

  it('needs every treasure of a world for the world bonus', () => {
    const stages = CATEGORIES[0].stages;
    const allButOne: Progress = Object.fromEntries(stages.slice(1).map((i) => [i, record({ treasure: true })]));
    expect(treasureWorlds(allButOne)).toEqual([]);
  });
});

describe('bestBananas (the shop wallet\'s income)', () => {
  it('keeps the most bananas of one clear, so replays only add new ones', () => {
    let p = recordStageClear({}, summary(0, { bananasCollected: 7, bananasTotal: 21 }));
    expect(p[0].bestBananas).toBe(7);
    p = recordStageClear(p, summary(0, { bananasCollected: 5, bananasTotal: 21 }));
    expect(p[0].bestBananas).toBe(7);
    p = recordStageClear(p, summary(0, { bananasCollected: 12, bananasTotal: 21 }));
    expect(p[0].bestBananas).toBe(12);
  });

  it('never counts more bananas than the stage holds', () => {
    const p = recordStageClear({}, summary(0, { bananasCollected: 9999 }));
    expect(p[0].bestBananas).toBe(stageBananaCount(0));
    expect(sanitizeProgress({ 0: record({ bestBananas: 9999 }) })[0].bestBananas).toBe(stageBananaCount(0));
    expect(sanitizeProgress({ 0: record({ bestBananas: -3 }) })[0].bestBananas).toBe(0);
  });

  it('migrates old saves: a banana star counts as every banana, otherwise none', () => {
    const old = { 0: { cleared: true, allBananas: true }, 1: { cleared: true, allBananas: false } };
    const p = sanitizeProgress(old);
    expect(p[0].bestBananas).toBe(stageBananaCount(0));
    expect(p[1].bestBananas).toBe(0);
  });

  it('merges two saves by the higher count', () => {
    const merged = mergeProgress({ 0: record({ bestBananas: 4 }) }, { 0: record({ bestBananas: 9 }), 2: record({ bestBananas: 3 }) });
    expect(merged[0].bestBananas).toBe(9);
    expect(merged[2].bestBananas).toBe(3);
  });
});
