/**
 * What the 3D levels pay: bananas for the shop and stars and beaten bosses for the
 * wardrobe. Everything is worked out from the saved best results, so playing the same
 * level again pays only for what was not found before.
 */
import type { TreasureWorld } from '../game/outfits';
import { LEVELS } from './level';
import type { LevelRecord, Records } from './records';
import type { ThemeId } from './themes3d';

export const WOOD_BANANAS = 1;
export const BANANA_CRATE_BANANAS = 5;
/** Share of the bananas needed for the banana star. */
export const BANANA_STAR = 0.8;
export const MAX_STARS_3D = LEVELS.length * 3;

export interface Totals {
  bananas: number;
  crates: number;
}

const cache = new Map<number, Totals>();

/** Everything there is to find in a level (bosses drop a few bananas more). */
export function levelTotals(id: number): Totals {
  let t = cache.get(id);
  if (!t) {
    const def = LEVELS.find((l) => l.id === id)?.build();
    t = def
      ? {
          bananas: def.bananas.length + def.crates.reduce((n, c) => n + (c.kind === 'banana' ? BANANA_CRATE_BANANAS : WOOD_BANANAS), 0),
          crates: def.crates.length,
        }
      : { bananas: 0, crates: 0 };
    cache.set(id, t);
  }
  return t;
}

/** One star for the goal, one for all crates and one for most of the bananas. */
export function levelStars(rec: LevelRecord | undefined, totals: Totals): number {
  if (!rec) return 0;
  return 1 + (rec.crates >= totals.crates ? 1 : 0) + (rec.bananas >= Math.ceil(totals.bananas * BANANA_STAR) ? 1 : 0);
}

const cleared = (records: Records) => LEVELS.filter((l) => records[l.id]);

export const stars3d = (records: Records): number => cleared(records).reduce((n, l) => n + levelStars(records[l.id], levelTotals(l.id)), 0);

/** Never more than the level holds, whatever an older version of it paid. */
export const bananas3d = (records: Records): number =>
  cleared(records).reduce((n, l) => n + Math.min(records[l.id].bananas, levelTotals(l.id).bananas), 0);

export const maxBananas3d = (): number => LEVELS.reduce((n, l) => n + levelTotals(l.id).bananas, 0);

const OUTFIT_WORLD: Record<ThemeId, TreasureWorld> = {
  jungle: 'easy',
  swamp: 'medium',
  mountain: 'hard',
  temple: 'expert',
  volcano: 'legend',
  ice: 'mythic',
  garden: 'climb',
  dark: 'dark',
  reef: 'water',
};

/** Worlds whose boss is beaten; each gives the outfit of that world. */
export const bossWorlds = (records: Records): TreasureWorld[] =>
  LEVELS.filter((l, i) => records[l.id] && LEVELS[i + 1]?.world !== l.world).map((l) => OUTFIT_WORLD[l.world]);
