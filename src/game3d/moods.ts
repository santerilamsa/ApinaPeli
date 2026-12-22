/** Each level of a world has its own time of day and weather, so no two look the same. */
import type { Theme3D, ThemeId } from './themes3d';

export type Mood = 'day' | 'mist' | 'sunset' | 'night' | 'storm';
const MOODS: Mood[] = ['day', 'mist', 'sunset', 'night', 'storm'];

export const moodOf = (n: number): Mood => MOODS[n % MOODS.length];

/** How strongly the mood shows; closed and glowing worlds keep more of their own colours. */
const STRENGTH: Record<ThemeId, number> = {
  jungle: 1, swamp: 0.85, mountain: 1, temple: 0.6, volcano: 0.45, ice: 0.85, garden: 1, dark: 0.55, reef: 0.55,
};

interface Look {
  sky: [number, number, number];
  fog: number;
  sun: number;
  hemi: number;
  /** Scales of the light and of how far one sees. */
  sunPower: number;
  hemiPower: number;
  far: number;
}

const LOOKS: Record<Exclude<Mood, 'day'>, Look> = {
  mist: { sky: [0xa8c4c8, 0xcfe0dc, 0xf2f0dc], fog: 0xd4e0d8, sun: 0xfff2d8, hemi: 0xe8f4f0, sunPower: 0.75, hemiPower: 1.15, far: 0.72 },
  sunset: { sky: [0x4a3a78, 0xe0705a, 0xffc070], fog: 0xe89a6a, sun: 0xff9a4a, hemi: 0xffc8a8, sunPower: 1.05, hemiPower: 0.85, far: 0.95 },
  night: { sky: [0x0a1030, 0x1c2c5c, 0x3a5080], fog: 0x24365e, sun: 0x9ab8ff, hemi: 0x7a94d0, sunPower: 0.6, hemiPower: 0.8, far: 0.85 },
  storm: { sky: [0x2a3038, 0x4c565e, 0x78828a], fog: 0x626e74, sun: 0xc8d4e0, hemi: 0xa8b4c0, sunPower: 0.6, hemiPower: 0.95, far: 0.8 },
};

/** The dark cave has no time of day: its levels glow in different colours. */
const CAVE: Record<Exclude<Mood, 'day'>, number> = { mist: 0x2a7a5a, sunset: 0x8a3a5a, night: 0x5a3a9a, storm: 0x8a5a2a };

export function mixColor(a: number, b: number, k: number): number {
  const ch = (shift: number) => Math.round(((a >> shift) & 255) + (((b >> shift) & 255) - ((a >> shift) & 255)) * k);
  return (ch(16) << 16) | (ch(8) << 8) | ch(0);
}

const css = (c: number) => `#${c.toString(16).padStart(6, '0')}`;
const num = (c: string) => parseInt(c.slice(1), 16);

export function withMood(t: Theme3D, mood: Mood): Theme3D {
  if (mood === 'day') return t;
  const k = STRENGTH[t.id];
  if (t.id === 'dark') {
    const c = CAVE[mood];
    return {
      ...t,
      sky: [t.sky[0], css(mixColor(num(t.sky[1]), c, 0.18)), css(mixColor(num(t.sky[2]), c, 0.35))],
      fog: mixColor(t.fog, c, 0.1),
      hemiSky: mixColor(t.hemiSky, c, k),
      sun: mixColor(t.sun, c, k),
      trim: mixColor(t.trim, c, k),
    };
  }
  const l = LOOKS[mood];
  const scale = (v: number) => 1 + (v - 1) * k;
  return {
    ...t,
    sky: t.sky.map((c, i) => css(mixColor(num(c), l.sky[i], 0.85 * k))) as Theme3D['sky'],
    fog: mixColor(t.fog, l.fog, 0.85 * k),
    fogNear: t.fogNear * scale(l.far),
    fogFar: t.fogFar * scale(l.far),
    sun: mixColor(t.sun, l.sun, 0.85 * k),
    sunIntensity: t.sunIntensity * scale(l.sunPower),
    hemiSky: mixColor(t.hemiSky, l.hemi, 0.8 * k),
    hemiIntensity: t.hemiIntensity * scale(l.hemiPower),
  };
}

/** Rain falls in the storms of these worlds. */
export const RAINY: ThemeId[] = ['jungle', 'swamp', 'garden', 'mountain'];
