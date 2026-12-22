import { describe, expect, it } from 'vitest';
import { buildLevel1, crateBox, slabBox } from './level';
import { Box, newPlayer, overlaps, PlayerInput, stepPlayer } from './player';

const DT = 1 / 90;
const level = buildLevel1();

/** Top of the highest slab under (x, z), or null over a pit. */
function groundAt(x: number, z: number): number | null {
  let top: number | null = null;
  for (const s of level.slabs) {
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) top = Math.max(top ?? -Infinity, s.top);
  }
  for (const m of level.movers) {
    const reach = m.axis === 'x' ? m.range : 0;
    const reachZ = m.axis === 'z' ? m.range : 0;
    if (Math.abs(x - m.x) <= m.w / 2 + reach && Math.abs(z - m.z) <= m.d / 2 + reachZ) top = Math.max(top ?? -Infinity, m.top);
  }
  return top;
}

describe('level 1', () => {
  it('has something to stand on under every crate, crab, banana, checkpoint and the goal', () => {
    for (const c of level.crates) {
      const g = groundAt(c.x, c.z);
      expect(g, `crate at z=${c.z}`).not.toBeNull();
      expect(c.y).toBeGreaterThanOrEqual(g!);
    }
    for (const c of level.crabs) {
      expect(groundAt(c.x - c.range, c.z), `crab at z=${c.z}`).not.toBeNull();
      expect(groundAt(c.x + c.range, c.z)).not.toBeNull();
    }
    for (const b of level.bananas) {
      // Bananas over a pit are fine (they mark the jump) as long as there is ground close by.
      const near = [0, -3, 3].some((dz) => groundAt(b.x, b.z + dz) !== null);
      expect(near, `banana at z=${b.z}`).toBe(true);
    }
    for (const c of [...level.checkpoints, level.start, level.goal]) {
      expect(groundAt(c.x, c.z)).toBe(c.y);
    }
  });

  it('keeps the start free of solids', () => {
    const p = newPlayer(level.start.x, level.start.y, level.start.z);
    const solids: Box[] = [...level.walls, ...level.crates.map(crateBox)];
    for (const s of solids) expect(overlaps(p, s)).toBe(false);
  });

  it('can be crossed: a running jump (with the double jump) clears the widest pit', () => {
    const solids = level.slabs.map((s) => slabBox(s));
    const gaps: number[] = [];
    const moverSlabs = level.movers.map((m) => ({
      x0: m.x - m.w / 2,
      x1: m.x + m.w / 2,
      z0: m.z - m.d / 2,
      z1: m.z + m.d / 2,
      top: m.top,
    }));
    const sorted = [...level.slabs, ...moverSlabs].sort((a, b) => b.z1 - a.z1);
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i - 1].z0 - sorted[i].z1;
      if (g > 0.5) gaps.push(g);
    }
    const widest = Math.max(...gaps);

    // Run to the edge of a long slab at full speed, jump there, double jump at the top.
    const slab: Box = { x0: -4, x1: 4, y0: -3, y1: 0, z0: -200, z1: 0 };
    const p = newPlayer(0, 0, -5);
    const run: PlayerInput = { moveX: 0, moveZ: 1, jumpPressed: false, jumpHeld: true };
    for (let i = 0; i < 90; i++) stepPlayer(p, run, [slab], DT); // get up to speed
    stepPlayer(p, { ...run, jumpPressed: true }, [slab], DT);
    let double = false;
    const startZ = p.z;
    let farthest = 0;
    for (let i = 0; i < 400; i++) {
      const wantDouble = !double && p.vy < 0;
      if (wantDouble) double = true;
      stepPlayer(p, { ...run, jumpPressed: wantDouble }, [], DT);
      farthest = Math.max(farthest, startZ - p.z);
      if (p.y < -0.01 && p.vy < 0) break;
    }
    // The player's body is 0.8 wide, so it can reach a little past its centre.
    expect(farthest + 0.8).toBeGreaterThan(widest + 1);
    expect(solids.length).toBeGreaterThan(0);
  });

  it('leaves a free lane past every spike strip', () => {
    for (const sp of level.spikes) {
      expect(groundAt((sp.x0 + sp.x1) / 2, (sp.z0 + sp.z1) / 2), `spikes at z=${sp.z0}`).toBe(sp.y);
      const free = 8 - (sp.x1 - sp.x0);
      expect(free).toBeGreaterThanOrEqual(2.5);
    }
  });

  it('has a goal at the end of the level', () => {
    expect(level.goal.z).toBeLessThan(level.checkpoints[level.checkpoints.length - 1].z);
  });
});
