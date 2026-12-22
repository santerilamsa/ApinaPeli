/** Look and sound of a 3D world: sky, fog, light, textures and decoration. */
export type ThemeId = 'jungle' | 'temple';

export interface Theme3D {
  id: ThemeId;
  sky: [string, string, string];
  fog: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sun: number;
  sunIntensity: number;
  wall: 'jungle' | 'temple';
  ground: 'sand' | 'tile';
  trim: number;
  abyss: number;
  /** Key for soundFX.setMusic. */
  music: string;
  crab: [number, number];
}

export const THEMES: Record<ThemeId, Theme3D> = {
  jungle: {
    id: 'jungle',
    sky: ['#4aa8d8', '#9ad8d0', '#d6efc8'],
    fog: 0xa6dccb,
    fogNear: 28,
    fogFar: 85,
    hemiSky: 0xd4f1e0,
    hemiGround: 0x6b5a3a,
    hemiIntensity: 1.25,
    sun: 0xfff0d0,
    sunIntensity: 2.3,
    wall: 'jungle',
    ground: 'sand',
    trim: 0x3f9a3c,
    abyss: 0x1f4d2b,
    music: 'jungle',
    crab: [0xd8372a, 0x9c2218],
  },
  temple: {
    id: 'temple',
    sky: ['#2a2036', '#7a4a3a', '#d89a58'],
    fog: 0xb27a48,
    fogNear: 22,
    fogFar: 70,
    hemiSky: 0xffd9a8,
    hemiGround: 0x5a3a22,
    hemiIntensity: 1.35,
    sun: 0xffc880,
    sunIntensity: 2.0,
    wall: 'temple',
    ground: 'tile',
    trim: 0x2f8f5a,
    abyss: 0x1a0f0a,
    music: 'temple',
    crab: [0x2a6fd8, 0x173f85],
  },
};
