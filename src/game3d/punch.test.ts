import { describe, expect, it } from 'vitest';
import { PUNCH_HIT_UNTIL, PUNCH_TIME, punchReaches } from './punch';

const me = { x: 0, z: 0 };

describe('punch', () => {
  it('hits what is straight ahead and nothing behind or beside', () => {
    expect(punchReaches(me, 0, 0, -1.5, 0.5)).toBe(true);
    expect(punchReaches(me, 0, 0, 1.5, 0.5)).toBe(false);
    expect(punchReaches(me, 0, 1.5, 0, 0.5)).toBe(false);
  });

  it('follows the way the monkey faces', () => {
    // Facing PI/2 looks along -x
    expect(punchReaches(me, Math.PI / 2, -1.5, 0, 0.5)).toBe(true);
    expect(punchReaches(me, Math.PI / 2, 1.5, 0, 0.5)).toBe(false);
    expect(punchReaches(me, Math.PI, 0, 1.5, 0.5)).toBe(true);
  });

  it('has a limited reach, and bigger targets are hit from further away', () => {
    expect(punchReaches(me, 0, 0, -2.6, 0.5)).toBe(false);
    expect(punchReaches(me, 0, 0, -2.6, 1.4)).toBe(true);
  });

  it('stops hitting before the arm is back', () => {
    expect(PUNCH_HIT_UNTIL).toBeLessThan(PUNCH_TIME);
  });
});
