/**
 * Daily challenge: one generated stage per day, the same for every player.
 *
 * The day is the UTC date (so everyone shares it), turned into the generator
 * seed. The weekday picks the difficulty. The stage is built in the browser
 * with the same generator (and jump checks) as the fixed stages.
 */
import { GenSpec, generateStage, Tier, worldHeightFor } from './generator';
import { THEMES, ThemeKey } from './themes';
import { StageDefinition } from './types';

export interface DailyInfo {
  /** UTC date as YYYYMMDD, e.g. "20261117". Also the leaderboard id. */
  key: string;
  tier: Tier;
  stage: StageDefinition;
}

/** Each difficulty has its own world (and boss), like the categories. */
const THEMES_BY_TIER: Record<'medium' | 'hard' | 'expert', ThemeKey[]> = {
  medium: ['swampMist', 'swampDusk', 'swampBog', 'swampRain', 'swampNight'],
  hard: ['mountainDawn', 'mountainCliff', 'mountainStorm', 'mountainSky', 'mountainPeak'],
  expert: ['templeGate', 'templeHall', 'templeDeep', 'templeEmber', 'templeMoon'],
};
const BOSS_BY_TIER: Record<'medium' | 'hard' | 'expert', string> = {
  medium: 'Daily Croc',
  hard: 'Daily Eagle',
  expert: 'Daily Golem',
};
/** Sunday..Saturday (UTC weekday). */
const TIER_BY_WEEKDAY: Tier[] = ['medium', 'medium', 'hard', 'medium', 'hard', 'medium', 'expert'];

export function dailyKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** Milliseconds until the next daily stage (UTC midnight). */
export function msUntilNextDaily(now: Date = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return next - now.getTime();
}

let cache: DailyInfo | null = null;

/** Today's stage (built once per day and cached). */
export function getDaily(now: Date = new Date()): DailyInfo {
  const key = dailyKey(now);
  if (cache && cache.key === key) return cache;

  const seed = Number(key);
  const tier = TIER_BY_WEEKDAY[now.getUTCDay()];
  const tierKey = tier as 'medium' | 'hard' | 'expert';
  const themes = THEMES_BY_TIER[tierKey];
  const theme = themes[seed % themes.length];
  const boss = { name: BOSS_BY_TIER[tierKey], variant: 'jade' };
  const hp = tier === 'medium' ? 4 : tier === 'hard' ? 5 : 6;
  const speedScale = tier === 'medium' ? 1.05 : tier === 'hard' ? 1.2 : 1.3;

  // The generator can occasionally fail to place a block for a seed; try the next ones.
  for (let attempt = 0; attempt < 20; attempt++) {
    const spec: GenSpec = {
      id: 1000,
      seed: seed * 31 + attempt,
      name: 'Daily Challenge',
      subtitle: 'A new stage every day',
      difficulty: tier,
      theme,
      kind: tier === 'medium' ? 'earth' : 'stone',
      tier,
      // Hard days have wider gaps, so fewer blocks keep the length similar.
      blocks: tier === 'hard' ? 8 : 9,
      boss: { ...boss, speedScale, hp },
    };
    try {
      const { stage } = generateStage(spec, worldHeightFor(tier));
      const { theme: themeKey, ...rest } = stage;
      cache = { key, tier, stage: { ...rest, theme: THEMES[themeKey] } as StageDefinition };
      return cache;
    } catch {
      // next attempt
    }
  }
  throw new Error('Could not build the daily stage');
}

// ---- Today's best on this device ----
const DAILY_KEY = 'canopy_dash_daily_v1';

export function loadDailyBest(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(DAILY_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { key?: string; best?: number };
    return v.key === key && typeof v.best === 'number' ? v.best : null;
  } catch {
    return null;
  }
}

export function saveDailyBest(key: string, score: number): void {
  const prev = loadDailyBest(key);
  if (prev !== null && prev >= score) return;
  try {
    window.localStorage.setItem(DAILY_KEY, JSON.stringify({ key, best: score }));
  } catch {
    // ignore
  }
}
