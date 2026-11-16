export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'STAGE_CLEAR'
  | 'VICTORY'
  | 'GAME_OVER';

export type StageThemeId = 'meadow' | 'canopy' | 'ruins' | 'sunset' | 'lagoon' | 'moonlit';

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
  boss?: GorillaBossSpawn;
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
}
