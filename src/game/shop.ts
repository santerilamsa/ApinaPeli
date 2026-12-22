/**
 * Tähtikauppa: outfits bought with bananas.
 *
 * The banana wallet keeps no counter of its own. Its income is the sum of each
 * stage's best banana count (StageRecord.bestBananas), so replaying a stage only
 * pays for bananas never collected there before, and farming one stage stops
 * paying once its record is full. Its spending is the price of every item
 * bought. Both halves merge without loss between devices (best counts take
 * the higher, bought items the union), so the cloud save only needs the list
 * of bought items.
 */
import { getOutfit, Outfit, OUTFITS, OutfitId } from './outfits';
import { getStageRecord, Progress } from './progress';
import { STAGES } from './levels';

/** Outfits sold in the shop, cheapest first. */
export const SHOP_ITEMS: Outfit[] = OUTFITS.filter((o) => o.price !== undefined).sort(
  (a, b) => (a.price ?? 0) - (b.price ?? 0)
);

export function isShopItem(id: string): id is OutfitId {
  return SHOP_ITEMS.some((o) => o.id === id);
}

/** Every banana of every stage: the most the wallet can ever earn. */
export const MAX_BANANAS = STAGES.reduce((sum, s) => sum + s.bananas.length, 0);

/** Bananas earned: each stage's best clear. */
export function bananasEarned(progress: Progress): number {
  return STAGES.reduce((sum, _, i) => sum + getStageRecord(progress, i).bestBananas, 0);
}

/** Bananas spent on the items in `owned`. */
export function bananasSpent(owned: readonly OutfitId[]): number {
  return owned.reduce((sum, id) => sum + (getOutfit(id).price ?? 0), 0);
}

/** Bananas left to spend; `from3d` are the ones found in the 3D levels (never below zero, e.g. after merging two devices' purchases). */
export function walletBalance(progress: Progress, owned: readonly OutfitId[], from3d = 0): number {
  return Math.max(0, bananasEarned(progress) + from3d - bananasSpent(owned));
}

export type BuyResult =
  | { ok: true; owned: OutfitId[] }
  | { ok: false; reason: 'notForSale' | 'owned' | 'tooPoor' };

/** Pure: buys `id` if it is for sale, not owned yet and affordable. */
export function buyItem(progress: Progress, owned: readonly OutfitId[], id: OutfitId, from3d = 0): BuyResult {
  const item = getOutfit(id);
  if (item.id !== id || item.price === undefined) return { ok: false, reason: 'notForSale' };
  if (owned.includes(id)) return { ok: false, reason: 'owned' };
  if (walletBalance(progress, owned, from3d) < item.price) return { ok: false, reason: 'tooPoor' };
  return { ok: true, owned: [...owned, id] };
}

/** Turns untrusted data (localStorage, cloud save) into a list of bought shop items. */
export function sanitizeOwned(raw: unknown): OutfitId[] {
  if (!Array.isArray(raw)) return [];
  const out: OutfitId[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && isShopItem(v) && !out.includes(v)) out.push(v);
  }
  return out;
}

/** Items bought on either device. */
export function mergeOwned(a: readonly OutfitId[], b: readonly OutfitId[]): OutfitId[] {
  return sanitizeOwned([...a, ...b]);
}

const SHOP_KEY = 'canopy_dash_shop_v1';

export function loadOwned(): OutfitId[] {
  try {
    const raw = window.localStorage.getItem(SHOP_KEY);
    return raw ? sanitizeOwned(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

export function saveOwned(owned: readonly OutfitId[]): void {
  try {
    window.localStorage.setItem(SHOP_KEY, JSON.stringify(owned));
  } catch {
    // ignore
  }
}
