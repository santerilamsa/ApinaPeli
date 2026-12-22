import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getDaily3d } from '../game3d/challenges';
import { LEVELS } from '../game3d/level';
import { Board3D, boardId3d, isRankable3d, MAX_MS_3D, MIN_MS_3D } from './leaderboard';

const rules = readFileSync('firestore.rules', 'utf8');
const block = rules.slice(rules.indexOf('match /times3d/'), rules.indexOf('match /players3d/'));
const allowed = new RegExp(`^(?:${/board\.matches\('([^']+)'\)/.exec(block)![1]})$`);

const level: Board3D = { kind: 'level', levelId: 1 };
const rush: Board3D = { kind: 'rush' };

describe('3D leaderboards', () => {
  it('gives every board an id of its own that the rules allow', () => {
    const boards: Board3D[] = [...LEVELS.map((l): Board3D => ({ kind: 'level', levelId: l.id })), { kind: 'daily', day: getDaily3d().key }, rush];
    const ids = boards.map(boardId3d);
    expect(new Set(ids).size).toBe(47);
    for (const id of ids) expect(id).toMatch(allowed);
    for (const id of ['v1-level-0', 'v1-level-46', 'v1-daily-2026', 'stage-1', 'v2-rush', 'v1-rush2']) expect(id).not.toMatch(allowed);
  });

  it('takes only believable times', () => {
    expect(isRankable3d(level, 14_999)).toBe(false);
    expect(isRankable3d(level, 15_000)).toBe(true);
    expect(isRankable3d(rush, 29_999)).toBe(false);
    expect(isRankable3d(rush, 30_000)).toBe(true);
    expect(isRankable3d(level, MAX_MS_3D + 1)).toBe(false);
    expect(isRankable3d(level, 20_000.5)).toBe(false);
    expect(isRankable3d(level, NaN)).toBe(false);
  });

  it('has the same limits as the rules, and no level is too short for them', () => {
    expect(block).toContain(`board == 'v1-rush' ? ${MIN_MS_3D.rush} : ${MIN_MS_3D.level}`);
    expect(block).toContain(`d.timeMs <= ${MAX_MS_3D}`);
    for (const l of LEVELS) {
      const d = l.build();
      // Straight to the goal at running speed (7 m/s), with room for faster ways
      expect(((d.start.z - d.goal.z) / 7) * 1000).toBeGreaterThan(MIN_MS_3D.level * 1.5);
    }
  });
});
