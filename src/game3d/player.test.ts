import { describe, expect, it } from 'vitest';
import { Box, newPlayer, PLAYER, PlayerInput, stepPlayer } from './player';

const DT = 1 / 60;
const IDLE: PlayerInput = { moveX: 0, moveZ: 0, jumpPressed: false, jumpHeld: false };
const floor: Box = { x0: -50, x1: 50, y0: -2, y1: 0, z0: -50, z1: 50 };

function run(s: ReturnType<typeof newPlayer>, input: Partial<PlayerInput>, solids: Box[], seconds: number) {
  const inp = { ...IDLE, ...input };
  for (let i = 0; i < seconds / DT; i++) stepPlayer(s, inp, solids, DT);
}

describe('player physics', () => {
  it('falls onto the floor and stands on it', () => {
    const s = newPlayer(0, 3, 0);
    run(s, {}, [floor], 1.5);
    expect(s.y).toBeCloseTo(0, 3);
    expect(s.onGround).toBe(true);
  });

  it('runs forward (towards -z) and stops at a wall', () => {
    const wall: Box = { x0: -5, x1: 5, y0: 0, y1: 3, z0: -10, z1: -9 };
    const s = newPlayer(0, 0, 0);
    run(s, { moveZ: 1 }, [floor, wall], 3);
    expect(s.z).toBeLessThan(0);
    expect(s.z).toBeGreaterThan(-9 + PLAYER.radius - 0.01);
  });

  it('jumps and lands again', () => {
    const s = newPlayer(0, 0, 0);
    run(s, {}, [floor], 0.2);
    let peak = 0;
    stepPlayer(s, { ...IDLE, jumpPressed: true, jumpHeld: true }, [floor], DT);
    for (let i = 0; i < 120; i++) {
      stepPlayer(s, { ...IDLE, jumpHeld: true }, [floor], DT);
      peak = Math.max(peak, s.y);
    }
    expect(peak).toBeGreaterThan(2);
    expect(s.onGround).toBe(true);
  });

  it('allows exactly one extra jump in the air', () => {
    const s = newPlayer(0, 0, 0);
    run(s, {}, [floor], 0.2);
    stepPlayer(s, { ...IDLE, jumpPressed: true, jumpHeld: true }, [floor], DT);
    run(s, { jumpHeld: true }, [floor], 0.25);
    const r2 = stepPlayer(s, { ...IDLE, jumpPressed: true, jumpHeld: true }, [floor], DT);
    expect(r2.doubleJumped).toBe(true);
    run(s, { jumpHeld: true }, [floor], 0.1);
    const r3 = stepPlayer(s, { ...IDLE, jumpPressed: true, jumpHeld: true }, [floor], DT);
    expect(r3.doubleJumped).toBe(false);
  });

  it('still jumps shortly after running off a ledge (coyote time)', () => {
    const ledge: Box = { x0: -2, x1: 2, y0: -2, y1: 0, z0: -2, z1: 2 };
    const s = newPlayer(0, 0, 0);
    run(s, {}, [ledge], 0.2);
    // Run off the +x edge, then press jump a few frames after leaving it.
    let left = false;
    for (let i = 0; i < 200 && !left; i++) {
      stepPlayer(s, { ...IDLE, moveX: 1 }, [ledge], DT);
      left = !s.onGround;
    }
    expect(left).toBe(true);
    for (let i = 0; i < 3; i++) stepPlayer(s, { ...IDLE, moveX: 1 }, [ledge], DT);
    const r = stepPlayer(s, { ...IDLE, moveX: 1, jumpPressed: true, jumpHeld: true }, [ledge], DT);
    expect(r.jumped).toBe(true);
  });

  it('reports the crate it lands on and bumps its head from below', () => {
    const crate: Box = { x0: -0.5, x1: 0.5, y0: 0, y1: 1, z0: -0.5, z1: 0.5 };
    const s = newPlayer(0, 3, 0);
    let landed: Box | null = null;
    for (let i = 0; i < 120 && !landed; i++) landed = stepPlayer(s, IDLE, [floor, crate], DT).landedOn;
    expect(landed).toBe(crate);
    expect(s.y).toBeCloseTo(1, 3);

    const low: Box = { x0: -1, x1: 1, y0: 2, y1: 3, z0: -1, z1: 1 };
    const p = newPlayer(0, 0, 0);
    run(p, {}, [floor, low], 0.2);
    let hit: Box | null = null;
    stepPlayer(p, { ...IDLE, jumpPressed: true, jumpHeld: true }, [floor, low], DT);
    for (let i = 0; i < 60 && !hit; i++) hit = stepPlayer(p, { ...IDLE, jumpHeld: true }, [floor, low], DT).headHit;
    expect(hit).toBe(low);
  });
});
