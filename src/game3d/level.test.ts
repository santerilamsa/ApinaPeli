import { describe, expect, it } from 'vitest';
import { crateBox, LEVELS, LevelDef } from './level';
import { Box, newPlayer, overlaps, PlayerInput, stepPlayer } from './player';
import { isLevelUnlocked, loadRecords, saveResult } from './records';

const DT = 1 / 90;

/** Top of the highest slab or mover under (x, z), or null over a pit. */
function groundAt(level: LevelDef, x: number, z: number): number | null {
  let top: number | null = null;
  for (const s of level.slabs) {
    if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) top = Math.max(top ?? -Infinity, s.top);
  }
  for (const m of level.movers) {
    const reach = m.axis === 'x' ? m.range : 0;
    const reachZ = m.axis === 'z' ? m.range : 0;
    if (Math.abs(x - m.x) <= m.w / 2 + reach && Math.abs(z - m.z) <= m.d / 2 + reachZ) top = Math.max(top ?? -Infinity, m.top);
  }
  for (const c of level.gadgets.crumbles) {
    if (Math.abs(x - c.x) <= c.w / 2 && Math.abs(z - c.z) <= c.d / 2) top = Math.max(top ?? -Infinity, c.top);
  }
  return top;
}

/** Is there a vine or a bounce pad between these two points of the path? */
const helped = (level: LevelDef, from: number, to: number) =>
  level.gadgets.vines.some((v) => v.z < from && v.z > to) || level.gadgets.pads.some((p) => p.z < from + 5 && p.z > to - 5);

describe.each(LEVELS)('level $id', (entry) => {
  const level = entry.build();

  it('has something to stand on under every crate, crab, crusher, banana, checkpoint and the goal', () => {
    for (const c of level.crates) {
      const g = groundAt(level, c.x, c.z);
      expect(g, `crate at z=${c.z}`).not.toBeNull();
      expect(c.y).toBeGreaterThanOrEqual(g!);
    }
    for (const c of level.crabs) {
      expect(groundAt(level, c.x - c.range, c.z), `crab at z=${c.z}`).not.toBeNull();
      expect(groundAt(level, c.x + c.range, c.z)).not.toBeNull();
    }
    for (const c of level.crushers) {
      expect(groundAt(level, c.x - c.range, c.z), `crusher at z=${c.z}`).toBe(c.y);
      expect(groundAt(level, c.x + c.range, c.z)).toBe(c.y);
    }
    for (const b of level.bananas) {
      // Bananas over a pit are fine (they mark the jump) as long as there is ground close by.
      const near = [0, -3, 3].some((dz) => groundAt(level, b.x, b.z + dz) !== null) || level.gadgets.vines.some((v) => Math.abs(v.z - b.z) < 5);
      expect(near, `banana at z=${b.z}`).toBe(true);
    }
    for (const c of [...level.checkpoints, level.start, level.goal]) {
      expect(groundAt(level, c.x, c.z)).toBe(c.y);
    }
  });

  it('keeps the start free of solids', () => {
    const p = newPlayer(level.start.x, level.start.y, level.start.z);
    const solids: Box[] = [...level.walls, ...level.crates.map(crateBox)];
    for (const s of solids) expect(overlaps(p, s)).toBe(false);
  });

  it('can be crossed: a running jump (with the double jump) clears the widest pit', () => {
    const moverSlabs = level.movers.map((m) => ({
      x0: m.x - m.w / 2,
      x1: m.x + m.w / 2,
      z0: m.z - m.d / 2,
      z1: m.z + m.d / 2,
      top: m.top,
    }));
    const falling = level.gadgets.crumbles.map((c) => ({ z0: c.z - c.d / 2, z1: c.z + c.d / 2 }));
    const gaps: number[] = [];
    const sorted = [...level.slabs, ...moverSlabs, ...falling].sort((a, b) => b.z1 - a.z1);
    for (let i = 1; i < sorted.length; i++) {
      const g = sorted[i - 1].z0 - sorted[i].z1;
      // Vines and pads carry further than a jump: the autopilot tests those
      if (g > 0.5 && !helped(level, sorted[i - 1].z0, sorted[i].z1)) gaps.push(g);
    }
    const widest = Math.max(0, ...gaps);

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
  });

  it('leaves a free lane past every spike strip', () => {
    for (const sp of level.spikes) {
      expect(groundAt(level, (sp.x0 + sp.x1) / 2, (sp.z0 + sp.z1) / 2), `spikes at z=${sp.z0}`).toBe(sp.y);
      expect(8 - (sp.x1 - sp.x0)).toBeGreaterThanOrEqual(2.5);
    }
  });

  it('steps up by no more than a jump can manage', () => {
    const sorted = [...level.slabs].sort((a, b) => b.z1 - a.z1);
    for (let i = 1; i < sorted.length; i++) {
      const adjacent = Math.abs(sorted[i - 1].z0 - sorted[i].z1) < 0.01;
      if (adjacent && !helped(level, sorted[i - 1].z0, sorted[i].z1)) expect(sorted[i].top - sorted[i - 1].top).toBeLessThanOrEqual(1.6);
    }
  });

  it('has its gadgets where they can be used', () => {
    const g = level.gadgets;
    for (const p of [...g.pads, ...g.jets, ...g.icicles]) expect(groundAt(level, p.x, p.z), `gadget at z=${p.z}`).toBe(p.y);
    for (const m of g.maces) expect(groundAt(level, 0, m.z)! + 0.7).toBeLessThan(m.y - m.len);
    for (const b of g.boulders) for (const x of b.lanes) for (const z of [b.zFrom, b.zTo]) expect(groundAt(level, x, z)).toBe(b.y);
    // Nobody is sent back to a spot where something hits at once
    for (const c of level.checkpoints) {
      for (const b of g.boulders) expect(c.z > b.zTo + 1.5 || c.z < b.zFrom - 1.5).toBe(true);
    }
  });

  it('has a goal at the end of the level', () => {
    expect(level.goal.z).toBeLessThan(level.checkpoints[level.checkpoints.length - 1].z);
  });
});

