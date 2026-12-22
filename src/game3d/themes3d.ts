/** Look, feel and sound of the nine 3D worlds (same worlds as the 2D game). */
import type { GroundStyle, WallStyle } from './models';
import type { Mods } from './player';
import { NO_MODS } from './player';

export type ThemeId = 'jungle' | 'swamp' | 'mountain' | 'temple' | 'volcano' | 'ice' | 'garden' | 'dark' | 'reef';

export type DecorKind = 'trees' | 'bushes' | 'dead' | 'rocks' | 'pines' | 'crystals' | 'coral' | 'clouds' | 'torches';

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
  wall: WallStyle;
  ground: GroundStyle;
  trim: number;
  abyss: number;
  /** Makes the pit floor glow (lava). */
  abyssGlow: number;
  /** Key for soundFX.setMusic. */
  music: string;
  crab: [number, number];
  /** Base, spike and tip colours of the spike strips. */
  spike: [number, number, number];
  decor: DecorKind[];
  /** Colour for crystals and coral. */
  accent: number;
  /** Height of the walls of generated levels (0 = open air). */
  wallHeight: number;
  mods: Mods;
}

const base = {
  abyssGlow: 0x000000,
  mods: NO_MODS,
  wallHeight: 0,
  accent: 0xffffff,
};

