/**
 * Runtime state of a stage in play: the moving, breaking and living things
 * the engine updates every frame and the renderer draws.
 */
import { OutfitId } from './outfits';
import { BossSpecies, BossStyle, PowerUpKind, StageDefinition } from './types';

export interface RuntimeMovingPlatform {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  w: number;
  h: number;
  dx: number;
  dy: number;
  speed: number;
  phase: number;
}

export interface RuntimeCrumblePlatform {
  x: number;
  y: number;
  w: number;
  h: number;
  state: 'solid' | 'shaking' | 'fallen';
  timer: number;
  /** A plank of a rope bridge (drawn as wood on ropes; snaps faster). */
  bridge?: boolean;
}

/** A light in a dark cave stage (torch, firefly, the monkey...). */
export interface LightSpot {
  x: number;
  y: number;
  r: number;
}

/** Torch on the ground in a dark cave. */
export interface RuntimeTorch {
  x: number;
  y: number;
}

/** Firefly wandering around its home spot. */
export interface RuntimeFirefly {
  hx: number;
  hy: number;
  x: number;
  y: number;
  phase: number;
}

/** Fish swimming back and forth in a pool. */
export interface RuntimeFish {
  x: number;
  y: number;
  baseY: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
}

/** Jellyfish bobbing up and down. */
export interface RuntimeJelly {
  x: number;
  y: number;
  baseY: number;
  amp: number;
  phase: number;
}

/** Air bubble rising from a vent on the seabed. */
export interface RuntimeBubble {
  x: number;
  y: number;
  r: number;
}

/** Spiked ball swinging on a chain from an anchor. */
export interface RuntimePendulum {
  ax: number;
  ay: number;
  len: number;
  amp: number;
  speed: number;
  phase: number;
  /** Ball centre, updated every frame. */
  x: number;
  y: number;
  r: number;
}

/** A rock hanging from above: shakes when the monkey walks under it, then drops. */
export interface RuntimeFallRock {
  x: number;
  homeY: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  floorY: number;
  state: 'idle' | 'shake' | 'fall' | 'down';
  timer: number;
}

/** Fan blowing sideways over a zone (dir: which way the air pushes). */
export interface RuntimeFan {
  x: number;
  y: number;
  w: number;
  h: number;
  dir: 1 | -1;
  power: number;
}

/** A tall door that opens while (or after) its floor button is pressed. */
export interface RuntimeDoor {
  x: number;
  y: number;
  w: number;
  h: number;
  /** 0 = shut, 1 = fully open. */
  open: number;
  button: { x: number; y: number; w: number };
  pressed: boolean;
  /** Seconds the door stays open after a press (0 = stays open for good). */
  holdTime: number;
  timer: number;
}

/** Hidden room inside a ground block: a cracked trapdoor breaks under a hard landing. */
export interface RuntimeSecretRoom {
  /** The cavity (drawn covered until found). */
  x: number;
  y: number;
  w: number;
  h: number;
  trap: { x: number; y: number; w: number; h: number; broken: boolean; cracks: number };
  found: boolean;
}

export interface RuntimeMushroom {
  x: number;
  y: number;
  w: number;
  h: number;
  power: number;
  bounceAnim: number;
}

export interface RuntimeBeetle {
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  alive: boolean;
  squashTimer: number;
  animPhase: number;
  /**
   * The ground patroller takes a world's look and habits: a beetle in the jungle,
   * a hopping frog in the swamp, a charging goat in the mountains, a scarab in the temple.
   */
  kind: 'beetle' | 'frog' | 'goat' | 'scarab' | 'salamander' | 'penguin' | 'snail' | 'crab';
  /** Ground level (top y when standing), for the frog's hops. */
  baseY: number;
  vy: number;
  /** Frog: time on the ground before the next hop. Goat: windup / rest time. */
  timer: number;
  /** Goat: 'walk', 'windup', 'charge' or 'rest'. */
  mode: 'walk' | 'windup' | 'charge' | 'rest';
}

/** The stage's hidden golden monkey idol. */
export interface RuntimeTreasure {
  x: number;
  y: number;
  collected: boolean;
}

/** Temple floor spikes: hidden, then a rattle, then up for a moment. */
export interface RuntimeSpikeTrap {
  x: number;
  /** Floor top under the trap. */
  y: number;
  w: number;
  /** Seconds into the cycle (SPIKE_CYCLE long). */
  t: number;
  /** Volcano: a fire geyser instead of spikes (taller, same timing). */
  fire?: boolean;
  /** Ice cave: icy spikes. */
  ice?: boolean;
}

