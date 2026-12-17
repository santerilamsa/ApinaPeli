/**
 * Movement physics and gameplay tuning. The stage generator keeps its own copy
 * of the movement values (generator.ts): keep the two in sync.
 */
import { TKey } from '../i18n';
import { PowerUpKind } from './types';

export const GRAVITY = 1950;

export const MAX_FALL_SPEED = 980;

export const MOVE_ACCEL_GROUND = 2450;

export const MOVE_ACCEL_AIR = 1750;

export const GROUND_FRICTION = 2300;

/** On ice: share of normal ground acceleration and friction. */
export const ICE_ACCEL = 0.55;

export const ICE_FRICTION = 0.25;

export const MAX_RUN_SPEED = 335;

export const JUMP_VELOCITY = -695;

export const DOUBLE_JUMP_VELOCITY = -615;

export const STOMP_BOUNCE_VELOCITY = -560;

export const COYOTE_TIME = 0.115;

export const JUMP_BUFFER_TIME = 0.15; // a press shortly before landing still jumps

// Wall slide & wall jump
export const WALL_SLIDE_SPEED = 150;

export const WALL_JUMP_VY = -660;

export const WALL_JUMP_VX = 370;

export const WALL_COYOTE = 0.12;

export const WALL_JUMP_LOCK = 0.16;

/** Only solids at least this tall count as walls (not thin floating ledges). */
export const MIN_WALL_HEIGHT = 60;

export const MAX_HEARTS = 3;

/** Checkpoints can lift the hearts this far over the normal maximum. */
export const BONUS_HEARTS = 2;

/** Assist mode: more hearts and a slower game, for younger players. */
export const ASSIST_HEARTS = 5;

export const ASSIST_SPEED = 0.8;

export const PARTICLE_POOL_SIZE = 140;

// Camera zoom: every screen sees at least this much of the world, so a phone
// (small CSS viewport, often smaller still on Android) is not zoomed in more
// than another. Big screens stay at 1:1.
export const MIN_VIEW_WORLD_H = 540;

export const MIN_VIEW_WORLD_W = 760;

export const MIN_ZOOM = 0.5;

export const SPIKE_CYCLE = 2.6;

/** Water: air supply (seconds), and how the monkey moves when swimming. */
export const AIR_MAX = 10;

export const SWIM_GRAVITY = 0.22;

export const SWIM_SINK_MAX = 150;

export const SWIM_STROKE = -330;

export const SWIM_LEAP = -680;

export const SWIM_SPEED = 0.65;

/** Landing speed that counts as a jump landing on a secret trapdoor (three of them break it). */
export const TRAPDOOR_CRACK_SPEED = 450;

// Power-ups
export const MAGNET_DURATION = 10;

export const SPEED_DURATION = 8;

export const SPEED_RUN_MULT = 1.45;

export const SPEED_ACCEL_MULT = 1.35;

export const MAGNET_PULL_SPEED = 560;

/** Timed power-ups blink for this many seconds before running out. */
export const POWER_UP_WARNING = 2;

export const POWER_UP_LABEL: Record<PowerUpKind, { text: TKey; color: string }> = {
  magnet: { text: 'popMagnet', color: '#FDA4AF' },
  shield: { text: 'popShield', color: '#7DD3FC' },
  speed: { text: 'popSpeed', color: '#FCD34D' },
};
