import { describe, expect, it } from 'vitest';
import { Animal, animalFor, AnimalKind, ANIMALS, contact, newAnimal, REACH, stepAnimal, WORLD_ANIMALS } from './animals';
import { LEVELS } from './level';
import { WORLD_ORDER } from './themes3d';

const DEF = { x: 0, y: 2, z: -20, range: 3, speed: 2, phase: 1 };
const DT = 1 / 60;
const KINDS = Object.keys(ANIMALS) as AnimalKind[];

function watch(kind: AnimalKind, seconds: number, player: { x: number; y: number; z: number } | null, see: (a: Animal, prev: Animal) => void) {
  const a = newAnimal(kind, DEF);
  stepAnimal(a, 0, DT, null);
  for (let t = DT; t < seconds; t += DT) {
    const prev = { ...a };
    stepAnimal(a, t, DT, player);
    see(a, prev);
  }
}

describe('animals', () => {
  it('gives every world two animals of its own and starts with the ground walker', () => {
    for (const w of WORLD_ORDER) {
      expect(new Set(WORLD_ANIMALS[w]).size).toBe(2);
      expect(animalFor(w, 0)).toBe(WORLD_ANIMALS[w][0]);
      expect(animalFor(w, 1)).toBe(WORLD_ANIMALS[w][1]);
    }
    const used = new Set(WORLD_ORDER.flatMap((w) => WORLD_ANIMALS[w]));
    expect([...used].sort()).toEqual([...KINDS].sort());
  });

  it.each(KINDS)('%s stays near its spot, on or above the ground, and never teleports', (kind) => {
    for (const player of [null, { x: 3.5, y: 2, z: -14 }, { x: -3.5, y: 2, z: -18 }]) {
      watch(kind, 30, player, (a, prev) => {
        expect(Math.abs(a.x - DEF.x)).toBeLessThanOrEqual(3.5);
        expect(Math.abs(a.z - DEF.z)).toBeLessThanOrEqual(REACH + 0.01);
        expect(a.y).toBeGreaterThanOrEqual(DEF.y - 0.001);
        expect(Math.hypot(a.x - prev.x, a.y - prev.y, a.z - prev.z)).toBeLessThan(0.4);
      });
    }
  });

  it.each(['goat', 'toucan', 'dragonfly', 'bat'] as AnimalKind[])('%s warns before it strikes and leaves the far-away monkey alone', (kind) => {
    const modes: string[] = [];
    watch(kind, 12, { x: 1, y: 2, z: -15 }, (a) => {
      if (modes[modes.length - 1] !== a.mode) modes.push(a.mode);
    });
    expect(modes.slice(0, 6)).toEqual(['move', 'windup', 'strike', 'rest', 'return', 'move']);
    watch(kind, 12, { x: 1, y: 2, z: 10 }, (a) => expect(a.mode).toBe('move'));
  });

  it.each(KINDS)('%s comes low enough to be stomped or spun at some point', (kind) => {
    let lowest = Infinity;
    watch(kind, 20, { x: 0, y: 2, z: -16 }, (a) => (lowest = Math.min(lowest, a.y)));
    expect(lowest).toBeLessThan(DEF.y + 0.5);
  });

  it('tells stomps, spins and hurts apart; the hedgehog cannot be stomped', () => {
    const beetle = newAnimal('beetle', DEF);
    const at = (a: Animal, dy: number, vy: number) => ({ x: a.x, y: a.y + dy, z: a.z, vy });
    expect(contact(beetle, at(beetle, 0.5, -5), false)).toBe('stomp');
    expect(contact(beetle, at(beetle, 0, 0), false)).toBe('hurt');
    expect(contact(beetle, at(beetle, 0, 0), true)).toBe('spin');
    expect(contact(beetle, at(beetle, 3, -5), false)).toBe('none');
    const hog = newAnimal('hedgehog', DEF);
    expect(contact(hog, at(hog, 0.6, -5), false)).toBe('hurt');
    expect(contact(hog, at(hog, 0.6, -5), true)).toBe('spin');
  });

  it('puts both animals of the world in every level', () => {
    for (const l of LEVELS) {
      const level = l.build();
      const kinds = new Set(level.crabs.map((_, i) => animalFor(level.theme, i)));
      expect(kinds.size, `level ${l.id} (${l.name.en}) has ${level.crabs.length} animals`).toBe(2);
    }
  });

  it('has ground under everything a striking animal can reach', () => {
    for (const l of LEVELS) {
      const level = l.build();
      level.crabs.forEach((c, i) => {
        if (ANIMALS[animalFor(level.theme, i)].habit !== 'charge') return;
        for (const z of [c.z, c.z + REACH]) {
          const ok = level.slabs.some((s) => z >= s.z0 && z <= s.z1 && Math.abs(s.top - c.y) < 0.01);
          expect(ok, `${l.name.en}: goat at z=${c.z.toFixed(1)} reaches ${z.toFixed(1)}`).toBe(true);
        }
      });
    }
  });
});
