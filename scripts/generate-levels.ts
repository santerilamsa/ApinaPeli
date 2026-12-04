/**
 * Writes the generated stages into the game:
 *   src/game/levelsExtra.ts   Easy/Medium/Hard additions
 *   src/game/levelsExpert.ts  Expert category
 *   src/game/levelsMore.ts    newer, busier stages and the volcano world
 *   src/game/levelsIce.ts     ice cave world
 *   src/game/levelsClimb.ts   climb world: up-and-down stages
 *   src/game/levelsDark.ts    dark cave world
 *   src/game/levelsWater.ts   coral reef world (swimming and diving)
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
import { GenSpec, generateClimbStage, generateStage, generateWaterStage, StageIdea, worldHeightFor } from '../src/game/generator';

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
  { id: 13, seed: 13619, name: 'Thorn Gorge', subtitle: 'Thread the thorny gorge with daring double jumps', difficulty: 'Hard', theme: 'mountainCliff', kind: 'stone', tier: 'hard', blocks: 13,
    boss: { name: 'Gorge Raptor', variant: 'ember', speedScale: 1.2, hp: 5 } },
  { id: 14, seed: 14723, name: 'Storm Ridge', subtitle: 'Leap crumbling ledges along the storm-dark ridge', difficulty: 'Hard', theme: 'mountainStorm', kind: 'earth', tier: 'hard', blocks: 13,
    boss: { name: 'Storm Eagle', variant: 'jade', speedScale: 1.26, hp: 5 } },
  { id: 15, seed: 15829, name: 'Eagle Peak', subtitle: 'The final climb: every trick you know, against the Peak Emperor', difficulty: 'Hard', theme: 'mountainPeak', kind: 'stone', tier: 'hard', blocks: 14,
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

// Newer stages (indices 20+): three busier ones per category before its boss
// finale, and the volcano world (Legend). Ids follow the index (id = index + 1).
const MORE_SPECS: GenSpec[] = [
  // Easy · jungle
  { id: 21, seed: 21107, name: 'Coconut Cove', subtitle: 'Rafts, rolling coconuts and toucans around a sunny cove', difficulty: 'Easy', theme: 'lagoon', kind: 'earth', tier: 'easy', blocks: 13, busy: true,
    boss: { name: 'Cove Gorilla', variant: 'jade', speedScale: 0.86, hp: 3 } },
  { id: 22, seed: 22211, name: 'Toucan Treetops', subtitle: 'Hop the treetops while toucans swoop from every branch', difficulty: 'Easy', theme: 'canopy', kind: 'earth', tier: 'easy', blocks: 13, busy: true,
    boss: { name: 'Treetop Gorilla', variant: 'forest', speedScale: 0.88, hp: 3 } },
  { id: 23, seed: 23327, name: 'Liana Labyrinth', subtitle: 'A long winding jungle path full of beetles and thorns', difficulty: 'Easy', theme: 'meadow', kind: 'earth', tier: 'easy', blocks: 14, busy: true,
    boss: { name: 'Liana Gorilla', variant: 'moss', speedScale: 0.9, hp: 3 } },
  // Medium · swamp
  { id: 24, seed: 24433, name: 'Lily Lagoon', subtitle: 'Leap across lily pools as frogs hop after you', difficulty: 'Medium', theme: 'swampMist', kind: 'earth', tier: 'medium', blocks: 13, busy: true,
    boss: { name: 'Lily Croc', variant: 'jade', speedScale: 1.0, hp: 4 } },
  { id: 25, seed: 25541, name: 'Mangrove Maze', subtitle: 'Crumbling roots, drifting rafts and hedgehogs in the mangroves', difficulty: 'Medium', theme: 'swampDusk', kind: 'earth', tier: 'medium', blocks: 14, busy: true,
    boss: { name: 'Mangrove Croc', variant: 'moss', speedScale: 1.04, hp: 4 } },
  { id: 26, seed: 26653, name: 'Bog Bridges', subtitle: 'Rainy bog bridges with bats overhead', difficulty: 'Medium', theme: 'swampRain', kind: 'stone', tier: 'medium', blocks: 14, busy: true,
    boss: { name: 'Bog Croc', variant: 'ember', speedScale: 1.08, hp: 4 } },
  // Hard · mountains
  { id: 27, seed: 27767, name: 'Avalanche Ridge', subtitle: 'A long snowy ridge: goats charge and the ledges crumble', difficulty: 'Hard', theme: 'mountainPeak', kind: 'stone', tier: 'hard', blocks: 15, busy: true,
    boss: { name: 'Avalanche Eagle', variant: 'jade', speedScale: 1.22, hp: 5 } },
  { id: 28, seed: 28871, name: 'Windy Crags', subtitle: 'Wide gaps between windy crags, toucans and bats everywhere', difficulty: 'Hard', theme: 'mountainCliff', kind: 'stone', tier: 'hard', blocks: 15, busy: true,
    boss: { name: 'Crag Eagle', variant: 'ember', speedScale: 1.26, hp: 5 } },
  { id: 29, seed: 29983, name: 'Cloud Steps', subtitle: 'Climb from cloud to cloud above the peaks', difficulty: 'Hard', theme: 'mountainSky', kind: 'stone', tier: 'hard', blocks: 16, busy: true,
    boss: { name: 'Cloud Eagle', variant: 'silverback', speedScale: 1.3, hp: 5 } },
  // Expert · temple
  { id: 30, seed: 30091, name: 'Sunken Shrine', subtitle: 'Wall climbs and spike floors in a flooded shrine', difficulty: 'Expert', theme: 'templeDeep', kind: 'stone', tier: 'expert', blocks: 13, busy: true,
    boss: { name: 'Shrine Golem', variant: 'moss', speedScale: 1.3, hp: 6 } },
  { id: 31, seed: 31193, name: 'Golden Vault', subtitle: 'Scarabs, bats and hedgehogs guard the golden vault', difficulty: 'Expert', theme: 'templeHall', kind: 'stone', tier: 'expert', blocks: 14, busy: true,
    boss: { name: 'Vault Golem', variant: 'ember', speedScale: 1.34, hp: 6 } },
  { id: 32, seed: 32297, name: 'Serpent Stairs', subtitle: 'Endless stairs of walls and traps up the temple', difficulty: 'Expert', theme: 'templeEmber', kind: 'stone', tier: 'expert', blocks: 14, busy: true,
    boss: { name: 'Stair Golem', variant: 'jade', speedScale: 1.36, hp: 6 } },
  // Legend · volcano
  { id: 33, seed: 33401, name: 'Ash Fields', subtitle: 'Welcome to the volcano: fire geysers and salamanders', difficulty: 'Legend', theme: 'volcanoAsh', kind: 'stone', tier: 'legend', blocks: 11,
    boss: { name: 'Ash Serpent', variant: 'ember', speedScale: 1.18, hp: 5 } },
  { id: 34, seed: 34507, name: 'Ember Bridges', subtitle: 'Crumbling bridges over glowing chasms', difficulty: 'Legend', theme: 'volcano', kind: 'stone', tier: 'legend', blocks: 12,
    boss: { name: 'Ember Serpent', variant: 'ember', speedScale: 1.22, hp: 5 } },
  { id: 35, seed: 35611, name: 'Magma Falls', subtitle: 'Wall-jump up the cliffs beside the magma falls', difficulty: 'Legend', theme: 'volcanoMagma', kind: 'stone', tier: 'legend', blocks: 12,
    boss: { name: 'Magma Serpent', variant: 'ember', speedScale: 1.26, hp: 6 } },
  { id: 36, seed: 36719, name: 'Obsidian Steps', subtitle: 'Black glass steps under a night of falling ash', difficulty: 'Legend', theme: 'volcanoNight', kind: 'stone', tier: 'legend', blocks: 13,
    boss: { name: 'Obsidian Serpent', variant: 'ember', speedScale: 1.3, hp: 6 } },
  { id: 37, seed: 37823, name: 'Smoke Chimneys', subtitle: 'Climb the smoking chimneys while bats dive through the haze', difficulty: 'Legend', theme: 'volcanoAsh', kind: 'stone', tier: 'legend', blocks: 13,
    boss: { name: 'Smoke Serpent', variant: 'ember', speedScale: 1.32, hp: 6 } },
  { id: 38, seed: 38929, name: 'Lava Lake', subtitle: 'Rafts drift over a lake of lava', difficulty: 'Legend', theme: 'volcanoMagma', kind: 'stone', tier: 'legend', blocks: 14,
    boss: { name: 'Lake Serpent', variant: 'ember', speedScale: 1.36, hp: 6 } },
  { id: 39, seed: 39037, name: 'Fire Peak', subtitle: 'The long climb to the rim of the volcano', difficulty: 'Legend', theme: 'volcano', kind: 'stone', tier: 'legend', blocks: 14,
    boss: { name: 'Peak Serpent', variant: 'ember', speedScale: 1.38, hp: 7 } },
  { id: 40, seed: 40141, name: 'Heart of the Volcano', subtitle: 'The final challenge: the Fire Serpent King awaits in the core', difficulty: 'Legend', theme: 'volcanoNight', kind: 'stone', tier: 'legend', blocks: 15,
    boss: { name: 'Fire Serpent King', variant: 'ember', speedScale: 1.42, hp: 7 } },
];

// Ice cave world (Mythic), indices 40-47
const ICE_SPECS: GenSpec[] = [
  { id: 41, seed: 41203, name: 'Frost Gate', subtitle: 'Mind your step: the floor is slippery ice', difficulty: 'Mythic', theme: 'iceCave', kind: 'stone', tier: 'mythic', blocks: 11,
    boss: { name: 'Frost Mammoth', variant: 'jade', speedScale: 1.1, hp: 5 } },
  { id: 42, seed: 42307, name: 'Icicle Hall', subtitle: 'Snowballs roll and owls dive in the icy hall', difficulty: 'Mythic', theme: 'iceBlue', kind: 'stone', tier: 'mythic', blocks: 12,
    boss: { name: 'Icicle Mammoth', variant: 'jade', speedScale: 1.14, hp: 5 } },
  { id: 43, seed: 43411, name: 'Slippery Slopes', subtitle: 'Slide down the slopes past sliding penguins', difficulty: 'Mythic', theme: 'iceAurora', kind: 'stone', tier: 'mythic', blocks: 12,
    boss: { name: 'Slope Mammoth', variant: 'jade', speedScale: 1.18, hp: 5 } },
  { id: 44, seed: 44519, name: 'Frozen Falls', subtitle: 'Ice floes drift beside a frozen waterfall', difficulty: 'Mythic', theme: 'iceDeep', kind: 'stone', tier: 'mythic', blocks: 13,
    boss: { name: 'Falls Mammoth', variant: 'jade', speedScale: 1.22, hp: 6 } },
  { id: 45, seed: 45623, name: 'Penguin Pass', subtitle: 'A long pass full of penguins and ice spikes', difficulty: 'Mythic', theme: 'iceBlue', kind: 'stone', tier: 'mythic', blocks: 13,
    boss: { name: 'Pass Mammoth', variant: 'jade', speedScale: 1.26, hp: 6 } },
  { id: 46, seed: 46727, name: 'Crystal Caverns', subtitle: 'Glittering caverns with crumbling ice blocks', difficulty: 'Mythic', theme: 'iceDeep', kind: 'stone', tier: 'mythic', blocks: 14,
    boss: { name: 'Crystal Mammoth', variant: 'jade', speedScale: 1.3, hp: 6 } },
  { id: 47, seed: 47831, name: 'Aurora Ridge', subtitle: 'Under the northern lights, along a slippery ridge', difficulty: 'Mythic', theme: 'iceAurora', kind: 'stone', tier: 'mythic', blocks: 14,
    boss: { name: 'Aurora Mammoth', variant: 'jade', speedScale: 1.34, hp: 6 } },
  { id: 48, seed: 48937, name: 'Heart of the Glacier', subtitle: 'The final cave: the Mammoth King rules the glacier', difficulty: 'Mythic', theme: 'iceCave', kind: 'stone', tier: 'mythic', blocks: 15,
    boss: { name: 'Mammoth King', variant: 'jade', speedScale: 1.38, hp: 7 } },
];

// Climb world (up-and-down stages), indices 48-55
const CLIMB_SPECS: GenSpec[] = [
  { id: 49, seed: 49103, name: 'Hedge Hill', subtitle: 'Climb the hedge stairs and drop into the hollows', difficulty: 'Climb', theme: 'gardenMorning', kind: 'earth', tier: 'climb', blocks: 9,
    boss: { name: 'Bee Guard', variant: 'jade', speedScale: 1.0, hp: 4 } },
  { id: 50, seed: 50209, name: 'Rainbow Stairs', subtitle: 'Up the floating steps to the rainbow plateaus', difficulty: 'Climb', theme: 'gardenSky', kind: 'earth', tier: 'climb', blocks: 10,
    boss: { name: 'Rainbow Bee', variant: 'jade', speedScale: 1.04, hp: 4 } },
  { id: 51, seed: 51311, name: 'Beehive Bluffs', subtitle: 'High bluffs, deep hollows and buzzing wasps', difficulty: 'Climb', theme: 'gardenSunset', kind: 'earth', tier: 'climb', blocks: 10,
    boss: { name: 'Bluff Bee', variant: 'jade', speedScale: 1.08, hp: 5 } },
  { id: 52, seed: 52417, name: 'Snail Valley', subtitle: 'Down into the valley and back up again, past slow snails', difficulty: 'Climb', theme: 'gardenRain', kind: 'earth', tier: 'climb', blocks: 11,
    boss: { name: 'Valley Bee', variant: 'jade', speedScale: 1.12, hp: 5 } },
  { id: 53, seed: 53521, name: 'Windmill Heights', subtitle: 'Climb to the windmills on the highest hills', difficulty: 'Climb', theme: 'gardenMorning', kind: 'earth', tier: 'climb', blocks: 11,
    boss: { name: 'Windmill Bee', variant: 'jade', speedScale: 1.16, hp: 5 } },
  { id: 54, seed: 54629, name: 'Hollow Gardens', subtitle: 'Caves under the gardens, caterpillars on every ceiling', difficulty: 'Climb', theme: 'gardenRain', kind: 'earth', tier: 'climb', blocks: 12,
    boss: { name: 'Hollow Bee', variant: 'jade', speedScale: 1.2, hp: 6 } },
  { id: 55, seed: 55733, name: 'Petal Peaks', subtitle: 'Crumbling petal steps up the tallest peaks', difficulty: 'Climb', theme: 'gardenSky', kind: 'earth', tier: 'climb', blocks: 12,
    boss: { name: 'Petal Bee', variant: 'jade', speedScale: 1.24, hp: 6 } },
  { id: 56, seed: 56839, name: "Queen's Garden", subtitle: 'Up and down through the whole garden to the Queen Bee', difficulty: 'Climb', theme: 'gardenSunset', kind: 'earth', tier: 'climb', blocks: 13,
    boss: { name: 'Queen Bee', variant: 'jade', speedScale: 1.28, hp: 7 } },
];

// Dark cave world (indices 56-63)
const DARK_SPECS: GenSpec[] = [
  { id: 57, seed: 57101, name: 'Lantern Tunnel', subtitle: 'Torches light the way into the dark', difficulty: 'Darkness', theme: 'darkBlue', kind: 'stone', tier: 'dark', blocks: 10,
    boss: { name: 'Cave Bat', variant: 'jade', speedScale: 1.05, hp: 4 } },
  { id: 58, seed: 58203, name: 'Firefly Grotto', subtitle: 'Follow the fireflies through the grotto', difficulty: 'Darkness', theme: 'darkMoss', kind: 'stone', tier: 'dark', blocks: 11,
    boss: { name: 'Grotto Bat', variant: 'jade', speedScale: 1.1, hp: 5 } },
  { id: 59, seed: 59307, name: 'Echo Chambers', subtitle: 'Bats screech in the echoing dark', difficulty: 'Darkness', theme: 'darkViolet', kind: 'stone', tier: 'dark', blocks: 11,
    boss: { name: 'Echo Bat', variant: 'jade', speedScale: 1.14, hp: 5 } },
  { id: 60, seed: 60411, name: 'Amber Mines', subtitle: 'Old mine tunnels lit by a few lamps', difficulty: 'Darkness', theme: 'darkAmber', kind: 'stone', tier: 'dark', blocks: 12,
    boss: { name: 'Mine Bat', variant: 'jade', speedScale: 1.18, hp: 5 } },
  { id: 61, seed: 61519, name: 'Glowworm Gallery', subtitle: 'Glowing worms and falling rocks in the gallery', difficulty: 'Darkness', theme: 'darkMoss', kind: 'stone', tier: 'dark', blocks: 12,
    boss: { name: 'Gallery Bat', variant: 'jade', speedScale: 1.22, hp: 6 } },
  { id: 62, seed: 62623, name: 'Shadow Depths', subtitle: 'Hardly any light down in the depths', difficulty: 'Darkness', theme: 'darkBlue', kind: 'stone', tier: 'dark', blocks: 13,
    boss: { name: 'Shadow Bat', variant: 'jade', speedScale: 1.26, hp: 6 } },
  { id: 63, seed: 63727, name: 'Crystal Dark', subtitle: 'Crystals glimmer where the torches cannot reach', difficulty: 'Darkness', theme: 'darkViolet', kind: 'stone', tier: 'dark', blocks: 13,
    boss: { name: 'Crystal Bat', variant: 'jade', speedScale: 1.3, hp: 6 } },
  { id: 64, seed: 64831, name: 'Heart of Darkness', subtitle: 'The great bat waits at the bottom of the dark', difficulty: 'Darkness', theme: 'darkAmber', kind: 'stone', tier: 'dark', blocks: 14,
    boss: { name: 'Great Bat', variant: 'jade', speedScale: 1.34, hp: 7 } },
];

// Coral reef world (indices 64-71)
const WATER_SPECS: GenSpec[] = [
  { id: 65, seed: 65103, name: 'Sunny Shallows', subtitle: 'Swim across warm pools, mind your air', difficulty: 'Diving', theme: 'reefDay', kind: 'earth', tier: 'water', blocks: 9,
    boss: { name: 'Little Octopus', variant: 'jade', speedScale: 1.0, hp: 4 } },
  { id: 66, seed: 66207, name: 'Coral Gardens', subtitle: 'Dive under the rocks into the coral gardens', difficulty: 'Diving', theme: 'reefDay', kind: 'earth', tier: 'water', blocks: 10,
    boss: { name: 'Coral Octopus', variant: 'jade', speedScale: 1.04, hp: 4 } },
  { id: 67, seed: 67311, name: 'Jellyfish Bay', subtitle: 'Weave between drifting jellyfish', difficulty: 'Diving', theme: 'reefSunset', kind: 'earth', tier: 'water', blocks: 10,
    boss: { name: 'Bay Octopus', variant: 'jade', speedScale: 1.08, hp: 5 } },
  { id: 68, seed: 68417, name: 'Shipwreck Cove', subtitle: 'Long dives past an old wreck', difficulty: 'Diving', theme: 'reefDeep', kind: 'earth', tier: 'water', blocks: 11,
    boss: { name: 'Wreck Octopus', variant: 'jade', speedScale: 1.12, hp: 5 } },
  { id: 69, seed: 69521, name: 'Stormy Lagoon', subtitle: 'Rough water and seagulls in the storm', difficulty: 'Diving', theme: 'reefStorm', kind: 'earth', tier: 'water', blocks: 11,
    boss: { name: 'Storm Octopus', variant: 'jade', speedScale: 1.16, hp: 5 } },
  { id: 70, seed: 70627, name: 'Kelp Forest', subtitle: 'Swim through the tall kelp, follow the bubbles', difficulty: 'Diving', theme: 'reefDeep', kind: 'earth', tier: 'water', blocks: 12,
    boss: { name: 'Kelp Octopus', variant: 'jade', speedScale: 1.2, hp: 6 } },
  { id: 71, seed: 71733, name: 'Sunset Reef', subtitle: 'Deep dives at the end of the day', difficulty: 'Diving', theme: 'reefSunset', kind: 'earth', tier: 'water', blocks: 12,
    boss: { name: 'Reef Octopus', variant: 'jade', speedScale: 1.24, hp: 6 } },
  { id: 72, seed: 72839, name: 'Octopus Grotto', subtitle: 'The giant octopus guards the deepest grotto', difficulty: 'Diving', theme: 'reefStorm', kind: 'earth', tier: 'water', blocks: 13,
    boss: { name: 'Giant Octopus', variant: 'jade', speedScale: 1.28, hp: 7 } },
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

/**
 * Each stage's main idea, matching its name and subtitle (see StageIdea in
 * the generator). Climb and water stages have generators of their own.
 */
