import { EXPERT_STAGES } from './levelsExpert';
import { EXTRA_STAGES } from './levelsExtra';
import { CLIMB_STAGES } from './levelsClimb';
import { DARK_STAGES } from './levelsDark';
import { WATER_STAGES } from './levelsWater';
import { ICE_STAGES } from './levelsIce';
import { MORE_STAGES } from './levelsMore';
import { THEMES } from './themes';
import { StageDefinition } from './types';

const BASE_STAGES: StageDefinition[] = [
  // =========================================================================
  // STAGE 1: BREEZE MEADOW (Easy · Long: wind updrafts, swinging vines, coconuts)
  // =========================================================================
  {
    id: 1,
    name: 'Breeze Meadow',
    subtitle: 'Ride warm wind updrafts, swing on vines, and hop rolling coconuts',
    difficulty: 'Easy · Long',
    theme: THEMES.meadow,
    width: 5500,
    height: 840,
    spawn: { x: 110, y: 540 },
    checkpoint: { x: 1850, y: 560 },
    checkpoints: [
      { x: 1850, y: 560 },
      { x: 3680, y: 500 },
    ],
    goal: { x: 5340, y: 440 },
    platforms: [
      // Gentle start meadow
      { x: 0, y: 600, w: 680, h: 240, kind: 'earth' },
      { x: 740, y: 570, w: 300, h: 270, kind: 'earth' },
      // Updraft safety floor + elevated wood bough
      { x: 1100, y: 590, w: 470, h: 250, kind: 'earth' },
      { x: 1230, y: 420, w: 310, h: 28, kind: 'wood' },
      // Checkpoint 1 terrace with rolling coconut
      { x: 1640, y: 560, w: 540, h: 280, kind: 'earth' },
      // Swinging vine meadow with forgiving safety floor
      { x: 2230, y: 640, w: 670, h: 200, kind: 'earth' },
      { x: 2240, y: 495, w: 150, h: 28, kind: 'wood' },
      { x: 2740, y: 495, w: 160, h: 28, kind: 'wood' },
      // Gentle ferry approach
      { x: 2960, y: 550, w: 340, h: 290, kind: 'earth' },
      // Checkpoint 2 terrace & second updraft
      { x: 3610, y: 500, w: 560, h: 340, kind: 'earth' },
      { x: 4230, y: 400, w: 320, h: 30, kind: 'wood' },
      // Spacious Boss Arena (open ground, only the gorilla)
      { x: 4630, y: 440, w: 870, h: 400, kind: 'earth' },
    ],
    movingPlatforms: [
      { x: 3360, y: 535, w: 160, h: 26, dx: 160, dy: -30, speed: 1.2 },
    ],
    crumblePlatforms: [],
    mushrooms: [
      { x: 2515, y: 618, w: 56, h: 22, power: 910 },
    ],
    thorns: [],
    beetles: [
      { x: 460, y: 600, minX: 410, maxX: 640, speed: 65 },
      { x: 3060, y: 550, minX: 2980, maxX: 3275, speed: 70 },
    ],
    toucans: [],
    vines: [
      { x: 2450, y: 325, length: 145 },
      { x: 2645, y: 320, length: 145 },
    ],
    updrafts: [
      { x: 1115, y: 315, w: 92, h: 275, liftSpeed: 420 },
      { x: 4095, y: 265, w: 95, h: 235, liftSpeed: 430 },
    ],
    coconuts: [
      { x: 1960, y: 560, minX: 1910, maxX: 2150, speed: 95 },
      { x: 3820, y: 500, minX: 3750, maxX: 4065, speed: 105 },
    ],
    bananas: [
      { x: 260, y: 555 },
      { x: 320, y: 555 },
      { x: 850, y: 525 },
      { x: 910, y: 525 },
      // Updraft column trail
      { x: 1160, y: 460 },
      { x: 1160, y: 390 },
      { x: 1330, y: 375 },
      { x: 1390, y: 375 },
      { x: 1460, y: 370, bunch: true },
      // Coconut hop arc
      { x: 2025, y: 495 },
      { x: 2085, y: 515 },
      // Vine swing trail
      { x: 2310, y: 450 },
      { x: 2450, y: 435 },
      { x: 2645, y: 430 },
      { x: 2815, y: 450, bunch: true },
      // Ferry & second checkpoint
      { x: 3440, y: 485 },
      { x: 3520, y: 475 },
      { x: 3890, y: 435 },
      { x: 4142, y: 360 },
      { x: 4340, y: 355 },
      { x: 4410, y: 355, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 4735, y: 398, kind: 'shield' },
    ],
    boss: {
      name: 'Meadow Brute',
      variant: 'forest',
      speedScale: 0.82,
      x: 5090,
      y: 440,
      arenaMinX: 4675,
      arenaMaxX: 5260,
      triggerX: 4610,
      hp: 3,
    },
  },

  // =========================================================================
  // STAGE 2: VINE LAGOON (Easy · Long: vine swings, updraft bridges, coconuts)
  // =========================================================================
  {
    id: 2,
    name: 'Vine Lagoon',
    subtitle: 'Swing across lagoon bays and float up misty wind vents',
    difficulty: 'Easy · Long',
    theme: THEMES.lagoon,
    width: 5850,
    height: 860,
    spawn: { x: 100, y: 560 },
    checkpoint: { x: 1980, y: 540 },
    checkpoints: [
      { x: 1980, y: 540 },
      { x: 3920, y: 490 },
    ],
    goal: { x: 5690, y: 390 },
    platforms: [
      { x: 0, y: 620, w: 620, h: 240, kind: 'earth' },
      { x: 690, y: 570, w: 420, h: 290, kind: 'earth' },
      { x: 1180, y: 580, w: 220, h: 280, kind: 'earth' },
      // Elevated wood platform leading to vine swings
      { x: 1430, y: 430, w: 180, h: 28, kind: 'wood' },
      // Checkpoint 1 island
      { x: 1890, y: 540, w: 470, h: 320, kind: 'earth' },
      // Updraft & crumble bridge with lower safety ground
      { x: 2420, y: 610, w: 630, h: 250, kind: 'earth' },
      // Long coconut terrace
      { x: 3120, y: 520, w: 540, h: 340, kind: 'stone' },
      // Checkpoint 2 terrace
      { x: 3870, y: 490, w: 470, h: 370, kind: 'earth' },
      // Second vine bay with lower safety island
      { x: 4410, y: 600, w: 480, h: 260, kind: 'earth' },
      // Boss Arena (open ground, only the gorilla)
      { x: 4950, y: 390, w: 900, h: 470, kind: 'stone' },
    ],
    movingPlatforms: [
      { x: 3695, y: 515, w: 145, h: 26, dx: 110, dy: -25, speed: 1.3 },
    ],
    crumblePlatforms: [
      { x: 2610, y: 445, w: 100, h: 26 },
      { x: 2750, y: 435, w: 100, h: 26 },
    ],
    mushrooms: [
      { x: 1260, y: 558, w: 56, h: 22, power: 920 },
      { x: 4620, y: 578, w: 56, h: 22, power: 950 },
    ],
    thorns: [],
    beetles: [
      { x: 410, y: 620, minX: 350, maxX: 590, speed: 70 },
      { x: 4060, y: 490, minX: 4000, maxX: 4300, speed: 80 },
    ],
    toucans: [],
    vines: [
      { x: 1680, y: 245, length: 145 },
      { x: 1835, y: 255, length: 145 },
      { x: 4510, y: 255, length: 150 },
      { x: 4740, y: 235, length: 150 },
    ],
    updrafts: [
      { x: 2450, y: 295, w: 92, h: 315, liftSpeed: 430 },
      { x: 2910, y: 275, w: 95, h: 335, liftSpeed: 440 },
    ],
    coconuts: [
      { x: 760, y: 570, minX: 720, maxX: 1070, speed: 100 },
      { x: 3180, y: 520, minX: 3145, maxX: 3380, speed: 95 },
      { x: 3440, y: 520, minX: 3410, maxX: 3630, speed: 100 },
    ],
    bananas: [
      { x: 240, y: 575 },
      { x: 300, y: 575 },
      { x: 890, y: 500 },
      { x: 1288, y: 460 },
      { x: 1510, y: 385 },
      { x: 1680, y: 355 },
      { x: 1835, y: 365 },
      { x: 2150, y: 495 },
      // Updraft & crumble trail
      { x: 2496, y: 450 },
      { x: 2660, y: 395 },
      { x: 2800, y: 385, bunch: true },
      { x: 2958, y: 410 },
      // Coconut terrace
      { x: 3260, y: 450 },
      { x: 3520, y: 450 },
      { x: 3765, y: 460 },
      // Checkpoint 2 & final vine bay
      { x: 4140, y: 445 },
      { x: 4510, y: 365 },
      { x: 4740, y: 345, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 5060, y: 348, kind: 'shield' },
    ],
    boss: {
      name: 'Lagoon Chieftain',
      variant: 'jade',
      speedScale: 0.86,
      x: 5430,
      y: 390,
      arenaMinX: 5000,
      arenaMaxX: 5610,
      triggerX: 4930,
      hp: 3,
    },
  },

  // =========================================================================
  // STAGE 3: SUNLIT CANOPY (Easy: classic platforming, mushrooms, boss)
  // =========================================================================
  {
    id: 3,
    name: 'Sunlit Canopy',
    subtitle: 'Leap across mossy boughs and challenge the Canopy Brute',
    difficulty: 'Easy',
    theme: THEMES.canopy,
    width: 3990,
    height: 820,
    spawn: { x: 110, y: 540 },
    checkpoint: { x: 1710, y: 520 },
    goal: { x: 3840, y: 420 },
    platforms: [
      { x: 0, y: 600, w: 520, h: 240, kind: 'earth' },
      { x: 610, y: 550, w: 220, h: 32, kind: 'wood' },
      { x: 920, y: 490, w: 240, h: 32, kind: 'wood' },
      { x: 870, y: 345, w: 170, h: 26, kind: 'wood' },
      { x: 1250, y: 560, w: 360, h: 280, kind: 'earth' },
      { x: 1650, y: 520, w: 270, h: 300, kind: 'earth' },
      { x: 2010, y: 575, w: 220, h: 32, kind: 'wood' },
      { x: 2260, y: 400, w: 260, h: 32, kind: 'wood' },
      { x: 2590, y: 470, w: 260, h: 28, kind: 'wood' },
      { x: 2910, y: 520, w: 210, h: 300, kind: 'earth' },
      { x: 3150, y: 420, w: 840, h: 400, kind: 'earth' },
    ],
    movingPlatforms: [
      { x: 2520, y: 590, w: 140, h: 24, dx: 150, dy: 0, speed: 1.4 },
    ],
    crumblePlatforms: [],
    mushrooms: [
      { x: 2090, y: 553, w: 54, h: 22, power: 940 },
    ],
    thorns: [
      { x: 1420, y: 540, w: 56, h: 20 },
    ],
    beetles: [
      { x: 1320, y: 560, minX: 1265, maxX: 1395, speed: 75 },
      { x: 2650, y: 470, minX: 2605, maxX: 2835, speed: 88 },
    ],
    toucans: [],
    bananas: [
      { x: 340, y: 555 },
      { x: 395, y: 555 },
      { x: 565, y: 485 },
      { x: 690, y: 505 },
      { x: 745, y: 505 },
      { x: 875, y: 425 },
      { x: 925, y: 300 },
      { x: 975, y: 295, bunch: true },
      { x: 1020, y: 445 },
      { x: 1075, y: 445 },
      { x: 1320, y: 515 },
      { x: 1448, y: 470 },
      { x: 1545, y: 515 },
      { x: 2117, y: 470 },
      { x: 2150, y: 405 },
      { x: 2210, y: 350 },
      { x: 2350, y: 355 },
      { x: 2410, y: 355 },
      { x: 2470, y: 345, bunch: true },
      { x: 2700, y: 425 },
      { x: 2760, y: 425 },
      { x: 2990, y: 475 },
      { x: 3045, y: 440, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 3255, y: 378, kind: 'shield' },
    ],
    boss: {
      name: 'Canopy Brute',
      variant: 'forest',
      speedScale: 0.92,
      x: 3600,
      y: 420,
      arenaMinX: 3195,
      arenaMaxX: 3765,
      triggerX: 3130,
      hp: 3,
    },
  },

  // =========================================================================
  // STAGE 4: MOSSY RUINS (Normal: crumbling slabs, vine shortcut, toucans)
  // =========================================================================
  {
    id: 4,
    name: 'Mossy Marsh',
    subtitle: 'Time crumbling ledges, dodge toucans, and outsmart the Marsh Croc',
    difficulty: 'Normal',
    theme: THEMES.swampMist,
    width: 4440,
    height: 840,
    spawn: { x: 100, y: 540 },
    checkpoint: { x: 1960, y: 480 },
    goal: { x: 4290, y: 380 },
    platforms: [
      { x: 0, y: 600, w: 410, h: 260, kind: 'stone' },
      { x: 500, y: 545, w: 190, h: 32, kind: 'stone' },
      { x: 1030, y: 510, w: 280, h: 330, kind: 'stone' },
      { x: 1070, y: 340, w: 180, h: 28, kind: 'stone' },
      { x: 1410, y: 550, w: 250, h: 290, kind: 'stone' },
      { x: 1910, y: 480, w: 270, h: 360, kind: 'stone' },
      { x: 2290, y: 530, w: 180, h: 310, kind: 'stone' },
      { x: 2890, y: 460, w: 250, h: 380, kind: 'stone' },
      { x: 3240, y: 430, w: 210, h: 410, kind: 'stone' },
      { x: 3560, y: 380, w: 880, h: 460, kind: 'stone' },
    ],
    movingPlatforms: [
      { x: 1690, y: 530, w: 130, h: 26, dx: 0, dy: -90, speed: 1.5 },
      { x: 2560, y: 510, w: 140, h: 26, dx: 180, dy: 0, speed: 1.65 },
    ],
    crumblePlatforms: [
      { x: 760, y: 525, w: 92, h: 26 },
      { x: 890, y: 515, w: 92, h: 26 },
      { x: 2510, y: 385, w: 96, h: 26 },
      { x: 2665, y: 365, w: 96, h: 26 },
    ],
    mushrooms: [
      { x: 1230, y: 488, w: 54, h: 22, power: 920 },
      { x: 2350, y: 508, w: 54, h: 22, power: 950 },
    ],
    thorns: [
      { x: 1515, y: 530, w: 60, h: 20 },
      { x: 3000, y: 440, w: 58, h: 20 },
    ],
    beetles: [
      { x: 1110, y: 510, minX: 1045, maxX: 1210, speed: 95 },
      { x: 2050, y: 480, minX: 1995, maxX: 2165, speed: 105 },
      { x: 3320, y: 430, minX: 3255, maxX: 3435, speed: 110 },
    ],
    toucans: [
      { x: 1630, y: 385, swoopDistance: 360, direction: -1, cycleOffset: 0 },
      { x: 2860, y: 335, swoopDistance: 400, direction: -1, cycleOffset: 1.4 },
    ],
    vines: [
      { x: 2230, y: 265, length: 140 },
    ],
    bananas: [
      { x: 280, y: 555 },
      { x: 340, y: 555 },
      { x: 570, y: 500 },
      { x: 625, y: 500 },
      { x: 805, y: 470 },
      { x: 935, y: 460 },
      { x: 1125, y: 295 },
      { x: 1175, y: 290, bunch: true },
      { x: 1755, y: 440 },
      { x: 1755, y: 385 },
      { x: 2230, y: 385 },
      { x: 2377, y: 420 },
      { x: 2558, y: 335 },
      { x: 2713, y: 315, bunch: true },
      { x: 2630, y: 465 },
      { x: 2720, y: 465 },
      { x: 2945, y: 415 },
      { x: 3095, y: 415 },
      { x: 3330, y: 385 },
      { x: 3395, y: 385, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 3665, y: 338, kind: 'shield' },
    ],
    boss: {
      name: 'Marsh Croc',
      variant: 'moss',
      speedScale: 0.98,
      x: 4040,
      y: 380,
      arenaMinX: 3605,
      arenaMaxX: 4210,
      triggerX: 3540,
      hp: 3,
    },
  },

  // =========================================================================
  // STAGE 5: SUNSET SUMMIT (Normal: vertical cliffs, updraft, Crimson Ape)
  // =========================================================================
  {
    id: 5,
    name: 'Sunset Bayou',
    subtitle: 'Hop across the golden bayou and face the Bayou Snapper',
    difficulty: 'Normal',
    theme: THEMES.swampDusk,
    width: 4810,
    height: 880,
    spawn: { x: 100, y: 590 },
    checkpoint: { x: 2120, y: 470 },
    goal: { x: 4660, y: 300 },
    platforms: [
      { x: 0, y: 650, w: 380, h: 250, kind: 'earth' },
      { x: 470, y: 590, w: 180, h: 30, kind: 'wood' },
      { x: 740, y: 525, w: 200, h: 30, kind: 'wood' },
      { x: 1320, y: 560, w: 280, h: 320, kind: 'earth' },
      { x: 1690, y: 590, w: 190, h: 290, kind: 'earth' },
      { x: 1910, y: 410, w: 150, h: 28, kind: 'wood' },
      { x: 2070, y: 470, w: 280, h: 410, kind: 'earth' },
      { x: 2930, y: 480, w: 270, h: 400, kind: 'stone' },
      { x: 3310, y: 410, w: 220, h: 470, kind: 'stone' },
      { x: 3610, y: 355, w: 220, h: 525, kind: 'stone' },
      { x: 3910, y: 300, w: 900, h: 580, kind: 'earth' },
    ],
    movingPlatforms: [
      { x: 1020, y: 530, w: 130, h: 26, dx: 155, dy: -40, speed: 1.7 },
      { x: 2430, y: 470, w: 130, h: 26, dx: 145, dy: 0, speed: 1.85 },
      { x: 3200, y: 310, w: 125, h: 24, dx: 0, dy: -85, speed: 1.75 },
    ],
    crumblePlatforms: [
      { x: 2690, y: 460, w: 90, h: 26 },
      { x: 2810, y: 465, w: 90, h: 26 },
      { x: 3530, y: 320, w: 92, h: 26 },
    ],
    mushrooms: [
      { x: 1755, y: 568, w: 56, h: 22, power: 980 },
      { x: 2990, y: 458, w: 56, h: 22, power: 950 },
    ],
    thorns: [
      { x: 1430, y: 540, w: 60, h: 20 },
      { x: 2220, y: 450, w: 56, h: 20 },
      { x: 3690, y: 335, w: 56, h: 20 },
    ],
    beetles: [
      { x: 1350, y: 560, minX: 1335, maxX: 1418, speed: 95 },
      { x: 3090, y: 480, minX: 3060, maxX: 3185, speed: 112 },
      { x: 3380, y: 410, minX: 3325, maxX: 3515, speed: 120 },
    ],
    toucans: [
      { x: 1080, y: 390, swoopDistance: 370, direction: -1, cycleOffset: 0.4 },
      { x: 2790, y: 340, swoopDistance: 430, direction: -1, cycleOffset: 1.1 },
    ],
    updrafts: [
      { x: 3785, y: 170, w: 85, h: 185, liftSpeed: 420 },
    ],
    bananas: [
      { x: 250, y: 605 },
      { x: 310, y: 605 },
      { x: 545, y: 545 },
      { x: 825, y: 480 },
      { x: 880, y: 480 },
      { x: 1100, y: 455 },
      { x: 1175, y: 430 },
      { x: 1525, y: 515 },
      { x: 1783, y: 475 },
      { x: 1783, y: 400 },
      { x: 1985, y: 360, bunch: true },
      { x: 2510, y: 420 },
      { x: 2580, y: 420 },
      { x: 2735, y: 410 },
      { x: 2855, y: 415 },
      { x: 3018, y: 345 },
      { x: 3260, y: 225, bunch: true },
      { x: 3410, y: 365 },
      { x: 3575, y: 275 },
      { x: 3825, y: 230, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 4015, y: 258, kind: 'shield' },
    ],
    boss: {
      name: 'Bayou Snapper',
      variant: 'ember',
      speedScale: 1.06,
      x: 4420,
      y: 300,
      arenaMinX: 3955,
      arenaMaxX: 4580,
      triggerX: 3890,
      hp: 4,
    },
  },

  // =========================================================================
  // STAGE 6: EMERALD RAPIDS (Challenging: waterfall cliffs & Lagoon Warden)
  // =========================================================================
  {
    id: 6,
    name: 'Emerald Pass',
    subtitle: 'Cross misty mountain chasms and face the Pass Eagle',
    difficulty: 'Challenging',
    theme: THEMES.mountainDawn,
    width: 4870,
    height: 880,
    spawn: { x: 100, y: 580 },
    checkpoint: { x: 2170, y: 470 },
    goal: { x: 4720, y: 340 },
    platforms: [
      { x: 0, y: 640, w: 390, h: 240, kind: 'earth' },
      { x: 480, y: 580, w: 190, h: 30, kind: 'wood' },
      { x: 760, y: 520, w: 190, h: 30, kind: 'wood' },
      { x: 1350, y: 515, w: 280, h: 365, kind: 'stone' },
      { x: 2100, y: 470, w: 290, h: 410, kind: 'earth' },
      { x: 2480, y: 580, w: 170, h: 30, kind: 'wood' },
      { x: 2740, y: 395, w: 220, h: 30, kind: 'wood' },
      { x: 2760, y: 565, w: 180, h: 30, kind: 'wood' },
      { x: 3040, y: 450, w: 290, h: 430, kind: 'stone' },
      { x: 3950, y: 340, w: 920, h: 540, kind: 'stone' },
    ],
    movingPlatforms: [
      { x: 1690, y: 515, w: 130, h: 26, dx: 185, dy: -45, speed: 1.7 },
      { x: 3400, y: 440, w: 130, h: 26, dx: 0, dy: -115, speed: 1.6 },
    ],
    crumblePlatforms: [
      { x: 1030, y: 505, w: 92, h: 26 },
      { x: 1185, y: 495, w: 92, h: 26 },
      { x: 3610, y: 365, w: 92, h: 26 },
      { x: 3775, y: 350, w: 92, h: 26 },
    ],
    mushrooms: [
      { x: 2535, y: 558, w: 56, h: 22, power: 980 },
      { x: 2820, y: 543, w: 56, h: 22, power: 950 },
    ],
    thorns: [
      { x: 1470, y: 495, w: 58, h: 20 },
      { x: 2255, y: 450, w: 56, h: 20 },
      { x: 3180, y: 430, w: 58, h: 20 },
    ],
    beetles: [
      { x: 1380, y: 515, minX: 1365, maxX: 1458, speed: 102 },
      { x: 3070, y: 450, minX: 3052, maxX: 3168, speed: 115 },
    ],
    toucans: [
      { x: 1960, y: 365, swoopDistance: 390, direction: -1, cycleOffset: 0.3 },
      { x: 2980, y: 300, swoopDistance: 410, direction: -1, cycleOffset: 1.0 },
      { x: 3890, y: 245, swoopDistance: 410, direction: -1, cycleOffset: 0.6 },
      { x: 1290, y: 360, swoopDistance: 380, direction: -1, cycleOffset: 1.3 },
      { x: 2590, y: 330, swoopDistance: 400, direction: -1, cycleOffset: 0.8 },
    ],
    hedgehogs: [{ x: 2150, y: 470, minX: 2110, maxX: 2240, speed: 85 }],
    bats: [
      { x: 1480, y: 300 },
      { x: 3185, y: 230 },
    ],
    bananas: [
      { x: 240, y: 595 },
      { x: 300, y: 595 },
      { x: 555, y: 535 },
      { x: 835, y: 475 },
      { x: 1076, y: 455 },
      { x: 1231, y: 445 },
      { x: 1555, y: 470 },
      { x: 1785, y: 440 },
      { x: 1875, y: 415 },
      { x: 2563, y: 475 },
      { x: 2630, y: 390 },
      { x: 2810, y: 350 },
      { x: 2880, y: 345, bunch: true },
      { x: 2848, y: 495 },
      { x: 3120, y: 405 },
      { x: 3260, y: 405 },
      { x: 3465, y: 320 },
      { x: 3465, y: 265, bunch: true },
      { x: 3656, y: 315 },
      { x: 3821, y: 300, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 4370, y: 298, kind: 'shield' },
    ],
    boss: {
      name: 'Pass Eagle',
      variant: 'jade',
      speedScale: 1.14,
      x: 4480,
      y: 340,
      arenaMinX: 3995,
      arenaMaxX: 4640,
      triggerX: 3930,
      hp: 4,
    },
  },

  // =========================================================================
  // STAGE 7: SKY LEDGES (Hard: cloud-high mountain ledges + Sky Talon)
  // =========================================================================
  {
    id: 7,
    name: 'Sky Ledges',
    subtitle: 'Climb the cloud-high ledges and defeat the Sky Talon',
    difficulty: 'Hard',
    theme: THEMES.mountainSky,
    width: 5200,
    height: 900,
    spawn: { x: 100, y: 590 },
    checkpoint: { x: 2355, y: 450 },
    goal: { x: 5040, y: 260 },
    platforms: [
      { x: 0, y: 650, w: 360, h: 250, kind: 'stone' },
      { x: 450, y: 590, w: 170, h: 30, kind: 'stone' },
      { x: 870, y: 500, w: 240, h: 400, kind: 'stone' },
      { x: 1580, y: 460, w: 250, h: 440, kind: 'stone' },
      { x: 1860, y: 270, w: 170, h: 28, kind: 'stone' },
      { x: 1920, y: 520, w: 180, h: 30, kind: 'wood' },
      { x: 2300, y: 450, w: 300, h: 450, kind: 'stone' },
      { x: 2680, y: 490, w: 170, h: 30, kind: 'wood' },
      { x: 2940, y: 330, w: 240, h: 30, kind: 'stone' },
      { x: 3590, y: 370, w: 270, h: 530, kind: 'stone' },
      { x: 4240, y: 260, w: 960, h: 640, kind: 'stone' },
    ],
    movingPlatforms: [
      { x: 1180, y: 495, w: 130, h: 26, dx: 195, dy: -55, speed: 1.85 },
      { x: 3910, y: 350, w: 130, h: 26, dx: 135, dy: -65, speed: 1.9 },
    ],
    crumblePlatforms: [
      { x: 700, y: 540, w: 90, h: 26 },
      { x: 2170, y: 485, w: 90, h: 26 },
      { x: 3260, y: 335, w: 90, h: 26 },
      { x: 3425, y: 335, w: 90, h: 26 },
    ],
    mushrooms: [
      { x: 1740, y: 438, w: 56, h: 22, power: 980 },
      { x: 2740, y: 468, w: 56, h: 22, power: 980 },
    ],
    thorns: [
      { x: 965, y: 480, w: 56, h: 20 },
      { x: 2440, y: 430, w: 58, h: 20 },
      { x: 3715, y: 350, w: 58, h: 20 },
    ],
    beetles: [
      { x: 890, y: 500, minX: 882, maxX: 956, speed: 105 },
      { x: 1620, y: 460, minX: 1595, maxX: 1725, speed: 115 },
      { x: 2990, y: 330, minX: 2952, maxX: 3165, speed: 122 },
      { x: 3630, y: 370, minX: 3602, maxX: 3702, speed: 112 },
    ],
    toucans: [
      { x: 1540, y: 340, swoopDistance: 410, direction: -1, cycleOffset: 0.2 },
      { x: 2630, y: 330, swoopDistance: 420, direction: -1, cycleOffset: 1.1 },
      { x: 3540, y: 230, swoopDistance: 420, direction: -1, cycleOffset: 0.5 },
      { x: 1080, y: 320, swoopDistance: 400, direction: -1, cycleOffset: 0.9 },
    ],
    bats: [
      { x: 1700, y: 240 },
      { x: 2420, y: 230 },
      { x: 3700, y: 150 },
    ],
    coconuts: [
      { x: 2535, y: 450, minX: 2512, maxX: 2594, speed: 85 },
    ],
    bananas: [
      { x: 235, y: 605 },
      { x: 295, y: 605 },
      { x: 525, y: 545 },
      { x: 745, y: 490 },
      { x: 1055, y: 455 },
      { x: 1275, y: 420 },
      { x: 1365, y: 395 },
      { x: 1768, y: 340 },
      { x: 1915, y: 225 },
      { x: 1965, y: 220, bunch: true },
      { x: 2005, y: 475 },
      { x: 2215, y: 435 },
      { x: 2535, y: 405 },
      { x: 2768, y: 365 },
      { x: 2820, y: 300 },
      { x: 3055, y: 285 },
      { x: 3115, y: 285 },
      { x: 3305, y: 285 },
      { x: 3470, y: 285, bunch: true },
      { x: 3810, y: 325 },
      { x: 4040, y: 255, bunch: true },
    ],
    // Shield power-up at the edge of the boss arena
    powerUps: [
      { x: 4345, y: 218, kind: 'shield' },
    ],
    boss: {
      name: 'Sky Talon',
      variant: 'silverback',
      speedScale: 1.24,
      x: 4760,
      y: 260,
      arenaMinX: 4285,
      arenaMaxX: 4960,
      triggerX: 4220,
      hp: 5,
    },
  },
];

