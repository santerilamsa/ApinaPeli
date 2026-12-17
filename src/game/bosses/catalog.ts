/**
 * Which boss each world gets, how big it is, and boss tuning shared by the AIs.
 */
import { BossSpecies, BossStyle } from '../types';

// Boss fight
/** How long the boss flinches after a stomp before leaping away. */
export const BOSS_HURT_TIME = 0.35;

/** After a stomp, head landings only bounce off for this long (no chain stomps). */
export const BOSS_STOMP_GUARD = 1.2;

export const BOSS_SPEEDUP_PER_HIT = 0.1;

export const SHOCKWAVE_SPEED = 360;

export const SHOCKWAVE_HEIGHT = 26;

export const RAIN_FALL_HEIGHT = 560;

type BossAttack = 'banana' | 'fist' | 'leap' | 'charge' | 'rain';

/** Attack order per style; storm bosses switch to the second list at half health. */
export const BOSS_PATTERNS: Record<BossStyle, { normal: BossAttack[]; phase2?: BossAttack[] }> = {
  // Easy: readable throws and hops
  thrower: { normal: ['banana', 'leap', 'banana', 'fist'] },
  // Medium: charges and shockwave landings
  brawler: { normal: ['charge', 'leap', 'banana', 'leap', 'fist'] },
  // Hard: brawler moves, then coconut rain in phase 2
  storm: {
    normal: ['leap', 'charge', 'banana', 'leap', 'fist'],
    phase2: ['rain', 'leap', 'charge', 'rain', 'leap', 'fist'],
  },
};

/** One creature per category; the daily challenge follows its difficulty. */
export const SPECIES_BY_CATEGORY: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', BossSpecies> = {
  easy: 'gorilla',
  medium: 'croc',
  hard: 'eagle',
  expert: 'golem',
  legend: 'serpent',
  mythic: 'mammoth',
  climb: 'bee',
  dark: 'bigbat',
  water: 'octopus',
};

export const BOSS_SIZE: Record<BossSpecies, { w: number; h: number }> = {
  gorilla: { w: 68, h: 74 },
  croc: { w: 150, h: 40 },
  eagle: { w: 96, h: 56 },
  golem: { w: 96, h: 140 },
  serpent: { w: 160, h: 46 },
  mammoth: { w: 150, h: 112 },
  bee: { w: 92, h: 64 },
  bigbat: { w: 120, h: 70 },
  octopus: { w: 130, h: 120 },
};

/** Eagle cruising height above the floor: out of reach of a double jump from the floor. */
export const EAGLE_CRUISE = 330;

/** Honey puddles (queen bee): how long they last, how much they slow the monkey. */
export const HONEY_LIFE = 5;

export const HONEY_SLOW = 0.45;

export const HONEY_JUMP = 0.8;

/** Seconds the lights stay dim after the great bat screeches. */
export const SCREECH_DARK = 3.2;

export const STYLE_BY_CATEGORY: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', BossStyle> = {
  easy: 'thrower',
  medium: 'brawler',
  hard: 'storm',
  expert: 'storm',
  legend: 'storm',
  mythic: 'storm',
  climb: 'storm',
  dark: 'storm',
  water: 'storm',
};
