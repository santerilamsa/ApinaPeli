import { t, TKey } from '../i18n';
import { OutfitId } from './outfits';
import { soundFX } from './audio';
import { categoryOf, DAILY_INDEX, dailyTier, getStage, nextInCategory, STAGES } from './levels';
import {
  FloatingText,
  MAGNET_RADIUS,
  MonkeyActor,
  Particle,
  renderGameWorld,
  RuntimeBanana,
  RuntimeBeetle,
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
} from './renderer';
import {
  BossStyle,
  GameState,
  GHOST_FRAME_SECONDS,
  GhostRun,
  HudSnapshot,
  PowerUpKind,
  StageDefinition,
  StageSummary,
} from './types';

const GRAVITY = 1950;
const MAX_FALL_SPEED = 980;
const MOVE_ACCEL_GROUND = 2450;
const MOVE_ACCEL_AIR = 1750;
const GROUND_FRICTION = 2300;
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

const STYLE_BY_CATEGORY: Record<'easy' | 'medium' | 'hard' | 'expert', BossStyle> = {
  easy: 'thrower',
  medium: 'brawler',
  hard: 'storm',
  expert: 'storm',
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
    this.stopLoop();
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
  }

  private dpr = 1;
  private outfit: OutfitId = 'classic';
  private depth = false;

  /** Experimental 2.5D look on/off. */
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
    this.hearts = MAX_HEARTS;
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
    this.hearts = MAX_HEARTS;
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
    this.hearts = MAX_HEARTS;
    this.loadStage(this.stageIndex, true);
    this.setGameState('PLAYING');
    this.startLoop();
  }

  public advanceNextStage(): void {
    soundFX.unlock();
    // Stages run in order within their category (Easy / Medium / Hard).
    const next = nextInCategory(this.stageIndex);
    if (next !== null) {
      this.hearts = Math.min(MAX_HEARTS, this.hearts + 1);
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
    this.stage = getStage(idx);
    this.bananasCollected = 0;
    this.checkpointReached = false;
    this.goalCleared = false;
    this.elapsedSeconds = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;

    if (!resetScoreOnFreshRun) {
      this.score = 0;
      this.hearts = MAX_HEARTS;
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

    this.beetles = this.stage.beetles.map((b) => ({
      x: b.x,
      y: b.y - 22,
      w: 32,
      h: 22,
      minX: b.minX,
      maxX: b.maxX,
      speed: b.speed,
      dir: 1,
      alive: true,
      squashTimer: 0,
      animPhase: Math.random() * Math.PI * 2,
    }));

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

    this.coconuts = (this.stage.coconuts ?? []).map((c) => ({
      x: c.x,
      y: c.y - 34,
      w: 34,
      h: 34,
      minX: c.minX,
      maxX: c.maxX,
      speed: c.speed,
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
      this.boss = {
        name: b.name,
        variant: b.variant ?? 'silverback',
        speedScale: b.speedScale ?? 1,
        x: b.x,
        y: b.y - 74,
        w: 68,
        h: 74,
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
        style: STYLE_BY_CATEGORY[idx === DAILY_INDEX ? dailyTier() : categoryOf(idx).id],
        phase2: false,
      };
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

  private update(dt: number): void {
    this.worldTime += dt;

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
    this.updateCritters(dt);
    this.updateToucans(dt);
    this.updateCoconuts(dt);
    this.updateGorillaBoss(dt);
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
    const targetCamY = Math.max(
      0,
      Math.min(this.stage.height - viewH, this.monkey.y + this.monkey.h / 2 - viewH * 0.54)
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
    const accel = (m.grounded ? MOVE_ACCEL_GROUND : MOVE_ACCEL_AIR) * (boosted ? SPEED_ACCEL_MULT : 1);
    const maxRun = MAX_RUN_SPEED * (boosted ? SPEED_RUN_MULT : 1);

    if (moveDir !== 0) {
      m.facing = moveDir as 1 | -1;
      m.vx += moveDir * accel * dt;
      if (Math.abs(m.vx) > maxRun) {
        m.vx = Math.sign(m.vx) * maxRun;
      }
    } else {
      const friction = m.grounded ? GROUND_FRICTION : GROUND_FRICTION * 0.45;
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

    // Execute buffered jump (ground/coyote OR air double-jump)
    if (m.jumpBufferTimer > 0) {
      if (m.coyoteTimer > 0) {
        m.vy = JUMP_VELOCITY;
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

    // Gravity
    m.vy = Math.min(MAX_FALL_SPEED, m.vy + GRAVITY * dt);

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
    const solids: { rect: Rect; crumble?: RuntimeCrumblePlatform }[] = [];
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

    // Move X & resolve
    m.x += m.vx * dt;
    m.x = Math.max(0, Math.min(this.stage.width - m.w, m.x));

    let touchedWall: -1 | 0 | 1 = 0;
    for (const s of solids) {
      if (rectsOverlap(m, s.rect)) {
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
            s.crumble.timer = 0.48;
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

      b.x += b.dir * b.speed * dt;
      b.animPhase += dt * 16;

      if (b.x <= b.minX) {
        b.x = b.minX;
        b.dir = 1;
      } else if (b.x + b.w >= b.maxX) {
        b.x = b.maxX - b.w;
        b.dir = -1;
      }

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
        const progress = Math.min(1, t.timer / 0.95);
        const eased = 1 - Math.pow(1 - progress, 2);
        t.x = t.homeX + t.direction * t.swoopDistance * eased;
        t.y = t.homeY + Math.sin(progress * Math.PI) * 26;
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
        boss.hp -= 1;
        boss.stompGuard = BOSS_STOMP_GUARD;
        boss.hitFlashTimer = 0.16;
        boss.scaleX = 1.32;
        boss.scaleY = 0.72;
        m.y = boss.y - m.h;
        m.vy = -645;
        // Bounce off to the side so the monkey doesn't land straight back on its head.
        m.vx = awayFromBoss * 320;
        m.jumpsRemaining = 1;
        m.scaleX = 1.24;
        m.scaleY = 0.78;
        this.hitstopTimer = 0.065;
        this.shakeIntensity = 10;

        if (boss.hp <= 0) {
          boss.hp = 0;
          boss.alive = false;
          boss.defeatAnimTimer = 0.85;
          this.shockwaves = [];
          this.rainCoconuts = [];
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
        } else {
          boss.state = 'hurt';
          boss.timer = 0;
          boss.vx = 0;
          // Storm bosses get a second, harder phase at half health.
          if (boss.style === 'storm' && !boss.phase2 && boss.hp <= Math.ceil(boss.maxHp / 2)) {
            boss.phase2 = true;
            boss.attackCounter = 0;
            this.floatingTexts.push({
              x: bcx,
              y: boss.y - 40,
              vy: -40,
              text: t('popStorm'),
              color: '#FCA5A5',
              life: 1.4,
              maxLife: 1.4,
            });
          }
          this.addScore(250, bcx, boss.y - 12, '#FDE047');
          this.spawnBurst(bcx, boss.y + 12, 16, '#FDBA74', 'star', 250);
          soundFX.playBossHit();
        }
        this.emitHud(true);
      } else if (boss.state !== 'hurt') {
        this.damageMonkey(awayFromBoss, false);
      }
    }
  }

  /** Moves boss shockwaves and coconut rain, and hurts the monkey on contact. */
  private updateBossHazards(dt: number): void {
    const m = this.monkey;
    const boss = this.boss;
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.x += sw.dir * sw.speed * dt;
      sw.age += dt;
      const hit: Rect = { x: sw.x - 16, y: sw.floorY - SHOCKWAVE_HEIGHT, w: 32, h: SHOCKWAVE_HEIGHT };
      if (rectsOverlap(m, hit)) this.damageMonkey(sw.dir, false);
      const minX = boss ? boss.arenaMinX - 60 : 0;
      const maxX = boss ? boss.arenaMaxX + 60 : this.stage.width;
      if (sw.x < minX || sw.x > maxX || sw.age > 4) this.shockwaves.splice(i, 1);
    }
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
        this.spawnBurst(rc.x, rc.floorY - 6, 9, '#A16207', 'circle', 180);
        this.shakeIntensity = Math.max(this.shakeIntensity, 3);
        soundFX.playCrumble();
        this.rainCoconuts.splice(i, 1);
      }
    }
  }

  private spawnBossBanana(x: number, y: number, vx: number, vy: number, gravity: number): void {
    this.bossBananas.push({
      x,
      y,
      vx,
      vy,
      gravity,
      rotation: 0,
      spin: vx >= 0 ? 11 : -11,
      active: true,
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
      maxHearts: MAX_HEARTS,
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