/**
 * All stages. Saves, leaderboards and time trials refer to a stage by its index
 * here, so new stages are only ever appended: never reorder this list.
 */
export const STAGES: StageDefinition[] = [...BASE_STAGES, ...EXTRA_STAGES, ...EXPERT_STAGES, ...MORE_STAGES, ...ICE_STAGES, ...CLIMB_STAGES, ...DARK_STAGES, ...WATER_STAGES];

export type CategoryId = 'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water';

/** Index used for the daily challenge stage (not part of STAGES). */
export const DAILY_INDEX = 1000;
let dailyStage: StageDefinition | null = null;
let dailyCategory: CategoryId = 'medium';

/** Registers today's daily stage so the engine can load it by DAILY_INDEX. */
export function setDailyStage(stage: StageDefinition, tier: CategoryId): void {
  dailyStage = stage;
  dailyCategory = tier;
}

/** The stage for an index: a regular stage, or the daily one. */
export function getStage(index: number): StageDefinition {
  return index === DAILY_INDEX && dailyStage ? dailyStage : STAGES[index];
}

/** Difficulty of the daily stage (drives its boss style). */
export function dailyTier(): CategoryId {
  return dailyCategory;
}

export interface StageCategory {
  id: CategoryId;
  name: string;
  /** Stage indices (into STAGES) in play order; each opens when the one before it is cleared. */
  stages: number[];
}

