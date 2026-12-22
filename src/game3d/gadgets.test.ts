import { describe, expect, it } from 'vitest';
import { bendAt } from './bend';
import {
  bounce, canGrab, CRUMBLE_AWAY, CRUMBLE_HOLD, crumbleSolid, hangOn, letGo, onPad, stepCrumble, vineAngle, vineGrip, vinePeriod,
} from './gadgets';
import { LEVELS } from './level';
import { moodOf, withMood } from './moods';
import { newPlayer, stepPlayer } from './player';
import { THEMES } from './themes3d';

const DT = 1 / 60;
const EDGE = 0;
const vine = { x: 0, y: 8.2, z: -5.5, len: 6, amp: 0.58, speed: 1.8, phase: 0 };
const ground = [{ x0: -4, x1: 4, y0: -2, y1: 0, z0: EDGE, z1: 30 }];

/** Runs off the edge at time `t0` with a jump and a second jump in the air. Does it catch the vine? */
function catches(t0: number): boolean {
  const p = newPlayer(0, 0, 0.3);
  for (let i = 0; i < 90 && p.y > -1.5; i++) {
    const t = t0 + i * DT;
    if (canGrab(vine, t, p)) return true;
    stepPlayer(p, { moveX: 0, moveZ: 1, jumpPressed: i === 0 || i === 24, jumpHeld: true }, ground, DT);
  }
  return false;
}

describe('vines', () => {
  it('can be caught with most timings, not only the perfect one', () => {
    let ok = 0;
    for (let i = 0; i < 60; i++) if (catches((i / 60) * vinePeriod(vine))) ok++;
    expect(ok / 60).toBeGreaterThan(0.9);
  });

  it('carries the monkey and throws it forward', () => {
    const p = newPlayer(0, 0, 0);
    hangOn(vine, 1, p);
    expect(p.z).toBeCloseTo(vineGrip(vine, 1).z);
    letGo(p, false);
    expect(p.vz).toBeLessThan(0);
    expect(p.vy).toBeGreaterThan(0);
    letGo(p, true);
    expect(p.vz).toBeGreaterThan(0);
    expect(Math.abs(vineAngle(vine, 1))).toBeLessThanOrEqual(vine.amp);
  });
});

describe('pads and falling platforms', () => {
  it('bounces only a monkey that comes down on the pad', () => {
    const pad = { x: 0, y: 0, z: 0, r: 1, power: 20 };
    const p = newPlayer(0, 0.1, 0);
    p.vy = -3;
    expect(onPad(pad, p)).toBe(true);
    bounce(pad, p);
    expect(p.vy).toBe(20);
    expect(onPad(pad, p)).toBe(false);
  });

  /** Bounces off a pad towards a cliff without ever holding jump. `press`: jump is tapped this many frames later. */
  function climbs(power: number, height: number, gravity: number, jump: number, press: number | null): boolean {
    const mods = { accel: 1, gravity, jump };
    const wall = [{ x0: -4, x1: 4, y0: -3, y1: height, z0: -30, z1: 0 }, { x0: -4, x1: 4, y0: -2, y1: 0, z0: 0, z1: 20 }];
    const p = newPlayer(0, 0, 3.2);
    bounce({ x: 0, y: 0, z: 3.2, r: 1.1, power }, p, mods);
    for (let i = 0; i < 200; i++) {
      stepPlayer(p, { moveX: 0, moveZ: 1, jumpPressed: i === press, jumpHeld: i === press }, wall, DT, mods);
      if (p.onGround) return p.y > height - 0.01;
    }
    return false;
  }

  it('lifts the monkey up the cliff without holding jump, and tapping jump does no harm', () => {
    for (const l of LEVELS) {
      const level = l.build();
      const { gravity, jump } = THEMES[l.world].mods;
      for (const pad of level.gadgets.pads.filter((d) => d.power === 21)) {
        for (const press of [null, 0, 3, 8, 15, 25]) expect(climbs(pad.power, 4.6, gravity, jump, press), `level ${l.id}, press ${press}`).toBe(true);
      }
    }
  });

  it('a platform falls a moment after a step and comes back', () => {
    let t = stepCrumble(-1, false, DT);
    expect(t).toBe(-1);
    t = stepCrumble(t, true, DT);
    expect(crumbleSolid(t)).toBe(true);
    t = stepCrumble(t, false, CRUMBLE_HOLD + 0.1);
    expect(crumbleSolid(t)).toBe(false);
    expect(crumbleSolid(stepCrumble(t, false, CRUMBLE_AWAY))).toBe(true);
  });
});

describe('looks of the levels', () => {
  it('gives the five levels of a world five moods', () => {
    expect(new Set([0, 1, 2, 3, 4].map(moodOf)).size).toBe(5);
    for (const l of LEVELS) {
      const t = withMood(THEMES[l.world], moodOf(l.number));
      for (const c of t.sky) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      expect(t.fogFar).toBeGreaterThan(t.fogNear);
    }
  });

  it('keeps boss arenas straight', () => {
    expect(bendAt(5, -200, -194)).toEqual({ x: 0, y: 0 });
  });
});