describe('level list and records', () => {
  it('has unique, ordered ids and 5 levels in each of the 9 worlds', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(LEVELS.map((_, i) => i + 1));
    expect(LEVELS).toHaveLength(45);
    for (const w of new Set(LEVELS.map((l) => l.world))) expect(LEVELS.filter((l) => l.world === w)).toHaveLength(5);
  });

  it('makes the levels of a world different from each other', () => {
    for (const w of new Set(LEVELS.map((l) => l.world))) {
      const looks = LEVELS.filter((l) => l.world === w).map((l) => {
        const d = l.build();
        const g = d.gadgets;
        return JSON.stringify([g.vines.length, g.pads.length, g.crumbles.length, g.boulders.length, d.slabs.filter((s) => s.beam).length, d.spikes.length]);
      });
      expect(new Set(looks).size, `${w}: ${looks.join(' ')}`).toBe(5);
    }
  });

  it('builds the same level every time', () => {
    for (const l of LEVELS) expect(JSON.stringify(l.build())).toBe(JSON.stringify(l.build()));
  });

  it('unlocks levels one by one inside a world, and every world starts open', () => {
    expect(isLevelUnlocked(0, undefined, {})).toBe(true);
    expect(isLevelUnlocked(1, 1, {})).toBe(false);
    expect(isLevelUnlocked(1, 1, { 1: { time: 50, bananas: 1, crates: 1 } })).toBe(true);
    // The first level of every world needs nothing
    for (const l of LEVELS.filter((x) => x.number === 0)) expect(isLevelUnlocked(l.number, undefined, {})).toBe(true);
  });

  it('keeps the fastest time and the best counts', () => {
    const store = new Map<string, string>();
    const fake = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    (globalThis as unknown as { window: unknown }).window = { localStorage: fake };
    try {
      expect(saveResult(1, { time: 60, bananas: 10, crates: 5 }).newBest).toBe(true);
      const r = saveResult(1, { time: 70, bananas: 20, crates: 3 });
      expect(r.newBest).toBe(false);
      expect(r.record).toEqual({ time: 60, bananas: 20, crates: 5 });
      expect(loadRecords()[1]).toEqual({ time: 60, bananas: 20, crates: 5 });
      store.set('apinarata_3d_records_v1', '{"1":{"time":"x"},"abc":{"time":1}}');
      expect(loadRecords()).toEqual({});
    } finally {
      delete (globalThis as unknown as { window?: unknown }).window;
    }
  });
});

describe('boss arenas', () => {
  it('the last level of every world has a boss in an arena with solid floor, the others none', () => {
    for (const l of LEVELS) {
      const d = l.build();
      if (l.number !== 4) {
        expect(d.boss, l.name.en).toBeUndefined();
        continue;
      }
      expect(d.boss, l.name.en).toBeDefined();
      const a = d.boss!.arena;
      const floor = d.slabs.find((s) => s.x0 <= a.x0 && s.x1 >= a.x1 && s.z0 <= a.z0 && s.z1 >= a.z1);
      expect(floor, `${l.name.en} arena floor`).toBeDefined();
      expect(d.boss!.z).toBeGreaterThan(a.z0);
      expect(d.boss!.z).toBeLessThan(a.z1);
      expect(d.goal.z).toBeGreaterThan(a.z0 - 1);
    }
  });
});

describe('crate star', () => {
  it('has crates to break in every level', () => {
    for (const l of LEVELS) expect(l.build().crates.length, `level ${l.id}`).toBeGreaterThanOrEqual(4);
  });
});

describe('replaying levels', () => {
  const rec = { time: 50, bananas: 1, crates: 0 };

  it('keeps every cleared level of a world open', () => {
    const records = { 1: rec, 2: rec, 3: rec, 4: rec, 5: rec };
    for (let n = 0; n < 5; n++) expect(isLevelUnlocked(n, n > 0 ? n : undefined, records)).toBe(true);
    // The next world still starts from its first level
    expect(isLevelUnlocked(1, 6, records)).toBe(false);
  });

  it('opens a cleared level even when the one before it is missing', () => {
    expect(isLevelUnlocked(3, 3, { 4: rec })).toBe(true);
    expect(isLevelUnlocked(2, 2, { 4: rec })).toBe(true);
    expect(isLevelUnlocked(4, 4, { 4: rec })).toBe(true);
    // A cleared level of the next world does not count
    expect(isLevelUnlocked(4, 4, { 6: rec })).toBe(false);
  });
});
