export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER'
  /** Finished a stage in time trial mode. */
  | 'TRIAL_CLEAR'
  /** Finished the daily challenge. */
  | 'DAILY_CLEAR'
  /** Beat every boss in the boss rush. */
  | 'RUSH_CLEAR';

/**
 * A recorded run, replayed as the ghost monkey in time trial.
 * frames holds [x, y, facing, x, y, facing, ...] sampled every GHOST_FRAME_SECONDS.
 */
export interface GhostRun {
  stageIndex: number;
  timeMs: number;
  frames: number[];
}

export const GHOST_FRAME_SECONDS = 1 / 30;

export type StageThemeId =
  | 'meadow'
  | 'canopy'
  | 'ruins'
  | 'sunset'
  | 'lagoon'
  | 'moonlit'
  | 'desert'
  | 'snow'
  | 'volcano'
  | 'autumn'
  | 'crystal'
  | 'storm'
  | 'swampMist'
  | 'swampDusk'
  | 'swampBog'
  | 'swampRain'
  | 'swampNight'
  | 'mountainDawn'
  | 'mountainCliff'
  | 'mountainStorm'
  | 'mountainSky'
  | 'mountainPeak'
  | 'templeGate'
  | 'templeHall'
  | 'templeDeep'
  | 'templeEmber'
  | 'templeMoon'
  | 'volcanoAsh'
  | 'volcanoMagma'
  | 'volcanoNight'
  | 'iceCave'
  | 'iceBlue'
  | 'iceAurora'
  | 'iceDeep'
  | 'gardenMorning'
  | 'gardenSky'
  | 'gardenSunset'
  | 'gardenRain'
  | 'darkBlue'
  | 'darkMoss'
  | 'darkAmber'
  | 'darkViolet'
  | 'reefDay'
  | 'reefSunset'
  | 'reefDeep'
  | 'reefStorm';

/** Background scenery drawn behind the stage. */
export type Scenery =
  | 'jungle'
  | 'desert'
  | 'snow'
  | 'volcano'
  | 'cave'
  | 'swamp'
  | 'mountains'
  | 'temple'
  | 'ice'
  | 'garden'
  | 'darkcave'
  | 'reef';

/** The six worlds: each has its own look for every obstacle and animal. */
export type WorldKey = 'jungle' | 'swamp' | 'mountains' | 'temple' | 'volcano' | 'ice' | 'garden' | 'dark' | 'water';

export function worldOfTheme(theme: { scenery?: Scenery }): WorldKey {
  const s = theme.scenery;
  if (s === 'darkcave') return 'dark';
  if (s === 'reef') return 'water';
  return s === 'swamp' || s === 'mountains' || s === 'temple' || s === 'volcano' || s === 'ice' || s === 'garden' ? s : 'jungle';
}
/** Foreground weather particles. */
export type Weather = 'motes' | 'sand' | 'snow' | 'embers' | 'leaves' | 'fireflies' | 'rain';

export interface StageTheme {
  id: StageThemeId;
  skyTop: string;
  skyBottom: string;
  sunColor: string;
  farHillColor: string;
  midHillColor: string;
  trunkColor: string;
  canopyLeafDark: string;
  canopyLeafLight: string;
  earthFill: string;
  earthTrim: string;
  mossTop: string;
  mossHighlight: string;
  ambientDust: string;
  /** Defaults: jungle scenery, floating motes. */
  scenery?: Scenery;
  weather?: Weather;
}

export interface StaticPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'earth' | 'wood' | 'stone';
}

export interface MovingPlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  speed: number;
  phase?: number;
}

