import { describe, expect, it } from 'vitest';
import { angleTo, followBoss, LOOSE, straighten, turnInput, wrap } from './orbit';

const input = (moveX: number, moveZ: number) => ({ moveX, moveZ, jumpPressed: false, jumpHeld: false });

describe('boss camera', () => {
  it('leaves the camera alone while the boss is in view', () => {
    expect(followBoss(0, { x: 0, z: 0 }, { x: 1, z: -8 }, 0.1)).toBe(0);
  });

  it('turns round in a few seconds when the boss goes behind the monkey', () => {
    const [p, boss] = [{ x: 0, z: 0 }, { x: 0.5, z: 8 }];
    let a = 0;
    for (let i = 0; i < 180; i++) a = followBoss(a, p, boss, 1 / 60);
    expect(Math.abs(wrap(angleTo(p, boss) - a))).toBeLessThan(LOOSE + 0.1);
  });

  it('does not spin when the boss is right next to the monkey', () => {
    expect(followBoss(0.3, { x: 0, z: 0 }, { x: 0, z: 1 }, 0.1)).toBe(0.3);
  });

  it('moves the monkey towards the boss when it runs forward with the boss ahead', () => {
    const [p, boss] = [{ x: 1, z: -3 }, { x: -4, z: 6 }];
    const r = turnInput(input(0, 1), angleTo(p, boss));
    const d = Math.hypot(boss.x - p.x, boss.z - p.z);
    expect(r.moveX).toBeCloseTo((boss.x - p.x) / d);
    expect(-r.moveZ).toBeCloseTo((boss.z - p.z) / d);
  });

  it('goes back to normal after the fight', () => {
    let a = 3;
    for (let i = 0; i < 300; i++) a = straighten(a, 1 / 60);
    expect(a).toBe(0);
    expect(turnInput(input(1, 0), 0)).toEqual(input(1, 0));
  });
});