export interface RuntimeToucan {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  w: number;
  h: number;
  swoopDistance: number;
  direction: -1 | 1;
  state: 'perch' | 'windup' | 'swoop' | 'return';
  timer: number;
  alive: boolean;
  wingPhase: number;
}

export interface RuntimeBanana {
  x: number;
  y: number;
  bunch: boolean;
  collected: boolean;
  bobOffset: number;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  shape: 'circle' | 'leaf' | 'star';
  rotation: number;
  vRot: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface MonkeyActor {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpsRemaining: number;
  doubleSpinTimer: number;
  scaleX: number;
  scaleY: number;
  runCycle: number;
  invulnTimer: number;
  hitFlashTimer: number;
  blinkTimer: number;
  /** Wall the monkey is touching in the air: -1 left, 1 right, 0 none. */
  wallDir: -1 | 0 | 1;
  /** Grace time left to wall-jump after touching a wall. */
  wallTimer: number;
  /** Briefly ignores steering back into the wall right after a wall jump. */
  wallJumpLock: number;
  /** True while sliding down a wall (for drawing). */
  wallSliding: boolean;
  /** Look of the monkey (fur, headband, accessory). */
  outfit?: OutfitId;
}

export interface RuntimeBossBanana {
  x: number;
  y: number;
  vx: number;
  vy: number;
  gravity: number;
  rotation: number;
  spin: number;
  active: boolean;
  /** What is thrown: a banana (gorilla), a water blob (croc) or a rock (stone giant). */
  kind?: 'banana' | 'water' | 'rock' | 'fire' | 'ink';
}

export interface RuntimeGorillaBoss {
  name: string;
  variant: 'forest' | 'moss' | 'ember' | 'jade' | 'silverback';
  speedScale: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  floorY: number;
  arenaMinX: number;
  arenaMaxX: number;
  triggerX: number;
  engaged: boolean;
  hp: number;
  maxHp: number;
  alive: boolean;
  facing: 1 | -1;
  state:
    | 'idle'
    | 'bananaWindup'
    | 'bananaThrow'
    | 'fistWindup'
    | 'fistSmash'
    | 'chargeWindup'
    | 'charge'
    | 'leapWindup'
    | 'leap'
    | 'hurt'
    | 'rainWindup'
    | 'rain'
    // Crocodile
    | 'submerged'
    | 'bubbles'
    | 'snap'
    | 'surfaced'
    | 'diving'
    | 'logSwim'
    | 'logWindup'
    | 'logToss'
    // Eagle
    | 'fly'
    | 'diveWindup'
    | 'dive'
    | 'grounded'
    | 'takeoff'
    | 'gust'
    // Stone golem
    | 'slamWindup'
    | 'slam'
    | 'armRest'
    | 'walls'
    | 'stuck'
    | 'boulderWindup'
    | 'rollWindup'
    | 'roll'
    // Fire serpent
    | 'burrow'
    | 'erupt'
    | 'arc'
    | 'spitWindup'
    | 'rest'
    | 'flood';
  timer: number;
  attackCounter: number;
  shotsFired: number;
  hitFlashTimer: number;
  scaleX: number;
  scaleY: number;
  defeatAnimTimer: number;
  /** After a stomp: head hits don't count (they just bounce the monkey off). */
  stompGuard: number;
  style: BossStyle;
  /** Storm bosses switch to a harder attack set at half health. */
  phase2: boolean;
  species: BossSpecies;
  /** 0-4: position of the stage in its category. Each level adds a trick; 4 is the mega version. */
  level: number;
  mega: boolean;
  /** Attack target (croc snap spot, eagle dive point, golem slam spot). */
  targetX: number;
  targetY: number;
  /** Cruising height for the eagle. */
  homeY: number;
  /** Snaps left in a crocodile combo. */
  combo: number;
  /** Stone golem's arm, a platform while it rests after a slam. */
  arm: { x: number; y: number; w: number; h: number } | null;
  /** Stone pillars raised by the golem: cracks first (warn), then they rise (0..1) and stand for life seconds. */
  walls: { x: number; y: number; w: number; h: number; full: number; rise: number; life: number; warn: number }[];
  /** Logs the crocodile rolls across the pool: jump over them. */
  logs: { x: number; vx: number; rotation: number }[];
  /** Fire serpent's lava flood: the ledge that stays above the lava (highlighted in the warning). */
  safeLedge: { x: number; y: number; w: number; h: number } | null;
}

/** Ground shockwave from a boss landing; jump over it. */
export interface RuntimeShockwave {
  x: number;
  floorY: number;
  dir: 1 | -1;
  speed: number;
  age: number;
  /** A rolling snowball (mammoth) instead of a dust wave. */
  snow?: boolean;
}

/** Sticky honey left on the floor by the queen bee. */
export interface RuntimeHoneyPuddle {
  x: number;
  /** Floor level the puddle lies on. */
  y: number;
  w: number;
  /** Seconds before it dries up. */
  life: number;
}

/** Coconut dropped by a storm boss: a warning marker first, then it falls. */
export interface RuntimeRainCoconut {
  x: number;
  y: number;
  vy: number;
  floorY: number;
  /** Seconds left before it starts to fall (warning marker shown meanwhile). */
  warn: number;
  rotation: number;
  /** A falling rock instead of a coconut. */
  rock?: boolean;
  /** A falling icicle (ice cave). */
  ice?: boolean;
  /** A falling drop of honey (queen bee). */
  honey?: boolean;
}

export interface RuntimeSpider {
  x: number;
  anchorY: number;
  y: number;
  drop: number;
  speed: number;
  phase: number;
  alive: boolean;
  squashTimer: number;
}

export interface RuntimeHedgehog {
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  animPhase: number;
}

export interface RuntimeBat {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'hang' | 'dive' | 'return';
  timer: number;
  alive: boolean;
  squashTimer: number;
  wingPhase: number;
}

export interface RuntimeVine {
  anchorX: number;
  anchorY: number;
  length: number;
  angle: number;
  angVel: number;
}

export interface RuntimeUpdraft {
  x: number;
  y: number;
  w: number;
  h: number;
  liftSpeed: number;
}

export interface RuntimeCoconut {
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: 1 | -1;
  rotation: number;
}

export interface RuntimeCheckpoint {
  x: number;
  y: number;
  reached: boolean;
}

export interface RuntimePowerUp {
  x: number;
  y: number;
  kind: PowerUpKind;
  collected: boolean;
  bobOffset: number;
}

/** Power-up effects currently on the monkey, for drawing. */
export interface MonkeyEffects {
  shield: boolean;
  magnet: boolean;
  speed: boolean;
  /** True in a timed power-up's last seconds, so its effect blinks as a warning. */
  fading: boolean;
}

export const MAGNET_RADIUS = 210;

export interface RenderWorldState {
  stage: StageDefinition;
  monkey: MonkeyActor;
  movingPlatforms: RuntimeMovingPlatform[];
  crumblePlatforms: RuntimeCrumblePlatform[];
  mushrooms: RuntimeMushroom[];
  beetles: RuntimeBeetle[];
  spikes: RuntimeSpikeTrap[];
  treasure: RuntimeTreasure | null;
  pendulums: RuntimePendulum[];
  fallRocks: RuntimeFallRock[];
  fans: RuntimeFan[];
  doors: RuntimeDoor[];
  secretRooms: RuntimeSecretRoom[];
  /** Dark cave: lights to cut out of the darkness (world coordinates), or null when lit. */
  lights: LightSpot[] | null;
  torches: RuntimeTorch[];
  fireflies: RuntimeFirefly[];
  /** Water stage: the surface (null = no water), sea life and the monkey's air (0..1). */
  waterY: number | null;
  fish: RuntimeFish[];
  jellies: RuntimeJelly[];
  bubbles: RuntimeBubble[];
  air: number;
  toucans: RuntimeToucan[];
  bananas: RuntimeBanana[];
  vines: RuntimeVine[];
  updrafts: RuntimeUpdraft[];
  coconuts: RuntimeCoconut[];
  checkpoints: RuntimeCheckpoint[];
  powerUps: RuntimePowerUp[];
  /** Time trial: the best run replayed as a see-through monkey. */
  ghost: MonkeyActor | null;
  effects: MonkeyEffects;
  boss: RuntimeGorillaBoss | null;
  bossBananas: RuntimeBossBanana[];
  shockwaves: RuntimeShockwave[];
  spiders: RuntimeSpider[];
  hedgehogs: RuntimeHedgehog[];
  bats: RuntimeBat[];
  /** Experimental 2.5D look: platforms with depth, ground shadows. */
  depth: boolean;
  rainCoconuts: RuntimeRainCoconut[];
  honeyPuddles: RuntimeHoneyPuddle[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  goalCleared: boolean;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  worldTime: number;
}