// The three newer, busier stages of each world (indices 20-31) come just before
// its boss finale; the volcano world (Legend, 32-39) is all new.
export const CATEGORIES: StageCategory[] = [
  { id: 'easy', name: 'Easy', stages: [0, 1, 2, 7, 20, 21, 22, 8] },
  { id: 'medium', name: 'Medium', stages: [3, 4, 9, 10, 23, 24, 25, 11] },
  { id: 'hard', name: 'Hard', stages: [5, 12, 13, 6, 26, 27, 28, 14] },
  // Wall jumps, spiders, hedgehogs and bats
  { id: 'expert', name: 'Expert', stages: [15, 16, 17, 18, 29, 30, 31, 19] },
  // Volcano: everything at once, fire geysers and the fire serpent
  { id: 'legend', name: 'Legend', stages: [32, 33, 34, 35, 36, 37, 38, 39] },
  // Ice cave: slippery floors, penguins, icicles and the mammoth
  { id: 'mythic', name: 'Mythic', stages: [40, 41, 42, 43, 44, 45, 46, 47] },
  // Sky garden: up-and-down stages (stairs up, cliffs down, caves)
  { id: 'climb', name: 'Climb', stages: [48, 49, 50, 51, 52, 53, 54, 55] },
  // Dark caves: you only see near the monkey, the torches and the fireflies
  { id: 'dark', name: 'Darkness', stages: [56, 57, 58, 59, 60, 61, 62, 63] },
  // Coral reef: swim across pools and dive under rocks; watch your air
  { id: 'water', name: 'Diving', stages: [64, 65, 66, 67, 68, 69, 70, 71] },
];

