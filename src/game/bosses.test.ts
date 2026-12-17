import { describe, expect, it } from 'vitest';
import { swoopPoint, SWOOP_CLEARANCE } from './bossPaths';

describe("great bat's swoop", () => {
  const floor = 400;
  const h = 70;
  const from = 100;
  const to = 700;
  const monkeyX = 380;
  const top = 0;
  const low = floor - SWOOP_CLEARANCE - h;
  const ground = floor - h;
  const at = (u: number) => swoopPoint(from, to, monkeyX, top, low, ground, u);

  it('starts at the perch and lands on the floor at the far end', () => {
    expect(at(0)).toEqual([from, top]);
    expect(at(1)).toEqual([to, ground]);
  });

  it('passes over a standing monkey with room to spare', () => {
    const u = (monkeyX - from) / (to - from);
    const [x, y] = at(u);
    expect(x).toBeCloseTo(monkeyX);
    expect(y).toBeCloseTo(low);
    // Bat's feet 70 px over the floor, monkey is 44 px tall
    expect(floor - (y + h)).toBeGreaterThan(44);
  });

  it('never dips below the floor', () => {
    for (let k = 0; k <= 100; k++) expect(at(k / 100)[1]).toBeLessThanOrEqual(ground);
  });
});
