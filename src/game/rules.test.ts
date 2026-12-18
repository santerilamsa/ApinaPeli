import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { EMPTY_STATS } from './achievements';
import { RUSH_MIN_MS } from './bossRush';
import { STAGES } from './levels';

const rules = readFileSync(resolve(__dirname, '../../firestore.rules'), 'utf8');

describe('firestore.rules limits', () => {
  it('lets a cloud save hold every stage', () => {
    const limit = Number(rules.match(/d\.progress\.size\(\) <= (\d+)/)?.[1]);
    expect(limit).toBeGreaterThanOrEqual(STAGES.length);
  });

  it('has room for every stage number on the leaderboards', () => {
    // stage ids are matched as 'stage-[0-9]{1,2}'
    expect(STAGES.length).toBeLessThanOrEqual(100);
  });

  it('keeps the boss rush minimum in step with the game', () => {
    const block = rules.slice(rules.indexOf('match /bossrush/'));
    expect(Number(block.match(/d\.timeMs >= (\d+)/)?.[1])).toBe(RUSH_MIN_MS);
  });

  it('lets the cloud save stats map hold every stat', () => {
    const limit = Number(rules.match(/d\.stats\.size\(\) <= (\d+)/)?.[1]);
    expect(Object.keys(EMPTY_STATS).length).toBeLessThanOrEqual(limit);
  });
});