/** Every stage in menu order (Easy 1-5, Medium 1-5, Hard 1-5). */
export const STAGE_ORDER: number[] = CATEGORIES.flatMap((c) => c.stages);

export function categoryOf(stageIndex: number): StageCategory {
  return CATEGORIES.find((c) => c.stages.includes(stageIndex)) ?? CATEGORIES[0];
}

/** 0-based position of the stage inside its category. */
export function positionInCategory(stageIndex: number): number {
  return Math.max(0, categoryOf(stageIndex).stages.indexOf(stageIndex));
}

/**
 * The boss for a stage: level 0-4 grows along the category (each level adds a
 * trick) and the last stage of the category is the mega version.
 */
export function bossLevelFor(stageIndex: number): { level: number; mega: boolean } {
  const n = categoryOf(stageIndex).stages.length;
  const pos = positionInCategory(stageIndex);
  return { level: n <= 1 ? 0 : Math.round((pos * 4) / (n - 1)), mega: pos === n - 1 };
}

/** The stage after this one in the same category, or null if it was the last. */
export function nextInCategory(stageIndex: number): number | null {
  const c = categoryOf(stageIndex);
  const i = c.stages.indexOf(stageIndex);
  return i >= 0 && i + 1 < c.stages.length ? c.stages[i + 1] : null;
}
