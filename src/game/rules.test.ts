import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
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
});