const IDEAS: Record<number, StageIdea> = {
  8: 'stones', 9: 'bounce', 10: 'rafts', 11: 'crumble', 12: 'flyers', 13: 'gauntlet', 14: 'crumble', 15: 'heights',
  16: 'walls', 17: 'gauntlet', 18: 'flyers', 19: 'walls', 20: 'gauntlet',
  21: 'rafts', 22: 'flyers', 23: 'gauntlet', 24: 'stones', 25: 'crumble', 26: 'heights',
  27: 'crumble', 28: 'flyers', 29: 'heights', 30: 'walls', 31: 'gauntlet', 32: 'heights',
  33: 'gauntlet', 34: 'crumble', 35: 'walls', 36: 'stones', 37: 'flyers', 38: 'rafts', 39: 'heights', 40: 'bounce',
  41: 'stones', 42: 'flyers', 43: 'heights', 44: 'rafts', 45: 'gauntlet', 46: 'crumble', 47: 'bounce', 48: 'heights',
  57: 'stones', 58: 'bounce', 59: 'flyers', 60: 'rafts', 61: 'gauntlet', 62: 'heights', 63: 'crumble', 64: 'stones',
};

function emit(specs: GenSpec[], exportName: string, file: string, what: string) {
  const out: string[] = [];
  for (const plain of specs) {
    const spec: GenSpec = IDEAS[plain.id] ? { ...plain, idea: IDEAS[plain.id] } : plain;
    const { stage, log } =
      spec.tier === 'climb'
        ? generateClimbStage(spec)
        : spec.tier === 'water'
          ? generateWaterStage(spec)
          : generateStage(spec, worldHeightFor(spec.tier));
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
emit(MORE_SPECS, 'MORE_STAGES', `${repo}/src/game/levelsMore.ts`, 'Newer stages (busier ones per category, and the volcano world)');
emit(ICE_SPECS, 'ICE_STAGES', `${repo}/src/game/levelsIce.ts`, 'Ice cave world');
emit(CLIMB_SPECS, 'CLIMB_STAGES', `${repo}/src/game/levelsClimb.ts`, 'Climb world (up-and-down stages)');
emit(DARK_SPECS, 'DARK_STAGES', `${repo}/src/game/levelsDark.ts`, 'Dark cave world');
emit(WATER_SPECS, 'WATER_STAGES', `${repo}/src/game/levelsWater.ts`, 'Coral reef world (water stages)');
