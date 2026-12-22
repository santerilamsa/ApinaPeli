/** The punch: quick, reaches further than the spin, but only straight ahead. */
export const PUNCH_TIME = 0.3;
/** The fist hits during the first part, the rest is pulling back. */
export const PUNCH_HIT_UNTIL = 0.16;
export const PUNCH_REACH = 2;
const HALF_ANGLE_COS = Math.cos((60 * Math.PI) / 180);

/** Is something of this size within reach of the fist? Facing 0 looks along -z, like the models. */
export function punchReaches(p: { x: number; z: number }, facing: number, x: number, z: number, radius: number): boolean {
  const dx = x - p.x;
  const dz = z - p.z;
  const d = Math.hypot(dx, dz);
  if (d - radius > PUNCH_REACH - 0.5) return false;
  if (d < 0.3) return true;
  return (dx * -Math.sin(facing) + dz * -Math.cos(facing)) / d >= HALF_ANGLE_COS;
}
