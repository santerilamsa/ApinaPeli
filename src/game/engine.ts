import { t, TKey } from '../i18n';
import { OutfitId } from './outfits';
import { soundFX } from './audio';
import { bossLevelFor, categoryOf, DAILY_INDEX, dailyTier, getStage, nextInCategory, STAGES } from './levels';
import {
  FloatingText,
  MAGNET_RADIUS,
  MonkeyActor,
  Particle,
  renderGameWorld,
  RuntimeBanana,
  RuntimeBeetle,
  RuntimeSpikeTrap,
  RuntimeTreasure,
  RuntimePendulum,
  RuntimeFallRock,
  RuntimeFan,
  RuntimeDoor,
  RuntimeSecretRoom,
  LightSpot,
  RuntimeTorch,
  RuntimeFirefly,
  RuntimeFish,
  RuntimeJelly,
  RuntimeHoneyPuddle,
  SWOOP_CLEARANCE,
  swoopPoint,
  RuntimeBubble,
  RuntimeBossBanana,
  RuntimeCheckpoint,
  RuntimeCoconut,
  RuntimeCrumblePlatform,
  RuntimeGorillaBoss,
  RuntimeMovingPlatform,
  RuntimeMushroom,
  RuntimePowerUp,
  RuntimeRainCoconut,
  RuntimeBat,
  RuntimeHedgehog,
  RuntimeShockwave,
  RuntimeSpider,
  RuntimeToucan,
  RuntimeUpdraft,
  RuntimeVine,
  serpentArcPoint,
  SERPENT_SEG_STEP,
  SERPENT_SEGMENTS,
} from './renderer';
import {
  BossSpecies,
  BossStyle,
  GameState,
  GHOST_FRAME_SECONDS,
  GhostRun,
  HudSnapshot,
  PowerUpKind,
  StageDefinition,
  StageSummary,
  worldOfTheme,
} from './types';

const GRAVITY = 1950;
const MAX_FALL_SPEED = 980;
const MOVE_ACCEL_GROUND = 2450;
const MOVE_ACCEL_AIR = 1750;
const GROUND_FRICTION = 2300;
/** On ice: share of normal ground acceleration and friction. */
const ICE_ACCEL = 0.55;
const ICE_FRICTION = 0.25;
const MAX_RUN_SPEED = 335;
const JUMP_VELOCITY = -695;
const DOUBLE_JUMP_VELOCITY = -615;
const STOMP_BOUNCE_VELOCITY = -560;
const COYOTE_TIME = 0.115;
const JUMP_BUFFER_TIME = 0.15; // a press shortly before landing still jumps

// Wall slide & wall jump
const WALL_SLIDE_SPEED = 150;
const WALL_JUMP_VY = -660;
const WALL_JUMP_VX = 370;
const WALL_COYOTE = 0.12;
const WALL_JUMP_LOCK = 0.16;
/** Only solids at least this tall count as walls (not thin floating ledges). */
const MIN_WALL_HEIGHT = 60;
const MAX_HEARTS = 3;
/** Checkpoints can lift the hearts this far over the normal maximum. */
const BONUS_HEARTS = 2;
/** Assist mode: more hearts and a slower game, for younger players. */
const ASSIST_HEARTS = 5;
const ASSIST_SPEED = 0.8;
const PARTICLE_POOL_SIZE = 140;

// Camera zoom: every screen sees at least this much of the world, so a phone
// (small CSS viewport, often smaller still on Android) is not zoomed in more
// than another. Big screens stay at 1:1.
const MIN_VIEW_WORLD_H = 540;
const MIN_VIEW_WORLD_W = 760;
const MIN_ZOOM = 0.5;

// Boss fight
/** How long the boss flinches after a stomp before leaping away. */
const BOSS_HURT_TIME = 0.35;
/** After a stomp, head landings only bounce off for this long (no chain stomps). */
const BOSS_STOMP_GUARD = 1.2;
const BOSS_SPEEDUP_PER_HIT = 0.1;
const SHOCKWAVE_SPEED = 360;
const SHOCKWAVE_HEIGHT = 26;
const RAIN_FALL_HEIGHT = 560;

type BossAttack = 'banana' | 'fist' | 'leap' | 'charge' | 'rain';

/** Attack order per style; storm bosses switch to the second list at half health. */
const BOSS_PATTERNS: Record<BossStyle, { normal: BossAttack[]; phase2?: BossAttack[] }> = {
  // Easy: readable throws and hops
  thrower: { normal: ['banana', 'leap', 'banana', 'fist'] },
  // Medium: charges and shockwave landings
  brawler: { normal: ['charge', 'leap', 'banana', 'leap', 'fist'] },
  // Hard: brawler moves, then coconut rain in phase 2
  storm: {
    normal: ['leap', 'charge', 'banana', 'leap', 'fist'],
    phase2: ['rain', 'leap', 'charge', 'rain', 'leap', 'fist'],
  },
};

/** One creature per category; the daily challenge follows its difficulty. */
const SPECIES_BY_CATEGORY: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', BossSpecies> = {
  easy: 'gorilla',
  medium: 'croc',
  hard: 'eagle',
  expert: 'golem',
  legend: 'serpent',
  mythic: 'mammoth',
  climb: 'bee',
  dark: 'bigbat',
  water: 'octopus',
};

const SPIKE_CYCLE = 2.6;
/** Water: air supply (seconds), and how the monkey moves when swimming. */
const AIR_MAX = 10;
const SWIM_GRAVITY = 0.22;
const SWIM_SINK_MAX = 150;
const SWIM_STROKE = -330;
const SWIM_LEAP = -680;
const SWIM_SPEED = 0.65;
/** Landing speed that counts as a jump landing on a secret trapdoor (three of them break it). */
const TRAPDOOR_CRACK_SPEED = 450;

/** Small deterministic random generator for placing gadgets (same stage = same layout). */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Temple floors get spike traps: one strip in the middle of each long stretch
 * of ground, away from the start, checkpoints and the boss arena.
 */
function placeSpikeTraps(stage: StageDefinition, fire = false, ice = false): RuntimeSpikeTrap[] {
  const out: RuntimeSpikeTrap[] = [];
  const arenaStart = stage.boss ? stage.boss.arenaMinX - 160 : stage.width;
  const cps = stage.checkpoints ?? [stage.checkpoint];
  for (const p of stage.platforms) {
    const ground = p.y + p.h >= stage.height - 2;
    if (!ground || p.w < 320) continue;
    const x = Math.round(p.x + p.w / 2 - 30);
    if (x < 450 || x + 60 > arenaStart) continue;
    if (cps.some((c) => Math.abs(c.x - (x + 30)) < 140)) continue;
    out.push({ x, y: p.y, w: 60, t: (out.length * 0.9) % SPIKE_CYCLE, fire, ice });
    if (out.length >= 7) break;
  }
  return out;
}

/**
 * Hand-placed secret ledges for stages without a good chasm (by stage id):
 * high up, reachable only along one route.
 */
const SECRET_LEDGES: Record<number, { x: number; y: number }> = {
  // Breeze Meadow: ride the last updraft to the top, then jump back left
  1: { x: 3925, y: 150 },
  // Sunlit Canopy: from the high branch ledge, a double jump up and left
  3: { x: 760, y: 180 },
  // Sky Ledges: above the highest ledge
  7: { x: 2075, y: 100 },
};

/** How far below the ground the treasure ledge sits, per world: deeper = harder to get back out. */
const TREASURE_DEPTH: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', number> = {
  easy: 95,
  medium: 130,
  hard: 160,
  expert: 180,
  legend: 185,
  mythic: 170,
  climb: 150,
  dark: 170,
  water: 120,
};

/**
 * Hides the stage's golden idol on a tiny ledge down in a chasm between two
 * stretches of ground: you have to drop onto it precisely and jump back out
 * (a double jump reaches about 220 px, so the deepest ledges still allow it).
 * Prefers a chasm about 220 px wide, away from the start, rafts and the boss.
 * A stage without such a chasm keeps the idol high above its highest ground.
 */
function placeTreasure(
  stage: StageDefinition,
  world: 'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water'
): { treasure: RuntimeTreasure; ledge: StageDefinition['platforms'][number] | null } {
  const secret = SECRET_LEDGES[stage.id];
  if (secret) {
    const ledge = { ...secret, w: 64, h: 20, kind: 'stone' as const };
    return { treasure: { x: ledge.x + 32, y: ledge.y - 30, collected: false }, ledge };
  }
  const arenaStart = stage.boss ? stage.boss.arenaMinX - 160 : stage.width;
  const grounds = stage.platforms
    .filter((p) => p.y + p.h >= stage.height - 2)
    .sort((a, b) => a.x - b.x);
  const others: Rect[] = [
    ...stage.platforms.filter((p) => p.y + p.h < stage.height - 2),
    ...stage.crumblePlatforms,
    ...stage.movingPlatforms.map((m) => ({
      x: Math.min(m.x, m.x + m.dx),
      y: Math.min(m.y, m.y + m.dy),
      w: m.w + Math.abs(m.dx),
      h: m.h + Math.abs(m.dy),
    })),
  ];
  const depth = TREASURE_DEPTH[world];
  const LW = 64;
  // Any two fixed surfaces with a chasm between them: ground blocks, or the wooden
  // ledges that bridge the long gaps of the hand-made stages.
  const surfaces = stage.platforms.filter((p) => p.w >= 80).sort((a, b) => a.x - b.x);
  const solids: Rect[] = [...stage.platforms, ...others];
  let best: { ledge: StageDefinition['platforms'][number]; gap: number } | null = null;
  for (const a of surfaces) {
    for (const b of surfaces) {
      const gap = b.x - (a.x + a.w);
      if (gap < 110 || gap > 300 || a.x + a.w < 450 || b.x > arenaStart) continue;
      if (Math.abs(a.y - b.y) > 140) continue;
      // Shallower if the chasm is short (never closer than 100 px to the bottom), but at least 80 deep
      const y = Math.min(Math.max(a.y, b.y) + depth, stage.height - 100);
      if (y - Math.max(a.y, b.y) < 80) continue;
      const ledge = { x: Math.round(a.x + a.w + gap / 2 - LW / 2), y, w: LW, h: 20, kind: 'stone' as const };
      // The chasm column must be empty from just above the rims down to below the ledge
      const top = Math.min(a.y, b.y) - 60;
      const zone = { x: ledge.x - 40, y: top, w: LW + 80, h: y + 40 - top };
      if (solids.some((o) => o !== a && o !== b && rectsOverlap(zone, o))) continue;
      // Prefer a chasm about 220 px wide: wide enough to need care, narrow enough to land in
      if (!best || Math.abs(gap - 220) < Math.abs(best.gap - 220)) best = { ledge, gap };
    }
  }
  if (best) {
    return { treasure: { x: best.ledge.x + LW / 2, y: best.ledge.y - 30, collected: false }, ledge: best.ledge };
  }
  const usable = grounds.filter((p) => p.x > 400 && p.x + p.w < arenaStart);
  const g = usable.length ? usable.reduce((m, p) => (p.y < m.y ? p : m), usable[0]) : stage.platforms[0];
  return { treasure: { x: Math.round(g.x + g.w / 2), y: g.y - 165, collected: false }, ledge: null };
}

/** Extra arena width added at load time, so every boss fight has room to move. */
const ARENA_EXTRA = 300;

/**
 * Returns a copy of the stage with a wider boss arena (everything past it moves
 * right) and one escape ledge to jump onto, a bit past the middle.
 *
 * keepClearW: width of a boss that stays where it spawns (the octopus). The ledge
 * then goes to the boss's left, so the boss is never stuck under it.
 */
export function roomierArena(stage: StageDefinition, keepClearW = 0): StageDefinition {
  const b = stage.boss;
  if (!b) return stage;
  const arena = stage.platforms.find((p) => p.y === b.y && p.x <= b.arenaMinX && p.x + p.w >= b.arenaMaxX);
  if (!arena) return stage;
  const maxX = b.arenaMaxX + ARENA_EXTRA;
  const platforms = stage.platforms.map((p) =>
    p === arena ? { ...p, w: p.w + ARENA_EXTRA } : p.x >= b.arenaMaxX ? { ...p, x: p.x + ARENA_EXTRA } : p
  );
  const ledge = (x: number, rise: number) => ({ x: Math.round(x), y: b.y - rise, w: 150, h: 28, kind: 'stone' as const });
  // One ledge a bit past the middle: not at the far end, where the boss could pin
  // the monkey under it against the arena edge.
  let ledgeX = b.arenaMinX + (maxX - b.arenaMinX) * 0.6 - 75;
  if (keepClearW > 0 && ledgeX < b.x + keepClearW + 40 && ledgeX + 150 > b.x - 40) {
    ledgeX = Math.max(b.arenaMinX + 60, b.x - 60 - 150);
  }
  platforms.push(ledge(ledgeX, 105));
  return {
    ...stage,
    width: stage.width + ARENA_EXTRA,
    goal: { ...stage.goal, x: stage.goal.x + ARENA_EXTRA },
    platforms,
    boss: { ...b, arenaMaxX: maxX },
  };
}

export const BOSS_SIZE: Record<BossSpecies, { w: number; h: number }> = {
  gorilla: { w: 68, h: 74 },
  croc: { w: 150, h: 40 },
  eagle: { w: 96, h: 56 },
  golem: { w: 96, h: 140 },
  serpent: { w: 160, h: 46 },
  mammoth: { w: 150, h: 112 },
  bee: { w: 92, h: 64 },
  bigbat: { w: 120, h: 70 },
  octopus: { w: 130, h: 120 },
};

/** Eagle cruising height above the floor: out of reach of a double jump from the floor. */
const EAGLE_CRUISE = 330;

/** Honey puddles (queen bee): how long they last, how much they slow the monkey. */
const HONEY_LIFE = 5;
const HONEY_SLOW = 0.45;
const HONEY_JUMP = 0.8;

/** Seconds the lights stay dim after the great bat screeches. */
const SCREECH_DARK = 3.2;



const STYLE_BY_CATEGORY: Record<'easy' | 'medium' | 'hard' | 'expert' | 'legend' | 'mythic' | 'climb' | 'dark' | 'water', BossStyle> = {
  easy: 'thrower',
  medium: 'brawler',
  hard: 'storm',
  expert: 'storm',
  legend: 'storm',
  mythic: 'storm',
  climb: 'storm',
  dark: 'storm',
  water: 'storm',
};

// Power-ups
const MAGNET_DURATION = 10;
const SPEED_DURATION = 8;
const SPEED_RUN_MULT = 1.45;
const SPEED_ACCEL_MULT = 1.35;
const MAGNET_PULL_SPEED = 560;
/** Timed power-ups blink for this many seconds before running out. */
const POWER_UP_WARNING = 2;
const POWER_UP_LABEL: Record<PowerUpKind, { text: TKey; color: string }> = {
  magnet: { text: 'popMagnet', color: '#FDA4AF' },
  shield: { text: 'popShield', color: '#7DD3FC' },
  speed: { text: 'popSpeed', color: '#FCD34D' },
};

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EngineCallbacks {
  onStateChange: (state: GameState) => void;
  onHudUpdate: (hud: HudSnapshot) => void;
  onStageClear: (summary: StageSummary) => void;
  onVictory: (summary: StageSummary) => void;
  onGameOver: (summary: StageSummary) => void;
  /** Gameplay events for stats and achievements. */
  onEvent?: (event: GameEvent) => void;
}

export type GameEvent =
  | 'wallJump'
  | 'banana'
  | 'enemyStomp'
  | 'bossDefeated'
  | 'shieldBlock'
  | 'hurt';

