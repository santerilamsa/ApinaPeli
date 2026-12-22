import { describe, expect, it } from 'vitest';
import { buyItem, walletBalance } from '../game/shop';
import { LEVELS } from './level';
import { bananas3d, bossWorlds, levelStars, levelTotals, maxBananas3d, stars3d } from './rewards';

const full = (id: number) => ({ time: 50, ...levelTotals(id) });

describe('rewards of the 3D levels', () => {
  it('gives up to three stars', () => {
    const totals = { bananas: 50, crates: 6 };
    expect(levelStars(undefined, totals)).toBe(0);
    expect(levelStars({ time: 9, bananas: 0, crates: 0 }, totals)).toBe(1);
    expect(levelStars({ time: 9, bananas: 40, crates: 0 }, totals)).toBe(2);
    expect(levelStars({ time: 9, bananas: 40, crates: 6 }, totals)).toBe(3);
  });

  it('counts only what the levels hold', () => {
    const id = LEVELS[0].id;
    expect(bananas3d({ [id]: { time: 1, bananas: 99999, crates: 0 } })).toBe(levelTotals(id).bananas);
    expect(stars3d({ [id]: full(id) })).toBe(3);
    expect(bananas3d({ 9999: { time: 1, bananas: 5, crates: 0 } })).toBe(0);
  });

  it('gives the outfit of a world for its boss, one for each of the nine', () => {
    expect(bossWorlds({ [LEVELS[0].id]: full(LEVELS[0].id) })).toEqual([]);
    expect(bossWorlds({ [LEVELS[4].id]: full(LEVELS[4].id) })).toEqual(['easy']);
    const all = Object.fromEntries(LEVELS.map((l) => [l.id, full(l.id)]));
    expect(new Set(bossWorlds(all)).size).toBe(9);
  });

  it('pays enough for the shop, and the shop takes the bananas', () => {
    expect(maxBananas3d()).toBeGreaterThan(1500);
    expect(walletBalance({}, [], 120)).toBe(120);
    expect(buyItem({}, [], 'party')).toEqual({ ok: false, reason: 'tooPoor' });
    expect(buyItem({}, [], 'party', 120)).toEqual({ ok: true, owned: ['party'] });
    expect(walletBalance({}, ['party'], 120)).toBe(20);
  });
});
