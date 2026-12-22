/**
 * 3D player physics: a box-shaped body moving through axis-aligned solids.
 * Pure logic (no three.js), so it can be unit tested.
 *
 * Axes: x = right, y = up, z = towards the camera (the level runs towards -z).
 */

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export interface PlayerState {
  /** Position of the feet, centre of the body. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  onGround: boolean;
  /** Jumps still available in the air (monkeys double jump). */
  jumpsLeft: number;
  /** Seconds since the player last stood on something (for late jumps). */
  sinceGround: number;
  /** Seconds since jump was pressed (for early presses). */
  sinceJumpPress: number;
  /** Thrown up by a bounce pad or a vine: rises all the way without holding jump. */
  boosted: boolean;
  /** Direction the monkey faces, radians around y (0 = towards -z). */
  facing: number;
}

export interface PlayerInput {
  /** -1..1, right is positive. */
  moveX: number;
  /** -1..1, forward (towards -z) is positive. */
  moveZ: number;
  /** True only on the frame jump was pressed. */
  jumpPressed: boolean;
  jumpHeld: boolean;
}

export interface StepResult {
  /** The solid the player landed on this step, if any. */
  landedOn: Box | null;
  /** The solid the player bumped their head on, if any. */
  headHit: Box | null;
  jumped: boolean;
  doubleJumped: boolean;
}

export const PLAYER = {
  radius: 0.4,
  height: 1.3,
  speed: 7,
  accel: 55,
  airAccel: 32,
  gravity: -34,
  maxFall: -30,
  jumpSpeed: 12.5,
  doubleJumpSpeed: 11,
  /** Extra time after leaving a ledge during which a jump still counts as a ground jump. */
  coyote: 0.1,
  /** A jump pressed this long before landing still fires. */
  jumpBuffer: 0.12,
  maxJumps: 2,
} as const;

/** Per-level physics tweaks (slippery ice, floaty water). 1 = normal. */
export interface Mods {
  /** Ground acceleration: low means slippery. */
  accel: number;
  gravity: number;
  /** Scales jump speed, so a floaty level can keep similar jump heights. */
  jump: number;
}

export const NO_MODS: Mods = { accel: 1, gravity: 1, jump: 1 };

const EPS = 1e-4;

export function newPlayer(x = 0, y = 0, z = 0): PlayerState {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    onGround: false,
    jumpsLeft: PLAYER.maxJumps,
    sinceGround: 0,
    sinceJumpPress: 99,
    boosted: false,
    facing: 0,
  };
}

export function overlaps(s: PlayerState, b: Box): boolean {
  const r = PLAYER.radius;
  return (
    s.x + r > b.x0 &&
    s.x - r < b.x1 &&
    s.z + r > b.z0 &&
    s.z - r < b.z1 &&
    s.y + PLAYER.height > b.y0 &&
    s.y < b.y1
  );
}

function approach(v: number, target: number, step: number): number {
  if (v < target) return Math.min(target, v + step);
  return Math.max(target, v - step);
}

/** Advances the player by `dt` seconds (keep dt small, e.g. 1/60). */
export function stepPlayer(
  s: PlayerState,
  input: PlayerInput,
  solids: readonly Box[],
  dt: number,
  mods: Mods = NO_MODS
): StepResult {
  const result: StepResult = { landedOn: null, headHit: null, jumped: false, doubleJumped: false };

  // --- Horizontal control ---
  let mx = input.moveX;
  let mz = -input.moveZ;
  const len = Math.hypot(mx, mz);
  if (len > 1) {
    mx /= len;
    mz /= len;
  }
  const accel = (s.onGround ? PLAYER.accel * mods.accel : PLAYER.airAccel) * dt;
  s.vx = approach(s.vx, mx * PLAYER.speed, accel);
  s.vz = approach(s.vz, mz * PLAYER.speed, accel);
  if (len > 0.1) s.facing = Math.atan2(-mx, -mz);

  // --- Jumping ---
  s.sinceJumpPress = input.jumpPressed ? 0 : s.sinceJumpPress + dt;
  s.sinceGround = s.onGround ? 0 : s.sinceGround + dt;
  if (s.sinceJumpPress <= PLAYER.jumpBuffer) {
    if (s.onGround || s.sinceGround <= PLAYER.coyote) {
      s.vy = PLAYER.jumpSpeed * mods.jump;
      s.onGround = false;
      s.sinceGround = 99; // the coyote jump is used up
      s.jumpsLeft = PLAYER.maxJumps - 1;
      s.sinceJumpPress = 99;
      s.boosted = false;
      result.jumped = true;
    } else if (s.jumpsLeft > 0 && s.vy < PLAYER.doubleJumpSpeed * mods.jump) {
      // (never slows down a faster rise, such as a bounce)
      s.vy = PLAYER.doubleJumpSpeed * mods.jump;
      s.boosted = false;
      // Walking off a ledge already costs the ground jump.
      s.jumpsLeft = Math.min(s.jumpsLeft, PLAYER.maxJumps - 1) - 1;
      s.sinceJumpPress = 99;
      result.doubleJumped = true;
    }
  }
  // Letting go of jump early gives a shorter hop.
  if (!input.jumpHeld && !s.boosted && s.vy > 4) s.vy -= 90 * dt;

  s.vy = Math.max(PLAYER.maxFall, s.vy + PLAYER.gravity * mods.gravity * dt);

  // --- Move and resolve one axis at a time ---
  s.x += s.vx * dt;
  for (const b of solids) {
    if (!overlaps(s, b)) continue;
    s.x = s.vx > 0 ? b.x0 - PLAYER.radius - EPS : b.x1 + PLAYER.radius + EPS;
    s.vx = 0;
  }

  s.z += s.vz * dt;
  for (const b of solids) {
    if (!overlaps(s, b)) continue;
    s.z = s.vz > 0 ? b.z0 - PLAYER.radius - EPS : b.z1 + PLAYER.radius + EPS;
    s.vz = 0;
  }

  s.y += s.vy * dt;
  const wasOnGround = s.onGround;
  s.onGround = false;
  for (const b of solids) {
    if (!overlaps(s, b)) continue;
    if (s.vy <= 0) {
      s.y = b.y1;
      s.vy = 0;
      s.onGround = true;
      result.landedOn = b;
    } else {
      s.y = b.y0 - PLAYER.height - EPS;
      s.vy = 0;
      result.headHit = b;
    }
  }
  if (s.onGround) {
    s.jumpsLeft = PLAYER.maxJumps;
    s.boosted = false;
    if (!wasOnGround) s.sinceGround = 0;
  }
  return result;
}