export const THEMES: Record<ThemeId, Theme3D> = {
  jungle: {
    ...base,
    id: 'jungle',
    sky: ['#3f9ad0', '#8fcfc4', '#e8e6a8'],
    fog: 0xbcc68a,
    fogNear: 18,
    fogFar: 78,
    hemiSky: 0xc8e6c8,
    hemiGround: 0x5a4424,
    hemiIntensity: 0.95,
    sun: 0xffdc9a,
    sunIntensity: 3.1,
    wall: 'jungle',
    ground: 'sand',
    trim: 0x3f9a3c,
    abyss: 0x1f4d2b,
    music: 'jungle',
    crab: [0xd8372a, 0x9c2218],
    spike: [0x4a4036, 0xcfc8b8, 0xc0392b],
    decor: ['trees', 'bushes'],
  },
  swamp: {
    ...base,
    id: 'swamp',
    sky: ['#5c6b5a', '#8fa38a', '#c2cdb0'],
    fog: 0x93a58a,
    fogNear: 16,
    fogFar: 58,
    hemiSky: 0xcfe0c0,
    hemiGround: 0x4a4a2a,
    hemiIntensity: 1.1,
    sun: 0xe8f0c0,
    sunIntensity: 1.5,
    wall: 'swamp',
    ground: 'mud',
    trim: 0x4f7a2f,
    abyss: 0x2b3d22,
    music: 'swamp',
    crab: [0x6aa84f, 0x38761d],
    spike: [0x3d3a2a, 0x9a9a7a, 0x7a2a2a],
    decor: ['dead', 'bushes'],
  },
  mountain: {
    ...base,
    id: 'mountain',
    sky: ['#3f7fc4', '#9cc4e4', '#e6f0f4'],
    fog: 0xbcd2e0,
    fogNear: 30,
    fogFar: 95,
    hemiSky: 0xdceaf6,
    hemiGround: 0x6a6258,
    hemiIntensity: 1.2,
    sun: 0xfff4e0,
    sunIntensity: 2.4,
    wall: 'rock',
    ground: 'rock',
    trim: 0x7a7468,
    abyss: 0x4a5560,
    music: 'mountains',
    crab: [0x9c6b3a, 0x6a4522],
    spike: [0x4a4640, 0xb8b2a6, 0x8a8478],
    decor: ['rocks', 'pines'],
  },
  temple: {
    ...base,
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
    spike: [0x4a4036, 0xcfc8b8, 0xc0392b],
    decor: ['torches'],
    wallHeight: 7,
  },
  volcano: {
    ...base,
    id: 'volcano',
    sky: ['#1a0a0a', '#6a2010', '#d8561a'],
    fog: 0x7a2a12,
    fogNear: 20,
    fogFar: 65,
    hemiSky: 0xff9a5a,
    hemiGround: 0x3a1a10,
    hemiIntensity: 1.15,
    sun: 0xff9a50,
    sunIntensity: 2.0,
    wall: 'lava',
    ground: 'lava',
    trim: 0xff6a1a,
    abyss: 0xb02a08,
    abyssGlow: 0xff4a0a,
    music: 'volcano',
    crab: [0x333333, 0x111111],
    spike: [0x1a1010, 0x3a2a2a, 0xff6a1a],
    decor: ['rocks', 'crystals'],
    accent: 0xff5a1a,
  },
  ice: {
    ...base,
    id: 'ice',
    sky: ['#7fb6e6', '#bfe0f4', '#f2fbff'],
    fog: 0xd6ecf8,
    fogNear: 24,
    fogFar: 75,
    hemiSky: 0xe4f4ff,
    hemiGround: 0x7aa0b8,
    hemiIntensity: 1.35,
    sun: 0xf0f8ff,
    sunIntensity: 2.0,
    wall: 'ice',
    ground: 'ice',
    trim: 0xffffff,
    abyss: 0x7aa8c8,
    music: 'ice',
    crab: [0x7ac0e0, 0x3a7aa0],
    spike: [0x6aa8c8, 0xeaf8ff, 0x9ad8f0],
    decor: ['crystals', 'pines'],
    accent: 0x9ad8ff,
    wallHeight: 5,
    mods: { accel: 0.3, gravity: 1, jump: 1 },
  },
  garden: {
    ...base,
    id: 'garden',
    sky: ['#58b4ec', '#a8dcf4', '#fdf2d0'],
    fog: 0xdcecf0,
    fogNear: 35,
    fogFar: 100,
    hemiSky: 0xe8f6ff,
    hemiGround: 0x9ac07a,
    hemiIntensity: 1.3,
    sun: 0xfff6dc,
    sunIntensity: 2.2,
    wall: 'garden',
    ground: 'grass',
    trim: 0xf2a0c0,
    abyss: 0xcfe8f4,
    music: 'garden',
    crab: [0xf2c230, 0x9a7a10],
    spike: [0x6a4a2a, 0xd8c8a0, 0xe05a7a],
    decor: ['clouds', 'bushes'],
    accent: 0xf2a0c0,
  },
  dark: {
    ...base,
    id: 'dark',
    sky: ['#05060c', '#0a0d1a', '#12162a'],
    fog: 0x080a12,
    fogNear: 3,
    fogFar: 24,
    hemiSky: 0x7080b0,
    hemiGround: 0x101420,
    hemiIntensity: 0.9,
    sun: 0x7080c0,
    sunIntensity: 0.6,
    wall: 'dark',
    ground: 'dark',
    trim: 0x6f86c8,
    abyss: 0x000000,
    music: 'dark',
    crab: [0x7a4ab8, 0x452a70],
    spike: [0x20242e, 0x8890a8, 0x6f86c8],
    decor: ['torches'],
    wallHeight: 6,
  },
  reef: {
    ...base,
    id: 'reef',
    sky: ['#1c7fb8', '#3aa6c8', '#8fe0e0'],
    fog: 0x2a9ab8,
    fogNear: 12,
    fogFar: 58,
    hemiSky: 0x9fe8ff,
    hemiGround: 0x3a7a8a,
    hemiIntensity: 1.4,
    sun: 0xd0f4ff,
    sunIntensity: 1.8,
    wall: 'reef',
    ground: 'coral',
    trim: 0xff8fb0,
    abyss: 0x0d4a6a,
    music: 'water',
    crab: [0xff8a3d, 0xc0561a],
    spike: [0x2a1a3a, 0x6a3a9a, 0xff5aa0],
    decor: ['coral'],
    accent: 0xff7aa8,
    mods: { accel: 1, gravity: 0.6, jump: 0.78 },
  },
};

export const WORLD_ORDER: ThemeId[] = ['jungle', 'swamp', 'mountain', 'temple', 'volcano', 'ice', 'garden', 'dark', 'reef'];

export const WORLD_NAMES: Record<ThemeId, { fi: string; en: string }> = {
  jungle: { fi: 'Viidakko', en: 'Jungle' },
  swamp: { fi: 'Suo', en: 'Swamp' },
  mountain: { fi: 'Vuoret', en: 'Mountains' },
  temple: { fi: 'Temppeli', en: 'Temple' },
  volcano: { fi: 'Tulivuori', en: 'Volcano' },
  ice: { fi: 'Jääluola', en: 'Ice Cave' },
  garden: { fi: 'Taivaspuutarha', en: 'Sky Garden' },
  dark: { fi: 'Pimeä luola', en: 'Dark Cave' },
  reef: { fi: 'Koralliriutta', en: 'Coral Reef' },
};
