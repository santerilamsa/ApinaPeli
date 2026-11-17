/**
 * Writes the generated stages into the game:
 *   src/game/levelsExtra.ts   Easy/Medium/Hard additions
 *   src/game/levelsExpert.ts  Expert category
 *
 * The generator itself lives in src/game/generator.ts (the daily challenge
 * uses it too). It checks every jump on the main route against the engine's
 * movement physics before accepting it.
 *
 * Run from the repo root: npx tsx scripts/generate-levels.ts
 * Then check the result in the game: every stage should be clearable.
 * To add a stage, add a spec (new id, seed, tier) and list its index in
 * CATEGORIES in src/game/levels.ts. Stages are only ever appended.
 */
import { writeFileSync } from 'node:fs';
import { GenSpec, generateStage, worldHeightFor } from '../src/game/generator';

const EXTRA_SPECS: GenSpec[] = [
  { id: 8, seed: 8101, name: 'Banana Grove', subtitle: 'Hop between sunny groves and outrun the Grove Guardian', difficulty: 'Easy', theme: 'sunset', kind: 'earth', tier: 'easy', blocks: 9,
    boss: { name: 'Grove Guardian', variant: 'forest', speedScale: 0.84, hp: 3 } },
  { id: 9, seed: 9203, name: 'Firefly Hollow', subtitle: 'Bounce on glowing mushrooms through a quiet hollow', difficulty: 'Easy', theme: 'moonlit', kind: 'earth', tier: 'easy', blocks: 9,
    boss: { name: 'Mega Gorilla', variant: 'moss', speedScale: 0.9, hp: 3 } },
  { id: 10, seed: 10307, name: 'Waterfall Steps', subtitle: 'Ride drifting rafts up the misty falls', difficulty: 'Medium', theme: 'swampBog', kind: 'stone', tier: 'medium', blocks: 9,
    boss: { name: 'Reed Lurker', variant: 'jade', speedScale: 1.0, hp: 4 } },
  { id: 11, seed: 11411, name: 'Crumbling Causeway', subtitle: 'Keep moving: the old causeway falls away under you', difficulty: 'Medium', theme: 'swampRain', kind: 'stone', tier: 'medium', blocks: 9,
    boss: { name: 'Causeway Gator', variant: 'moss', speedScale: 1.05, hp: 4 } },
  { id: 12, seed: 12517, name: 'Toucan Mire', subtitle: 'Cross the misty mire while toucans dive from above', difficulty: 'Medium', theme: 'swampNight', kind: 'earth', tier: 'medium', blocks: 10,
    boss: { name: 'Mega Croc', variant: 'ember', speedScale: 1.1, hp: 4 } },
  { id: 13, seed: 13619, name: 'Thorn Gorge', subtitle: 'Thread the thorny gorge with daring double jumps', difficulty: 'Hard', theme: 'mountainCliff', kind: 'stone', tier: 'hard', blocks: 10,
    boss: { name: 'Gorge Raptor', variant: 'ember', speedScale: 1.2, hp: 5 } },
  { id: 14, seed: 14723, name: 'Storm Ridge', subtitle: 'Leap crumbling ledges along the storm-dark ridge', difficulty: 'Hard', theme: 'mountainStorm', kind: 'earth', tier: 'hard', blocks: 10,
    boss: { name: 'Storm Eagle', variant: 'jade', speedScale: 1.26, hp: 5 } },
  { id: 15, seed: 15829, name: 'Eagle Peak', subtitle: 'The final climb: every trick you know, against the Peak Emperor', difficulty: 'Hard', theme: 'mountainPeak', kind: 'stone', tier: 'hard', blocks: 11,
    boss: { name: 'Peak Emperor', variant: 'silverback', speedScale: 1.32, hp: 6 } },
];

