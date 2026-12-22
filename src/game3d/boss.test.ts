import { describe, expect, it } from 'vitest';
import { Arena, BOSS_GUARD, BOSS_SPECS, BossAttack, BossState, canSpinHit, hitBoss, isStomp, newBoss, stepBoss, touchesBoss } from './boss';
import { mulberry32 } from './generator';

const ARENA: Arena = { x0: -10, x1: 10, z0: -30, z1: 10 };
const DT = 1 / 60;

function run(b: BossState, seconds: number, target = { x: 0, z: 4 }) {
  const rand = mulberry32(1);
  const all = { projectiles: 0, shockwaves: 0, rocks: 0, attacks: new Set<BossAttack>() };
  for (let t = 0; t < seconds; t += DT) {
    const ev = stepBoss(b, target, DT, ARENA, rand);
    all.projectiles += ev.projectiles.length;
    all.shockwaves += ev.shockwaves.length;
    all.rocks += ev.rocks.length;
    if (b.attack) all.attacks.add(b.attack);
  }
  return all;
}

describe('boss', () => {
  it('every species has hit points and a sensible size', () => {
    for (const s of Object.values(BOSS_SPECS)) {
      expect(s.hp).toBeGreaterThanOrEqual(3);
      expect(s.hp).toBeLessThanOrEqual(6);
      expect(s.radius).toBeGreaterThan(0.5);
      expect(s.height).toBeGreaterThan(0.8);
    }
  });

  it('uses every attack of its pattern over time and stays in the arena', () => {
    const b = newBoss(BOSS_SPECS.croc, 0, -16);
    const seen = run(b, 40);
    expect(seen.attacks.has('charge')).toBe(true);
    expect(seen.attacks.has('leap')).toBe(true);
    expect(seen.shockwaves).toBeGreaterThan(0);
    expect(b.x).toBeGreaterThanOrEqual(ARENA.x0);
    expect(b.x).toBeLessThanOrEqual(ARENA.x1);
    expect(b.z).toBeGreaterThanOrEqual(ARENA.z0);
    expect(b.z).toBeLessThanOrEqual(ARENA.z1);
  });

  it('throwers throw', () => {
    const b = newBoss(BOSS_SPECS.gorilla, 0, -16);
    expect(run(b, 15).projectiles).toBeGreaterThan(0);
  });

  it('storm bosses start the rock rain in the second half of the fight', () => {
    const b = newBoss(BOSS_SPECS.eagle, 0, -16);
    expect(run(b, 30).rocks).toBe(0);
    hitBoss(b);
    b.guard = 0;
    hitBoss(b);
    b.guard = 0;
    expect(b.hp * 2).toBeLessThanOrEqual(b.maxHp);
    expect(run(b, 40).rocks).toBeGreaterThan(0);
  });

  it('is beaten by stomps, with a guard between them', () => {
    const b = newBoss(BOSS_SPECS.gorilla, 0, -16);
    expect(hitBoss(b)).toBe(true);
    expect(b.phase).toBe('hurt');
    expect(hitBoss(b)).toBe(false); // guarded
    run(b, BOSS_GUARD + 0.1);
    expect(hitBoss(b)).toBe(true);
    run(b, BOSS_GUARD + 0.1);
    expect(hitBoss(b)).toBe(true);
    expect(b.phase).toBe('dead');
    expect(b.hp).toBe(0);
    expect(hitBoss(b)).toBe(false);
    // A dead boss does nothing
    const ev = stepBoss(b, { x: 0, z: 0 }, DT, ARENA, mulberry32(2));
    expect(ev.projectiles).toHaveLength(0);
  });

  it('tells a stomp on the head from a hit on the side', () => {
    const b = newBoss(BOSS_SPECS.gorilla, 0, -16);
    expect(isStomp(b, b.spec.height + 0.1, -5)).toBe(true);
    expect(isStomp(b, 0.2, -5)).toBe(false);
    expect(isStomp(b, b.spec.height + 0.1, 5)).toBe(false); // still going up
    expect(touchesBoss(b, 0.5, 0, -16)).toBe(true);
    expect(touchesBoss(b, 8, 0, -16)).toBe(false);
  });

  it('can be spun at only while stunned', () => {
    const b = newBoss(BOSS_SPECS.croc, 0, -16);
    expect(canSpinHit(b)).toBe(false);
    b.phase = 'recover';
    b.attack = 'charge';
    expect(canSpinHit(b)).toBe(true);
    b.attack = 'throw';
    expect(canSpinHit(b)).toBe(false);
  });

  it('gets faster as it loses hit points', () => {
    const slow = newBoss(BOSS_SPECS.mammoth, 0, -16);
    const fast = newBoss(BOSS_SPECS.mammoth, 0, -16);
    fast.hp = 2;
    fast.timer = slow.timer = 0;
    stepBoss(slow, { x: 0, z: 4 }, DT, ARENA, mulberry32(1));
    stepBoss(fast, { x: 0, z: 4 }, DT, ARENA, mulberry32(1));
    expect(fast.timer).toBeLessThan(slow.timer);
  });
});
