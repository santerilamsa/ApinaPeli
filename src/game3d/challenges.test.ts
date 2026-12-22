import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadStats } from '../game/achievements';
import { getDaily3d, isRushOpen, loadDailyTime, loadRushBest, RUSH_LEVELS, saveDailyTime, saveRushWin, worldsTried } from './challenges';
import { LEVELS } from './level';

const day = (n: number) => new Date(Date.UTC(2026, 11, 22 + n, 12));

describe('3D challenges', () => {
  const before = (globalThis as { window?: unknown }).window;
  beforeEach(() => {
    const store = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) },
    };
  });
  afterEach(() => {
    (globalThis as { window?: unknown }).window = before;
  });

  it('gives everyone the same level for a day and a new one the next day', () => {
    const [a, b, next] = [getDaily3d(day(0)), getDaily3d(day(0)), getDaily3d(day(1))];
    expect(JSON.stringify(a.entry.build())).toBe(JSON.stringify(b.entry.build()));
    expect(next.world).not.toBe(a.world);
    // The same world comes back after nine days with another layout
    const later = getDaily3d(day(9));
    expect(later.world).toBe(a.world);
    expect(JSON.stringify(later.entry.build())).not.toBe(JSON.stringify(a.entry.build()));
    expect(a.entry.build().boss).toBeUndefined();
  });

  it('keeps the best time of the day and counts the day once', () => {
    expect(saveDailyTime('20261222', 60)).toBe(true);
    expect(saveDailyTime('20261222', 70)).toBe(false);
    expect(loadDailyTime('20261222')).toBe(60);
    expect(loadDailyTime('20261223')).toBeNull();
    expect(loadStats().dailyDays).toEqual(['20261222']);
  });

  it('has nine fights and opens when every world has a cleared level', () => {
    expect(RUSH_LEVELS).toHaveLength(9);
    for (const i of RUSH_LEVELS) expect(LEVELS[i].build().boss).toBeDefined();
    const rec = { time: 50, bananas: 0, crates: 0 };
    const firsts = Object.fromEntries(LEVELS.filter((l) => l.number === 0).map((l) => [l.id, rec]));
    expect(isRushOpen(firsts)).toBe(true);
    expect(worldsTried({ 1: rec, 2: rec })).toBe(1);
    expect(isRushOpen({ 1: rec })).toBe(false);
  });

  it('keeps the fastest rush and counts the wins', () => {
    expect(loadRushBest()).toBe(0);
    expect(saveRushWin(300_000)).toBe(true);
    expect(saveRushWin(320_000)).toBe(false);
    expect(loadRushBest()).toBe(300_000);
    expect(loadStats().rushClears).toBe(2);
  });
});
