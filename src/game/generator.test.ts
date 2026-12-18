import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dailyKey, getDaily, msUntilNextDaily } from './daily';
import { GenSpec, generateClimbStage, generateStage, generateWaterStage, StageIdea, Tier, worldHeightFor } from './generator';

const spec = (over: Partial<GenSpec> = {}): GenSpec => ({
  id: 999,
  seed: 12345,
  name: 'Test',
  subtitle: 'Test',
  difficulty: 'Medium',
  theme: 'swampMist',
  kind: 'earth',
  tier: 'medium',
  blocks: 9,
  boss: { name: 'Test Boss', variant: 'jade', speedScale: 1, hp: 4 },
  ...over,
});

describe('generator', () => {
  it('builds the same stage from the same seed', () => {
    const a = generateStage(spec(), worldHeightFor('medium')).stage;
    const b = generateStage(spec(), worldHeightFor('medium')).stage;
    expect(a).toEqual(b);
  });

  it('builds a different stage from another seed', () => {
    const a = generateStage(spec({ seed: 1 }), worldHeightFor('medium')).stage;
    const b = generateStage(spec({ seed: 2 }), worldHeightFor('medium')).stage;
    expect(a.platforms).not.toEqual(b.platforms);
  });

  it('is repeatable for climb and water stages too', () => {
    const climb = spec({ tier: 'climb', theme: 'gardenMorning' });
    expect(generateClimbStage(climb).stage).toEqual(generateClimbStage(climb).stage);
    const water = spec({ tier: 'water', theme: 'reefDay' });
    expect(generateWaterStage(water).stage).toEqual(generateWaterStage(water).stage);
  });

  // The stage files are generated once and committed. Saves and leaderboards point at
  // stages by index, so a generator change must not silently reshape existing stages.
  // If you changed the generator on purpose (or hand-edited a stage file), re-run
  // `npx tsx scripts/generate-levels.ts` and check the stages in the game.
  it('still produces exactly the committed stage files', () => {
    const repo = resolve(__dirname, '../..');
    const out = mkdtempSync(join(tmpdir(), 'apinarata-levels-'));
    try {
      mkdirSync(join(out, 'src/game'), { recursive: true });
      const tsx = join(repo, 'node_modules/tsx/dist/cli.mjs');
      execFileSync(process.execPath, [tsx, join(repo, 'scripts/generate-levels.ts'), out], { stdio: 'ignore' });
      const files = ['levelsExtra', 'levelsExpert', 'levelsMore', 'levelsIce', 'levelsClimb', 'levelsDark', 'levelsWater'];
      for (const f of files) {
        const fresh = readFileSync(join(out, 'src/game', `${f}.ts`), 'utf8').replace(/\r\n/g, '\n');
        const committed = readFileSync(join(repo, 'src/game', `${f}.ts`), 'utf8').replace(/\r\n/g, '\n');
        expect(fresh, `${f}.ts differs from the generator output`).toBe(committed);
      }
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  }, 60000);
});

describe('stage ideas and set pieces', () => {
  const tiers: Tier[] = ['easy', 'medium', 'hard', 'expert', 'legend', 'mythic', 'dark'];
  const build = (tier: Tier, idea: StageIdea, seed: number) =>
    generateStage(spec({ tier, idea, seed, blocks: 11 }), worldHeightFor(tier));
  const seeds = [11, 222, 3333, 44444];

  it("shows the stage's idea in every tier", () => {
    for (const tier of tiers) {
      for (const seed of seeds) {
        expect(build(tier, 'rafts', seed).stage.movingPlatforms.length, `${tier} rafts`).toBeGreaterThan(0);
        expect(build(tier, 'bounce', seed).stage.mushrooms.length, `${tier} bounce`).toBeGreaterThan(0);
        expect(build(tier, 'crumble', seed).stage.crumblePlatforms.length, `${tier} crumble`).toBeGreaterThan(0);
      }
    }
  }, 30000);

  it('mixes at least two set pieces into every stage', () => {
    for (const tier of tiers) {
      for (const seed of seeds) {
        const { log } = build(tier, 'stones', seed);
        expect(log.filter((l) => l.includes('piece')).length, `${tier} seed ${seed}`).toBeGreaterThanOrEqual(2);
      }
    }
  }, 30000);

  it('builds lifts that go up to a higher block', () => {
    const lifts = seeds
      .flatMap((seed) => build('medium', 'heights', seed).stage.movingPlatforms)
      .filter((m) => m.dx === 0);
    expect(lifts.length).toBeGreaterThan(0);
    for (const m of lifts) expect(m.dy).toBeGreaterThan(140);
  }, 30000);

  it('builds updraft shafts in heights stages, over gaps no jump can cross', () => {
    for (const tier of tiers) {
      const stages = seeds.map((seed) => build(tier, 'heights', seed).stage);
      const shafts = stages.flatMap((s) => s.updrafts ?? []);
      expect(shafts.length, tier).toBeGreaterThan(0);
      for (const s of stages) {
        const grounds = s.platforms.filter((p) => p.y + p.h >= s.height - 2);
        for (const u of s.updrafts ?? []) {
          // In a gap: no ground block under or inside the column
          expect(grounds.some((p) => p.x < u.x + u.w && p.x + p.w > u.x), JSON.stringify(u)).toBe(false);
          expect(u.liftSpeed).toBeGreaterThan(0);
          expect(u.h).toBeGreaterThan(150);
        }
      }
    }
  }, 30000);

  it('hangs vine chains over chasms in stones and flyers stages', () => {
    for (const idea of ['stones', 'flyers'] as const) {
      const vines = tiers.flatMap((tier) => seeds.flatMap((seed) => build(tier, idea, seed).stage.vines ?? []));
      expect(vines.length, idea).toBeGreaterThan(0);
      expect(vines.length % 2).toBe(0); // always in pairs
      for (const v of vines) expect(v.length).toBeGreaterThanOrEqual(140);
    }
  }, 30000);

  it('builds two-wall towers in walls stages', () => {
    for (const tier of ['expert', 'legend'] as const) {
      const logs = seeds.flatMap((seed) => build(tier, 'walls', seed).log);
      const towers = logs.filter((l) => l.includes('piece tower'));
      expect(towers.length, tier).toBeGreaterThan(0);
      for (const l of towers) expect(Number(l.match(/up (\d+)/)![1])).toBeGreaterThanOrEqual(460);
    }
    // Tiers without wall climbs never get one
    for (const tier of ['easy', 'medium', 'hard'] as const) {
      for (const seed of seeds) expect(build(tier, 'heights', seed).log.some((l) => l.includes('piece tower'))).toBe(false);
    }
  }, 30000);

  it('picks an idea for the daily stage from its seed', () => {
    const a = generateStage(spec({ seed: 7 }), worldHeightFor('medium')).log[0];
    expect(a).toMatch(/idea: \w+/);
  }, 30000);
});

describe('daily challenge', () => {
  const day = (iso: string) => new Date(iso);

  it('uses the UTC date as the key', () => {
    expect(dailyKey(day('2026-11-17T12:00:00Z'))).toBe('20261117');
    // 01:30 on the 18th in Finland is still the 17th in UTC.
    expect(dailyKey(day('2026-11-18T01:30:00+02:00'))).toBe('20261117');
  });

  it('counts down to the next UTC midnight', () => {
    expect(msUntilNextDaily(day('2026-11-17T23:00:00Z'))).toBe(60 * 60 * 1000);
    expect(msUntilNextDaily(day('2026-11-17T00:00:00Z'))).toBe(24 * 60 * 60 * 1000);
  });

  it('gives everyone the same stage on the same day', () => {
    const a = getDaily(day('2026-03-05T08:00:00Z'));
    const morning = structuredClone(a.stage);
    getDaily(day('2026-03-06T08:00:00Z')); // clears the cache
    const b = getDaily(day('2026-03-05T21:00:00Z'));
    expect(b.stage).toEqual(morning);
  });

  it('builds a stage every day of the year', () => {
    const start = Date.UTC(2027, 0, 1);
    for (let d = 0; d < 365; d++) {
      const date = new Date(start + d * 86400000);
      const daily = getDaily(date);
      expect(daily.key).toBe(dailyKey(date));
      expect(daily.stage.platforms.length).toBeGreaterThan(0);
      expect(daily.stage.boss).toBeDefined();
    }
  }, 60000);

  it('picks the difficulty from the weekday', () => {
    expect(getDaily(day('2026-11-29T12:00:00Z')).tier).toBe('medium'); // Sunday
    expect(getDaily(day('2026-12-01T12:00:00Z')).tier).toBe('hard'); // Tuesday
    expect(getDaily(day('2026-12-05T12:00:00Z')).tier).toBe('expert'); // Saturday
  });
});
