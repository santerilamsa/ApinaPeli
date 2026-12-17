import { describe, expect, it } from 'vitest';
import { BOSS_SIZE } from './bosses/catalog';
import { roomierArena } from './stageSetup';
import { CATEGORIES, STAGES } from './levels';

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

describe('boss arena ledge', () => {
  const water = CATEGORIES.find((c) => c.id === 'water')!;
  const megaW = Math.round(BOSS_SIZE.octopus.w * 1.2);
  const megaH = Math.round(BOSS_SIZE.octopus.h * 1.2);

  it.each(water.stages.map((i) => [STAGES[i].name, i] as const))('stays off the octopus in %s', (_, i) => {
    const before = STAGES[i];
    const stage = roomierArena(before, megaW);
    const b = stage.boss!;
    const octopus = { x: b.x, y: b.y - megaH, w: megaW, h: megaH };
    const ledges = stage.platforms.filter((p) => !before.platforms.includes(p) && p.w === 150 && p.h === 28);
    expect(ledges).toHaveLength(1);
    // Room to stand and jump between the ledge and the octopus
    expect(overlaps({ ...ledges[0], x: ledges[0].x - 40, w: ledges[0].w + 80 }, octopus)).toBe(false);
    expect(ledges[0].x).toBeGreaterThanOrEqual(b.arenaMinX);
  });

  it('keeps the usual place for bosses that move', () => {
    const s = STAGES[CATEGORIES[0].stages[7]];
    const b = s.boss!;
    const ledge = roomierArena(s).platforms.at(-1)!;
    expect(ledge.x).toBe(Math.round(b.arenaMinX + (b.arenaMaxX + 300 - b.arenaMinX) * 0.6 - 75));
  });
});
