import { describe, expect, it } from 'vitest';
import { STAGES } from './levels';
import { isOutfitUnlocked, OUTFITS } from './outfits';
import { Progress, recordStageClear, stageBananaCount } from './progress';
import {
  bananasEarned,
  bananasSpent,
  buyItem,
  isShopItem,
  mergeOwned,
  sanitizeOwned,
  SHOP_ITEMS,
  walletBalance,
} from './shop';
import { StageSummary } from './types';

function clear(progress: Progress, stageIndex: number, bananas: number): Progress {
  const s: StageSummary = {
    stageIndex,
    stageName: 'Test',
    score: 0,
    stageScore: 0,
    bananasCollected: bananas,
    bananasTotal: stageBananaCount(stageIndex),
    heartsRemaining: 3,
    hitsTaken: 1,
    elapsedSeconds: 60,
    timeMs: 60000,
    timeTrial: false,
  };
  return recordStageClear(progress, s);
}

/** A save with every banana of every stage. */
function richSave(): Progress {
  let p: Progress = {};
  for (let i = 0; i < STAGES.length; i++) p = clear(p, i, 9999);
  return p;
}

describe('shop catalogue', () => {
  it('sells a few outfits, each with a positive price and a short id (leaderboard rules allow 16 chars)', () => {
    expect(SHOP_ITEMS.length).toBeGreaterThanOrEqual(3);
    for (const o of SHOP_ITEMS) {
      expect(o.price).toBeGreaterThan(0);
      expect(o.id.length).toBeLessThanOrEqual(16);
      expect(o.world).toBeUndefined();
    }
  });

  it('lists items cheapest first', () => {
    const prices = SHOP_ITEMS.map((o) => o.price!);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('can buy everything once every banana is collected', () => {
    const total = SHOP_ITEMS.reduce((s, o) => s + o.price!, 0);
    expect(bananasEarned(richSave())).toBeGreaterThanOrEqual(total);
  });

  it('keeps star and treasure outfits out of the shop', () => {
    expect(isShopItem('classic')).toBe(false);
    expect(isShopItem('golden')).toBe(false);
    expect(isShopItem('explorer')).toBe(false);
    expect(isShopItem('nonsense')).toBe(false);
  });
});

describe('banana wallet', () => {
  it('starts empty', () => {
    expect(walletBalance({}, [])).toBe(0);
  });

  it('earns the best clear of each stage, not every replay', () => {
    let p = clear({}, 0, 10);
    p = clear(p, 0, 10);
    p = clear(p, 0, 10);
    expect(bananasEarned(p)).toBe(10);
    p = clear(p, 0, 15);
    p = clear(p, 1, 4);
    expect(bananasEarned(p)).toBe(19);
  });

  it('spends the price of bought items', () => {
    const [a, b] = SHOP_ITEMS;
    expect(bananasSpent([a.id, b.id])).toBe(a.price! + b.price!);
    expect(walletBalance(richSave(), [a.id])).toBe(bananasEarned(richSave()) - a.price!);
  });

  it('never goes below zero', () => {
    expect(walletBalance({}, SHOP_ITEMS.map((o) => o.id))).toBe(0);
  });
});

describe('buyItem', () => {
  const cheapest = SHOP_ITEMS[0];

  it('buys an affordable item and unlocks it in the wardrobe', () => {
    const p = richSave();
    const r = buyItem(p, [], cheapest.id);
    expect(r).toEqual({ ok: true, owned: [cheapest.id] });
    expect(isOutfitUnlocked(cheapest.id, 0, [], false, r.ok ? r.owned : [])).toBe(true);
  });

  it('refuses when the wallet is short', () => {
    expect(buyItem(clear({}, 0, 1), [], cheapest.id)).toEqual({ ok: false, reason: 'tooPoor' });
  });

  it('refuses a second purchase of the same item', () => {
    expect(buyItem(richSave(), [cheapest.id], cheapest.id)).toEqual({ ok: false, reason: 'owned' });
  });

  it('refuses outfits that are not for sale', () => {
    expect(buyItem(richSave(), [], 'golden')).toEqual({ ok: false, reason: 'notForSale' });
  });

  it('counts earlier purchases against the balance', () => {
    // Exactly enough for the cheapest item, twice over minus one banana.
    let p: Progress = {};
    let need = cheapest.price! * 2 - 1;
    for (let i = 0; need > 0; i++) {
      const n = Math.min(need, stageBananaCount(i));
      p = clear(p, i, n);
      need -= n;
    }
    const first = buyItem(p, [], cheapest.id);
    expect(first.ok).toBe(true);
    const second = SHOP_ITEMS.find((o) => o.price === cheapest.price && o.id !== cheapest.id);
    if (second && first.ok) expect(buyItem(p, first.owned, second.id).ok).toBe(false);
    expect(walletBalance(p, first.ok ? first.owned : [])).toBe(cheapest.price! - 1);
  });
});

describe('shop items stay locked until bought', () => {
  it('needs ownership, not stars', () => {
    for (const o of SHOP_ITEMS) {
      expect(isOutfitUnlocked(o.id, 9999, [])).toBe(false);
      expect(isOutfitUnlocked(o.id, 0, [], false, [o.id])).toBe(true);
    }
  });

  it('leaves star and treasure unlocks as they were', () => {
    const star = OUTFITS.find((o) => o.id === 'ocean')!;
    expect(isOutfitUnlocked('ocean', star.stars, [])).toBe(true);
    expect(isOutfitUnlocked('ocean', star.stars - 1, [])).toBe(false);
    expect(isOutfitUnlocked('explorer', 0, ['easy'])).toBe(true);
    expect(isOutfitUnlocked('explorer', 999, [])).toBe(false);
  });
});

describe('owned items in saves', () => {
  it('reads old saves without a shop list as nothing bought', () => {
    for (const junk of [undefined, null, 42, 'party', {}]) expect(sanitizeOwned(junk)).toEqual([]);
  });

  it('drops unknown, duplicate and non-shop ids', () => {
    const id = SHOP_ITEMS[0].id;
    expect(sanitizeOwned([id, id, 'golden', 'hacker', 7])).toEqual([id]);
  });

  it('merges two devices as the union', () => {
    const [a, b, c] = SHOP_ITEMS.map((o) => o.id);
    expect(mergeOwned([a, b], [b, c])).toEqual([a, b, c]);
  });
});