export class PlatformerEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private rafId: number | null = null;
  private lastTimestamp = 0;

  private gameState: GameState = 'TITLE_MENU';
  private stageIndex = 0;
  private stage: StageDefinition = STAGES[0];

  private score = 0;
  private bestScore = 0;
  private hearts = MAX_HEARTS;
  private assist = false;
  private stageStartScore = 0;
  private hitsThisStage = 0;
  private bananasCollected = 0;
  private checkpointReached = false;
  private goalCleared = false;
  private elapsedSeconds = 0;

  private worldTime = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private cameraX = 0;
  private cameraY = 0;

  // Input state: separated held vs edge-triggered actions
  private heldLeft = false;
  private heldRight = false;
  private heldJump = false;

  private monkey: MonkeyActor;
  private movingPlatforms: RuntimeMovingPlatform[] = [];
  private crumblePlatforms: RuntimeCrumblePlatform[] = [];
  private mushrooms: RuntimeMushroom[] = [];
  private beetles: RuntimeBeetle[] = [];
  private spikes: RuntimeSpikeTrap[] = [];
  /** Ice cave stage: slippery floors. */
  private icy = false;
  private treasure: RuntimeTreasure | null = null;
  private pendulums: RuntimePendulum[] = [];
  private fallRocks: RuntimeFallRock[] = [];
  private fans: RuntimeFan[] = [];
  private doors: RuntimeDoor[] = [];
  private secretRooms: RuntimeSecretRoom[] = [];
  private torches: RuntimeTorch[] = [];
  private fireflies: RuntimeFirefly[] = [];
  private dark = false;
  private waterY: number | null = null;
  private fish: RuntimeFish[] = [];
  private jellies: RuntimeJelly[] = [];
  private bubbles: RuntimeBubble[] = [];
  private bubbleTimer = 0;
  /** Seconds of air left underwater. */
  private air = AIR_MAX;
  private toucans: RuntimeToucan[] = [];
  private bananas: RuntimeBanana[] = [];
  private vines: RuntimeVine[] = [];
  private updrafts: RuntimeUpdraft[] = [];
  private coconuts: RuntimeCoconut[] = [];
  private checkpoints: RuntimeCheckpoint[] = [];
  private powerUps: RuntimePowerUp[] = [];
  private magnetTimer = 0;
  private speedTimer = 0;
  private shieldActive = false;

  // Time trial: the run is recorded for a ghost, and an earlier best run is replayed.
  private timeTrial = false;
  private ghostToBeat: GhostRun | null = null;
  private recordedFrames: number[] = [];
  private recordAccum = 0;
  private ghostActor: MonkeyActor | null = null;
  private activeRespawn: { x: number; y: number } = { x: 0, y: 0 };
  private attachedVine: RuntimeVine | null = null;
  private vineCooldown = 0;
  private boss: RuntimeGorillaBoss | null = null;
  private bossBananas: RuntimeBossBanana[] = [];
  private shockwaves: RuntimeShockwave[] = [];
  private spiders: RuntimeSpider[] = [];
  private hedgehogs: RuntimeHedgehog[] = [];
  private bats: RuntimeBat[] = [];
  private rainCoconuts: RuntimeRainCoconut[] = [];
  /** Sticky honey on the arena floor (queen bee). */
  private honeyPuddles: RuntimeHoneyPuddle[] = [];
  /** Lights stay dim while this runs (great bat's screech). */
  private screechTimer = 0;
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];

  private lastHudHash = '';

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks, bestScore = 0) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.callbacks = callbacks;
    this.bestScore = bestScore;

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        life: 0,
        maxLife: 1,
        size: 3,
        color: '#FDE047',
        gravity: 300,
        shape: 'circle',
        rotation: 0,
        vRot: 0,
      });
    }

    this.monkey = this.createMonkey(STAGES[0].spawn.x, STAGES[0].spawn.y);
    this.loadStage(0, false);

    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    this.handleResize();
  }

  public destroy(): void {
    soundFX.setMusic(null);
    this.stopLoop();
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
  }

  private dpr = 1;
  private outfit: OutfitId = 'classic';
  private depth = false;

  /** Experimental 2.5D look on/off. */
  /** Assist mode: 5 hearts and the game runs at 80 % speed. Results are not sent to leaderboards. */
  public setAssist(on: boolean): void {
    if (this.assist === on) return;
    this.assist = on;
    this.hearts = Math.min(this.hearts, this.maxHearts());
    if (on) this.hearts = Math.max(this.hearts, Math.min(this.maxHearts(), this.hearts + 2));
    this.emitHud(true);
  }

  private maxHearts(): number {
    return this.assist ? ASSIST_HEARTS : MAX_HEARTS;
  }

  public setDepth(on: boolean): void {
    this.depth = on;
  }

  /** Outfit drawn on the player's monkey. */
  public setOutfit(id: OutfitId): void {
    this.outfit = id;
  }

  /**
   * Visible world size and the zoom that maps it onto the screen. Never shows
   * more than the stage itself, so no empty space appears past its edges.
   */
  private view(): { w: number; h: number; zoom: number } {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    let zoom = Math.min(1, screenH / MIN_VIEW_WORLD_H, screenW / MIN_VIEW_WORLD_W);
    zoom = Math.max(zoom, MIN_ZOOM, screenH / this.stage.height, screenW / this.stage.width);
    return { w: screenW / zoom, h: screenH / zoom, zoom };
  }

  private handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.dpr = dpr;
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.floor(width * dpr);
    this.canvas.height = Math.floor(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // iOS can leave the page scrolled after an orientation change, which
    // misaligns touches with the HUD buttons.
    window.scrollTo(0, 0);
  };

  private handleWindowBlur = (): void => {
    this.clearInputs();
    if (this.gameState === 'PLAYING') {
      this.setGameState('PAUSED');
    }
  };

  public clearInputs(): void {
    this.heldLeft = false;
    this.heldRight = false;
    this.heldJump = false;
  }

  /** Lifts the all-time best (e.g. after loading a cloud save); never lowers it. */
  public raiseBestScore(best: number): void {
    if (best > this.bestScore) {
      this.bestScore = best;
      this.emitHud(true);
    }
  }

  public setTouchInput(control: 'left' | 'right' | 'jump', pressed: boolean): void {
    soundFX.unlock();
    if (control === 'left') this.heldLeft = pressed;
    if (control === 'right') this.heldRight = pressed;
    if (control === 'jump') {
      if (pressed && !this.heldJump) {
        this.triggerJumpPress();
      } else if (!pressed) {
        this.triggerJumpRelease();
      }
      this.heldJump = pressed;
    }
  }

  public handleKeyDown(code: string): void {
    if (code === 'ArrowLeft' || code === 'KeyA') {
      this.heldLeft = true;
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      this.heldRight = true;
    } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!this.heldJump) {
        this.triggerJumpPress();
      }
      this.heldJump = true;
    }
  }

  public handleKeyUp(code: string): void {
    if (code === 'ArrowLeft' || code === 'KeyA') {
      this.heldLeft = false;
    } else if (code === 'ArrowRight' || code === 'KeyD') {
      this.heldRight = false;
    } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.heldJump = false;
      this.triggerJumpRelease();
    }
  }

  private triggerJumpPress(): void {
    if (this.gameState !== 'PLAYING') return;
    this.monkey.jumpBufferTimer = JUMP_BUFFER_TIME;
  }

  private triggerJumpRelease(): void {
    if (this.gameState !== 'PLAYING') return;
    // Variable jump height: release early to shorten jump arc
    if (this.monkey.vy < -240) {
      this.monkey.vy *= 0.56;
    }
  }

  public startNewGame(startStageIndex = 0): void {
    soundFX.unlock();
    this.timeTrial = false;
    this.ghostToBeat = null;
    this.score = 0;
    this.hearts = this.maxHearts();
    this.loadStage(startStageIndex, true);
    this.setGameState('PLAYING');
    this.startLoop();
  }

  /** One stage against the clock, racing the ghost of the best run (if any). */
  public startTimeTrial(stageIndex: number, ghost: GhostRun | null): void {
    soundFX.unlock();
    this.timeTrial = true;
    this.ghostToBeat = ghost && ghost.stageIndex === stageIndex && ghost.frames.length >= 3 ? ghost : null;
    this.score = 0;
    this.hearts = this.maxHearts();
    this.loadStage(stageIndex, true);
    this.setGameState('PLAYING');
    this.startLoop();
  }

  /** A new best was saved during this session: race it on the next retry. */
  public setGhostToBeat(ghost: GhostRun | null): void {
    if (this.timeTrial) this.ghostToBeat = ghost;
  }

  public restartCurrentStage(): void {
    soundFX.unlock();
    this.hearts = this.maxHearts();
    this.loadStage(this.stageIndex, true);
    this.setGameState('PLAYING');
    this.startLoop();
  }

  public advanceNextStage(): void {
    soundFX.unlock();
    // Stages run in order within their category (Easy / Medium / Hard).
    const next = nextInCategory(this.stageIndex);
    if (next !== null) {
      this.hearts = Math.min(this.maxHearts(), this.hearts + 1);
      this.loadStage(next, true);
      this.setGameState('PLAYING');
      this.startLoop();
    } else {
      this.startNewGame(categoryOf(this.stageIndex).stages[0]);
    }
  }

  public pause(): void {
    if (this.gameState === 'PLAYING') {
      this.clearInputs();
      this.setGameState('PAUSED');
    }
  }

  public resume(): void {
    if (this.gameState === 'PAUSED') {
      soundFX.unlock();
      this.lastTimestamp = performance.now();
      this.setGameState('PLAYING');
    }
  }

  public returnToTitle(): void {
    this.clearInputs();
    this.timeTrial = false;
    this.ghostToBeat = null;
    this.loadStage(0, false);
    this.setGameState('TITLE_MENU');
  }

  private setGameState(next: GameState): void {
    this.gameState = next;
    // Music follows the state right away (pause, menus and clears are silent)
    soundFX.setMusic(this.musicKey());
    this.callbacks.onStateChange(next);
    this.emitHud(true);
  }

  private createMonkey(x: number, y: number): MonkeyActor {
    return {
      x,
      y,
      w: 28,
      h: 44,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsRemaining: 2,
      doubleSpinTimer: 0,
      scaleX: 1,
      scaleY: 1,
      runCycle: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      blinkTimer: 2.2,
      wallDir: 0,
      wallTimer: 0,
      wallJumpLock: 0,
      wallSliding: false,
    };
  }

  private loadStage(idx: number, resetScoreOnFreshRun: boolean): void {
    this.stageIndex = idx;
    // The octopus stays put: keep the arena ledge off its head (mega size is 1.2×).
    const stayingBoss = idx !== DAILY_INDEX && SPECIES_BY_CATEGORY[categoryOf(idx).id] === 'octopus';
    this.stage = roomierArena(getStage(idx), stayingBoss ? Math.round(BOSS_SIZE.octopus.w * 1.2) : 0);
    this.bananasCollected = 0;
    this.checkpointReached = false;
    this.goalCleared = false;
    this.elapsedSeconds = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;

    if (!resetScoreOnFreshRun) {
      this.score = 0;
      this.hearts = this.maxHearts();
    }
    this.stageStartScore = this.score;
    this.hitsThisStage = 0;

    this.monkey = this.createMonkey(this.stage.spawn.x, this.stage.spawn.y);

    this.movingPlatforms = this.stage.movingPlatforms.map((mp) => ({
      baseX: mp.x,
      baseY: mp.y,
      x: mp.x,
      y: mp.y,
      prevX: mp.x,
      prevY: mp.y,
      w: mp.w,
      h: mp.h,
      dx: mp.dx,
      dy: mp.dy,
      speed: mp.speed,
      phase: mp.phase ?? 0,
    }));

    this.crumblePlatforms = this.stage.crumblePlatforms.map((cp) => ({
      x: cp.x,
      y: cp.y,
      w: cp.w,
      h: cp.h,
      state: 'solid',
      timer: 0,
    }));

    this.mushrooms = this.stage.mushrooms.map((m) => ({
      x: m.x,
      y: m.y,
      w: m.w,
      h: m.h,
      power: m.power ?? 940,
      bounceAnim: 0,
    }));

    // The ground patroller takes the world's look and habits.
    const scenery = this.stage.theme.scenery ?? 'jungle';
    const critterKind: RuntimeBeetle['kind'] =
      scenery === 'swamp'
        ? 'frog'
        : scenery === 'mountains'
          ? 'goat'
          : scenery === 'temple'
            ? 'scarab'
            : scenery === 'volcano'
              ? 'salamander'
              : scenery === 'ice'
                ? 'penguin'
                : scenery === 'garden'
                  ? 'snail'
                  : scenery === 'reef'
                    ? 'crab'
                    : 'beetle';
    this.beetles = this.stage.beetles.map((b, i) => {
      const w = critterKind === 'goat' ? 38 : critterKind === 'frog' ? 30 : critterKind === 'penguin' ? 34 : 32;
      const h = critterKind === 'goat' ? 30 : critterKind === 'frog' ? 24 : critterKind === 'penguin' ? 20 : 22;
      return {
        x: b.x,
        y: b.y - h,
        w,
        h,
        minX: b.minX,
        maxX: b.maxX,
        speed: b.speed,
        dir: 1 as const,
        alive: true,
        squashTimer: 0,
        animPhase: Math.random() * Math.PI * 2,
        kind: critterKind,
        baseY: b.y - h,
        vy: 0,
        timer: 0.4 + (i % 3) * 0.3,
        mode: 'walk' as const,
      };
    });
    // Temple floors hide spikes; the volcano has fire geysers that work the same way
    this.spikes =
      scenery === 'temple' || scenery === 'volcano' || scenery === 'ice'
        ? placeSpikeTraps(this.stage, scenery === 'volcano', scenery === 'ice')
        : [];
    this.icy = scenery === 'ice';

    this.toucans = this.stage.toucans.map((t) => ({
      homeX: t.x,
      homeY: t.y,
      x: t.x,
      y: t.y,
      w: 38,
      h: 26,
      swoopDistance: t.swoopDistance,
      direction: t.direction,
      state: 'perch',
      timer: t.cycleOffset ?? 0,
      alive: true,
      wingPhase: Math.random() * Math.PI * 2,
    }));

    this.bananas = this.stage.bananas.map((b, i) => ({
      x: b.x,
      y: b.y,
      bunch: Boolean(b.bunch),
      collected: false,
      bobOffset: i * 0.45,
    }));
    if (idx === DAILY_INDEX) {
      this.treasure = null;
    } else {
      const spot = placeTreasure(this.stage, categoryOf(idx).id);
      this.treasure = spot.treasure;
      // Its secret ledge (if any) joins this stage's copy, never the shared stage data
      if (spot.ledge) this.stage = { ...this.stage, platforms: [...this.stage.platforms, spot.ledge] };
    }
    this.placeGadgets(idx);
    this.setupDarkAndWater();

    this.vines = (this.stage.vines ?? []).map((v, i) => ({
      anchorX: v.x,
      anchorY: v.y,
      length: v.length,
      angle: Math.sin(i) * 0.15,
      angVel: 0,
    }));

    this.updrafts = (this.stage.updrafts ?? []).map((u) => ({
      x: u.x,
      y: u.y,
      w: u.w,
      h: u.h,
      liftSpeed: u.liftSpeed ?? 430,
    }));

    // Rollers by world: logs drift slowly, snowballs race
    const rollSpeed = scenery === 'swamp' ? 0.85 : scenery === 'ice' ? 1.2 : scenery === 'mountains' ? 1.1 : 1;
    this.coconuts = (this.stage.coconuts ?? []).map((c) => ({
      x: c.x,
      y: c.y - 34,
      w: 34,
      h: 34,
      minX: c.minX,
      maxX: c.maxX,
      speed: c.speed * rollSpeed,
      dir: 1,
      rotation: 0,
    }));

    this.powerUps = (this.stage.powerUps ?? []).map((pu, i) => ({
      x: pu.x,
      y: pu.y,
      kind: pu.kind,
      collected: false,
      bobOffset: i * 0.7,
    }));
    this.magnetTimer = 0;
    this.speedTimer = 0;
    this.shieldActive = false;

    this.recordedFrames = [];
    this.recordAccum = GHOST_FRAME_SECONDS; // record the very first frame
    this.ghostActor = null;

    const cpList = this.stage.checkpoints && this.stage.checkpoints.length > 0
      ? this.stage.checkpoints
      : [this.stage.checkpoint];
    this.checkpoints = cpList.map((cp) => ({
      x: cp.x,
      y: cp.y,
      reached: false,
    }));
    this.activeRespawn = { ...this.stage.spawn };
    this.attachedVine = null;
    this.vineCooldown = 0;

    this.bossBananas = [];
    this.shockwaves = [];
    this.rainCoconuts = [];
    this.honeyPuddles = [];
    this.screechTimer = 0;
    this.spiders = (this.stage.spiders ?? []).map((s, i) => ({
      x: s.x,
      anchorY: s.y,
      y: s.y + 20,
      drop: s.drop,
      speed: s.speed ?? 1.6,
      phase: s.phase ?? i * 1.3,
      alive: true,
      squashTimer: 0,
    }));
    this.hedgehogs = (this.stage.hedgehogs ?? []).map((h) => ({
      x: h.x,
      y: h.y - 24,
      w: 36,
      h: 24,
      minX: h.minX,
      maxX: h.maxX,
      speed: h.speed,
      dir: -1,
      animPhase: Math.random() * 6,
    }));
    this.bats = (this.stage.bats ?? []).map((b) => ({
      homeX: b.x,
      homeY: b.y,
      x: b.x,
      y: b.y,
      vx: 0,
      vy: 0,
      state: 'hang',
      timer: 0,
      alive: true,
      squashTimer: 0,
      wingPhase: Math.random() * 6,
    }));
    if (this.stage.boss) {
      const b = this.stage.boss;
      const catId = idx === DAILY_INDEX ? dailyTier() : categoryOf(idx).id;
      const species = SPECIES_BY_CATEGORY[catId];
      const { level, mega } = idx === DAILY_INDEX ? { level: 2, mega: false } : bossLevelFor(idx);
      const size = BOSS_SIZE[species];
      const scale = mega ? 1.2 : 1;
      const bw = Math.round(size.w * scale);
      const bh = Math.round(size.h * scale);
      const arenaW = b.arenaMaxX - b.arenaMinX;
      const startX =
        species === 'golem'
          ? b.arenaMinX + arenaW * 0.66
          : species === 'croc'
            ? b.arenaMinX + arenaW * 0.5 - bw / 2
            : b.x;
      const flier = species === 'eagle' || species === 'bee' || species === 'bigbat';
      const startY = flier ? Math.max(b.y - EAGLE_CRUISE - bh, species === 'bigbat' ? 90 : -Infinity) : b.y - bh;
      this.boss = {
        name: b.name,
        variant: b.variant ?? 'silverback',
        speedScale: b.speedScale ?? 1,
        x: species === 'gorilla' ? b.x : startX,
        y: species === 'gorilla' ? b.y - 74 : startY,
        w: species === 'gorilla' ? 68 : bw,
        h: species === 'gorilla' ? 74 : bh,
        vx: 0,
        vy: 0,
        floorY: b.y,
        arenaMinX: b.arenaMinX,
        arenaMaxX: b.arenaMaxX,
        triggerX: b.triggerX,
        engaged: false,
        hp: b.hp,
        maxHp: b.hp,
        alive: true,
        facing: -1,
        state: 'idle',
        timer: 0,
        attackCounter: 0,
        shotsFired: 0,
        hitFlashTimer: 0,
        scaleX: 1,
        scaleY: 1,
        defeatAnimTimer: 0,
        stompGuard: 0,
        style: STYLE_BY_CATEGORY[catId],
        phase2: false,
        species,
        level,
        mega,
        targetX: 0,
        targetY: 0,
        // The great bat's cave is low: keep its perch on screen
        homeY: species === 'bigbat' ? Math.max(b.y - EAGLE_CRUISE - bh, 90) : b.y - EAGLE_CRUISE - bh,
        combo: 0,
        arm: null,
        walls: [],
      };
      if (species === 'croc') this.boss.state = 'submerged';
      if (species === 'serpent') this.boss.state = 'burrow';
      if (species === 'eagle' || species === 'bee' || species === 'bigbat') this.boss.state = 'fly';
    } else {
      this.boss = null;
    }

    for (const p of this.particles) p.active = false;
    this.floatingTexts = [];

    this.snapCamera();
    this.emitHud(true);
  }

  private snapCamera(): void {
    const { w: viewW, h: viewH } = this.view();
    const targetX = this.monkey.x + this.monkey.w / 2 - viewW * 0.36;
    const targetY = this.monkey.y + this.monkey.h / 2 - viewH * 0.56;
    this.cameraX = Math.max(0, Math.min(this.stage.width - viewW, targetX));
    this.cameraY = Math.max(0, Math.min(this.stage.height - viewH, targetY));
  }

  public startLoop(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  /** Music for the moment: the stage's world, and its boss version during a boss fight. */
  private musicKey(): string | null {
    if (this.gameState !== 'PLAYING') return null;
    const scenery = this.stage.theme.scenery;
    const world =
      scenery === 'swamp' ||
      scenery === 'mountains' ||
      scenery === 'temple' ||
      scenery === 'volcano' ||
      scenery === 'ice' ||
      scenery === 'garden'
        ? scenery
        : scenery === 'darkcave'
          ? 'dark'
          : scenery === 'reef'
            ? 'water'
            : 'jungle';
    const boss = this.boss && this.boss.engaged && this.boss.alive;
    return boss ? `${world}-boss` : world;
  }

  private update(dt: number): void {
    if (this.assist) dt *= ASSIST_SPEED;
    this.worldTime += dt;
    soundFX.setMusic(this.musicKey());

    // Decay screen shake even during brief hitstop
    if (this.shakeIntensity > 0) {
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 38);
    }

    if (this.gameState !== 'PLAYING') {
      // Gentle idle animation on background if paused/clear
      this.updateParticles(dt * 0.4);
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsedSeconds += dt;

    // 1. Update moving platforms
    for (const mp of this.movingPlatforms) {
      mp.prevX = mp.x;
      mp.prevY = mp.y;
      const t = (Math.sin(this.worldTime * mp.speed + mp.phase) + 1) * 0.5;
      mp.x = mp.baseX + mp.dx * t;
      mp.y = mp.baseY + mp.dy * t;
    }

    // 2. Update crumbling platforms
    for (const cp of this.crumblePlatforms) {
      if (cp.state === 'shaking') {
        cp.timer -= dt;
        if (cp.timer <= 0) {
          cp.state = 'fallen';
          cp.timer = 2.6;
          this.spawnBurst(cp.x + cp.w / 2, cp.y + cp.h / 2, 10, '#A8A29E', 'circle', 280);
          soundFX.playCrumble();
        }
      } else if (cp.state === 'fallen') {
        cp.timer -= dt;
        if (cp.timer <= 0) {
          cp.state = 'solid';
        }
      }
    }

    // 3. Update mushroom bounce animation
    for (const m of this.mushrooms) {
      if (m.bounceAnim > 0) {
        m.bounceAnim = Math.max(0, m.bounceAnim - dt * 3.8);
      }
    }

    // 4. Update Vines, Monkey physics & Updrafts
    this.updateVines(dt);
    this.updateMonkey(dt);
    this.updateUpdrafts(dt);
    if (this.timeTrial) this.updateGhost(dt);

    // 5. Update Enemies, Coconuts & Boss
    this.updateBeetles(dt);
    this.updateSpikes(dt);
    this.updateTreasure();
    this.updateGadgets(dt);
    this.updateDarkAndWater(dt);
    this.updateCritters(dt);
    this.updateToucans(dt);
    this.updateCoconuts(dt);
    this.updateBoss(dt);
    this.updateBossBananas(dt);
    this.updateBossHazards(dt);

    // 6. Power-up timers & banana magnet, then Collectibles, Checkpoint, Goal
    this.updatePowerUps(dt);
    this.checkCollectiblesAndObjectives();

    // 7. Update Particles & Floating Texts
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // 8. Smooth Camera follow with velocity look-ahead
    const { w: viewW, h: viewH } = this.view();
    const lookAhead = this.monkey.facing * 68;
    const targetCamX = Math.max(
      0,
      Math.min(this.stage.width - viewW, this.monkey.x + this.monkey.w / 2 + lookAhead - viewW * 0.38)
    );
    // Tall bosses (the eagle up in the air, the stone giant) need more room above the monkey.
    const tallBoss =
      this.boss && this.boss.engaged && this.boss.alive &&
      (this.boss.species === 'eagle' ||
        this.boss.species === 'bee' ||
        this.boss.species === 'bigbat' ||
        this.boss.species === 'octopus' ||
        this.boss.species === 'golem' ||
        this.boss.species === 'serpent' ||
        this.boss.species === 'mammoth');
    const targetCamY = Math.max(
      0,
      Math.min(this.stage.height - viewH, this.monkey.y + this.monkey.h / 2 - viewH * (tallBoss ? 0.7 : 0.54))
    );
    const camLerp = 1 - Math.exp(-8.5 * dt);
    this.cameraX += (targetCamX - this.cameraX) * camLerp;
    this.cameraY += (targetCamY - this.cameraY) * camLerp;

    this.emitHud(false);
  }

  private updateMonkey(dt: number): void {
    const m = this.monkey;
    const wasGrounded = m.grounded;

    if (m.invulnTimer > 0) m.invulnTimer = Math.max(0, m.invulnTimer - dt);
    if (m.hitFlashTimer > 0) m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);
    if (m.doubleSpinTimer > 0) m.doubleSpinTimer = Math.max(0, m.doubleSpinTimer - dt);

    m.blinkTimer -= dt;
    if (m.blinkTimer <= 0) {
      m.blinkTimer = 2.6 + Math.random() * 2.2;
    }

    // Squash & stretch elastic recovery
    m.scaleX += (1 - m.scaleX) * Math.min(1, dt * 14);
    m.scaleY += (1 - m.scaleY) * Math.min(1, dt * 14);

    if (this.vineCooldown > 0) {
      this.vineCooldown = Math.max(0, this.vineCooldown - dt);
    }

    // If swinging on a vine, handle vine swing & jump-launch
    if (this.attachedVine) {
      const v = this.attachedVine;
      const moveDir = (this.heldRight ? 1 : 0) - (this.heldLeft ? 1 : 0);
      if (moveDir !== 0) {
        m.facing = moveDir as 1 | -1;
        v.angVel += moveDir * 3.8 * dt;
      }
      v.angle = Math.max(-0.92, Math.min(0.92, v.angle));
      const tipX = v.anchorX + Math.sin(v.angle) * v.length;
      const tipY = v.anchorY + Math.cos(v.angle) * v.length;
      m.x = tipX - m.w / 2;
      m.y = tipY - m.h * 0.45;
      m.vx = v.angVel * v.length;
      m.vy = 0;
      m.grounded = false;
      m.jumpsRemaining = 1;

      if (m.jumpBufferTimer > 0) {
        m.jumpBufferTimer = 0;
        this.attachedVine = null;
        this.vineCooldown = 0.36;
        m.vy = -650;
        m.vx = Math.max(-390, Math.min(390, v.angVel * v.length * 0.95 + moveDir * 145));
        m.scaleX = 0.8;
        m.scaleY = 1.24;
        this.spawnBurst(tipX, tipY, 8, '#BEF264', 'leaf', 140);
        soundFX.playJump(false);
      }
      return;
    }

    // Horizontal acceleration
    if (m.wallJumpLock > 0) m.wallJumpLock = Math.max(0, m.wallJumpLock - dt);
    if (m.wallTimer > 0) m.wallTimer = Math.max(0, m.wallTimer - dt);
    const rawDir = (this.heldRight ? 1 : 0) - (this.heldLeft ? 1 : 0);
    let moveDir = rawDir;
    if (m.wallJumpLock > 0 && moveDir === -Math.sign(m.vx)) moveDir = 0;
    const boosted = this.speedTimer > 0;
    // Ice cave floors are slippery: slow to get going, slow to stop
    const icy = m.grounded && this.icy;
    const accel = (m.grounded ? MOVE_ACCEL_GROUND * (icy ? ICE_ACCEL : 1) : MOVE_ACCEL_AIR) * (boosted ? SPEED_ACCEL_MULT : 1);
    const maxRun = MAX_RUN_SPEED * (boosted ? SPEED_RUN_MULT : 1) * (this.inWater() ? SWIM_SPEED : 1) * (this.inHoney() ? HONEY_SLOW : 1);

    if (moveDir !== 0) {
      m.facing = moveDir as 1 | -1;
      m.vx += moveDir * accel * dt;
      if (Math.abs(m.vx) > maxRun) {
        m.vx = Math.sign(m.vx) * maxRun;
      }
    } else {
      const friction = m.grounded ? GROUND_FRICTION * (icy ? ICE_FRICTION : 1) : GROUND_FRICTION * 0.45;
      if (Math.abs(m.vx) <= friction * dt) {
        m.vx = 0;
      } else {
        m.vx -= Math.sign(m.vx) * friction * dt;
      }
    }

    if (m.grounded && Math.abs(m.vx) > 25) {
      m.runCycle += dt * (Math.abs(m.vx) / 28);
    }

    // Coyote & Jump Buffer timers
    if (m.grounded) {
      m.coyoteTimer = COYOTE_TIME;
      m.jumpsRemaining = 2;
    } else {
      m.coyoteTimer = Math.max(0, m.coyoteTimer - dt);
    }

    if (m.jumpBufferTimer > 0) {
      m.jumpBufferTimer = Math.max(0, m.jumpBufferTimer - dt);
    }

    // In water: every press is a swim stroke; at the surface it leaps out
    const swimming = this.inWater();
    if (swimming && m.jumpBufferTimer > 0) {
      const atSurface = this.waterY !== null && m.y + m.h * 0.5 < this.waterY + 26;
      m.vy = atSurface ? SWIM_LEAP : SWIM_STROKE;
      m.jumpBufferTimer = 0;
      m.jumpsRemaining = 1;
      m.coyoteTimer = 0;
      if (atSurface) soundFX.playJump(false);
      else soundFX.playSwim();
    }

    // Execute buffered jump (ground/coyote OR air double-jump)
    if (m.jumpBufferTimer > 0) {
      if (m.coyoteTimer > 0) {
        m.vy = JUMP_VELOCITY * (this.inHoney() ? HONEY_JUMP : 1);
        m.grounded = false;
        m.coyoteTimer = 0;
        m.jumpBufferTimer = 0;
        m.jumpsRemaining = 1;
        m.scaleX = 0.78;
        m.scaleY = 1.26;
        this.spawnBurst(m.x + m.w / 2, m.y + m.h, 6, '#DCFCE7', 'circle', 120);
        soundFX.playJump(false);
      } else if (
        m.wallTimer > 0 &&
        m.wallDir !== 0 &&
        (rawDir !== m.wallDir || m.jumpsRemaining === 0)
      ) {
        // Wall jump: push off the wall by jumping without holding toward it
        // (or when the double jump is used up). Holding toward the wall with a
        // jump left still double-jumps upward, so a short jump can be rescued.
        // The wall jump gives the double jump back.
        const away = -m.wallDir as 1 | -1;
        m.vy = WALL_JUMP_VY;
        m.vx = away * WALL_JUMP_VX;
        m.facing = away;
        m.jumpsRemaining = 1;
        m.jumpBufferTimer = 0;
        m.wallTimer = 0;
        m.wallDir = 0;
        m.wallJumpLock = WALL_JUMP_LOCK;
        m.scaleX = 0.8;
        m.scaleY = 1.24;
        this.spawnBurst(m.x + (away === 1 ? 0 : m.w), m.y + m.h * 0.6, 8, '#E7E5E4', 'circle', 150);
        soundFX.playJump(false);
        this.callbacks.onEvent?.('wallJump');
      } else if (m.jumpsRemaining > 0) {
        m.vy = DOUBLE_JUMP_VELOCITY;
        m.jumpsRemaining = 0;
        m.jumpBufferTimer = 0;
        m.doubleSpinTimer = 0.28;
        m.scaleX = 0.82;
        m.scaleY = 1.22;
        this.spawnBurst(m.x + m.w / 2, m.y + m.h * 0.7, 9, '#FEF08A', 'leaf', 140);
        soundFX.playJump(true);
      }
    }

    // Gravity (water: slow sinking)
    if (swimming) {
      m.vy = Math.min(SWIM_SINK_MAX, m.vy + GRAVITY * SWIM_GRAVITY * dt);
      m.vy = Math.max(m.vy, -620);
    } else {
      m.vy = Math.min(MAX_FALL_SPEED, m.vy + GRAVITY * dt);
    }

    // Carry player along moving platform if standing on one
    let standingMoving: RuntimeMovingPlatform | null = null;
    if (wasGrounded) {
      for (const mp of this.movingPlatforms) {
        if (
          m.x + m.w > mp.prevX + 2 &&
          m.x < mp.prevX + mp.w - 2 &&
          Math.abs(m.y + m.h - mp.prevY) <= 4
        ) {
          standingMoving = mp;
          break;
        }
      }
      if (standingMoving) {
        m.x += standingMoving.x - standingMoving.prevX;
        m.y += standingMoving.y - standingMoving.prevY;
      }
    }

    // Gather solid colliders
    const solids: { rect: Rect; crumble?: RuntimeCrumblePlatform; trap?: RuntimeSecretRoom }[] = [];
    for (const p of this.stage.platforms) {
      solids.push({ rect: p });
    }
    for (const mp of this.movingPlatforms) {
      solids.push({ rect: mp });
    }
    for (const cp of this.crumblePlatforms) {
      if (cp.state !== 'fallen') {
        solids.push({ rect: cp, crumble: cp });
      }
    }
    for (const r of this.bossSolids()) {
      solids.push({ rect: r });
    }
    // Shut doors block the way; an intact trapdoor is floor (until a hard landing breaks it)
    for (const d of this.doors) {
      if (d.open < 0.9) solids.push({ rect: { x: d.x, y: d.y, w: d.w, h: d.h * (1 - d.open) } });
    }
    for (const room of this.secretRooms) {
      if (!room.trap.broken) solids.push({ rect: room.trap, trap: room });
    }

    // Move X & resolve
    m.x += m.vx * dt;
    m.x = Math.max(0, Math.min(this.stage.width - m.w, m.x));

    let touchedWall: -1 | 0 | 1 = 0;
    for (const s of solids) {
      if (rectsOverlap(m, s.rect)) {
        // Feet only just inside the top (a rising lift met the monkey as it landed, or
        // a tiny step): that is a floor, left to the vertical pass. Pushing sideways
        // here used to shove the monkey off the edge of a moving platform.
        if (m.y + m.h - s.rect.y <= 12) continue;
        const tallEnough = s.rect.h >= MIN_WALL_HEIGHT && !s.crumble;
        if (m.vx > 0) {
          m.x = s.rect.x - m.w;
          m.vx = 0;
          if (tallEnough) touchedWall = 1;
        } else if (m.vx < 0) {
          m.x = s.rect.x + s.rect.w;
          m.vx = 0;
          if (tallEnough) touchedWall = -1;
        }
      }
    }
    // Pressing into a wall in the air: remember it (short grace time) and slide slowly.
    m.wallSliding = false;
    if (touchedWall !== 0 && !wasGrounded) {
      m.wallDir = touchedWall;
      m.wallTimer = WALL_COYOTE;
      if (m.vy > WALL_SLIDE_SPEED) {
        m.vy = WALL_SLIDE_SPEED;
      }
      if (m.vy > 0) {
        m.wallSliding = true;
        m.facing = touchedWall;
        if (Math.random() < 0.25) {
          this.spawnBurst(m.x + (touchedWall === 1 ? m.w : 0), m.y + m.h * 0.5, 1, '#E7E5E4', 'circle', 40);
        }
      }
    }

    // Move Y & resolve
    const prevBottom = m.y + m.h;
    m.y += m.vy * dt;
    m.grounded = false;

    for (const s of solids) {
      if (rectsOverlap(m, s.rect)) {
        if (s.trap && !wasGrounded && m.vy >= TRAPDOOR_CRACK_SPEED && prevBottom <= s.rect.y + 18) {
          // Each jump landing on the cracked spot cracks it more; the third one breaks it
          s.trap.trap.cracks += 1;
          this.spawnBurst(m.x + m.w / 2, s.rect.y, 6, '#A8A29E', 'circle', 120);
          if (s.trap.trap.cracks >= 3) {
            this.breakTrapdoor(s.trap);
            continue;
          }
        }
        if (m.vy >= 0 && prevBottom <= s.rect.y + 18) {
          m.y = s.rect.y - m.h;
          if (!wasGrounded && m.vy > 220) {
            m.scaleX = 1.26;
            m.scaleY = 0.76;
            this.spawnBurst(m.x + m.w / 2, m.y + m.h, 5, '#E7E5E4', 'circle', 80);
            soundFX.playLand();
          }
          m.vy = 0;
          m.grounded = true;
          m.wallTimer = 0;
          m.wallDir = 0;
          if (s.crumble && s.crumble.state === 'solid') {
            s.crumble.state = 'shaking';
            // Rope bridge planks snap faster than crumbling stone
            s.crumble.timer = s.crumble.bridge ? 0.3 : 0.48;
          }
        } else if (m.vy < 0 && m.y >= s.rect.y + s.rect.h - 18) {
          m.y = s.rect.y + s.rect.h;
          m.vy = 0;
        }
      }
    }

    // Bouncy Mushrooms
    for (const mush of this.mushrooms) {
      if (m.vy > 0 && rectsOverlap(m, mush)) {
        m.y = mush.y - m.h;
        m.vy = -mush.power;
        m.grounded = false;
        m.jumpsRemaining = 1;
        m.scaleX = 0.74;
        m.scaleY = 1.32;
        mush.bounceAnim = 1;
        this.shakeIntensity = Math.max(this.shakeIntensity, 4);
        this.spawnBurst(mush.x + mush.w / 2, mush.y, 12, '#FDA4AF', 'circle', 220);
        soundFX.playBounce();
      }
    }

    // Thorn hazards
    for (const thorn of this.stage.thorns) {
      const inset: Rect = {
        x: thorn.x + 6,
        y: thorn.y + 4,
        w: thorn.w - 12,
        h: thorn.h - 4,
      };
      if (rectsOverlap(m, inset)) {
        this.damageMonkey(m.x < thorn.x + thorn.w / 2 ? -1 : 1, false);
        break;
      }
    }

    // Pit fall check
    if (m.y > this.stage.height + 90) {
      this.damageMonkey(0, true);
    }
  }

  private updateBeetles(dt: number): void {
    const m = this.monkey;
    for (const b of this.beetles) {
      if (!b.alive) {
        if (b.squashTimer > 0) b.squashTimer -= dt;
        continue;
      }

      this.moveCritter(b, dt);

      if (rectsOverlap(m, b)) {
        const fallingOntoTop = m.vy > 0 && m.y + m.h - m.vy * dt <= b.y + 14;
        if (fallingOntoTop) {
          b.alive = false;
          b.squashTimer = 0.45;
          m.vy = STOMP_BOUNCE_VELOCITY;
          m.jumpsRemaining = 1;
          m.scaleX = 1.24;
          m.scaleY = 0.78;
          this.hitstopTimer = 0.045;
          this.shakeIntensity = 6.5;
          this.addScore(150, b.x + b.w / 2, b.y - 10, '#FDE047');
          this.callbacks.onEvent?.('enemyStomp');
          this.spawnBurst(b.x + b.w / 2, b.y + b.h / 2, 14, '#FCA5A5', 'star', 240);
          soundFX.playStomp();
        } else {
          this.damageMonkey(m.x < b.x ? -1 : 1, false);
        }
      }
    }
  }

  /** Moves a ground patroller by its kind: walk, hop (frog) or charge (goat). */
  private moveCritter(b: RuntimeBeetle, dt: number): void {
    const m = this.monkey;
    const turnAtEnds = () => {
      if (b.x <= b.minX) {
        b.x = b.minX;
        b.dir = 1;
        return true;
      }
      if (b.x + b.w >= b.maxX) {
        b.x = b.maxX - b.w;
        b.dir = -1;
        return true;
      }
      return false;
    };
    b.animPhase += dt * 16;

    if (b.kind === 'frog') {
      if (b.y < b.baseY || b.vy < 0) {
        // In the air: arc forward
        b.vy += GRAVITY * 0.85 * dt;
        b.y += b.vy * dt;
        b.x += b.dir * Math.max(150, b.speed * 2.4) * dt;
        turnAtEnds();
        if (b.y >= b.baseY) {
          b.y = b.baseY;
          b.vy = 0;
          b.timer = 0.7 + Math.random() * 0.5;
        }
      } else {
        b.timer -= dt;
        if (b.timer <= 0) {
          // Hop toward the monkey when it is near, otherwise keep patrolling
          const mcx = m.x + m.w / 2;
          if (Math.abs(mcx - (b.x + b.w / 2)) < 260 && mcx > b.minX && mcx < b.maxX) b.dir = mcx < b.x + b.w / 2 ? -1 : 1;
          b.vy = -560;
          b.y -= 1;
        }
      }
      return;
    }

    if (b.kind === 'goat') {
      const mcx = m.x + m.w / 2;
      const ahead = (mcx - (b.x + b.w / 2)) * b.dir;
      const sameLevel = Math.abs(m.y + m.h - (b.y + b.h)) < 50;
      if (b.mode === 'walk') {
        b.x += b.dir * b.speed * dt;
        turnAtEnds();
        if (ahead > 0 && ahead < 230 && sameLevel && mcx > b.minX && mcx < b.maxX) {
          b.mode = 'windup';
          b.timer = 0.45;
        }
      } else if (b.mode === 'windup') {
        b.timer -= dt;
        if (b.timer <= 0) b.mode = 'charge';
      } else if (b.mode === 'charge') {
        b.x += b.dir * Math.max(300, b.speed * 4) * dt;
        if (turnAtEnds()) {
          b.mode = 'rest';
          b.timer = 0.8;
        }
      } else {
        b.timer -= dt;
        if (b.timer <= 0) b.mode = 'walk';
      }
      return;
    }

    // Penguins slide on their bellies, faster than beetles walk
    b.x += b.dir * b.speed * (b.kind === 'penguin' ? 1.5 : b.kind === 'snail' ? 0.6 : 1) * dt;
    turnAtEnds();
  }

  /**
   * Adds the newer obstacles to any stage (old ones too), the same way every time:
   * swinging spike balls, falling rocks, fans, doors with floor buttons, rope bridges
   * over gaps and a secret room. Harder worlds get more, faster and timed versions.
   */
  private placeGadgets(idx: number): void {
    this.pendulums = [];
    this.fallRocks = [];
    this.fans = [];
    this.doors = [];
    this.secretRooms = [];
    if (idx === DAILY_INDEX) return;
    const st = this.stage;
    const rand = seeded(st.id * 7919 + 17);
    const cat = categoryOf(idx).id;
    const tier = ['easy', 'medium', 'hard', 'climb', 'expert', 'mythic', 'legend'].indexOf(cat);
    const hard = Math.max(0, tier) / 6; // 0 (easy) .. 1 (legend)
    const arenaStart = st.boss ? st.boss.arenaMinX - 200 : st.width;
    const cps = st.checkpoints ?? [st.checkpoint];
    const busy: Rect[] = [
      ...st.thorns,
      ...st.mushrooms,
      ...(st.updrafts ?? []).map((u) => ({ x: u.x, y: u.y, w: u.w, h: u.h })),
      ...this.spikes.map((sp) => ({ x: sp.x, y: sp.y - 30, w: sp.w, h: 30 })),
      ...st.platforms.filter((p) => p.w === 64 && p.h === 20), // treasure ledges
    ];
    // Floating platforms (ceilings, ledges, steps): nothing may swing or drop through them
    const overhead = st.platforms.filter((p) => p.y + p.h < st.height - 2);
    const clearAbove = (x: number, w: number, floorY: number, height: number) =>
      !overhead.some((p) => rectsOverlap({ x, y: floorY - height, w, h: height - 4 }, p));
    const grounds = st.platforms
      .filter((p) => p.y + p.h >= st.height - 2 && p.w >= 240 && p.x > 450 && p.x + p.w < arenaStart)
      .sort((a, b) => a.x - b.x);
    const free = (r: Rect) => !busy.some((b) => rectsOverlap(r, b));
    const take = (r: Rect) => busy.push(r);
    const counts = { pend: 0, rock: 0, fan: 0, door: 0 };
    const max = { pend: 1 + Math.round(hard * 2), rock: 1 + Math.round(hard * 2), fan: 1 + Math.round(hard), door: 1 };

    // A secret room in the widest suitable block (needs depth under its top)
    const roomBlock = grounds
      .filter((p) => p.h >= 330 && p.w >= 320 && !(st.vines ?? []).some((v) => v.x > p.x && v.x < p.x + p.w))
      .filter((p) => !cps.some((c) => c.x > p.x - 20 && c.x < p.x + p.w + 20))
      .sort((a, b) => b.w - a.w)[0];
    const usedBlocks = new Set<StageDefinition['platforms'][number]>();
    if (roomBlock) {
      this.addSecretRoom(roomBlock, rand);
      usedBlocks.add(roomBlock);
    }

    const nearCheckpoint = (b: Rect, x: number) => cps.some((c) => Math.abs(c.x - x) < 90 && c.x > b.x - 20 && c.x < b.x + b.w + 20);
    const addPendulum = (b: Rect, mid: number) => {
      take({ x: mid - 120, y: b.y - 280, w: 240, h: 280 });
      counts.pend++;
      const len = 220;
      this.pendulums.push({ ax: mid, ay: b.y - len - 40, len, amp: 0.95, speed: 1.6 + hard * 1.0, phase: rand() * 6, x: mid, y: b.y - 40, r: 16 });
    };
    const addRock = (b: Rect, mid: number) => {
      take({ x: mid - 22, y: b.y - 60, w: 44, h: 60 });
      counts.rock++;
      this.fallRocks.push({ x: mid - 18, homeY: b.y - 320, y: b.y - 320, w: 36, h: 46, vy: 0, floorY: b.y, state: 'idle', timer: 0 });
    };
    for (const b of grounds) {
      if (usedBlocks.has(b)) continue;
      const mid = b.x + b.w / 2;
      if (nearCheckpoint(b, mid)) continue;
      const roll = rand();
      if (roll < 0.25 && counts.pend < max.pend) {
        if (!free({ x: mid - 40, y: b.y - 60, w: 80, h: 60 }) || !clearAbove(mid - 230, 460, b.y, 300)) continue;
        addPendulum(b, mid);
      } else if (roll < 0.48 && counts.rock < max.rock) {
        if (!free({ x: mid - 22, y: b.y - 60, w: 44, h: 60 }) || !clearAbove(mid - 30, 60, b.y, 340)) continue;
        addRock(b, mid);
      } else if (roll < 0.58 && counts.fan < max.fan && b.w >= 380) {
        // Blows against the way forward, over the middle of the block (take-off spots stay calm)
        const zone = { x: b.x + 70, y: b.y - 170, w: b.w - 170, h: 170 };
        counts.fan++;
        this.fans.push({ ...zone, dir: -1, power: 650 + hard * 350 });
      } else if (roll < 0.72 && counts.door < max.door && b.w >= 400) {
        const button = { x: b.x + 60, y: b.y, w: 40 };
        const door = { x: b.x + b.w - 80, y: b.y - 300, w: 26, h: 300 };
        if (!free({ x: button.x, y: b.y - 20, w: button.w, h: 20 }) || !free({ x: door.x - 10, y: b.y - 60, w: 46, h: 60 })) continue;
        take(door);
        counts.door++;
        // From Hard on the door shuts again after a few seconds: run for it
        const holdTime = hard >= 0.3 ? Math.round(7 - hard * 3) : 0;
        this.doors.push({ ...door, open: 0, button, pressed: false, holdTime, timer: 0 });
      }
    }

    // Every stage gets at least two of the newer obstacles (wide floating ledges count here too)
    const extraSpots = st.platforms
      .filter((p) => p.w >= 200 && p.h <= 40 && p.x > 450 && p.x + p.w < arenaStart && !(p.w === 64 && p.h === 20))
      .sort((a, b) => a.x - b.x);
    for (const b of [...grounds, ...extraSpots]) {
      if (counts.pend + counts.rock + counts.fan + counts.door >= 2) break;
      if (usedBlocks.has(b)) continue;
      const mid = b.x + b.w / 2;
      if (nearCheckpoint(b, mid) || !free({ x: mid - 40, y: b.y - 60, w: 80, h: 60 })) continue;
      if (counts.pend <= counts.rock && clearAbove(mid - 230, 460, b.y, 300)) addPendulum(b, mid);
      else if (clearAbove(mid - 30, 60, b.y, 340)) addRock(b, mid);
    }

    // Rope bridges over some gaps between level blocks (a quicker way that snaps under you)
    const levels = st.platforms
      .filter((p) => p.y + p.h >= st.height - 2 && p.x > 300 && p.x < arenaStart)
      .sort((a, b) => a.x - b.x);
    let bridges = 0;
    for (let i = 0; i + 1 < levels.length && bridges < 1 + Math.round(hard); i++) {
      const a = levels[i];
      const b = levels[i + 1];
      const gap = b.x - (a.x + a.w);
      if (gap < 120 || gap > 300 || Math.abs(a.y - b.y) > 8 || rand() > 0.6) continue;
      const y = Math.min(a.y, b.y);
      const zone = { x: a.x + a.w, y: y - 40, w: gap, h: 300 };
      if (!free(zone) || this.crumblePlatforms.some((c) => rectsOverlap(zone, c)) || this.movingPlatforms.some((mp) => rectsOverlap(zone, { x: Math.min(mp.baseX, mp.baseX + mp.dx), y: Math.min(mp.baseY, mp.baseY + mp.dy), w: mp.w + Math.abs(mp.dx), h: mp.h + Math.abs(mp.dy) }))) continue;
      take(zone);
      bridges++;
      const n = Math.max(3, Math.round(gap / 40));
      const pw = gap / n;
      for (let k = 0; k < n; k++) {
        this.crumblePlatforms.push({ x: Math.round(a.x + a.w + k * pw), y, w: Math.round(pw), h: 12, state: 'solid', timer: 0, bridge: true });
      }
    }
  }

  /** Hollows out part of a ground block into a hidden room with a cracked trapdoor and a way back up. */
  private addSecretRoom(b: StageDefinition['platforms'][number], rand: () => number): void {
    const wall = 40;
    const top = 60;
    const roomH = 230;
    const room = { x: b.x + wall, y: b.y + top, w: b.w - wall * 2, h: roomH };
    const trapW = 70;
    const trapX = Math.round(room.x + 40 + rand() * Math.max(10, room.w - 80 - trapW));
    // Replace the block with pieces around the cavity
    const pieces = [
      { x: b.x, y: b.y, w: trapX - b.x, h: top, kind: b.kind },
      { x: trapX + trapW, y: b.y, w: b.x + b.w - trapX - trapW, h: top, kind: b.kind },
      { x: b.x, y: b.y + top, w: wall, h: roomH, kind: b.kind },
      { x: b.x + b.w - wall, y: b.y + top, w: wall, h: roomH, kind: b.kind },
      { x: b.x, y: b.y + top + roomH, w: b.w, h: b.h - top - roomH, kind: b.kind },
    ];
    this.stage = { ...this.stage, platforms: [...this.stage.platforms.filter((p) => p !== b), ...pieces] };
    const trap = { x: trapX, y: b.y, w: trapW, h: top, broken: false, cracks: 0 };
    this.secretRooms.push({ ...room, trap, found: false });
    // Inside: bananas, and a springboard under the hole to get back out
    const floor = room.y + room.h;
    for (let k = 0; k < 6; k++) {
      this.bananas.push({ x: Math.round(room.x + 30 + (k * (room.w - 60)) / 5), y: floor - 40, bunch: k % 2 === 0, collected: false, bobOffset: k * 0.4 });
    }
    this.mushrooms.push({ x: trapX + trapW / 2 - 27, y: floor - 22, w: 54, h: 22, power: 1080, bounceAnim: 0 });
  }

  private breakTrapdoor(room: RuntimeSecretRoom): void {
    room.trap.broken = true;
    room.found = true;
    this.spawnBurst(room.trap.x + room.trap.w / 2, room.trap.y + 10, 18, '#A8A29E', 'circle', 260);
    this.shakeIntensity = Math.max(this.shakeIntensity, 6);
    this.floatingTexts.push({ x: room.trap.x + room.trap.w / 2, y: room.trap.y - 40, vy: -36, text: t('popSecret'), color: '#FDE047', life: 1.8, maxLife: 1.8 });
    this.addScore(300, room.trap.x + room.trap.w / 2, room.trap.y - 10, '#FDE047');
    soundFX.playTreasure();
  }

  /** Moves the gadgets and applies their effects on the monkey. */
  private updateGadgets(dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    for (const p of this.pendulums) {
      const a = Math.sin(this.worldTime * p.speed + p.phase) * p.amp;
      p.x = p.ax + Math.sin(a) * p.len;
      p.y = p.ay + Math.cos(a) * p.len;
      const r = p.r + 4;
      if (rectsOverlap(m, { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 })) this.damageMonkey(mcx < p.x ? -1 : 1, false);
    }
    for (const rk of this.fallRocks) {
      rk.timer += dt;
      if (rk.state === 'idle') {
        rk.y = rk.homeY;
        if (Math.abs(mcx - (rk.x + rk.w / 2)) < 75 && m.y > rk.homeY && m.y < rk.floorY + 10) {
          rk.state = 'shake';
          rk.timer = 0;
        }
      } else if (rk.state === 'shake') {
        if (rk.timer >= 0.45) {
          rk.state = 'fall';
          rk.vy = 0;
        }
      } else if (rk.state === 'fall') {
        rk.vy = Math.min(1100, rk.vy + GRAVITY * dt);
        rk.y += rk.vy * dt;
        if (rectsOverlap(m, { x: rk.x + 4, y: rk.y, w: rk.w - 8, h: rk.h })) this.damageMonkey(mcx < rk.x + rk.w / 2 ? -1 : 1, false);
        if (rk.y + rk.h >= rk.floorY) {
          rk.y = rk.floorY - rk.h;
          rk.state = 'down';
          rk.timer = 0;
          this.spawnBurst(rk.x + rk.w / 2, rk.floorY - 4, 10, '#A8A29E', 'circle', 200);
          this.shakeIntensity = Math.max(this.shakeIntensity, 4);
          soundFX.playCrumble();
        }
      } else if (rk.timer >= 1.6) {
        // Gone; a new one grows back in the ceiling
        rk.state = 'idle';
        rk.y = rk.homeY;
      }
    }
    for (const f of this.fans) {
      if (rectsOverlap(m, f)) {
        m.vx += f.dir * f.power * dt;
        m.vx = Math.max(-MAX_RUN_SPEED * 1.3, Math.min(MAX_RUN_SPEED * 1.3, m.vx));
      }
    }
    for (const d of this.doors) {
      const b = d.button;
      const onButton = m.grounded && Math.abs(m.y + m.h - b.y) < 4 && m.x + m.w > b.x && m.x < b.x + b.w;
      if (onButton && !d.pressed) {
        d.pressed = true;
        soundFX.playTick();
      }
      if (onButton) d.timer = d.holdTime;
      if (d.pressed) {
        d.open = Math.min(1, d.open + dt * 2.5);
        if (d.holdTime > 0 && !onButton) {
          d.timer -= dt;
          if (d.timer <= 0) d.pressed = false;
        }
      } else {
        d.open = Math.max(0, d.open - dt * 1.5);
      }
    }
  }

  /** Monkey's middle is under the water surface. */
  private inWater(): boolean {
    const m = this.monkey;
    return this.waterY !== null && m.y + m.h * 0.6 > this.waterY;
  }

  /** Dark caves get torches and fireflies; water stages their fish, jellyfish and bubbles. */
  private setupDarkAndWater(): void {
    const st = this.stage;
    this.dark = (st.theme.scenery ?? '') === 'darkcave';
    this.torches = [];
    this.fireflies = [];
    this.waterY = st.waterY ?? null;
    this.fish = (st.fish ?? []).map((f) => ({ x: f.x, y: f.y, baseY: f.y, minX: f.minX, maxX: f.maxX, speed: f.speed, dir: 1 as const }));
    this.jellies = (st.jellyfish ?? []).map((j, i) => ({ x: j.x, y: j.y, baseY: j.y, amp: j.amp, phase: i * 1.3 }));
    this.bubbles = [];
    this.bubbleTimer = 0;
    this.air = AIR_MAX;
    if (!this.dark) return;
    // A torch at each checkpoint and every ~520 px along the ground; fireflies in between
    const rand = seeded(st.id * 4391 + 3);
    const grounds = st.platforms.filter((p) => p.y + p.h >= st.height - 2).sort((a, b) => a.x - b.x);
    let next = 300;
    for (const g of grounds) {
      for (let x = Math.max(g.x + 30, next); x < g.x + g.w - 30; x += 520) {
        this.torches.push({ x: Math.round(x), y: g.y });
        next = x + 520;
      }
      if (rand() < 0.7) {
        const hx = g.x + g.w * (0.3 + rand() * 0.4);
        this.fireflies.push({ hx, hy: g.y - 90 - rand() * 80, x: hx, y: g.y - 90, phase: rand() * 6 });
      }
    }
    for (const c of st.checkpoints ?? [st.checkpoint]) this.torches.push({ x: c.x + 30, y: c.y });
  }

  /** Standing in a honey puddle: slower running, lower jumps. */
  private inHoney(): boolean {
    const m = this.monkey;
    if (!m.grounded || !this.honeyPuddles.length) return false;
    const feet = m.y + m.h;
    return this.honeyPuddles.some((p) => m.x + m.w > p.x + 6 && m.x < p.x + p.w - 6 && Math.abs(feet - p.y) < 6);
  }

  private updateDarkAndWater(dt: number): void {
    const m = this.monkey;
    for (const f of this.fireflies) {
      f.phase += dt;
      f.x = f.hx + Math.sin(f.phase * 0.7) * 70 + Math.sin(f.phase * 1.9) * 14;
      f.y = f.hy + Math.cos(f.phase * 0.9) * 30;
    }
    if (this.waterY === null) return;
    const wy = this.waterY;
    // Air: runs out under water, refills quickly at the surface
    const headUnder = m.y > wy + 4;
    if (headUnder) {
      this.air -= dt;
      if (this.air <= 0) {
        this.air = AIR_MAX * 0.4;
        this.floatingTexts.push({ x: m.x + m.w / 2, y: m.y - 20, vy: -30, text: t('popNoAir'), color: '#7DD3FC', life: 1.2, maxLife: 1.2 });
        this.damageMonkey(0, false);
      }
    } else {
      this.air = Math.min(AIR_MAX, this.air + dt * 5);
    }
    // Fish and jellyfish sting on touch
    for (const f of this.fish) {
      f.x += f.dir * f.speed * dt;
      if (f.x < f.minX) { f.x = f.minX; f.dir = 1; }
      if (f.x > f.maxX) { f.x = f.maxX; f.dir = -1; }
      f.y = f.baseY + Math.sin(this.worldTime * 2 + f.minX) * 10;
      if (rectsOverlap(m, { x: f.x - 16, y: f.y - 9, w: 32, h: 18 })) this.damageMonkey(m.x + m.w / 2 < f.x ? -1 : 1, false);
    }
    for (const j of this.jellies) {
      j.phase += dt;
      j.y = j.baseY + Math.sin(j.phase * 1.3) * j.amp;
      if (rectsOverlap(m, { x: j.x - 14, y: j.y - 12, w: 28, h: 30 })) this.damageMonkey(m.x + m.w / 2 < j.x ? -1 : 1, false);
    }
    // Bubbles rise from the vents; swim into one for air
    this.bubbleTimer -= dt;
    if (this.bubbleTimer <= 0) {
      this.bubbleTimer = 1.3;
      for (const v of this.stage.bubbleVents ?? []) this.bubbles.push({ x: v.x + (Math.random() - 0.5) * 16, y: v.y - 8, r: 9 + Math.random() * 5 });
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= 55 * dt;
      b.x += Math.sin(this.worldTime * 3 + b.y * 0.05) * 12 * dt;
      if (rectsOverlap(m, { x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 })) {
        this.air = Math.min(AIR_MAX, this.air + 4);
        this.spawnBurst(b.x, b.y, 6, '#E0F2FE', 'circle', 90);
        soundFX.playTick();
        this.bubbles.splice(i, 1);
      } else if (b.y < wy) {
        this.bubbles.splice(i, 1);
      }
    }
  }

  /** Lights for a dark cave: the monkey, torches, fireflies and a little glow on collectibles. */
  private collectLights(): LightSpot[] {
    const m = this.monkey;
    const boss = this.boss;
    const fight = Boolean(boss && boss.engaged && boss.alive);
    const flick = 1 + Math.sin(this.worldTime * 13) * 0.05 + Math.sin(this.worldTime * 7.7) * 0.04;
    const dim = this.screechTimer > 0 ? 0.35 : 1;
    const out: LightSpot[] = [{ x: m.x + m.w / 2, y: m.y + m.h / 2, r: (fight ? 300 : 165) * dim }];
    for (const tc of this.torches) out.push({ x: tc.x, y: tc.y - 40, r: 150 * flick });
    for (const f of this.fireflies) out.push({ x: f.x, y: f.y, r: 70 });
    for (const b of this.bananas) if (!b.collected) out.push({ x: b.x, y: b.y, r: 26 });
    if (this.treasure && !this.treasure.collected) out.push({ x: this.treasure.x, y: this.treasure.y, r: 46 });
    if (boss && boss.alive && boss.engaged) out.push({ x: boss.x + boss.w / 2, y: boss.y + boss.h / 2, r: 150 * dim });
    out.push({ x: this.stage.goal.x, y: this.stage.goal.y - 50, r: 120 });
    return out;
  }

  // ---------------- Octopus (Diving): tentacle slams, ink, sweeps; head down after a slam ----------------
  private updateOctopus(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const cx = () => boss.x + boss.w / 2;
    boss.facing = mcx >= cx() ? 1 : -1;
    boss.y = floor - boss.h;
    if (boss.state === 'idle') {
      if (boss.timer >= Math.max(0.7, 1.3 - boss.level * 0.1) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'slam' | 'ink' | 'sweep'>(
          boss,
          [['slam'], ['slam', 'ink'], ['slam', 'ink', 'sweep'], ['slam', 'sweep', 'ink', 'slam'], ['slam', 'ink', 'sweep', 'slam']],
          ['ink', 'slam', 'sweep', 'ink', 'slam']
        );
        if (attack === 'slam') {
          boss.state = 'slamWindup';
          boss.targetX = Math.max(boss.arenaMinX + 40, Math.min(boss.arenaMaxX - 40, mcx));
        } else if (attack === 'ink') {
          boss.state = 'boulderWindup';
        } else {
          boss.state = 'walls';
        }
      }
    } else if (boss.state === 'slamWindup') {
      // A tentacle rises over the monkey (red zone), then slams down
      if (boss.timer >= 0.8 / spd) {
        boss.state = 'slam';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        soundFX.playBossSlam();
        this.spawnBurst(boss.targetX, floor - 4, 12, '#C4B5FD', 'circle', 200);
        if (boss.level >= 2 || boss.phase2) {
          for (const dir of [1, -1] as const) this.shockwaves.push({ x: boss.targetX + dir * 40, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
        }
      }
    } else if (boss.state === 'slam') {
      const zone = { x: boss.targetX - 40, y: floor - 70, w: 80, h: 70 };
      if (boss.timer < 0.15 && rectsOverlap(m, zone)) this.damageMonkey(mcx < boss.targetX ? -1 : 1, false);
      if (boss.timer >= 0.2) {
        // The tentacle is stuck and the head droops: jump on it
        boss.state = 'stuck';
        boss.timer = 0;
      }
    } else if (boss.state === 'stuck') {
      if (boss.timer >= Math.max(1.4, 1.9 - boss.level * 0.05)) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'boulderWindup') {
      // Ink blobs arc toward the monkey
      if (boss.timer >= 0.55 / spd) {
        const n = 2 + (boss.level >= 3 || boss.phase2 ? 1 : 0);
        for (let i = 0; i < n; i++) {
          const dist = mcx - cx() + (i - 1) * 90;
          this.spawnBossBanana(cx(), boss.y + 30, Math.max(-520, Math.min(520, dist * 1.05)), -460 - i * 30, 900, 'ink');
        }
        soundFX.playSplash();
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'walls') {
      // Sweep: tentacles slap the floor on both sides
      if (boss.timer >= 0.5 / spd) {
        for (const dir of [1, -1] as const) this.shockwaves.push({ x: cx() + dir * boss.w * 0.6, floorY: floor, dir, speed: SHOCKWAVE_SPEED * 1.1 * Math.max(1, spd), age: 0 });
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        soundFX.playBossSlam();
        boss.state = 'idle';
        boss.timer = -0.3;
      }
    } else if (boss.state === 'hurt') {
      if (boss.timer >= 0.45) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    }
    // Head: stomp it while it droops after a slam; touching it otherwise stings
    const head = { x: boss.x + 10, y: boss.y, w: boss.w - 20, h: boss.h * 0.7 };
    if (rectsOverlap(m, head)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.state === 'stuck' && boss.stompGuard <= 0) {
        this.bounceOffBoss(boss.y, away);
        if (this.hitBoss(boss)) {
          boss.state = 'hurt';
          boss.timer = 0;
        }
      } else if (fromAbove) {
        this.bounceOffBoss(boss.y, away);
        m.vy = -460;
      } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
        this.damageMonkey(away, false);
      }
    }
  }

  private updateTreasure(): void {
    const tr = this.treasure;
    if (!tr || tr.collected) return;
    if (rectsOverlap(this.monkey, { x: tr.x - 14, y: tr.y - 20, w: 28, h: 36 })) {
      tr.collected = true;
      this.addScore(500, tr.x, tr.y - 30, '#FDE047');
      this.floatingTexts.push({ x: tr.x, y: tr.y - 50, vy: -40, text: t('popTreasure'), color: '#FACC15', life: 1.6, maxLife: 1.6 });
      this.spawnBurst(tr.x, tr.y - 4, 26, '#FACC15', 'star', 300);
      this.shakeIntensity = Math.max(this.shakeIntensity, 4);
      soundFX.playTreasure();
    }
  }

  /** Temple spikes: damage only while they are up. */
  private updateSpikes(dt: number): void {
    const m = this.monkey;
    for (const sp of this.spikes) {
      sp.t = (sp.t + dt) % SPIKE_CYCLE;
      if (sp.t >= 1.62 && sp.t < 2.5) {
        const top = sp.fire ? 56 : 20;
        const r = { x: sp.x + 4, y: sp.y - top, w: sp.w - 8, h: top };
        if (rectsOverlap(m, r)) {
          this.damageMonkey(m.x + m.w / 2 < sp.x + sp.w / 2 ? -1 : 1, false);
          m.vy = Math.min(m.vy, -420);
        }
      }
    }
  }

  /** Stomp check shared by stompable enemies; returns true if the monkey bounced off. */
  private tryStomp(top: number, dt: number): boolean {
    const m = this.monkey;
    if (!(m.vy > 0 && m.y + m.h - m.vy * dt <= top + 14)) return false;
    m.vy = STOMP_BOUNCE_VELOCITY;
    m.jumpsRemaining = 1;
    m.scaleX = 1.24;
    m.scaleY = 0.78;
    this.hitstopTimer = 0.045;
    this.shakeIntensity = 6.5;
    soundFX.playStomp();
    this.callbacks.onEvent?.('enemyStomp');
    return true;
  }

  /** Spiders, hedgehogs and bats. */
  private updateCritters(dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const mcy = m.y + m.h / 2;

    for (const sp of this.spiders) {
      if (!sp.alive) {
        if (sp.squashTimer > 0) sp.squashTimer -= dt;
        continue;
      }
      // Ease down, pause, climb back up: smooth 0..1 wave
      const t = 0.5 - 0.5 * Math.cos(this.worldTime * sp.speed + sp.phase);
      sp.y = sp.anchorY + 20 + sp.drop * Math.min(1, t * 1.15);
      const box = { x: sp.x - 13, y: sp.y - 12, w: 26, h: 26 };
      if (rectsOverlap(m, box)) {
        if (this.tryStomp(box.y, dt)) {
          sp.alive = false;
          sp.squashTimer = 0.45;
          this.addScore(150, sp.x, sp.y - 16, '#FDE047');
          this.spawnBurst(sp.x, sp.y, 12, '#C4B5FD', 'star', 220);
        } else {
          this.damageMonkey(mcx < sp.x ? -1 : 1, false);
        }
      }
    }

    for (const hh of this.hedgehogs) {
      hh.x += hh.dir * hh.speed * dt;
      hh.animPhase += dt * 12;
      if (hh.x <= hh.minX) {
        hh.x = hh.minX;
        hh.dir = 1;
      } else if (hh.x + hh.w >= hh.maxX) {
        hh.x = hh.maxX - hh.w;
        hh.dir = -1;
      }
      if (rectsOverlap(m, hh)) {
        // Spikes: landing on it hurts too, and pops the monkey up and away.
        const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= hh.y + 14;
        this.damageMonkey(mcx < hh.x + hh.w / 2 ? -1 : 1, false);
        if (fromAbove) m.vy = -380;
      }
    }

    for (const bat of this.bats) {
      bat.wingPhase += dt * 18;
      if (!bat.alive) {
        if (bat.squashTimer > 0) {
          bat.squashTimer -= dt;
          bat.y += 220 * dt;
        }
        continue;
      }
      bat.timer += dt;
      if (bat.state === 'hang') {
        const dx = mcx - bat.homeX;
        if (Math.abs(dx) < 240 && mcy > bat.homeY && mcy - bat.homeY < 340 && bat.timer > 0.6) {
          // Dive at where the monkey is now
          bat.state = 'dive';
          bat.timer = 0;
          const dist = Math.max(1, Math.hypot(dx, mcy - bat.homeY));
          bat.vx = (dx / dist) * 330;
          bat.vy = ((mcy - bat.homeY) / dist) * 330;
        }
      } else if (bat.state === 'dive') {
        bat.x += bat.vx * dt;
        bat.y += bat.vy * dt + Math.sin(bat.timer * 14) * 0.6;
        if (bat.timer > 0.9) {
          bat.state = 'return';
          bat.timer = 0;
        }
      } else {
        const dx = bat.homeX - bat.x;
        const dy = bat.homeY - bat.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 6) {
          bat.x = bat.homeX;
          bat.y = bat.homeY;
          bat.state = 'hang';
          bat.timer = 0;
        } else {
          bat.x += (dx / dist) * Math.min(dist, 200 * dt);
          bat.y += (dy / dist) * Math.min(dist, 200 * dt);
        }
      }
      const box = { x: bat.x - 12, y: bat.y - 10, w: 24, h: 20 };
      if (bat.state !== 'hang' && rectsOverlap(m, box)) {
        if (this.tryStomp(box.y, dt)) {
          bat.alive = false;
          bat.squashTimer = 0.6;
          this.addScore(200, bat.x, bat.y - 14, '#FDE047');
          this.spawnBurst(bat.x, bat.y, 12, '#A5B4FC', 'star', 220);
        } else {
          this.damageMonkey(mcx < bat.x ? -1 : 1, false);
        }
      }
    }
  }

  private updateToucans(dt: number): void {
    const m = this.monkey;
    for (const t of this.toucans) {
      if (!t.alive) continue;
      t.wingPhase += dt * (t.state === 'swoop' ? 24 : 11);
      t.timer += dt;

      if (t.state === 'perch') {
        t.y = t.homeY + Math.sin(this.worldTime * 3 + t.homeX) * 6;
        if (t.timer >= 1.55) {
          t.state = 'windup';
          t.timer = 0;
        }
      } else if (t.state === 'windup') {
        t.y = t.homeY + Math.sin(this.worldTime * 22) * 2;
        if (t.timer >= 0.62) {
          t.state = 'swoop';
          t.timer = 0;
        }
      } else if (t.state === 'swoop') {
        // Each world's flyer swoops its own way: hawks fast, dragonflies zigzag, owls dive deep
        const wk = worldOfTheme(this.stage.theme);
        const dur = wk === 'mountains' ? 0.72 : wk === 'volcano' ? 0.85 : 0.95;
        const progress = Math.min(1, t.timer / dur);
        const eased = 1 - Math.pow(1 - progress, 2);
        t.x = t.homeX + t.direction * t.swoopDistance * eased;
        const dip = wk === 'ice' ? 60 : 26;
        t.y = t.homeY + Math.sin(progress * Math.PI) * dip + (wk === 'swamp' ? Math.sin(progress * Math.PI * 4) * 28 : 0);
        if (progress >= 1) {
          t.state = 'return';
          t.timer = 0;
        }
      } else if (t.state === 'return') {
        const progress = Math.min(1, t.timer / 1.15);
        t.x = t.homeX + t.direction * t.swoopDistance * (1 - progress);
        t.y = t.homeY - Math.sin(progress * Math.PI) * 28;
        if (progress >= 1) {
          t.x = t.homeX;
          t.y = t.homeY;
          t.state = 'perch';
          t.timer = 0;
        }
      }

      if (rectsOverlap(m, t)) {
        const fallingOntoTop = m.vy > 0 && m.y + m.h - m.vy * dt <= t.y + 15;
        if (fallingOntoTop) {
          t.alive = false;
          m.vy = STOMP_BOUNCE_VELOCITY;
          m.jumpsRemaining = 1;
          m.scaleX = 1.25;
          m.scaleY = 0.78;
          this.hitstopTimer = 0.05;
          this.shakeIntensity = 7;
          this.addScore(200, t.x + t.w / 2, t.y, '#FDE047');
          this.callbacks.onEvent?.('enemyStomp');
          this.spawnBurst(t.x + t.w / 2, t.y + t.h / 2, 16, '#FDBA74', 'star', 260);
          soundFX.playStomp();
        } else {
          this.damageMonkey(m.x < t.x ? -1 : 1, false);
        }
      }
    }
  }

  private updateGorillaBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;

    if (!boss.alive) {
      if (boss.defeatAnimTimer > 0) {
        boss.defeatAnimTimer = Math.max(0, boss.defeatAnimTimer - dt);
      }
      return;
    }

    if (boss.hitFlashTimer > 0) boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
    if (boss.stompGuard > 0) boss.stompGuard = Math.max(0, boss.stompGuard - dt);
    boss.scaleX += (1 - boss.scaleX) * Math.min(1, dt * 12);
    boss.scaleY += (1 - boss.scaleY) * Math.min(1, dt * 12);

    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const bcx = boss.x + boss.w / 2;

    if (!boss.engaged) {
      if (mcx >= boss.triggerX) {
        boss.engaged = true;
        boss.timer = 0;
        boss.state = 'idle';
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        soundFX.playBossRoar();
      } else {
        return;
      }
    }

    const enraged = boss.hp <= Math.max(1, Math.floor(boss.maxHp * 0.4));
    // Gets 10% faster for every hit taken, so the fight builds up.
    const spd = boss.speedScale * (1 + BOSS_SPEEDUP_PER_HIT * (boss.maxHp - boss.hp));
    boss.timer += dt;

    if (boss.state === 'idle') {
      boss.facing = mcx >= bcx ? 1 : -1;
      const dist = Math.abs(mcx - bcx);
      if (dist > 64) {
        const stalkSpeed = (enraged ? 230 : 145) * spd;
        boss.vx = boss.facing * stalkSpeed;
        boss.x = Math.max(
          boss.arenaMinX,
          Math.min(boss.arenaMaxX - boss.w, boss.x + boss.vx * dt)
        );
      } else {
        boss.vx = 0;
      }

      const idleDuration = (enraged ? 0.34 : 0.56) / spd;
      if (boss.timer >= idleDuration) {
        boss.timer = 0;
        boss.vx = 0;
        boss.shotsFired = 0;
        const pattern = BOSS_PATTERNS[boss.style];
        const cycle = boss.phase2 && pattern.phase2 ? pattern.phase2 : pattern.normal;
        let attack = cycle[boss.attackCounter % cycle.length];
        boss.attackCounter += 1;
        // Up close, throwing makes no sense: punch instead.
        if (attack === 'banana' && dist < 150) attack = 'fist';
        if (attack === 'banana') {
          boss.state = 'bananaWindup';
          boss.scaleX = 0.9;
          boss.scaleY = 1.12;
        } else if (attack === 'fist') {
          boss.state = 'fistWindup';
          boss.scaleX = 1.16;
          boss.scaleY = 0.88;
          soundFX.playBossRoar();
        } else if (attack === 'charge') {
          boss.state = 'chargeWindup';
          boss.scaleX = 1.2;
          boss.scaleY = 0.84;
          soundFX.playBossRoar();
        } else if (attack === 'rain') {
          boss.state = 'rainWindup';
          boss.scaleX = 0.84;
          boss.scaleY = 1.24;
          soundFX.playBossRoar();
        } else {
          boss.state = 'leapWindup';
          boss.scaleX = 1.24;
          boss.scaleY = 0.78;
        }
      }
    } else if (boss.state === 'bananaWindup') {
      boss.facing = mcx >= bcx ? 1 : -1;
      const windupDur = (enraged ? 0.32 : 0.42) / spd;
      if (boss.timer >= windupDur) {
        boss.state = 'bananaThrow';
        boss.timer = 0;
        boss.shotsFired = 0;
      }
    } else if (boss.state === 'bananaThrow') {
      // Fire 1st banana immediately, and 2nd high-arc banana if enraged or later-stage boss
      if (boss.shotsFired === 0) {
        boss.shotsFired = 1;
        this.spawnBossBanana(
          bcx + boss.facing * 32,
          boss.floorY - 46,
          boss.facing * (enraged ? 430 : 375) * spd,
          -95,
          190
        );
        boss.scaleX = 1.18;
        boss.scaleY = 0.86;
        soundFX.playBananaThrow();
      }
      if (boss.shotsFired === 2 && boss.style === 'thrower' && enraged && boss.timer >= 0.3 / spd) {
        // Thrower's enraged volley: a third, flatter banana
        boss.shotsFired = 3;
        this.spawnBossBanana(bcx + boss.facing * 30, boss.floorY - 40, boss.facing * 470 * spd, -40, 140);
        soundFX.playBananaThrow();
      }
      if (boss.shotsFired === 1 && (enraged || boss.maxHp >= 4) && boss.timer >= 0.16 / spd) {
        boss.shotsFired = 2;
        this.spawnBossBanana(
          bcx + boss.facing * 28,
          boss.floorY - 54,
          boss.facing * 320 * spd,
          -345,
          540
        );
        soundFX.playBananaThrow();
      }
      if (boss.timer >= (boss.style === 'thrower' && enraged ? 0.44 : 0.36) / spd) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'fistWindup') {
      if (boss.timer < 0.22 / spd) {
        boss.facing = mcx >= bcx ? 1 : -1;
      }
      // Stride briskly toward the monkey during windup
      if (Math.abs(mcx - bcx) > 84) {
        boss.x = Math.max(
          boss.arenaMinX,
          Math.min(boss.arenaMaxX - boss.w, boss.x + boss.facing * (enraged ? 245 : 190) * spd * dt)
        );
      }
      const windupDur = (enraged ? 0.34 : 0.44) / spd;
      if (boss.timer >= windupDur) {
        boss.state = 'fistSmash';
        boss.timer = 0;
        boss.shotsFired = 0;
        boss.scaleX = 1.28;
        boss.scaleY = 0.78;
        this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
        this.spawnBurst(bcx + boss.facing * 56, boss.floorY - 10, 14, '#FB923C', 'circle', 240);
        soundFX.playBossPunch();
      }
    } else if (boss.state === 'fistSmash') {
      if (boss.timer < 0.14) {
        boss.x = Math.max(
          boss.arenaMinX,
          Math.min(boss.arenaMaxX - boss.w, boss.x + boss.facing * (enraged ? 350 : 300) * spd * dt)
        );
      }
      // Big Fist active punch hitbox in front of gorilla (low enough to jump-stomp over)
      if (boss.timer >= 0.03 && boss.timer <= 0.24) {
        const fistZone: Rect = {
          x: boss.facing === 1 ? bcx + 12 : bcx - 84,
          y: boss.floorY - 48,
          w: 72,
          h: 48,
        };
        if (rectsOverlap(m, fistZone)) {
          this.damageMonkey(boss.facing, false);
        }
      }
      if (boss.timer >= 0.38 / spd) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'chargeWindup') {
      boss.facing = mcx >= bcx ? 1 : -1;
      const windupDur = (enraged ? 0.42 : 0.56) / spd;
      if (boss.timer >= windupDur) {
        boss.state = 'charge';
        boss.timer = 0;
        boss.vx = boss.facing * (enraged ? 390 : 330) * spd;
        this.spawnBurst(bcx, boss.floorY, 8, '#CBD5E1', 'circle', 160);
      }
    } else if (boss.state === 'charge') {
      boss.x += boss.vx * dt;
      if (boss.x <= boss.arenaMinX) {
        boss.x = boss.arenaMinX;
        boss.vx = 0;
        boss.state = 'idle';
        boss.timer = 0;
      } else if (boss.x + boss.w >= boss.arenaMaxX) {
        boss.x = boss.arenaMaxX - boss.w;
        boss.vx = 0;
        boss.state = 'idle';
        boss.timer = 0;
      } else if (boss.timer >= 0.95) {
        boss.vx = 0;
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'leapWindup') {
      boss.facing = mcx >= bcx ? 1 : -1;
      boss.scaleX = 1.22;
      boss.scaleY = 0.8;
      if (boss.timer >= (enraged ? 0.34 : 0.44) / spd) {
        boss.state = 'leap';
        boss.timer = 0;
        boss.vy = -740;
        const deltaX = Math.max(-340, Math.min(340, mcx - bcx));
        boss.vx = deltaX * (enraged ? 1.5 : 1.3) * Math.max(0.9, spd);
        boss.scaleX = 0.82;
        boss.scaleY = 1.22;
        soundFX.playBossRoar();
      }
    } else if (boss.state === 'leap') {
      boss.vy = Math.min(MAX_FALL_SPEED, boss.vy + GRAVITY * dt);
      boss.x += boss.vx * dt;
      boss.y += boss.vy * dt;
      boss.x = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, boss.x));

      if (boss.y + boss.h >= boss.floorY) {
        boss.y = boss.floorY - boss.h;
        boss.vy = 0;
        boss.vx = 0;
        boss.scaleX = 1.3;
        boss.scaleY = 0.74;
        boss.state = 'idle';
        // After an escape leap the boss attacks almost at once.
        boss.timer = boss.stompGuard > 0 ? 0.3 : 0;
        // Brawler and storm bosses send shockwaves both ways (not after an escape leap).
        if (boss.style !== 'thrower' && boss.stompGuard <= 0) {
          for (const dir of [-1, 1] as const) {
            this.shockwaves.push({
              x: boss.x + boss.w / 2 + dir * (boss.w / 2),
              floorY: boss.floorY,
              dir,
              speed: SHOCKWAVE_SPEED * Math.max(1, spd),
              age: 0,
            });
          }
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 8.5);
        this.spawnBurst(boss.x + boss.w / 2, boss.floorY, 14, '#CBD5E1', 'circle', 220);
        soundFX.playBossSlam();
      }
    } else if (boss.state === 'rainWindup') {
      boss.facing = mcx >= bcx ? 1 : -1;
      if (boss.timer >= 0.5 / spd) {
        boss.state = 'rain';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        soundFX.playBossSlam();
        // One drop on the monkey, the rest spread over the arena; staggered timing.
        const count = 5;
        const span = boss.arenaMaxX - boss.arenaMinX;
        const xs = [mcx];
        for (let i = 0; i < count - 1; i++) {
          xs.push(boss.arenaMinX + span * ((i + 0.5 + Math.random() * 0.4) / (count - 1)));
        }
        xs.forEach((x, i) => {
          this.rainCoconuts.push({
            x: Math.round(x),
            y: boss.floorY - RAIN_FALL_HEIGHT,
            vy: 0,
            floorY: boss.floorY,
            warn: 0.85 + i * 0.22,
            rotation: Math.random() * Math.PI,
          });
        });
      }
    } else if (boss.state === 'rain') {
      if (boss.timer >= 0.6 / spd) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'hurt') {
      if (boss.y + boss.h < boss.floorY) {
        boss.vy = Math.min(MAX_FALL_SPEED, boss.vy + GRAVITY * dt);
        boss.y = Math.min(boss.floorY - boss.h, boss.y + boss.vy * dt);
      } else {
        boss.vy = 0;
      }
      if (boss.timer >= BOSS_HURT_TIME && boss.y + boss.h >= boss.floorY) {
        // Escape leap to the side of the arena away from the monkey
        const awayDir = mcx < bcx ? 1 : -1;
        const targetX = awayDir === 1 ? boss.arenaMaxX - boss.w / 2 - 20 : boss.arenaMinX + boss.w / 2 + 20;
        boss.state = 'leap';
        boss.timer = 0;
        boss.facing = (-awayDir) as 1 | -1; // keep facing the monkey
        boss.vy = -700;
        boss.vx = Math.max(-520, Math.min(520, (targetX - bcx) * 1.35));
        boss.scaleX = 0.82;
        boss.scaleY = 1.22;
        // Attack right after landing
        boss.attackCounter = 0;
        soundFX.playBossRoar();
      }
    }

    // Check Monkey <-> Gorilla Boss collision
    if (rectsOverlap(m, boss)) {
      const fallingOntoHead = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 28;
      const awayFromBoss = mcx < bcx ? -1 : 1;
      if (fallingOntoHead && (boss.stompGuard > 0 || boss.state === 'hurt')) {
        // Guarded: bounce off without hurting either side, and away from the boss.
        m.y = boss.y - m.h;
        m.vy = -420;
        m.vx = awayFromBoss * 300;
      } else if (fallingOntoHead) {
        this.bounceOffBoss(boss.y, awayFromBoss);
        if (this.hitBoss(boss)) {
          boss.state = 'hurt';
          boss.timer = 0;
          boss.vx = 0;
        }
      } else if (boss.state !== 'hurt') {
        this.damageMonkey(awayFromBoss, false);
      }
    }
  }

  /** Runs the boss: timers, engagement, then the species' own behaviour. */
  private updateBoss(dt: number): void {
    const boss = this.boss;
    if (!boss) return;
    if (boss.species === 'gorilla') {
      this.updateGorillaBoss(dt);
      return;
    }
    if (!boss.alive) {
      if (boss.defeatAnimTimer > 0) boss.defeatAnimTimer = Math.max(0, boss.defeatAnimTimer - dt);
      boss.arm = null;
      boss.walls = [];
      return;
    }
    if (boss.hitFlashTimer > 0) boss.hitFlashTimer = Math.max(0, boss.hitFlashTimer - dt);
    if (boss.stompGuard > 0) boss.stompGuard = Math.max(0, boss.stompGuard - dt);
    boss.scaleX += (1 - boss.scaleX) * Math.min(1, dt * 12);
    boss.scaleY += (1 - boss.scaleY) * Math.min(1, dt * 12);

    const m = this.monkey;
    if (!boss.engaged) {
      if (m.x + m.w / 2 >= boss.triggerX) {
        boss.engaged = true;
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        if (boss.species === 'croc') soundFX.playCrocHiss();
        else if (boss.species === 'eagle') soundFX.playEagleScreech();
        else if (boss.species === 'bee') soundFX.playBuzz();
        else if (boss.species === 'bigbat') soundFX.playEagleScreech();
        else if (boss.species === 'octopus') soundFX.playSplash();
        else if (boss.species === 'serpent') soundFX.playSerpentHiss();
        else if (boss.species === 'mammoth') soundFX.playMammothTrumpet();
        else soundFX.playGolemRumble();
      } else {
        return;
      }
    }
    boss.timer += dt;
    if (boss.species === 'croc') this.updateCroc(boss, dt);
    else if (boss.species === 'eagle') this.updateEagle(boss, dt);
    else if (boss.species === 'bee') this.updateBee(boss, dt);
    else if (boss.species === 'bigbat') this.updateBigBat(boss, dt);
    else if (boss.species === 'octopus') this.updateOctopus(boss, dt);
    else if (boss.species === 'serpent') this.updateSerpent(boss, dt);
    else if (boss.species === 'mammoth') this.updateMammoth(boss, dt);
    else this.updateGolem(boss, dt);
  }

  /** Speed for this fight: base scale, +10% per hit taken, +15% in phase 2. */
  private bossSpeed(boss: RuntimeGorillaBoss): number {
    return boss.speedScale * (1 + BOSS_SPEEDUP_PER_HIT * (boss.maxHp - boss.hp)) * (boss.phase2 ? 1.15 : 1);
  }

  /** Monkey bounces off a boss it just stomped: up and away. */
  private bounceOffBoss(topY: number, awayDir: number): void {
    const m = this.monkey;
    m.y = topY - m.h;
    m.vy = -645;
    m.vx = awayDir * 320;
    m.jumpsRemaining = 1;
    m.scaleX = 1.24;
    m.scaleY = 0.78;
  }

  /**
   * A stomp landed: lose a heart, maybe enter phase 2, maybe be defeated.
   * Returns true if the boss is still alive (the caller sets its hurt state).
   */
  private hitBoss(boss: RuntimeGorillaBoss): boolean {
    const bcx = boss.x + boss.w / 2;
    boss.hp -= 1;
    boss.stompGuard = BOSS_STOMP_GUARD;
    boss.hitFlashTimer = 0.16;
    boss.scaleX = 1.32;
    boss.scaleY = 0.72;
    this.hitstopTimer = 0.065;
    this.shakeIntensity = 10;

    if (boss.hp <= 0) {
      boss.hp = 0;
      boss.alive = false;
      boss.defeatAnimTimer = 0.85;
      boss.arm = null;
      boss.walls = [];
      this.shockwaves = [];
      this.rainCoconuts = [];
      this.honeyPuddles = [];
      this.screechTimer = 0;
      for (const bb of this.bossBananas) {
        if (bb.active) {
          bb.active = false;
          this.spawnBurst(bb.x, bb.y, 6, '#FACC15', 'star', 140);
        }
      }
      this.addScore(1000, bcx, boss.y - 14, '#FDE047');
      this.spawnBurst(bcx, boss.y + boss.h / 2, 34, '#FACC15', 'star', 340);
      soundFX.playBossDefeat();
      this.callbacks.onEvent?.('bossDefeated');
      this.emitHud(true);
      return false;
    }

    // Storm gorillas and the mega bosses get a harder second phase at half health.
    const hasPhase2 = boss.species === 'gorilla' ? boss.style === 'storm' : boss.mega;
    if (hasPhase2 && !boss.phase2 && boss.hp <= Math.ceil(boss.maxHp / 2)) {
      boss.phase2 = true;
      boss.attackCounter = 0;
      this.floatingTexts.push({
        x: bcx,
        y: boss.y - 40,
        vy: -40,
        text: boss.species === 'gorilla' ? t('popStorm') : t('popEnraged'),
        color: '#FCA5A5',
        life: 1.4,
        maxLife: 1.4,
      });
    }
    this.addScore(250, bcx, boss.y - 12, '#FDE047');
    this.spawnBurst(bcx, boss.y + 12, 16, '#FDBA74', 'star', 250);
    soundFX.playBossHit();
    this.emitHud(true);
    return true;
  }

  /** Picks the next attack from a list that grows with the boss level. */
  private nextAttack<T>(boss: RuntimeGorillaBoss, byLevel: T[][], phase2: T[] | null): T {
    const list = boss.phase2 && phase2 ? phase2 : byLevel[Math.min(boss.level, byLevel.length - 1)];
    const a = list[boss.attackCounter % list.length];
    boss.attackCounter += 1;
    return a;
  }

  // ---------------- Crocodile (Medium): hides in the pool, snaps, then rests ----------------
  private updateCroc(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const minX = boss.arenaMinX + 10;
    const maxX = boss.arenaMaxX - boss.w - 10;
    const cx = () => boss.x + boss.w / 2;

    if (boss.state === 'submerged') {
      // Swim under water toward the monkey (only eyes and ripples show)
      boss.y = floor - boss.h * 0.25;
      const target = Math.max(minX, Math.min(maxX, mcx - boss.w / 2));
      const sp = (160 + boss.level * 25) * spd;
      boss.x += Math.sign(target - boss.x) * Math.min(Math.abs(target - boss.x), sp * dt);
      boss.facing = mcx >= cx() ? 1 : -1;
      if (boss.timer >= Math.max(0.6, 1.3 - boss.level * 0.1) / spd) {
        boss.state = 'bubbles';
        boss.timer = 0;
        boss.targetX = Math.max(boss.arenaMinX + 40, Math.min(boss.arenaMaxX - 40, mcx));
      }
    } else if (boss.state === 'bubbles') {
      // Telegraph: bubbles where it will snap
      boss.x = boss.targetX - boss.w / 2;
      if (boss.timer >= Math.max(0.45, 0.8 - boss.level * 0.06) / spd) {
        boss.state = 'snap';
        boss.timer = 0;
        soundFX.playCrocSnap();
        this.shakeIntensity = Math.max(this.shakeIntensity, 5);
      }
    } else if (boss.state === 'snap') {
      // Jaws burst up out of the water and fall back
      const dur = 0.55;
      const k = Math.min(1, boss.timer / dur);
      const lift = Math.sin(k * Math.PI) * 140;
      boss.y = floor - boss.h - lift;
      const jaws = { x: boss.targetX - 36, y: boss.y - 30, w: 72, h: floor - (boss.y - 30) };
      if (rectsOverlap(m, jaws)) this.damageMonkey(mcx < boss.targetX ? -1 : 1, false);
      if (k >= 1) {
        boss.timer = 0;
        if (boss.combo > 0) {
          boss.combo -= 1;
          boss.state = 'submerged';
          boss.timer = 0.9 / spd; // short swim before the next snap
        } else {
          boss.state = 'surfaced';
          boss.y = floor - boss.h;
          boss.shotsFired = 0;
          boss.scaleX = 1.2;
          boss.scaleY = 0.8;
        }
      }
    } else if (boss.state === 'surfaced') {
      // Resting on the surface: this is the moment to jump on its back
      boss.y = floor - boss.h;
      boss.facing = mcx >= cx() ? 1 : -1;
      if (boss.level >= 1 && boss.shotsFired === 0 && boss.timer >= 0.45) {
        // Tail slap: a wave along the ground toward the monkey
        boss.shotsFired = 1;
        const dir = (mcx >= cx() ? 1 : -1) as 1 | -1;
        this.shockwaves.push({ x: cx() + dir * (boss.w / 2), floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
        soundFX.playSplash();
      }
      if ((boss.mega || boss.phase2) && boss.shotsFired === 1 && boss.timer >= 0.7) {
        // Mega: spits two water blobs
        boss.shotsFired = 2;
        const mouth = cx() + boss.facing * (boss.w / 2);
        this.spawnBossBanana(mouth, floor - 30, boss.facing * 330 * spd, -380, 640, 'water');
        this.spawnBossBanana(mouth, floor - 30, boss.facing * 230 * spd, -480, 640, 'water');
        soundFX.playSplash();
      }
      // Rest windows don't speed up with hits: there is always time to jump on it.
      if (boss.timer >= Math.max(1.1, 1.7 - boss.level * 0.12)) {
        boss.state = 'diving';
        boss.timer = 0;
      }
    } else if (boss.state === 'diving') {
      boss.y = Math.min(floor - boss.h * 0.25, boss.y + 200 * dt);
      if (boss.timer >= 0.35) {
        boss.state = 'submerged';
        boss.timer = 0;
        // Level 3+: two snaps in a row; phase 2: three
        boss.combo = boss.phase2 ? 2 : boss.level >= 3 ? 1 : 0;
      }
    }

    // Stomp on its back while it rests on the surface
    if (boss.state === 'surfaced') {
      const back = { x: boss.x + 10, y: boss.y - 4, w: boss.w - 20, h: boss.h };
      if (rectsOverlap(m, back)) {
        const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 16;
        const away = mcx < cx() ? -1 : 1;
        if (fromAbove && boss.stompGuard <= 0) {
          this.bounceOffBoss(boss.y, away);
          if (this.hitBoss(boss)) {
            boss.state = 'diving';
            boss.timer = 0;
          }
        } else if (fromAbove) {
          this.bounceOffBoss(boss.y, away);
          m.vy = -420;
        }
        // Bumping into a resting croc from the side is harmless: the jaws are the danger.
      }
    }
  }

  // ---------------- Giant eagle (Hard): flies out of reach, dives, rests on the ground ----------------
  private updateEagle(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const cx = () => boss.x + boss.w / 2;
    const groundY = floor - boss.h;

    if (boss.state === 'fly') {
      // Patrol back and forth high above the arena
      const span = boss.arenaMaxX - boss.arenaMinX - boss.w;
      const t2 = this.worldTime * 0.5 * spd;
      boss.x = boss.arenaMinX + (0.5 + 0.5 * Math.sin(t2)) * span;
      boss.y = boss.homeY + Math.sin(this.worldTime * 3) * 10;
      boss.facing = Math.cos(t2) >= 0 ? 1 : -1;
      if (boss.timer >= Math.max(0.8, 1.6 - boss.level * 0.12) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'dive' | 'rocks' | 'gust'>(
          boss,
          [['dive'], ['dive', 'rocks'], ['dive', 'rocks', 'gust'], ['dive', 'dive', 'rocks', 'gust'], ['dive', 'rocks', 'dive', 'gust']],
          ['dive', 'rocks', 'dive', 'gust', 'rocks']
        );
        if (attack === 'dive') {
          boss.state = 'diveWindup';
          boss.targetX = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, mcx - boss.w / 2));
          boss.targetY = groundY;
          soundFX.playEagleScreech();
        } else if (attack === 'rocks') {
          boss.state = 'rain';
          const count = 3 + Math.min(3, boss.level) + (boss.phase2 ? 1 : 0);
          for (let i = 0; i < count; i++) {
            const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
            this.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: Math.random() * Math.PI, rock: true });
          }
          soundFX.playBossSlam();
        } else {
          boss.state = 'gust';
          soundFX.playWingFlap();
        }
      }
    } else if (boss.state === 'diveWindup') {
      // Hover and aim: the dashed line shows where it will strike
      boss.facing = boss.targetX + boss.w / 2 >= cx() ? 1 : -1;
      boss.y = boss.homeY - Math.min(1, boss.timer / 0.3) * 20;
      if (boss.timer >= 0.7 / spd) {
        boss.state = 'dive';
        boss.timer = 0;
      }
    } else if (boss.state === 'dive') {
      const dx = boss.targetX - boss.x;
      const dy = boss.targetY - boss.y;
      const dist = Math.hypot(dx, dy);
      const step = 780 * spd * dt;
      if (dist <= step) {
        boss.x = boss.targetX;
        boss.y = boss.targetY;
        boss.state = 'grounded';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 7);
        this.spawnBurst(cx(), floor, 12, '#E7E5E4', 'circle', 200);
        soundFX.playBossSlam();
      } else {
        boss.x += (dx / dist) * step;
        boss.y += (dy / dist) * step;
        if (rectsOverlap(m, boss)) this.damageMonkey(dx >= 0 ? 1 : -1, false);
      }
    } else if (boss.state === 'grounded') {
      // Catching its breath on the ground: jump on it now
      boss.y = groundY;
      if (boss.timer >= Math.max(1.3, 1.9 - boss.level * 0.1)) {
        boss.state = 'takeoff';
        boss.timer = 0;
      }
    } else if (boss.state === 'takeoff') {
      boss.y -= 420 * dt;
      if (boss.y <= boss.homeY) {
        boss.y = boss.homeY;
        boss.state = 'fly';
        boss.timer = 0;
      }
    } else if (boss.state === 'rain') {
      if (boss.timer >= 0.6) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    } else if (boss.state === 'gust') {
      // Wing gust pushes the monkey away from under the eagle
      const dir = mcx >= cx() ? 1 : -1;
      m.vx = Math.max(-420, Math.min(420, m.vx + dir * 1500 * dt));
      if (boss.timer >= 1.6) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    }

    // Stomp only while it rests on the ground
    if (boss.state === 'grounded' && rectsOverlap(m, boss)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.stompGuard <= 0) {
        this.bounceOffBoss(boss.y, away);
        if (this.hitBoss(boss)) {
          boss.state = 'takeoff';
          boss.timer = 0;
        }
      } else if (fromAbove) {
        this.bounceOffBoss(boss.y, away);
        m.vy = -420;
      }
      // Bumping into a resting eagle from the side is harmless.
    }
  }

  // ---------------- Queen bee (Climb): figure eights, stinger dashes along the floor, sticky honey ----------------
  private updateBee(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const cx = () => boss.x + boss.w / 2;
    const groundY = floor - boss.h;
    const minX = boss.arenaMinX;
    const maxX = boss.arenaMaxX - boss.w;

    if (boss.state === 'fly') {
      // A lazy figure eight over the arena
      const t2 = this.worldTime * 0.7 * spd;
      const tx = minX + (0.5 + 0.5 * Math.sin(t2)) * (maxX - minX);
      const ty = boss.homeY + 40 + Math.sin(t2 * 2) * 50;
      // Glide onto the path (no jump after a dash or a takeoff)
      const ease = Math.min(1, dt * 2.5);
      boss.facing = tx >= boss.x ? 1 : -1;
      boss.x += (tx - boss.x) * ease;
      boss.y += (ty - boss.y) * ease;
      if (boss.timer >= Math.max(0.9, 1.7 - boss.level * 0.12) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'sting' | 'honey'>(
          boss,
          [['sting'], ['sting', 'honey'], ['sting', 'honey', 'sting'], ['sting', 'honey', 'sting', 'honey'], ['honey', 'sting', 'sting', 'honey']],
          ['sting', 'honey', 'sting', 'sting', 'honey']
        );
        if (attack === 'sting') {
          // Down to the nearer edge of the arena; the dash goes across to the other one
          const fromLeft = cx() < (boss.arenaMinX + boss.arenaMaxX) / 2;
          boss.vx = fromLeft ? 1 : -1;
          boss.targetX = fromLeft ? minX : maxX;
          boss.targetY = groundY;
          boss.state = 'diveWindup';
          soundFX.playBuzz();
        } else {
          boss.state = 'rain';
          const count = 3 + Math.min(3, boss.level) + (boss.phase2 ? 1 : 0);
          for (let i = 0; i < count; i++) {
            const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
            this.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: 0, honey: true });
          }
        }
      }
    } else if (boss.state === 'diveWindup') {
      // Fly to the start of the run, then buzz in place: the red line shows the path
      const dx = boss.targetX - boss.x;
      const dy = boss.targetY - boss.y;
      const dist = Math.hypot(dx, dy);
      const step = 600 * spd * dt;
      if (dist > step) {
        boss.x += (dx / dist) * step;
        boss.y += (dy / dist) * step;
        boss.facing = dx >= 0 ? 1 : -1;
        boss.timer = 0;
      } else {
        boss.x = boss.targetX;
        boss.y = boss.targetY;
        boss.facing = boss.vx > 0 ? 1 : -1;
        if (boss.timer >= 0.65 / spd) {
          boss.state = 'dive';
          boss.timer = 0;
          soundFX.playBuzz();
        }
      }
    } else if (boss.state === 'dive') {
      // Skimming the floor at full speed: jump over her
      boss.y = groundY;
      boss.x += boss.vx * 560 * spd * dt;
      if (rectsOverlap(m, { x: boss.x + 10, y: boss.y + 12, w: boss.w - 20, h: boss.h - 12 })) {
        this.damageMonkey(boss.vx > 0 ? 1 : -1, false);
      }
      if ((boss.vx > 0 && boss.x >= maxX) || (boss.vx < 0 && boss.x <= minX)) {
        // The stinger sticks in the arena edge: she is stuck for a moment
        boss.x = Math.max(minX, Math.min(maxX, boss.x));
        boss.vx = 0;
        boss.state = 'grounded';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        this.spawnBurst(cx(), floor - 20, 12, '#FDE68A', 'star', 200);
        soundFX.playBossSlam();
      }
    } else if (boss.state === 'grounded') {
      boss.y = groundY;
      if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
        boss.state = 'takeoff';
        boss.timer = 0;
      }
    } else if (boss.state === 'takeoff') {
      boss.y -= 420 * dt;
      if (boss.y <= boss.homeY + 40) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    } else if (boss.state === 'rain') {
      if (boss.timer >= 0.6) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    }
    this.stompRestingFlier(boss, dt);
  }

  // ---------------- Great bat (Darkness): low swoops, screeches that dim the lights, pups ----------------
  private updateBigBat(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const cx = () => boss.x + boss.w / 2;
    const groundY = floor - boss.h;
    const minX = boss.arenaMinX;
    const maxX = boss.arenaMaxX - boss.w;
    // Lowest point of a swoop: its feet pass 70 px over the floor, so a monkey on its feet is safe
    const lowY = floor - SWOOP_CLEARANCE - boss.h;

    if (boss.state === 'fly') {
      // Hangs high in the dark, drifting slowly after the monkey
      const want = Math.max(minX, Math.min(maxX, mcx - boss.w / 2));
      boss.x += Math.max(-90 * spd * dt, Math.min(90 * spd * dt, want - boss.x));
      boss.y = boss.homeY + Math.sin(this.worldTime * 2) * 14;
      boss.facing = mcx >= cx() ? 1 : -1;
      if (boss.timer >= Math.max(0.9, 1.7 - boss.level * 0.12) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'swoop' | 'screech' | 'pups'>(
          boss,
          [['swoop'], ['swoop', 'pups'], ['swoop', 'screech', 'pups'], ['swoop', 'pups', 'swoop', 'screech'], ['swoop', 'screech', 'pups', 'swoop']],
          ['swoop', 'screech', 'swoop', 'pups', 'screech']
        );
        if (attack === 'swoop') {
          // Through the monkey's spot and on past it, landing on the far side
          const dir = mcx >= cx() ? 1 : -1;
          boss.vx = boss.x;
          boss.targetX = Math.max(minX, Math.min(maxX, mcx + dir * 260 - boss.w / 2));
          boss.targetY = mcx;
          boss.state = 'diveWindup';
          soundFX.playEagleScreech();
        } else if (attack === 'screech') {
          // Sound rings push the monkey off and the lights go dim
          boss.state = 'gust';
          this.screechTimer = SCREECH_DARK;
          soundFX.playEagleScreech();
        } else {
          boss.state = 'rain';
          const live = this.bats.filter((b) => b.alive).length;
          const n = Math.min(2 + (boss.level >= 3 || boss.phase2 ? 1 : 0), Math.max(0, 4 - live));
          for (let i = 0; i < n; i++) {
            const sx = cx() + (i - (n - 1) / 2) * 40;
            const dx = mcx - sx;
            const dy = m.y + m.h / 2 - (boss.y + boss.h / 2);
            const d = Math.max(1, Math.hypot(dx, dy));
            this.bats.push({
              homeX: Math.round(minX + 60 + Math.random() * (maxX - minX)),
              homeY: Math.round(boss.homeY + 40),
              x: sx,
              y: boss.y + boss.h / 2,
              vx: (dx / d) * 300,
              vy: (dy / d) * 300,
              state: 'dive',
              timer: -0.2 * i,
              alive: true,
              squashTimer: 0,
              wingPhase: i,
            });
          }
          soundFX.playWingFlap();
        }
      }
    } else if (boss.state === 'diveWindup') {
      // Rises a little and aims: a dashed arc shows the swoop
      boss.y = boss.homeY - Math.min(1, boss.timer / 0.3) * 20;
      if (boss.timer >= 0.8 / spd) {
        boss.state = 'dive';
        boss.timer = 0;
      }
    } else if (boss.state === 'dive') {
      const u = Math.min(1, boss.timer / (1.15 / spd));
      const [x, y] = swoopPoint(boss.vx, boss.targetX, boss.targetY - boss.w / 2, boss.homeY - 20, lowY, groundY, u);
      boss.facing = x >= boss.x ? 1 : -1;
      boss.x = x;
      boss.y = y;
      if (rectsOverlap(m, { x: boss.x + 12, y: boss.y + 10, w: boss.w - 24, h: boss.h - 18 })) {
        this.damageMonkey(boss.facing, false);
      }
      if (u >= 1) {
        boss.state = 'grounded';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        this.spawnBurst(cx(), floor, 12, '#A5B4FC', 'circle', 200);
        soundFX.playBossSlam();
      }
    } else if (boss.state === 'grounded') {
      // Out of breath on the ground: jump on it now
      boss.y = groundY;
      if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
        boss.state = 'takeoff';
        boss.timer = 0;
      }
    } else if (boss.state === 'takeoff') {
      boss.y -= 420 * dt;
      if (boss.y <= boss.homeY) {
        boss.y = boss.homeY;
        boss.state = 'fly';
        boss.timer = 0;
      }
    } else if (boss.state === 'gust') {
      const dir = mcx >= cx() ? 1 : -1;
      m.vx = Math.max(-380, Math.min(380, m.vx + dir * 1100 * dt));
      if (boss.timer >= 1.2) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    } else if (boss.state === 'rain') {
      if (boss.timer >= 0.6) {
        boss.state = 'fly';
        boss.timer = 0;
      }
    }
    this.stompRestingFlier(boss, dt);
  }

  /** Flying bosses can be stomped only while they rest on the ground. */
  private stompRestingFlier(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    if (boss.state !== 'grounded' || !rectsOverlap(m, boss)) return;
    const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
    const away = m.x + m.w / 2 < boss.x + boss.w / 2 ? -1 : 1;
    if (fromAbove && boss.stompGuard <= 0) {
      this.bounceOffBoss(boss.y, away);
      if (this.hitBoss(boss)) {
        boss.state = 'takeoff';
        boss.timer = 0;
      }
    } else if (fromAbove) {
      this.bounceOffBoss(boss.y, away);
      m.vy = -420;
    }
  }

  // ---------------- Stone giant (Expert): walks, pounds the ground and gets its fists stuck ----------------
  private updateGolem(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const minX = boss.arenaMinX;
    const maxX = boss.arenaMaxX - boss.w;
    const cx = () => boss.x + boss.w / 2;
    const face = () => {
      boss.facing = mcx >= cx() ? 1 : -1;
    };

    // Pillars: cracks first, then they burst up, stand a while and sink
    for (const w of boss.walls) {
      if (w.warn > 0) {
        w.warn -= dt;
        if (w.warn <= 0) {
          this.shakeIntensity = Math.max(this.shakeIntensity, 4);
          soundFX.playGolemStomp();
        }
        continue;
      }
      const prevH = w.h;
      w.life -= dt;
      w.rise = w.life > 0 ? Math.min(1, w.rise + dt * 6) : Math.max(0, w.rise - dt * 2);
      w.h = Math.round(w.full * w.rise);
      w.y = floor - w.h;
      if (w.h > prevH && rectsOverlap(m, w)) {
        // Caught by a rising pillar: thrown up on top of it
        m.y = w.y - m.h;
        this.damageMonkey(mcx < w.x + w.w / 2 ? -1 : 1, false);
        m.vy = Math.min(m.vy, -520);
      }
    }
    boss.walls = boss.walls.filter((w) => w.warn > 0 || w.life > 0 || w.rise > 0);

    if (boss.state === 'idle') {
      face();
      const gap = mcx - cx();
      if (Math.abs(gap) > boss.w / 2 + 60) {
        const sp = (55 + boss.level * 12) * spd;
        boss.x = Math.max(minX, Math.min(maxX, boss.x + Math.sign(gap) * Math.min(Math.abs(gap), sp * dt)));
      }
      if (boss.timer >= Math.max(0.8, 1.5 - boss.level * 0.1) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'pound' | 'boulder' | 'pillars' | 'roll' | 'shards'>(
          boss,
          [
            ['pound'],
            ['pound', 'boulder'],
            ['pound', 'boulder', 'pillars'],
            ['pound', 'roll', 'boulder', 'pillars'],
            ['pound', 'roll', 'pillars', 'boulder'],
          ],
          ['roll', 'pound', 'shards', 'pillars', 'boulder', 'pound']
        );
        if (attack === 'pound') {
          boss.state = 'slamWindup';
          soundFX.playGolemRumble();
        } else if (attack === 'boulder') {
          boss.state = 'boulderWindup';
        } else if (attack === 'roll') {
          boss.state = 'rollWindup';
          soundFX.playGolemRumble();
        } else if (attack === 'pillars') {
          boss.state = 'walls';
          const full = 105 + boss.level * 8;
          for (const off of [0, -170, 170]) {
            const x = Math.round(mcx + off - 22);
            if (x < boss.arenaMinX + 10 || x + 44 > boss.arenaMaxX - 10) continue;
            if (x + 44 > boss.x - 10 && x < boss.x + boss.w + 10) continue; // not inside the giant
            boss.walls.push({ x, y: floor, w: 44, h: 0, full, rise: 0, life: 2.8, warn: 0.75 + Math.abs(off) / 900 });
          }
        } else {
          boss.state = 'rain';
          for (let i = 0; i < 5; i++) {
            const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
            this.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.8 + i * 0.2, rotation: 0, rock: true });
          }
          this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        }
      }
    } else if (boss.state === 'slamWindup') {
      if (boss.timer >= 0.75 / spd) {
        // Fists hit the ground: shockwaves run out, and the fists get stuck
        const both = boss.level >= 2 || boss.phase2;
        const toward = (mcx >= cx() ? 1 : -1) as 1 | -1;
        const dirs: (1 | -1)[] = both ? [1, -1] : [toward];
        for (const dir of dirs) {
          this.shockwaves.push({ x: cx() + dir * boss.w * 0.66, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
        }
        this.shakeIntensity = Math.max(this.shakeIntensity, 9);
        this.spawnBurst(cx(), floor - 4, 14, '#A8A29E', 'circle', 220);
        soundFX.playGolemStomp();
        boss.state = 'stuck';
        boss.timer = 0;
      }
    } else if (boss.state === 'stuck') {
      // Fists stuck in the ground: the crystal on its head is open
      // Long enough to let the shockwaves pass, run in and jump on its head
      if (boss.timer >= 1.9) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'boulderWindup') {
      face();
      if (boss.timer >= 0.6 / spd) {
        const throws = boss.level >= 3 || boss.phase2 ? 2 : 1;
        for (let i = 0; i < throws; i++) {
          const x0 = cx() + boss.facing * 10;
          const y0 = boss.y - 26;
          const vy = -560;
          const g = 1200;
          const drop = floor - 12 - y0;
          const tFlight = (-vy + Math.sqrt(vy * vy + 2 * g * drop)) / g;
          const aimX = i === 0 ? mcx : mcx + boss.facing * 120;
          const vx = Math.max(-560, Math.min(560, (aimX - x0) / tFlight));
          this.spawnBossBanana(x0, y0, vx, vy - i * 60, g, 'rock');
        }
        soundFX.playBananaThrow();
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'rollWindup') {
      face();
      if (boss.timer >= 0.55 / spd) {
        boss.state = 'roll';
        boss.timer = 0;
        boss.vx = boss.facing * (430 + boss.level * 30) * spd;
      }
    } else if (boss.state === 'roll') {
      boss.x += boss.vx * dt;
      if (boss.x <= minX || boss.x >= maxX) {
        // Crashes into the arena edge and is dazed
        boss.x = Math.max(minX, Math.min(maxX, boss.x));
        boss.vx = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.spawnBurst(cx(), floor - 30, 12, '#A8A29E', 'circle', 200);
        soundFX.playGolemStomp();
        boss.state = 'stuck';
        boss.timer = 0;
      }
    } else if (boss.state === 'walls' || boss.state === 'rain') {
      if (boss.timer >= 0.9) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'hurt') {
      if (boss.timer >= 0.45) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    }

    // Contact: the head (crystal) can be hit only while the giant is stuck
    const rolling = boss.state === 'roll';
    const top = rolling ? floor - boss.w : boss.y;
    const body = { x: boss.x + 6, y: top, w: boss.w - 12, h: floor - top };
    if (rectsOverlap(m, body)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= top + 18;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.state === 'stuck' && boss.stompGuard <= 0) {
        this.bounceOffBoss(top, away);
        if (this.hitBoss(boss)) {
          boss.state = 'hurt';
          boss.timer = 0;
        }
      } else if (fromAbove && !rolling) {
        // Stone is hard: bounce off without a hit
        this.bounceOffBoss(top, away);
        m.vy = -460;
      } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
        this.damageMonkey(away, false);
      }
    }
  }

  // ---------------- Fire serpent (Legend): burrows, leaps out in arcs, rests on the ground ----------------
  private updateSerpent(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const minX = boss.arenaMinX + 50;
    const maxX = boss.arenaMaxX - 50;
    const cx = () => boss.x + boss.w / 2;

    // Flame pillars (level 2+): a warning glow, then a burst of fire that hurts
    for (const w of boss.walls) {
      if (w.warn > 0) {
        w.warn -= dt;
        continue;
      }
      w.life -= dt;
      w.rise = w.life > 0 ? Math.min(1, w.rise + dt * 7) : Math.max(0, w.rise - dt * 4);
      w.h = Math.round(w.full * w.rise);
      w.y = floor - w.h;
      if (w.h > 20 && rectsOverlap(m, w)) this.damageMonkey(mcx < w.x + w.w / 2 ? -1 : 1, false);
    }
    boss.walls = boss.walls.filter((w) => w.warn > 0 || w.life > 0 || w.rise > 0);

    if (boss.state === 'burrow') {
      // Underground: slides toward the monkey (only a glow shows)
      boss.y = floor + 10;
      const target = Math.max(minX, Math.min(maxX, mcx)) - boss.w / 2;
      boss.x += Math.sign(target - boss.x) * Math.min(Math.abs(target - boss.x), (180 + boss.level * 20) * spd * dt);
      if (boss.timer >= Math.max(0.65, 1.15 - boss.level * 0.08) / spd) {
        boss.state = 'erupt';
        boss.timer = 0;
        // Launch under the monkey, leap toward the roomier side
        const x0 = Math.max(minX, Math.min(maxX, mcx));
        const dir = x0 - minX > maxX - x0 ? -1 : 1;
        const len = 330 + boss.level * 25;
        boss.targetX = x0;
        boss.targetY = Math.max(minX, Math.min(maxX, x0 + dir * len));
        boss.facing = dir as 1 | -1;
        if (boss.level >= 2 || boss.phase2) {
          // Flame pillars on both sides of the launch spot
          for (const off of [-190, 190]) {
            const x = Math.round(x0 + off - 20);
            if (x < boss.arenaMinX + 10 || x + 40 > boss.arenaMaxX - 10) continue;
            boss.walls.push({ x, y: floor, w: 40, h: 0, full: 150, rise: 0, life: 0.9, warn: 0.7 });
          }
        }
        soundFX.playSerpentHiss();
      }
    } else if (boss.state === 'erupt') {
      // Telegraph: the floor glows where it will burst out
      if (boss.timer >= 0.75 / spd) {
        boss.state = 'arc';
        boss.timer = 0;
        // homeY holds this arc's duration
        boss.homeY = Math.max(0.85, 1.2 - boss.level * 0.05) / spd;
        this.shakeIntensity = Math.max(this.shakeIntensity, 6);
        soundFX.playBossSlam();
      }
    } else if (boss.state === 'arc') {
      const k = Math.min(1, boss.timer / boss.homeY);
      // Head and body hurt along the whole arc
      const segs = boss.mega ? SERPENT_SEGMENTS + 3 : SERPENT_SEGMENTS;
      for (let j = 0; j <= segs; j++) {
        const kj = k - j * SERPENT_SEG_STEP;
        if (kj <= 0) break;
        const p = serpentArcPoint(boss, kj);
        const r = 18 - j * 0.6;
        if (rectsOverlap(m, { x: p.x - r, y: p.y - r, w: r * 2, h: r * 2 })) {
          this.damageMonkey(mcx < p.x ? -1 : 1, false);
          break;
        }
      }
      if (k >= 1) {
        // Lands and lies stretched out on the ground, head at the landing spot
        const head = boss.targetY;
        boss.x = boss.facing > 0 ? head - boss.w * 0.92 : head - boss.w * 0.08;
        boss.x = Math.max(boss.arenaMinX, Math.min(boss.arenaMaxX - boss.w, boss.x));
        boss.y = floor - boss.h;
        boss.timer = 0;
        boss.scaleX = 1.2;
        boss.scaleY = 0.8;
        this.shakeIntensity = Math.max(this.shakeIntensity, 8);
        this.spawnBurst(head, floor - 6, 14, '#F97316', 'circle', 220);
        soundFX.playGolemStomp();
        if (boss.combo > 0) {
          boss.combo -= 1;
          boss.state = 'burrow';
          boss.timer = 0.5 / spd;
        } else {
          boss.state = boss.level >= 1 || boss.phase2 ? 'spitWindup' : 'rest';
          boss.shotsFired = 0;
        }
      }
    } else if (boss.state === 'spitWindup') {
      boss.y = floor - boss.h;
      boss.facing = mcx >= cx() ? 1 : -1;
      if (boss.timer >= 0.45 / spd) {
        // Fireballs toward the monkey
        const count = 2 + (boss.mega || boss.phase2 ? 1 : 0);
        const hx = cx() + boss.facing * boss.w * 0.42;
        for (let i = 0; i < count; i++) {
          const dist = Math.abs(mcx - hx) + (i - 1) * 80;
          const vx = boss.facing * Math.max(150, Math.min(520, dist * 1.1));
          this.spawnBossBanana(hx, floor - 40, vx, -430 - i * 40, 900, 'fire');
        }
        soundFX.playBananaThrow();
        boss.state = 'rest';
        boss.timer = 0;
        if (boss.phase2) {
          for (let i = 0; i < 4; i++) {
            const x = i === 0 ? mcx : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
            this.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.9 + i * 0.2, rotation: 0, rock: true });
          }
        }
      }
    } else if (boss.state === 'rest') {
      // Worn out on the ground: jump on its back now. Rest time does not shrink with hits.
      boss.y = floor - boss.h;
      if (boss.timer >= Math.max(1.4, 2.0 - boss.level * 0.1)) {
        boss.state = 'burrow';
        boss.timer = 0;
        boss.combo = boss.phase2 ? 2 : boss.level >= 3 ? 1 : 0;
      }
    } else if (boss.state === 'hurt') {
      if (boss.timer >= 0.4) {
        boss.state = 'burrow';
        boss.timer = 0;
        boss.combo = boss.phase2 ? 1 : 0;
      }
    }

    // Stomp on its back while it lies on the ground
    if (boss.state === 'rest' || boss.state === 'spitWindup') {
      const back = { x: boss.x + 8, y: boss.y - 4, w: boss.w - 16, h: boss.h };
      if (rectsOverlap(m, back)) {
        const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 16;
        const away = mcx < cx() ? -1 : 1;
        if (fromAbove && boss.stompGuard <= 0) {
          this.bounceOffBoss(boss.y, away);
          if (this.hitBoss(boss)) {
            boss.state = 'hurt';
            boss.timer = 0;
          }
        } else if (fromAbove) {
          this.bounceOffBoss(boss.y, away);
          m.vy = -420;
        }
        // Side bumps are harmless: the danger is the leap and the fire.
      }
    }
  }

  // ---------------- Mammoth (Mythic): charges and skids on the ice, crashes, gets dazed ----------------
  private updateMammoth(boss: RuntimeGorillaBoss, dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const spd = this.bossSpeed(boss);
    const floor = boss.floorY;
    const minX = boss.arenaMinX;
    const maxX = boss.arenaMaxX - boss.w;
    const cx = () => boss.x + boss.w / 2;
    const face = () => {
      boss.facing = mcx >= cx() ? 1 : -1;
    };
    boss.y = floor - boss.h;

    if (boss.state === 'idle') {
      face();
      const gap = mcx - cx();
      if (Math.abs(gap) > boss.w / 2 + 90) {
        boss.x = Math.max(minX, Math.min(maxX, boss.x + Math.sign(gap) * 60 * spd * dt));
      }
      if (boss.timer >= Math.max(0.8, 1.4 - boss.level * 0.1) / spd) {
        boss.timer = 0;
        const attack = this.nextAttack<'charge' | 'charge2' | 'stomp' | 'snowball'>(
          boss,
          [['charge'], ['charge', 'snowball'], ['charge', 'stomp', 'snowball'], ['charge2', 'stomp', 'snowball', 'charge'], ['charge2', 'stomp', 'snowball']],
          ['charge2', 'stomp', 'snowball', 'charge2', 'stomp']
        );
        if (attack === 'charge' || attack === 'charge2') {
          boss.state = 'chargeWindup';
          boss.combo = attack === 'charge2' ? 1 : 0;
          soundFX.playMammothTrumpet();
        } else if (attack === 'stomp') {
          boss.state = 'slamWindup';
        } else {
          boss.state = 'boulderWindup';
        }
      }
    } else if (boss.state === 'chargeWindup') {
      // Paws the ice, then charges at the monkey
      face();
      if (boss.timer >= 0.75 / spd) {
        boss.state = 'charge';
        boss.timer = 0;
        boss.vx = boss.facing * (480 + boss.level * 30) * spd;
      }
    } else if (boss.state === 'charge') {
      boss.x += boss.vx * dt;
      if (boss.x <= minX || boss.x >= maxX) {
        boss.x = Math.max(minX, Math.min(maxX, boss.x));
        this.shakeIntensity = Math.max(this.shakeIntensity, 9);
        this.spawnBurst(boss.facing > 0 ? boss.x + boss.w : boss.x, floor - 50, 16, '#E0F2FE', 'circle', 240);
        soundFX.playGolemStomp();
        if (boss.combo > 0) {
          // Skids round and charges straight back
          boss.combo -= 1;
          boss.facing = (boss.facing > 0 ? -1 : 1) as 1 | -1;
          boss.state = 'chargeWindup';
          boss.timer = 0.45 / spd;
        } else {
          // Crashes into the ice wall: dazed, its head can be stomped
          boss.vx = 0;
          boss.state = 'stuck';
          boss.timer = 0;
          // Icicles shaken loose by the crash (later levels)
          if (boss.level >= 2 || boss.phase2) this.dropIcicles(boss, 3);
        }
      }
    } else if (boss.state === 'slamWindup') {
      // Rears up on its hind legs
      if (boss.timer >= 0.7 / spd) {
        boss.state = 'slam';
        boss.timer = 0;
        this.shakeIntensity = Math.max(this.shakeIntensity, 10);
        soundFX.playGolemStomp();
        this.dropIcicles(boss, 3 + Math.min(2, boss.level - 1) + (boss.phase2 ? 1 : 0));
        for (const dir of [1, -1] as const) {
          this.shockwaves.push({ x: cx() + dir * boss.w * 0.55, floorY: floor, dir, speed: SHOCKWAVE_SPEED * Math.max(1, spd), age: 0 });
        }
      }
    } else if (boss.state === 'slam') {
      if (boss.timer >= 0.6) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'boulderWindup') {
      // Trunk raised with a snowball: rolls it along the ice toward the monkey
      face();
      if (boss.timer >= 0.55 / spd) {
        const n = boss.mega || boss.phase2 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          this.shockwaves.push({ x: cx() + boss.facing * (boss.w * 0.6 + i * 70), floorY: floor, dir: boss.facing, speed: (300 + i * 60) * Math.max(1, spd), age: 0, snow: true });
        }
        soundFX.playBananaThrow();
        boss.state = 'slam';
        boss.timer = 0.2;
      }
    } else if (boss.state === 'stuck') {
      if (boss.timer >= 1.9) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    } else if (boss.state === 'hurt') {
      if (boss.timer >= 0.45) {
        boss.state = 'idle';
        boss.timer = 0;
      }
    }

    // Contact: only the dazed mammoth's head can be stomped
    if (rectsOverlap(m, boss)) {
      const fromAbove = m.vy > 0 && m.y + m.h - m.vy * dt <= boss.y + 20;
      const away = mcx < cx() ? -1 : 1;
      if (fromAbove && boss.state === 'stuck' && boss.stompGuard <= 0) {
        this.bounceOffBoss(boss.y, away);
        if (this.hitBoss(boss)) {
          boss.state = 'hurt';
          boss.timer = 0;
        }
      } else if (fromAbove) {
        this.bounceOffBoss(boss.y, away);
        m.vy = -480;
      } else if (boss.state !== 'stuck' && boss.state !== 'hurt') {
        this.damageMonkey(away, false);
      }
    }
  }

  /** Icicles fall from the cave roof (warning marks first), one over the monkey. */
  private dropIcicles(boss: RuntimeGorillaBoss, count: number): void {
    const m = this.monkey;
    const floor = boss.floorY;
    for (let i = 0; i < count; i++) {
      const x = i === 0 ? m.x + m.w / 2 : boss.arenaMinX + 40 + Math.random() * (boss.arenaMaxX - boss.arenaMinX - 80);
      this.rainCoconuts.push({ x: Math.round(x), y: floor - RAIN_FALL_HEIGHT, vy: 0, floorY: floor, warn: 0.85 + i * 0.18, rotation: 0, ice: true });
    }
  }

  /** Solid parts of the boss the monkey can stand on or wall-jump off (stone giant's pillars). */
  private bossSolids(): Rect[] {
    const boss = this.boss;
    if (!boss || !boss.alive || boss.species !== 'golem') return [];
    return boss.walls.filter((w) => w.warn <= 0 && w.h > 4);
  }

  /** Moves boss shockwaves and coconut rain, and hurts the monkey on contact. */
  private updateBossHazards(dt: number): void {
    const m = this.monkey;
    const boss = this.boss;
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.x += sw.dir * sw.speed * dt;
      sw.age += dt;
      const swH = sw.snow ? 40 : SHOCKWAVE_HEIGHT;
      const hit: Rect = { x: sw.x - 16, y: sw.floorY - swH, w: 32, h: swH };
      if (rectsOverlap(m, hit)) this.damageMonkey(sw.dir, false);
      const minX = boss ? boss.arenaMinX - 60 : 0;
      const maxX = boss ? boss.arenaMaxX + 60 : this.stage.width;
      if (sw.x < minX || sw.x > maxX || sw.age > 4) this.shockwaves.splice(i, 1);
    }
    for (let i = this.honeyPuddles.length - 1; i >= 0; i--) {
      this.honeyPuddles[i].life -= dt;
      if (this.honeyPuddles[i].life <= 0) this.honeyPuddles.splice(i, 1);
    }
    if (this.screechTimer > 0) this.screechTimer = Math.max(0, this.screechTimer - dt);
    for (let i = this.rainCoconuts.length - 1; i >= 0; i--) {
      const rc = this.rainCoconuts[i];
      if (rc.warn > 0) {
        rc.warn -= dt;
        continue;
      }
      rc.vy = Math.min(MAX_FALL_SPEED * 1.2, rc.vy + GRAVITY * dt);
      rc.y += rc.vy * dt;
      rc.rotation += dt * 6;
      if (rectsOverlap(m, { x: rc.x - 14, y: rc.y - 14, w: 28, h: 28 })) {
        this.damageMonkey(m.x + m.w / 2 < rc.x ? -1 : 1, false);
        this.spawnBurst(rc.x, rc.y, 10, '#A16207', 'circle', 200);
        this.rainCoconuts.splice(i, 1);
        continue;
      }
      if (rc.y >= rc.floorY - 12) {
        if (rc.honey) {
          this.honeyPuddles.push({ x: rc.x - 42, y: rc.floorY, w: 84, life: HONEY_LIFE });
          if (this.honeyPuddles.length > 6) this.honeyPuddles.shift();
          this.spawnBurst(rc.x, rc.floorY - 6, 8, '#F59E0B', 'circle', 140);
          this.rainCoconuts.splice(i, 1);
          continue;
        }
        this.spawnBurst(rc.x, rc.floorY - 6, 9, '#A16207', 'circle', 180);
        this.shakeIntensity = Math.max(this.shakeIntensity, 3);
        soundFX.playCrumble();
        this.rainCoconuts.splice(i, 1);
      }
    }
  }

  private spawnBossBanana(
    x: number,
    y: number,
    vx: number,
    vy: number,
    gravity: number,
    kind: 'banana' | 'water' | 'rock' | 'fire' | 'ink' = 'banana'
  ): void {
    this.bossBananas.push({
      x,
      y,
      vx,
      vy,
      gravity,
      rotation: 0,
      spin: vx >= 0 ? 11 : -11,
      active: true,
      kind,
    });
  }

  private updateBossBananas(dt: number): void {
    const m = this.monkey;
    const floorY = this.boss ? this.boss.floorY : this.stage.height;
    for (let i = this.bossBananas.length - 1; i >= 0; i--) {
      const bb = this.bossBananas[i];
      if (!bb.active) {
        this.bossBananas.splice(i, 1);
        continue;
      }

      bb.vy += bb.gravity * dt;
      bb.x += bb.vx * dt;
      bb.y += bb.vy * dt;
      bb.rotation += bb.spin * dt;

      const hitRect: Rect = { x: bb.x - 10, y: bb.y - 10, w: 20, h: 20 };
      if (rectsOverlap(m, hitRect)) {
        bb.active = false;
        this.spawnBurst(bb.x, bb.y, 10, '#FACC15', 'star', 190);
        this.damageMonkey(bb.vx >= 0 ? 1 : -1, false);
        this.bossBananas.splice(i, 1);
        continue;
      }

      if (
        bb.y >= floorY - 4 ||
        bb.x < (this.boss ? this.boss.arenaMinX - 180 : 0) ||
        bb.x > this.stage.width + 60
      ) {
        bb.active = false;
        this.spawnBurst(bb.x, Math.min(bb.y, floorY - 4), 7, '#FDE047', 'circle', 130);
        this.bossBananas.splice(i, 1);
      }
    }
  }

  private updateVines(dt: number): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const mcy = m.y + m.h * 0.45;

    for (const v of this.vines) {
      // Pendulum oscillation
      v.angVel += (-13.5 * Math.sin(v.angle)) * dt;
      v.angVel *= Math.exp(-0.65 * dt);
      v.angle += v.angVel * dt;

      if (!this.attachedVine && this.vineCooldown <= 0 && !m.grounded) {
        // Check proximity to lower half of vine
        for (const t of [0.55, 0.78, 0.96]) {
          const vx = v.anchorX + Math.sin(v.angle) * v.length * t;
          const vy = v.anchorY + Math.cos(v.angle) * v.length * t;
          if (Math.hypot(mcx - vx, mcy - vy) < 28) {
            this.attachedVine = v;
            v.angVel = Math.max(-2.8, Math.min(2.8, m.vx / v.length + v.angVel * 0.4));
            m.vx = 0;
            m.vy = 0;
            m.doubleSpinTimer = 0;
            soundFX.playVineGrab();
            break;
          }
        }
      }
    }
  }

  private updateUpdrafts(dt: number): void {
    if (this.attachedVine) return;
    const m = this.monkey;
    for (const ud of this.updrafts) {
      if (rectsOverlap(m, ud)) {
        m.vy = Math.max(-ud.liftSpeed, m.vy - 3050 * dt);
        m.grounded = false;
        m.jumpsRemaining = Math.max(m.jumpsRemaining, 1);
      }
    }
  }

  private updateCoconuts(dt: number): void {
    const m = this.monkey;
    for (const c of this.coconuts) {
      c.x += c.dir * c.speed * dt;
      c.rotation += c.dir * (c.speed / 17) * dt;
      if (c.x <= c.minX) {
        c.x = c.minX;
        c.dir = 1;
      } else if (c.x + c.w >= c.maxX) {
        c.x = c.maxX - c.w;
        c.dir = -1;
      }

      const inset: Rect = { x: c.x + 5, y: c.y + 5, w: c.w - 10, h: c.h - 8 };
      if (rectsOverlap(m, inset)) {
        this.damageMonkey(m.x + m.w / 2 < c.x + c.w / 2 ? -1 : 1, false);
      }
    }
  }

  private checkCollectiblesAndObjectives(): void {
    const m = this.monkey;
    const mcx = m.x + m.w / 2;
    const mcy = m.y + m.h / 2;

    // Bananas
    for (const b of this.bananas) {
      if (b.collected) continue;
      const dist = Math.hypot(mcx - b.x, mcy - b.y);
      if (dist < (b.bunch ? 30 : 25)) {
        b.collected = true;
        this.bananasCollected += 1;
        const pts = b.bunch ? 250 : 100;
        this.addScore(pts, b.x, b.y - 12, '#FEF08A');
        this.spawnBurst(b.x, b.y, b.bunch ? 16 : 9, '#FDE047', 'star', 180);
        soundFX.playBanana(b.bunch);
        this.callbacks.onEvent?.('banana');
      }
    }

    // Power-ups
    for (const pu of this.powerUps) {
      if (pu.collected) continue;
      if (Math.hypot(mcx - pu.x, mcy - pu.y) < 34) {
        pu.collected = true;
        this.activatePowerUp(pu.kind, pu.x, pu.y);
      }
    }

    // Checkpoints (supports 1 or more checkpoints per long stage)
    for (const cp of this.checkpoints) {
      if (cp.reached) continue;
      if (Math.abs(mcx - cp.x) < 36 && Math.abs(m.y + m.h - cp.y) < 68) {
        cp.reached = true;
        this.checkpointReached = true;
        if (cp.x >= this.activeRespawn.x) {
          this.activeRespawn = { x: cp.x, y: cp.y };
        }
        // Every checkpoint gives an extra life (up to two bonus hearts over the normal maximum)
        if (this.hearts < this.maxHearts() + BONUS_HEARTS) {
          this.hearts += 1;
          this.floatingTexts.push({ x: cp.x, y: cp.y - 100, vy: -36, text: t('popExtraLife'), color: '#FB7185', life: 1.4, maxLife: 1.4 });
          this.emitHud(true);
        }
        this.addScore(150, cp.x, cp.y - 76, '#6EE7B7');
        this.spawnBurst(cp.x, cp.y - 54, 18, '#34D399', 'leaf', 220);
        soundFX.playCheckpoint();
      }
    }

    // Goal Shrine (locked while Gorilla Boss is alive)
    const bossBlockingGoal = Boolean(this.boss && this.boss.alive);
    if (!this.goalCleared && !bossBlockingGoal) {
      const g = this.stage.goal;
      if (Math.abs(mcx - g.x) < 38 && Math.abs(m.y + m.h - g.y) < 88) {
        this.goalCleared = true;
        this.clearInputs();

        if (this.timeTrial) {
          this.finishTimeTrial();
          return;
        }

        const heartBonus = this.hearts * 200;
        this.score += 500 + heartBonus;
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
        }
        this.spawnBurst(g.x, g.y - 48, 30, '#FDE047', 'star', 320);

        const summary: StageSummary = {
          stageIndex: this.stageIndex,
          stageName: this.stage.name,
          score: this.score,
          stageScore: this.score - this.stageStartScore,
          bananasCollected: this.bananasCollected,
          bananasTotal: this.bananas.length,
          heartsRemaining: this.hearts,
          hitsTaken: this.hitsThisStage,
          elapsedSeconds: Math.floor(this.elapsedSeconds),
          timeMs: Math.round(this.elapsedSeconds * 1000),
          timeTrial: false,
          treasureFound: Boolean(this.treasure?.collected),
          assist: this.assist,
        };

        if (this.stageIndex === DAILY_INDEX) {
          soundFX.playVictory();
          this.setGameState('DAILY_CLEAR');
          this.callbacks.onStageClear({ ...summary, daily: true });
        } else if (nextInCategory(this.stageIndex) !== null) {
          // Last stage of a category = category complete (victory screen).
          soundFX.playStageClear();
          this.setGameState('STAGE_CLEAR');
          this.callbacks.onStageClear(summary);
        } else {
          soundFX.playVictory();
          this.setGameState('VICTORY');
          this.callbacks.onVictory(summary);
        }
      }
    }
  }

  /** Records this run and moves the ghost along the best run's path. */
  private updateGhost(dt: number): void {
    const m = this.monkey;
    this.recordAccum += dt;
    while (this.recordAccum >= GHOST_FRAME_SECONDS) {
      this.recordAccum -= GHOST_FRAME_SECONDS;
      // Cap at 10 minutes of frames so a stuck run cannot grow without limit.
      if (this.recordedFrames.length < 3 * 30 * 600) {
        this.recordedFrames.push(Math.round(m.x), Math.round(m.y), m.facing);
      }
    }

    const ghost = this.ghostToBeat;
    if (!ghost) return;
    const f = ghost.frames;
    const count = f.length / 3;
    const pos = this.elapsedSeconds / GHOST_FRAME_SECONDS;
    const i = Math.min(Math.floor(pos), count - 1);
    const j = Math.min(i + 1, count - 1);
    const t = Math.min(1, pos - i);
    const x = f[i * 3] + (f[j * 3] - f[i * 3]) * t;
    const y = f[i * 3 + 1] + (f[j * 3 + 1] - f[i * 3 + 1]) * t;
    const finished = pos >= count - 1;

    if (!this.ghostActor) this.ghostActor = this.createMonkey(x, y);
    const g = this.ghostActor;
    const vx = (x - g.x) / Math.max(dt, 1e-3);
    const vy = (y - g.y) / Math.max(dt, 1e-3);
    g.x = x;
    g.y = y;
    g.vx = finished ? 0 : vx;
    g.vy = finished ? 0 : vy;
    g.facing = f[i * 3 + 2] < 0 ? -1 : 1;
    // Rough "on the ground" guess so the run cycle animates on flat stretches.
    g.grounded = Math.abs(vy) < 40;
    if (g.grounded && Math.abs(vx) > 25) g.runCycle += dt * (Math.abs(vx) / 28);
  }

  private finishTimeTrial(): void {
    const timeMs = Math.round(this.elapsedSeconds * 1000);
    // Final frame so the ghost ends exactly at the goal.
    this.recordedFrames.push(Math.round(this.monkey.x), Math.round(this.monkey.y), this.monkey.facing);
    this.spawnBurst(this.stage.goal.x, this.stage.goal.y - 48, 30, '#FDE047', 'star', 320);
    soundFX.playStageClear();
    this.setGameState('TRIAL_CLEAR');
    this.callbacks.onStageClear({
      stageIndex: this.stageIndex,
      stageName: this.stage.name,
      score: this.score,
      stageScore: this.score - this.stageStartScore,
      bananasCollected: this.bananasCollected,
      bananasTotal: this.bananas.length,
      heartsRemaining: this.hearts,
      hitsTaken: this.hitsThisStage,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      timeMs,
      timeTrial: true,
      ghost: { stageIndex: this.stageIndex, timeMs, frames: this.recordedFrames },
      assist: this.assist,
    });
  }

  private activatePowerUp(kind: PowerUpKind, x: number, y: number): void {
    if (kind === 'magnet') this.magnetTimer = MAGNET_DURATION;
    else if (kind === 'speed') this.speedTimer = SPEED_DURATION;
    else this.shieldActive = true;

    const label = POWER_UP_LABEL[kind];
    this.floatingTexts.push({
      x,
      y: y - 24,
      vy: -46,
      text: t(label.text),
      color: label.color,
      life: 1.1,
      maxLife: 1.1,
    });
    this.spawnBurst(x, y, 22, label.color, 'star', 260);
    soundFX.playPowerUp(kind);
    this.emitHud(true);
  }

  /** Counts down timed power-ups and pulls nearby bananas in while the magnet is on. */
  private updatePowerUps(dt: number): void {
    if (this.magnetTimer > 0) {
      this.magnetTimer = Math.max(0, this.magnetTimer - dt);
      if (this.magnetTimer === 0) soundFX.playPowerDown();
    }
    if (this.speedTimer > 0) {
      this.speedTimer = Math.max(0, this.speedTimer - dt);
      if (this.speedTimer === 0) soundFX.playPowerDown();
    }

    if (this.magnetTimer > 0) {
      const m = this.monkey;
      const mcx = m.x + m.w / 2;
      const mcy = m.y + m.h / 2;
      for (const b of this.bananas) {
        if (b.collected) continue;
        const dx = mcx - b.x;
        const dy = mcy - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist > MAGNET_RADIUS || dist < 1) continue;
        // Faster the closer it gets, so it snaps in rather than orbiting.
        const step = Math.min(dist, (MAGNET_PULL_SPEED + (MAGNET_RADIUS - dist) * 3) * dt);
        b.x += (dx / dist) * step;
        b.y += (dy / dist) * step;
      }
    }
  }

  private damageMonkey(knockDir: number, fellInPit: boolean): void {
    const m = this.monkey;
    if (!fellInPit && m.invulnTimer > 0) return;

    // A shield takes the hit instead: no heart lost, and it does not count
    // against the "no hits" star. Pits still hurt.
    if (!fellInPit && this.shieldActive) {
      this.shieldActive = false;
      m.invulnTimer = 1.1;
      m.vy = -300;
      m.vx = (knockDir !== 0 ? knockDir : -m.facing) * 180;
      this.attachedVine = null;
      this.shakeIntensity = 6;
      this.spawnBurst(m.x + m.w / 2, m.y + m.h / 2, 20, '#7DD3FC', 'star', 300);
      this.floatingTexts.push({
        x: m.x + m.w / 2,
        y: m.y - 14,
        vy: -50,
        text: t('popBlocked'),
        color: '#7DD3FC',
        life: 0.9,
        maxLife: 0.9,
      });
      soundFX.playShieldBreak();
      this.callbacks.onEvent?.('shieldBlock');
      this.emitHud(true);
      return;
    }

    this.hearts -= 1;
    this.hitsThisStage += 1;
    this.hitstopTimer = 0.06;
    this.shakeIntensity = 11;
    soundFX.playHurt();

    this.spawnBurst(m.x + m.w / 2, m.y + m.h / 2, 16, '#FCA5A5', 'circle', 260);

    if (this.hearts <= 0) {
      this.hearts = 0;
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
      }
      this.clearInputs();
      soundFX.playGameOver();
      this.setGameState('GAME_OVER');
      this.callbacks.onGameOver({
        stageIndex: this.stageIndex,
        stageName: this.stage.name,
        score: this.score,
        stageScore: this.score - this.stageStartScore,
        bananasCollected: this.bananasCollected,
        bananasTotal: this.bananas.length,
        heartsRemaining: 0,
        hitsTaken: this.hitsThisStage,
        elapsedSeconds: Math.floor(this.elapsedSeconds),
        timeMs: Math.round(this.elapsedSeconds * 1000),
        timeTrial: this.timeTrial,
        assist: this.assist,
      });
      return;
    }

    if (fellInPit) {
      // Respawn safely at furthest reached checkpoint or stage spawn
      this.attachedVine = null;
      const respawn = this.activeRespawn;
      m.x = respawn.x;
      m.y = respawn.y - m.h - 4;
      m.vx = 0;
      m.vy = 0;
      m.invulnTimer = 1.6;
      m.hitFlashTimer = 0.14;
      this.snapCamera();
      this.spawnBurst(m.x + m.w / 2, m.y + m.h / 2, 14, '#FEF08A', 'leaf', 180);
    } else {
      this.attachedVine = null;
      m.invulnTimer = 1.35;
      m.hitFlashTimer = 0.14;
      m.vy = -420;
      m.vx = (knockDir !== 0 ? knockDir : -m.facing) * 240;
      m.scaleX = 1.28;
      m.scaleY = 0.72;
    }

    this.emitHud(true);
  }

  private addScore(points: number, wx: number, wy: number, color: string): void {
    this.score += points;
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
    }
    this.floatingTexts.push({
      x: wx,
      y: wy,
      vy: -54,
      text: `+${points}`,
      color,
      life: 0.78,
      maxLife: 0.78,
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    count: number,
    color: string,
    shape: Particle['shape'],
    speed: number
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * spd;
      p.vy = Math.sin(angle) * spd - 60;
      p.maxLife = 0.32 + Math.random() * 0.34;
      p.life = p.maxLife;
      p.size = 2.8 + Math.random() * 3.4;
      p.color = color;
      p.gravity = shape === 'leaf' ? 240 : 480;
      p.shape = shape;
      p.rotation = Math.random() * Math.PI * 2;
      p.vRot = (Math.random() - 0.5) * 10;
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
    }
  }

  private updateFloatingTexts(dt: number): void {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private emitHud(force: boolean): void {
    const bossActive = Boolean(this.boss && this.boss.engaged && this.boss.alive);
    const bossHp = this.boss ? this.boss.hp : 0;
    const bossMaxHp = this.boss ? this.boss.maxHp : 0;
    const magnetSeconds = Math.ceil(this.magnetTimer);
    const speedSeconds = Math.ceil(this.speedTimer);
    // In time trial the clock updates every 0.1 s; otherwise once a second.
    const clockTick = this.timeTrial ? Math.floor(this.elapsedSeconds * 10) : Math.floor(this.elapsedSeconds);
    const hash = `${this.score}|${this.bestScore}|${this.hearts}|${this.bananasCollected}|${this.stageIndex}|${this.checkpointReached}|${clockTick}|${bossActive}|${bossHp}|${magnetSeconds}|${speedSeconds}|${this.shieldActive}|${this.timeTrial}`;
    if (!force && hash === this.lastHudHash) return;
    this.lastHudHash = hash;
    this.callbacks.onHudUpdate({
      score: this.score,
      bestScore: this.bestScore,
      hearts: this.hearts,
      maxHearts: this.maxHearts(),
      bananasCollected: this.bananasCollected,
      bananasTotal: this.bananas.length,
      stageIndex: this.stageIndex,
      stageCount: STAGES.length,
      stageName: this.stage.name,
      checkpointReached: this.checkpointReached,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      bossName: bossActive && this.boss ? this.boss.name : null,
      bossHp,
      bossMaxHp,
      magnetSeconds,
      speedSeconds,
      shield: this.shieldActive,
      timeTrial: this.timeTrial,
      trialMs: Math.floor(this.elapsedSeconds * 10) * 100,
      trialBestMs: this.ghostToBeat ? this.ghostToBeat.timeMs : null,
    });
  }

  private render(): void {
    this.monkey.outfit = this.outfit;
    const { w: viewW, h: viewH, zoom } = this.view();
    // Draw in world units; the transform scales them onto the screen.
    this.ctx.setTransform(this.dpr * zoom, 0, 0, this.dpr * zoom, 0, 0);
    const shakeX = this.shakeIntensity > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;
    const shakeY = this.shakeIntensity > 0 ? (Math.random() - 0.5) * 2 * this.shakeIntensity : 0;

    renderGameWorld(this.ctx, viewW, viewH, {
      stage: this.stage,
      monkey: this.monkey,
      movingPlatforms: this.movingPlatforms,
      crumblePlatforms: this.crumblePlatforms,
      mushrooms: this.mushrooms,
      beetles: this.beetles,
      spikes: this.spikes,
      treasure: this.treasure,
      lights: this.dark ? this.collectLights() : null,
      torches: this.torches,
      fireflies: this.fireflies,
      waterY: this.waterY,
      fish: this.fish,
      jellies: this.jellies,
      bubbles: this.bubbles,
      air: this.air / AIR_MAX,
      pendulums: this.pendulums,
      fallRocks: this.fallRocks,
      fans: this.fans,
      doors: this.doors,
      secretRooms: this.secretRooms,
      toucans: this.toucans,
      bananas: this.bananas,
      vines: this.vines,
      updrafts: this.updrafts,
      coconuts: this.coconuts,
      checkpoints: this.checkpoints,
      powerUps: this.powerUps,
      ghost: this.timeTrial ? this.ghostActor : null,
      effects: {
        shield: this.shieldActive,
        magnet: this.magnetTimer > 0,
        speed: this.speedTimer > 0,
        fading:
          (this.magnetTimer > 0 && this.magnetTimer < POWER_UP_WARNING) ||
          (this.speedTimer > 0 && this.speedTimer < POWER_UP_WARNING),
      },
      boss: this.boss,
      bossBananas: this.bossBananas,
      shockwaves: this.shockwaves,
      spiders: this.spiders,
      hedgehogs: this.hedgehogs,
      bats: this.bats,
      depth: this.depth,
      rainCoconuts: this.rainCoconuts,
      honeyPuddles: this.honeyPuddles,
      particles: this.particles,
      floatingTexts: this.floatingTexts,
      goalCleared: this.goalCleared,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX,
      shakeY,
      worldTime: this.worldTime,
    });
  }
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}