export interface CrumblePlatform {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BounceMushroom {
  x: number;
  y: number;
  w: number;
  h: number;
  power?: number;
}

export interface ThornHazard {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Spider hanging from a thread: drops down and climbs back up. Stompable. */
export interface SpiderSpawn {
  x: number;
  /** Top of the thread. */
  y: number;
  /** How far the spider drops. */
  drop: number;
  speed?: number;
  phase?: number;
}

/** Spiky hedgehog patrolling the ground. Can't be stomped: jump over it. */
export interface HedgehogSpawn {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
}

/** Bat hanging upside down; dives at the monkey when it comes close. Stompable. */
export interface BatSpawn {
  x: number;
  y: number;
}

export interface BeetleSpawn {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
}

export interface ToucanSpawn {
  x: number;
  y: number;
  swoopDistance: number;
  direction: -1 | 1;
  cycleOffset?: number;
}

export interface BananaSpawn {
  x: number;
  y: number;
  bunch?: boolean;
}

export interface SwingingVineSpawn {
  x: number;
  y: number;
  length: number;
}

export interface UpdraftSpawn {
  x: number;
  y: number;
  w: number;
  h: number;
  liftSpeed?: number;
}

export interface RollingCoconutSpawn {
  x: number;
  y: number;
  minX: number;
  maxX: number;
  speed: number;
}

/**
 * How a boss fights. Set by the stage's category:
 * Easy = thrower, Medium = brawler, Hard = storm (with a second phase).
 */
export type BossStyle = 'thrower' | 'brawler' | 'storm';

/** Which creature guards the stage: one per category. */
export type BossSpecies = 'gorilla' | 'croc' | 'eagle' | 'golem' | 'serpent' | 'mammoth' | 'bee' | 'bigbat' | 'octopus';

export type BossVariant = 'forest' | 'moss' | 'ember' | 'jade' | 'silverback';

export interface GorillaBossSpawn {
  x: number;
  y: number;
  arenaMinX: number;
  arenaMaxX: number;
  triggerX: number;
  hp: number;
  name: string;
  variant?: BossVariant;
  speedScale?: number;
}

export type PowerUpKind = 'magnet' | 'shield' | 'speed';

export interface PowerUpSpawn {
  x: number;
  y: number;
  kind: PowerUpKind;
}

export interface StageDefinition {
  id: number;
  name: string;
  subtitle: string;
  difficulty?: string;
  theme: StageTheme;
  width: number;
  height: number;
  spawn: { x: number; y: number };
  checkpoint: { x: number; y: number };
  checkpoints?: { x: number; y: number }[];
  goal: { x: number; y: number };
  platforms: StaticPlatform[];
  movingPlatforms: MovingPlatform[];
  crumblePlatforms: CrumblePlatform[];
  mushrooms: BounceMushroom[];
  thorns: ThornHazard[];
  beetles: BeetleSpawn[];
  toucans: ToucanSpawn[];
  bananas: BananaSpawn[];
  vines?: SwingingVineSpawn[];
  updrafts?: UpdraftSpawn[];
  coconuts?: RollingCoconutSpawn[];
  powerUps?: PowerUpSpawn[];
  spiders?: SpiderSpawn[];
  hedgehogs?: HedgehogSpawn[];
  bats?: BatSpawn[];
  boss?: GorillaBossSpawn;
  /** Water stages: the water surface (everything below is water) and what lives in it. */
  waterY?: number;
  fish?: { x: number; y: number; minX: number; maxX: number; speed: number }[];
  jellyfish?: { x: number; y: number; amp: number }[];
  bubbleVents?: { x: number; y: number }[];
}

export interface HudSnapshot {
  score: number;
  bestScore: number;
  hearts: number;
  maxHearts: number;
  bananasCollected: number;
  bananasTotal: number;
  stageIndex: number;
  stageCount: number;
  stageName: string;
  checkpointReached: boolean;
  elapsedSeconds: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  /** Seconds left on timed power-ups (0 = off), and whether a shield is up. */
  magnetSeconds: number;
  speedSeconds: number;
  shield: boolean;
  /** Time trial: running clock (ms, updated every 0.1 s) and the time to beat. */
  timeTrial: boolean;
  trialMs: number;
  trialBestMs: number | null;
  /** Boss rush: current fight (1-based) of `total`; null outside the rush. Clock in trialMs. */
  rush: { fight: number; total: number } | null;
}

export interface StageSummary {
  stageIndex: number;
  stageName: string;
  /** Total run score (carries over between stages). */
  score: number;
  /** Points earned in this stage alone. */
  stageScore: number;
  bananasCollected: number;
  bananasTotal: number;
  heartsRemaining: number;
  /** Times the monkey was hurt in this stage (pit falls included). */
  hitsTaken: number;
  elapsedSeconds: number;
  /** Precise stage time in milliseconds. */
  timeMs: number;
  /** True when this run was a time trial. */
  timeTrial: boolean;
  /** The recorded run (time trial clears only). */
  ghost?: GhostRun;
  /** True for the daily challenge (no stars or unlocks). */
  daily?: boolean;
  /** The stage's hidden treasure was picked up on this run. */
  treasureFound?: boolean;
  /** Played in assist mode (not sent to leaderboards). */
  assist?: boolean;
  /** Boss rush run: bosses beaten out of `total`; timeMs is then the whole run's time. */
  rush?: { beaten: number; total: number };
}
