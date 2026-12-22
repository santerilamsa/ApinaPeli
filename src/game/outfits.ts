/**
 * Monkey outfits, unlocked by total stars, by finding every hidden treasure of a
 * world, or bought with bananas in the shop. The choice is saved on the device
 * (and in the cloud save when signed in) and sent along with leaderboard
 * results so others can see it.
 */
export type OutfitId =
  | 'classic'
  | 'ocean'
  | 'leaf'
  | 'shades'
  | 'pirate'
  | 'crown'
  | 'golden'
  | 'cosmic'
  | 'explorer'
  | 'frog'
  | 'climber'
  | 'pharaoh'
  | 'magma'
  | 'frost'
  | 'bee'
  | 'miner'
  | 'diver'
  // Boss rush reward
  | 'champion'
  // Shop outfits, bought with bananas (see shop.ts)
  | 'party'
  | 'tophat'
  | 'cowboy'
  | 'wizard'
  | 'angel';

export type Accessory = 'leaf' | 'shades' | 'pirate' | 'crown' | 'sparkle' | 'safari' | 'frog' | 'beanie' | 'pharaoh' | 'flame' | 'earmuffs' | 'antennae' | 'lamp' | 'snorkel' | 'laurel' | 'partyhat' | 'tophat' | 'cowboy' | 'wizard' | 'halo';

/** World (category) whose five treasures unlock an outfit. */
export type TreasureWorld = 'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water';

export interface Outfit {
  id: OutfitId;
  /** Stars needed to unlock. */
  stars: number;
  /** If set, unlocked by finding all treasures of this world instead of by stars. */
  world?: TreasureWorld;
  /** If set, unlocked by winning the boss rush instead of by stars. */
  rush?: true;
  /** If set, bought in the shop for this many bananas instead (see shop.ts). */
  price?: number;
  fur: string;
  furLight: string;
  band: string;
  bandShade: string;
  accessory?: Accessory;
}