const EXPERT_SPECS: GenSpec[] = [
  { id: 16, seed: 16931, name: 'Temple Gate', subtitle: 'Climb your first walls: slide down, let go of the direction and jump off', difficulty: 'Expert', theme: 'templeGate', kind: 'earth', tier: 'expert', blocks: 10,
    boss: { name: 'Gate Golem', variant: 'moss', speedScale: 1.22, hp: 5 } },
  { id: 17, seed: 17041, name: 'Hedgehog Halls', subtitle: 'Spiky hedgehogs patrol halls of sheer walls', difficulty: 'Expert', theme: 'templeHall', kind: 'earth', tier: 'expert', blocks: 10,
    boss: { name: 'Hall Golem', variant: 'forest', speedScale: 1.26, hp: 5 } },
  { id: 18, seed: 18149, name: 'Bat Crypts', subtitle: 'Bats dive from the dark crypts: keep moving and look up', difficulty: 'Expert', theme: 'templeDeep', kind: 'stone', tier: 'expert', blocks: 11,
    boss: { name: 'Crypt Golem', variant: 'jade', speedScale: 1.3, hp: 6 } },
  { id: 19, seed: 19257, name: 'Ember Sanctum', subtitle: 'Wall-jump up the burning towers of the sanctum', difficulty: 'Expert', theme: 'templeEmber', kind: 'stone', tier: 'expert', blocks: 11,
    boss: { name: 'Ember Golem', variant: 'ember', speedScale: 1.34, hp: 6 } },
  { id: 20, seed: 20363, name: 'Moonlit Gauntlet', subtitle: 'Everything at once, against the ancient stone giant', difficulty: 'Expert', theme: 'templeMoon', kind: 'stone', tier: 'expert', blocks: 12,
    boss: { name: 'Ancient Colossus', variant: 'silverback', speedScale: 1.38, hp: 7 } },
];

// ---- Emit TypeScript ----
function lit(v: unknown, indent: string): string {
  if (Array.isArray(v)) {
    if (v.length === 0) return '[]';
    return '[\n' + v.map((x) => indent + '  ' + lit(x, indent + '  ')).join(',\n') + ',\n' + indent + ']';
  }
  if (v && typeof v === 'object') {
    const entries = Object.entries(v).filter(([, x]) => x !== undefined);
    const inline = entries.every(([, x]) => typeof x !== 'object');
    if (inline) return '{ ' + entries.map(([k, x]) => `${k}: ${lit(x, indent)}`).join(', ') + ' }';
    return '{\n' + entries.map(([k, x]) => `${indent}  ${k}: ${lit(x, indent + '  ')}`).join(',\n') + ',\n' + indent + '}';
  }
  if (typeof v === 'string') return `'${v.replace(/'/g, "\\'")}'`;
  return String(v);
}

function emit(specs: GenSpec[], exportName: string, file: string, what: string) {
  const out: string[] = [];
  for (const spec of specs) {
    const { stage, log } = generateStage(spec, worldHeightFor(spec.tier));
    console.log(`${spec.name} (${spec.tier}): width ${stage.width}, ${stage.bananas.length} bananas`);
    console.log(log.join('\n'));
    const { theme, ...rest } = stage;
    const body = lit(rest, '  ').replace(/^\{\n/, `{\n    theme: THEMES.${theme},\n`);
    out.push(`  // ${spec.name} · ${spec.difficulty} (generated, seed ${spec.seed})\n  ` + body);
  }
  const src = `/**
 * ${what}, made by scripts/generate-levels.ts, which checks every jump on
 * the main route against the engine's movement physics. Plain data like
 * levels.ts: safe to hand-edit, but re-running the script overwrites this file.
 */
import { THEMES } from './themes';
import { StageDefinition } from './types';

export const ${exportName}: StageDefinition[] = [
${out.join(',\n')},
];
`;
  writeFileSync(file, src);
  console.log(`wrote ${file}`);
}

const repo = process.argv[2] ?? '.';
emit(EXTRA_SPECS, 'EXTRA_STAGES', `${repo}/src/game/levelsExtra.ts`, 'Extra stages');
emit(EXPERT_SPECS, 'EXPERT_STAGES', `${repo}/src/game/levelsExpert.ts`, 'Expert stages');