export const OUTFITS: Outfit[] = [
  { id: 'classic', stars: 0, fur: '#7C4425', furLight: '#F3C99F', band: '#DC2626', bandShade: '#991B1B' },
  { id: 'ocean', stars: 5, fur: '#7C4425', furLight: '#F3C99F', band: '#2563EB', bandShade: '#1E3A8A' },
  { id: 'leaf', stars: 10, fur: '#7C4425', furLight: '#F3C99F', band: '#16A34A', bandShade: '#14532D', accessory: 'leaf' },
  { id: 'shades', stars: 15, fur: '#6B3A1F', furLight: '#F3C99F', band: '#F97316', bandShade: '#9A3412', accessory: 'shades' },
  { id: 'pirate', stars: 25, fur: '#5B3A24', furLight: '#EBC39A', band: '#1F2937', bandShade: '#111827', accessory: 'pirate' },
  { id: 'crown', stars: 35, fur: '#7C4425', furLight: '#F3C99F', band: '#7C3AED', bandShade: '#4C1D95', accessory: 'crown' },
  { id: 'golden', stars: 45, fur: '#B7791F', furLight: '#FDE68A', band: '#F8FAFC', bandShade: '#CBD5E1', accessory: 'crown' },
  { id: 'cosmic', stars: 60, fur: '#5B21B6', furLight: '#DDD6FE', band: '#22D3EE', bandShade: '#0E7490', accessory: 'sparkle' },
  // Treasure outfits: every hidden idol of a world
  { id: 'explorer', stars: 0, world: 'easy', fur: '#7C4425', furLight: '#F3C99F', band: '#A16207', bandShade: '#713F12', accessory: 'safari' },
  { id: 'frog', stars: 0, world: 'medium', fur: '#6B4423', furLight: '#E9C79C', band: '#15803D', bandShade: '#14532D', accessory: 'frog' },
  { id: 'climber', stars: 0, world: 'hard', fur: '#7C4425', furLight: '#F3C99F', band: '#F8FAFC', bandShade: '#CBD5E1', accessory: 'beanie' },
  { id: 'pharaoh', stars: 0, world: 'expert', fur: '#8A5A2B', furLight: '#F6D7A7', band: '#1D4ED8', bandShade: '#1E3A8A', accessory: 'pharaoh' },
  { id: 'magma', stars: 0, world: 'legend', fur: '#3F1D14', furLight: '#F59E0B', band: '#F97316', bandShade: '#9A3412', accessory: 'flame' },
  { id: 'frost', stars: 0, world: 'mythic', fur: '#E7E5E4', furLight: '#F8FAFC', band: '#38BDF8', bandShade: '#0369A1', accessory: 'earmuffs' },
  { id: 'bee', stars: 0, world: 'climb', fur: '#7C4425', furLight: '#F3C99F', band: '#FACC15', bandShade: '#1C1917', accessory: 'antennae' },
  { id: 'miner', stars: 0, world: 'dark', fur: '#6B4423', furLight: '#E9C79C', band: '#475569', bandShade: '#1E293B', accessory: 'lamp' },
  { id: 'diver', stars: 0, world: 'water', fur: '#7C4425', furLight: '#F3C99F', band: '#0EA5E9', bandShade: '#0369A1', accessory: 'snorkel' },
  // Boss rush reward
  { id: 'champion', stars: 0, rush: true, fur: '#4A2511', furLight: '#F3C99F', band: '#B91C1C', bandShade: '#7F1D1D', accessory: 'laurel' },
  // Shop outfits: bought with bananas
  { id: 'party', stars: 0, price: 100, fur: '#7C4425', furLight: '#F3C99F', band: '#EC4899', bandShade: '#9D174D', accessory: 'partyhat' },
  { id: 'tophat', stars: 0, price: 250, fur: '#6B3A1F', furLight: '#F3C99F', band: '#1F2937', bandShade: '#030712', accessory: 'tophat' },
  { id: 'cowboy', stars: 0, price: 450, fur: '#8A5A2B', furLight: '#F6D7A7', band: '#B91C1C', bandShade: '#7F1D1D', accessory: 'cowboy' },
  { id: 'wizard', stars: 0, price: 800, fur: '#57534E', furLight: '#E7E5E4', band: '#4338CA', bandShade: '#312E81', accessory: 'wizard' },
  { id: 'angel', stars: 0, price: 1400, fur: '#F5F5F4', furLight: '#FFFBEB', band: '#FDE68A', bandShade: '#CA8A04', accessory: 'halo' },
];

export function getOutfit(id: string | null | undefined): Outfit {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}

/**
 * Unlocked by stars, for treasure outfits by a finished world in `worlds`, for
 * the rush outfit by a rush win, and for shop outfits by having bought them (`owned`).
 */
export function isOutfitUnlocked(
  id: OutfitId,
  stars: number,
  worlds: readonly TreasureWorld[] = [],
  rushWon = false,
  owned: readonly OutfitId[] = []
): boolean {
  const o = getOutfit(id);
  if (o.rush) return rushWon;
  if (o.price !== undefined) return owned.includes(o.id);
  return o.world ? worlds.includes(o.world) : o.stars <= stars;
}

const OUTFIT_KEY = 'canopy_dash_outfit_v1';
const CHANGED_KEY = 'canopy_dash_outfit_changed_v1';

/** The 3D page has no cloud save of its own: it marks a new choice, and the next sync keeps it. */
export function markOutfitChanged(changed: boolean): void {
  try {
    if (changed) window.localStorage.setItem(CHANGED_KEY, '1');
    else window.localStorage.removeItem(CHANGED_KEY);
  } catch {
    // ignore
  }
}

export function outfitChanged(): boolean {
  try {
    return window.localStorage.getItem(CHANGED_KEY) === '1';
  } catch {
    return false;
  }
}

export function loadOutfit(): OutfitId {
  try {
    return getOutfit(window.localStorage.getItem(OUTFIT_KEY)).id;
  } catch {
    return 'classic';
  }
}

export function saveOutfit(id: OutfitId): void {
  try {
    window.localStorage.setItem(OUTFIT_KEY, id);
  } catch {
    // ignore
  }
}
