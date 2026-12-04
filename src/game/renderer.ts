import { Accessory, getOutfit, OutfitId } from './outfits';
import { BossSpecies, BossStyle, PowerUpKind, StageDefinition, WorldKey, worldOfTheme } from './types';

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
    | 'rest';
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

/** The great bat's swoop passes this far over the floor: stay on your feet and it misses. */
export const SWOOP_CLEARANCE = 70;

/**
 * Point u (0..1) along the great bat's swoop: down from its perch to the low point
 * over the monkey, then on to land on the floor past it.
 */
export function swoopPoint(fromX: number, toX: number, lowX: number, topY: number, lowY: number, groundY: number, u: number): [number, number] {
  // Low point where the monkey stood, unless that is not between the two ends
  const span = toX - fromX;
  const k = span === 0 ? 0.5 : Math.max(0.25, Math.min(0.75, (lowX - fromX) / span));
  const x = fromX + span * u;
  const y = u <= k ? topY + (lowY - topY) * Math.sin((u / k) * (Math.PI / 2)) : lowY + (groundY - lowY) * ((u - k) / (1 - k)) ** 2;
  return [x, y];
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

export function renderGameWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  world: RenderWorldState
): void {
  const { stage, cameraX, cameraY, shakeX, shakeY, worldTime } = world;
  const theme = stage.theme;
  const wk = worldOfTheme(theme);

  ctx.save();

  // 1. Sky gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, viewH);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, viewW, viewH);

  // 2. Soft sun glow
  const sunX = viewW * 0.78 - cameraX * 0.03;
  const sunY = viewH * 0.22;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 220);
  sunGrad.addColorStop(0, theme.sunColor);
  sunGrad.addColorStop(0.28, theme.sunColor + '88');
  sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 220, 0, Math.PI * 2);
  ctx.fill();

  // 3. Far parallax canopy / hills
  drawParallaxRidge(ctx, viewW, viewH, cameraX * 0.14, theme.farHillColor, 0.62, 190, 48);
  drawParallaxRidge(ctx, viewW, viewH, cameraX * 0.28, theme.midHillColor, 0.74, 150, 38);

  // 4. Mid-ground ancient tree trunks & hanging lianas
  drawScenery(ctx, viewW, viewH, cameraX * 0.45, theme, worldTime);

  // 5. Camera transform for world-space entities
  ctx.save();
  ctx.translate(Math.round(-cameraX + shakeX), Math.round(-cameraY + shakeY));

  // Decorative background vines attached beneath high platforms
  drawPlatformVines(ctx, stage, theme, worldTime);

  // Wind Updrafts (behind platforms/actors)
  for (const ud of world.updrafts) {
    drawUpdraft(ctx, ud, worldTime);
  }

  // 2.5D: top and side faces of every platform first, so the fronts cover them
  if (world.depth) {
    for (const p of stage.platforms) {
      if (p.x + p.w < cameraX - 80 || p.x > cameraX + viewW + 60) continue;
      drawDepthFaces(ctx, p.x, p.y, p.w, p.h, p.kind, theme);
    }
    for (const mp of world.movingPlatforms) drawDepthFaces(ctx, mp.x, mp.y, mp.w, mp.h, 'wood', theme);
    for (const cp of world.crumblePlatforms) {
      if (cp.state !== 'fallen') drawDepthFaces(ctx, cp.x, cp.y, cp.w, cp.h, 'stone', theme);
    }
  }

  // Static platforms
  for (const p of stage.platforms) {
    if (p.x + p.w < cameraX - 60 || p.x > cameraX + viewW + 60) continue;
    drawStaticPlatform(ctx, p.x, p.y, p.w, p.h, p.kind, theme);
  }

  // Moving platforms
  for (const mp of world.movingPlatforms) {
    drawMovingPlatform(ctx, mp, theme);
  }

  // Crumble platforms
  for (const cp of world.crumblePlatforms) {
    drawCrumblePlatform(ctx, cp, theme, worldTime);
  }

  // Swinging Vines
  for (const v of world.vines) {
    drawSwingingVine(ctx, v, theme, worldTime);
  }

  // Thorns
  for (const th of stage.thorns) {
    drawThorns(ctx, th.x, th.y, th.w, th.h, roleLook(wk, 'hazard'), worldTime);
  }

  // Bouncy mushrooms
  for (const m of world.mushrooms) {
    drawMushroom(ctx, m, roleLook(wk, 'bounce'), worldTime);
  }

  // Checkpoint totems
  for (const cp of world.checkpoints) {
    drawCheckpoint(ctx, cp.x, cp.y, cp.reached, worldTime);
  }

  // Goal shrine (locked while boss is alive)
  const shrineLocked = Boolean(world.boss && world.boss.alive);
  drawGoalShrine(ctx, stage.goal.x, stage.goal.y, world.goalCleared, shrineLocked, worldTime);

  // Bananas
  for (const b of world.bananas) {
    if (!b.collected) {
      drawBanana(ctx, b.x, b.y, b.bunch, worldTime + b.bobOffset);
    }
  }

  // Hidden treasure
  if (world.treasure && !world.treasure.collected) drawTreasure(ctx, world.treasure, worldTime);

  // Secret rooms: covered with earth until found; the cracked trapdoor hints at them
  for (const room of world.secretRooms) drawSecretRoom(ctx, room, theme, worldTime);
  // Doors and their floor buttons, fans, falling rocks, swinging spike balls
  for (const d of world.doors) drawDoor(ctx, d, wk, worldTime);
  for (const f of world.fans) drawFan(ctx, f, wk, worldTime);
  for (const rk of world.fallRocks) drawFallRock(ctx, rk, wk, worldTime);
  for (const pd of world.pendulums) drawPendulum(ctx, pd, wk);
  for (const tc of world.torches) drawTorch(ctx, tc, worldTime);
  for (const f of world.fireflies) drawFirefly(ctx, f.x, f.y, worldTime + f.phase);
  for (const b of world.bubbles) drawAirBubble(ctx, b);
  for (const f of world.fish) drawFish(ctx, f, worldTime);
  for (const j of world.jellies) drawJelly(ctx, j, worldTime);

  // 2.5D: soft shadows on the ground under characters
  if (world.depth) {
    const solids = [
      ...stage.platforms,
      ...world.movingPlatforms,
      ...world.crumblePlatforms.filter((c) => c.state !== 'fallen'),
    ];
    const shadow = (cx: number, footY: number, width: number) => drawGroundShadow(ctx, solids, cx, footY, width);
    const m = world.monkey;
    shadow(m.x + m.w / 2, m.y + m.h, 30);
    for (const b of world.beetles) if (b.alive) shadow(b.x + b.w / 2, b.y + b.h, 30);
    for (const hh of world.hedgehogs) shadow(hh.x + hh.w / 2, hh.y + hh.h, 34);
    for (const c of world.coconuts) shadow(c.x + c.w / 2, c.y + c.h, 30);
    for (const sp of world.spiders) if (sp.alive) shadow(sp.x, sp.y + 14, 24);
    for (const bat of world.bats) if (bat.alive && bat.state !== 'hang') shadow(bat.x, bat.y + 10, 24);
    if (world.boss && world.boss.alive) shadow(world.boss.x + world.boss.w / 2, world.boss.y + world.boss.h, 70);
  }

  // Rolling spiked coconuts
  for (const c of world.coconuts) {
    drawRollingCoconut(ctx, c, roleLook(wk, 'roll'));
  }

  // Temple floor spikes
  for (const sp of world.spikes) drawSpikeTrap(ctx, sp, worldTime);

  // Beetles (and their world variants)
  for (const beetle of world.beetles) {
    if (beetle.alive || beetle.squashTimer > 0) {
      if (beetle.kind === 'frog') drawFrog(ctx, beetle);
      else if (beetle.kind === 'goat') drawGoat(ctx, beetle, worldTime);
      else if (beetle.kind === 'salamander') drawSalamander(ctx, beetle, worldTime);
      else if (beetle.kind === 'penguin') drawPenguin(ctx, beetle, worldTime);
      else if (beetle.kind === 'snail') drawSnail(ctx, beetle, worldTime);
      else if (beetle.kind === 'crab') drawCrab(ctx, beetle, worldTime);
      else drawBeetle(ctx, beetle);
    }
  }

  // Spiders, hedgehogs and bats
  for (const sp of world.spiders) {
    if (sp.alive || sp.squashTimer > 0) drawSpider(ctx, sp, worldTime, roleLook(wk, 'spider'));
  }
  for (const hh of world.hedgehogs) drawHedgehog(ctx, hh, roleLook(wk, 'spiky'), worldTime);
  for (const bat of world.bats) {
    if (bat.alive || bat.squashTimer > 0) drawBat(ctx, bat, roleLook(wk, 'bat'), worldTime);
  }

  // Toucans
  for (const toucan of world.toucans) {
    if (toucan.alive) {
      drawToucan(ctx, toucan, worldTime, roleLook(wk, 'fly'));
    }
  }

  // Gorilla Boss
  if (world.boss && (world.boss.alive || world.boss.defeatAnimTimer > 0)) {
    const sp = world.boss.species;
    if (sp === 'croc') drawCrocBoss(ctx, world.boss, worldTime);
    else if (sp === 'eagle' || sp === 'bee' || sp === 'bigbat') drawEagleBoss(ctx, world.boss, worldTime);
    else if (sp === 'octopus') drawOctopusBoss(ctx, world.boss, worldTime);
    else if (sp === 'golem') drawGolemBoss(ctx, world.boss, worldTime);
    else if (sp === 'serpent') drawSerpentBoss(ctx, world.boss, worldTime);
    else if (sp === 'mammoth') drawMammothBoss(ctx, world.boss, worldTime);
    else drawGorillaBoss(ctx, world.boss, worldTime);
  }

  // Boss shockwaves and coconut rain (warning markers on the ground first)
  for (const sw of world.shockwaves) drawShockwave(ctx, sw, worldTime);
  for (const hp of world.honeyPuddles) drawHoneyPuddle(ctx, hp, worldTime);
  for (const rc of world.rainCoconuts) drawRainCoconut(ctx, rc, worldTime);

  // Gorilla Boss Banana Projectiles
  for (const bb of world.bossBananas) {
    if (bb.active) {
      drawBossBanana(ctx, bb, worldTime);
    }
  }

  // Power-up orbs
  for (const pu of world.powerUps) {
    if (!pu.collected) drawPowerUp(ctx, pu, worldTime + pu.bobOffset);
  }

  // Ghost of the best run (time trial), drawn faint and cool-tinted behind the player
  if (world.ghost) {
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.filter = 'saturate(0.2) brightness(1.5) hue-rotate(160deg)';
    drawMonkey(ctx, world.ghost, worldTime);
    ctx.restore();
  }

  // Monkey hero, with power-up effects behind and in front
  drawMonkeyEffectsBack(ctx, world.monkey, world.effects, worldTime);
  drawMonkey(ctx, world.monkey, worldTime);
  drawMonkeyEffectsFront(ctx, world.monkey, world.effects, worldTime);
  // Water over everything below the surface, and the air left when diving
  if (world.waterY !== null) {
    drawWaterVolume(ctx, world.waterY, cameraX, viewW, stage.height, worldTime);
    if (world.air < 0.999) drawAirMeter(ctx, world.monkey.x + world.monkey.w / 2, world.monkey.y - 18, world.air, worldTime);
  }

  // Pooled particles
  for (const pt of world.particles) {
    if (!pt.active) continue;
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pt.rotation);
    ctx.fillStyle = pt.color;
    if (pt.shape === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size * 1.4, pt.size * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.shape === 'star') {
      drawMiniStar(ctx, 0, 0, pt.size * 1.3);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Floating score popups
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of world.floatingTexts) {
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 16px "JetBrains Mono", monospace';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(11, 29, 19, 0.85)';
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore(); // end camera transform

  // Dark caves: everything outside the lights goes black
  if (world.lights) drawDarkness(ctx, viewW, viewH, world.lights, cameraX - shakeX, cameraY - shakeY);

  // 6. Subtle foreground atmospheric dust motes
  drawWeather(ctx, viewW, viewH, cameraX, worldTime, theme);

  ctx.restore();
}

function drawParallaxRidge(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  color: string,
  yRatio: number,
  period: number,
  amp: number
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  const baseY = viewH * yRatio;
  ctx.moveTo(0, viewH);
  for (let x = 0; x <= viewW + 40; x += 40) {
    const wx = x + scrollX;
    const h = Math.sin(wx / period) * amp + Math.cos(wx / (period * 0.48)) * (amp * 0.45);
    ctx.lineTo(x, baseY + h);
  }
  ctx.lineTo(viewW, viewH);
  ctx.closePath();
  ctx.fill();
}

function drawMidgroundTrees(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  theme: StageDefinition['theme'],
  time: number
): void {
  const spacing = 310;
  const startIdx = Math.floor(scrollX / spacing) - 1;
  const endIdx = startIdx + Math.ceil(viewW / spacing) + 3;

  for (let i = startIdx; i <= endIdx; i++) {
    const screenX = i * spacing - scrollX;
    const trunkW = 36 + ((i * 37) % 24);
    ctx.fillStyle = theme.trunkColor + '99';
    ctx.fillRect(screenX, viewH * 0.12, trunkW, viewH * 0.88);

    // Foliage dome at top
    ctx.fillStyle = theme.canopyLeafDark + 'AA';
    ctx.beginPath();
    ctx.arc(screenX + trunkW * 0.5, viewH * 0.14, 78 + ((i * 19) % 26), 0, Math.PI * 2);
    ctx.fill();

    // Hanging vine
    const vineSway = Math.sin(time * 1.4 + i) * 7;
    ctx.strokeStyle = theme.canopyLeafLight + '99';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(screenX + trunkW + 48, 0);
    ctx.quadraticCurveTo(screenX + trunkW + 52 + vineSway, 110, screenX + trunkW + 45 + vineSway * 1.4, 210 + ((i * 29) % 70));
    ctx.stroke();
  }
}

function drawPlatformVines(
  ctx: CanvasRenderingContext2D,
  stage: StageDefinition,
  theme: StageDefinition['theme'],
  time: number
): void {
  ctx.strokeStyle = theme.canopyLeafLight + '88';
  ctx.lineWidth = 3;
  for (let i = 0; i < stage.platforms.length; i++) {
    const p = stage.platforms[i];
    if (p.h > 60) continue; // only floating boughs
    const vineX = p.x + p.w * 0.25;
    const sway = Math.sin(time * 1.8 + i) * 6;
    ctx.beginPath();
    ctx.moveTo(vineX, p.y + p.h);
    ctx.quadraticCurveTo(vineX + sway, p.y + p.h + 38, vineX + sway * 1.4, p.y + p.h + 72);
    ctx.stroke();
  }
}

/** How far the 2.5D top face recedes: right and up. */
const DEPTH_DX = 16;
const DEPTH_DY = 12;

function shadeHex(hex: string, f: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) return hex;
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${c((n >> 16) & 255)},${c((n >> 8) & 255)},${c(n & 255)})`;
}

/** Top face (receding) and right side face of a platform, drawn behind its front. */
function drawDepthFaces(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'earth' | 'wood' | 'stone',
  theme: StageDefinition['theme']
): void {
  const top = kind === 'wood' ? '#8A5A36' : shadeHex(theme.mossTop, 0.92);
  const topEdge = kind === 'wood' ? '#A0704A' : theme.mossHighlight;
  const side = kind === 'wood' ? '#3F2716' : shadeHex(theme.earthTrim, 0.75);
  ctx.save();
  // Right side face
  ctx.fillStyle = side;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y + h - DEPTH_DY);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  // Top face
  ctx.fillStyle = top;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w, y);
  ctx.closePath();
  ctx.fill();
  // Light back edge
  ctx.strokeStyle = topEdge;
  ctx.globalAlpha = 0.6;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + DEPTH_DX, y - DEPTH_DY);
  ctx.lineTo(x + w + DEPTH_DX, y - DEPTH_DY);
  ctx.stroke();
  ctx.restore();
}

/** Shadow on the first surface below (cx, footY); fades and shrinks with height. */
function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  solids: { x: number; y: number; w: number }[],
  cx: number,
  footY: number,
  width: number
): void {
  let groundY = Infinity;
  for (const s of solids) {
    if (cx < s.x || cx > s.x + s.w) continue;
    if (s.y >= footY - 4 && s.y < groundY) groundY = s.y;
  }
  if (groundY === Infinity) return;
  const height = groundY - footY;
  if (height > 320) return;
  const k = 1 - height / 320;
  ctx.save();
  ctx.globalAlpha = 0.32 * k;
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(cx + DEPTH_DX * 0.45, groundY - DEPTH_DY * 0.45, (width / 2) * (0.55 + 0.45 * k), 5 * (0.6 + 0.4 * k), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStaticPlatform(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: 'earth' | 'wood' | 'stone',
  theme: StageDefinition['theme']
): void {
  if (kind === 'wood') {
    // Timber bough bridge
    ctx.fillStyle = '#5C3A21';
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();

    // Wood grain highlight
    ctx.fillStyle = '#7C5030';
    roundRect(ctx, x + 3, y + 3, w - 6, 9, 4);
    ctx.fill();

    // Mossy top lip
    ctx.fillStyle = theme.mossTop;
    roundRect(ctx, x + 4, y - 2, w - 8, 9, 4);
    ctx.fill();
    ctx.fillStyle = theme.mossHighlight;
    ctx.fillRect(x + 12, y, w - 24, 3);

    // Rope bindings near ends
    ctx.fillStyle = '#D6B87C';
    ctx.fillRect(x + 18, y + 1, 6, h - 2);
    ctx.fillRect(x + w - 24, y + 1, 6, h - 2);
    return;
  }

  if (kind === 'stone') {
    // Carved ruin block
    ctx.fillStyle = theme.earthTrim;
    roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.fillStyle = theme.earthFill;
    roundRect(ctx, x + 3, y + 3, w - 6, h - 6, 4);
    ctx.fill();

    // Carved block seams
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let bx = x + 64; bx < x + w - 20; bx += 64) {
      ctx.beginPath();
      ctx.moveTo(bx, y + 8);
      ctx.lineTo(bx, y + Math.min(h - 6, 44));
      ctx.stroke();
    }

    // Lush moss cap
    ctx.fillStyle = theme.mossTop;
    roundRect(ctx, x - 2, y - 2, w + 4, 13, 5);
    ctx.fill();
    ctx.fillStyle = theme.mossHighlight;
    roundRect(ctx, x + 4, y, w - 8, 4, 2);
    ctx.fill();
    return;
  }

  // Earth cliff platform
  ctx.fillStyle = theme.earthTrim;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.fillStyle = theme.earthFill;
  roundRect(ctx, x + 4, y + 4, w - 8, h - 4, 8);
  ctx.fill();

  // Pebbles
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let px = x + 28; px < x + w - 28; px += 58) {
    ctx.beginPath();
    ctx.ellipse(px, y + 34 + ((px * 7) % 18), 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grassy moss top with overhangs
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, x - 3, y - 3, w + 6, 16, 7);
  ctx.fill();
  ctx.fillStyle = theme.mossHighlight;
  roundRect(ctx, x + 4, y, w - 8, 5, 3);
  ctx.fill();
  for (let tx = x + 14; tx < x + w - 16; tx += 28) {
    ctx.fillStyle = theme.mossTop;
    ctx.beginPath();
    ctx.arc(tx, y + 13, 6, 0, Math.PI);
    ctx.fill();
  }
}

function drawMovingPlatform(
  ctx: CanvasRenderingContext2D,
  mp: RuntimeMovingPlatform,
  theme: StageDefinition['theme']
): void {
  // Subtle guide rail dotted line
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.setLineDash([5, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mp.baseX + mp.w / 2, mp.baseY + mp.h / 2);
  ctx.lineTo(mp.baseX + mp.dx + mp.w / 2, mp.baseY + mp.dy + mp.h / 2);
  ctx.stroke();
  ctx.restore();

  const wk = roleLook(worldOfTheme(theme), 'raft');
  if (wk !== 'jungle') {
    drawWorldRaft(ctx, mp.x, mp.y, mp.w, mp.h, wk);
    return;
  }

  // Wooden raft platform with amber side markers
  ctx.fillStyle = '#4B2E1A';
  roundRect(ctx, mp.x, mp.y, mp.w, mp.h, 8);
  ctx.fill();
  ctx.fillStyle = '#8C5835';
  roundRect(ctx, mp.x + 3, mp.y + 3, mp.w - 6, mp.h - 8, 6);
  ctx.fill();
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, mp.x + 6, mp.y - 2, mp.w - 12, 7, 3);
  ctx.fill();

  // Glowing amber end pegs
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.arc(mp.x + 12, mp.y + mp.h / 2 + 1, 4, 0, Math.PI * 2);
  ctx.arc(mp.x + mp.w - 12, mp.y + mp.h / 2 + 1, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrumblePlatform(
  ctx: CanvasRenderingContext2D,
  cp: RuntimeCrumblePlatform,
  theme: StageDefinition['theme'],
  time: number
): void {
  if (cp.state === 'fallen' && cp.bridge) {
    // Snapped plank: only the ropes are left
    ctx.save();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cp.x, cp.y + 2);
    ctx.lineTo(cp.x + cp.w, cp.y + 2);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (cp.state === 'fallen') {
    // Faint outline showing where block will respawn
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 2;
    roundRect(ctx, cp.x, cp.y, cp.w, cp.h, 6);
    ctx.stroke();
    ctx.restore();
    return;
  }

  const jitterX = cp.state === 'shaking' ? Math.sin(time * 58) * 3.5 : 0;
  const jitterY = cp.state === 'shaking' ? Math.cos(time * 47) * 1.5 : 0;
  const x = cp.x + jitterX;
  const y = cp.y + jitterY;
  const wk = roleLook(worldOfTheme(theme), 'crumble');
  if (cp.bridge) {
    drawBridgePlank(ctx, x, y, cp.w, cp.state === 'shaking');
    return;
  }
  if (wk !== 'jungle') {
    drawWorldCrumble(ctx, x, y, cp.w, cp.h, wk, cp.state === 'shaking', time);
    return;
  }

  ctx.fillStyle = '#6B5B4D';
  roundRect(ctx, x, y, cp.w, cp.h, 6);
  ctx.fill();
  ctx.fillStyle = '#8A7665';
  roundRect(ctx, x + 3, y + 3, cp.w - 6, cp.h - 7, 4);
  ctx.fill();

  // Cracks
  ctx.strokeStyle = cp.state === 'shaking' ? '#FEF08A' : '#3E332B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + cp.w * 0.35, y + 4);
  ctx.lineTo(x + cp.w * 0.43, y + cp.h * 0.55);
  ctx.lineTo(x + cp.w * 0.37, y + cp.h - 3);
  ctx.moveTo(x + cp.w * 0.68, y + 4);
  ctx.lineTo(x + cp.w * 0.62, y + cp.h * 0.65);
  ctx.stroke();

  // Sparse moss spots
  ctx.fillStyle = theme.mossTop;
  roundRect(ctx, x + 5, y - 2, cp.w * 0.36, 6, 3);
  ctx.fill();
  roundRect(ctx, x + cp.w * 0.56, y - 2, cp.w * 0.34, 6, 3);
  ctx.fill();
}

function drawMushroom(ctx: CanvasRenderingContext2D, m: RuntimeMushroom, wk: WorldKey, time: number): void {
  const squash = m.bounceAnim > 0 ? Math.sin(m.bounceAnim * Math.PI) * 0.32 : 0;
  const capW = m.w * (1 + squash * 0.45);
  const capH = 16 * (1 - squash);
  const cx = m.x + m.w / 2;
  const baseY = m.y + m.h;
  if (wk !== 'jungle') {
    drawWorldBouncer(ctx, cx, baseY, capW, capH, squash, m.bounceAnim, wk, time);
    return;
  }

  // Stem
  ctx.fillStyle = '#FDE6C4';
  roundRect(ctx, cx - 9, baseY - 14, 18, 14, 4);
  ctx.fill();

  // Springy cap
  ctx.fillStyle = '#E11D48';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 12 - capH * 0.35, capW / 2, capH, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();

  // Cap rim
  ctx.fillStyle = '#BE123C';
  roundRect(ctx, cx - capW / 2, baseY - 14, capW, 5, 2.5);
  ctx.fill();

  // Cream spots
  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(cx - capW * 0.22, baseY - 16 - capH * 0.3, 4, 0, Math.PI * 2);
  ctx.arc(cx + capW * 0.05, baseY - 18 - capH * 0.45, 5, 0, Math.PI * 2);
  ctx.arc(cx + capW * 0.25, baseY - 15 - capH * 0.25, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawThorns(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey, time: number): void {
  if (wk !== 'jungle') {
    drawWorldHazard(ctx, x, y, w, h, wk, time);
    return;
  }
  const count = Math.max(3, Math.floor(w / 14));
  const step = w / count;

  // Dark bramble base
  ctx.fillStyle = '#2A181D';
  roundRect(ctx, x, y + h - 7, w, 7, 3);
  ctx.fill();

  for (let i = 0; i < count; i++) {
    const sx = x + i * step;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(sx + 1, y + h - 4);
    ctx.lineTo(sx + step / 2, y);
    ctx.lineTo(sx + step - 1, y + h - 4);
    ctx.closePath();
    ctx.fill();

    // Bright crimson thorn tip highlight for instant readability
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(sx + step * 0.34, y + h * 0.42);
    ctx.lineTo(sx + step / 2, y);
    ctx.lineTo(sx + step * 0.66, y + h * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBanana(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  bunch: boolean,
  time: number
): void {
  const bob = Math.sin(time * 4.2) * 4;
  ctx.save();
  ctx.translate(x, y + bob);

  // Warm glow
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, bunch ? 28 : 20);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, bunch ? 28 : 20, 0, Math.PI * 2);
  ctx.fill();

  if (bunch) {
    drawSingleBananaShape(ctx, -6, 2, -0.35, 0.92);
    drawSingleBananaShape(ctx, 6, 2, 0.25, 0.92);
    drawSingleBananaShape(ctx, 0, -2, -0.05, 1.0);
  } else {
    drawSingleBananaShape(ctx, 0, 0, Math.sin(time * 2.5) * 0.14, 1.0);
  }
  ctx.restore();
}

const POWER_UP_COLORS: Record<PowerUpKind, { core: string; rim: string; glow: string }> = {
  magnet: { core: '#F43F5E', rim: '#FFE4E6', glow: 'rgba(244, 63, 94, 0.45)' },
  shield: { core: '#38BDF8', rim: '#E0F2FE', glow: 'rgba(56, 189, 248, 0.45)' },
  speed: { core: '#F59E0B', rim: '#FEF3C7', glow: 'rgba(245, 158, 11, 0.5)' },
};

/** A floating glass orb with the power-up's icon inside. */
function drawPowerUp(ctx: CanvasRenderingContext2D, pu: RuntimePowerUp, time: number): void {
  const c = POWER_UP_COLORS[pu.kind];
  const bob = Math.sin(time * 3.4) * 5;
  const pulse = 1 + Math.sin(time * 6) * 0.06;
  ctx.save();
  ctx.translate(pu.x, pu.y + bob);

  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 38);
  glow.addColorStop(0, c.glow);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(pulse, pulse);
  // Orb body
  const body = ctx.createRadialGradient(-5, -6, 2, 0, 0, 19);
  body.addColorStop(0, c.rim);
  body.addColorStop(0.35, c.core);
  body.addColorStop(1, shade(c.core));
  ctx.fillStyle = body;
  ctx.strokeStyle = c.rim;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  drawPowerUpIcon(ctx, pu.kind, '#FFFFFF');

  // Glass highlight
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(-7, -9, 5, 3, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shade(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * 0.55);
  const g = Math.round(((n >> 8) & 255) * 0.55);
  const b = Math.round((n & 255) * 0.55);
  return `rgb(${r},${g},${b})`;
}

/** Icon centred on 0,0, about 20 px across. */
function drawPowerUpIcon(ctx: CanvasRenderingContext2D, kind: PowerUpKind, color: string): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'magnet') {
    // Horseshoe magnet
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.lineTo(-6, 1);
    ctx.arc(0, 1, 6, Math.PI, 0, true);
    ctx.lineTo(6, -8);
    ctx.stroke();
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(-8.5, -10, 5, 4);
    ctx.fillRect(3.5, -10, 5, 4);
  } else if (kind === 'shield') {
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, -6.5);
    ctx.quadraticCurveTo(8, 5, 0, 10);
    ctx.quadraticCurveTo(-8, 5, -8, -6.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4, -3.5);
    ctx.quadraticCurveTo(4, 3, 0, 5.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Lightning bolt
    ctx.beginPath();
    ctx.moveTo(2.5, -11);
    ctx.lineTo(-6.5, 1.5);
    ctx.lineTo(-0.5, 1.5);
    ctx.lineTo(-2.5, 11);
    ctx.lineTo(6.5, -1.5);
    ctx.lineTo(0.5, -1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Effects drawn behind the monkey: magnet field rings and speed after-images. */
function drawMonkeyEffectsBack(
  ctx: CanvasRenderingContext2D,
  m: MonkeyActor,
  fx: MonkeyEffects,
  time: number
): void {
  const cx = m.x + m.w / 2;
  const cy = m.y + m.h / 2;
  const blinkOff = fx.fading && Math.sin(time * 18) < 0;

  if (fx.magnet && !blinkOff) {
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const t = (time * 0.9 + i * 0.5) % 1;
      ctx.globalAlpha = (1 - t) * 0.35;
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, 30 + t * (MAGNET_RADIUS - 30), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (fx.speed && !blinkOff && Math.abs(m.vx) > 60) {
    ctx.save();
    const dir = Math.sign(m.vx);
    for (let i = 1; i <= 3; i++) {
      ctx.globalAlpha = 0.28 - i * 0.07;
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.ellipse(cx - dir * i * 14, cy, m.w * 0.55, m.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Wind streaks
    ctx.globalAlpha = 0.6;
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const y = m.y + 10 + i * 12;
      const off = ((time * 260 + i * 37) % 30) * dir;
      ctx.beginPath();
      ctx.moveTo(cx - dir * (26 + off), y);
      ctx.lineTo(cx - dir * (44 + off), y);
      ctx.stroke();
    }
    ctx.restore();
  }
}

/** Effects drawn over the monkey: the shield bubble. */
function drawMonkeyEffectsFront(
  ctx: CanvasRenderingContext2D,
  m: MonkeyActor,
  fx: MonkeyEffects,
  time: number
): void {
  if (!fx.shield) return;
  const cx = m.x + m.w / 2;
  const cy = m.y + m.h / 2;
  const r = 34 + Math.sin(time * 5) * 1.5;
  ctx.save();
  const fill = ctx.createRadialGradient(cx - 8, cy - 10, 4, cx, cy, r);
  fill.addColorStop(0, 'rgba(224, 242, 254, 0.08)');
  fill.addColorStop(0.75, 'rgba(56, 189, 248, 0.16)');
  fill.addColorStop(1, 'rgba(56, 189, 248, 0.42)');
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Moving shine
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const a = time * 1.6;
  ctx.arc(cx, cy, r - 5, a, a + 0.7);
  ctx.stroke();
  ctx.restore();
}

function drawSpider(ctx: CanvasRenderingContext2D, sp: RuntimeSpider, time: number, wk: WorldKey): void {
  if (wk === 'swamp') {
    drawSnake(ctx, sp, time);
    return;
  }
  const pal = {
    jungle: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    temple: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    mountains: ['#292524', '#78350F', '#D6A86B', '#FDE047'],
    volcano: ['#0C0A09', '#1C1917', '#F97316', '#FDE047'],
    ice: ['#334155', '#E0F2FE', '#38BDF8', '#1D4ED8'],
    swamp: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
    garden: ['#14532D', '#16A34A', '#BBF7D0', '#FDE047'],
    dark: ['#0F172A', '#1E1B4B', '#4ADE80', '#BEF264'],
    water: ['#1E1B2E', '#4C1D95', '#A78BFA', '#FDE047'],
  }[wk];
  ctx.save();
  // Silk thread from the anchor
  if (sp.alive) {
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.anchorY);
    ctx.lineTo(sp.x, sp.y - 10);
    ctx.stroke();
  }
  ctx.translate(sp.x, sp.y);
  if (!sp.alive) ctx.scale(1.4, 0.4);
  // Legs
  ctx.strokeStyle = pal[0];
  ctx.lineWidth = 2.5;
  const wiggle = Math.sin(time * 10 + sp.phase) * 2;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * 6, -2 + i * 4);
      ctx.quadraticCurveTo(side * 16, -8 + i * 5 + wiggle, side * 19, 4 + i * 4);
      ctx.stroke();
    }
  }
  // Body
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.ellipse(0, 2, 11, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.ellipse(0, 6, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = pal[3];
  ctx.beginPath();
  ctx.arc(-4, -4, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -4, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHedgehog(ctx: CanvasRenderingContext2D, hh: RuntimeHedgehog, wk: WorldKey, time: number): void {
  if (wk !== 'jungle') {
    drawWorldSpiky(ctx, hh, wk, time);
    return;
  }
  ctx.save();
  ctx.translate(hh.x + hh.w / 2, hh.y + hh.h);
  ctx.scale(hh.dir, 1);
  // Feet
  const step = Math.sin(hh.animPhase) * 2.5;
  ctx.fillStyle = '#3F2A1D';
  ctx.fillRect(-10, -4 + step * 0.3, 6, 4);
  ctx.fillRect(5, -4 - step * 0.3, 6, 4);
  // Spikes (danger: bright tips)
  ctx.fillStyle = '#57534E';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const bx = Math.cos(a) * 14;
    const by = -10 + Math.sin(a) * 12;
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 2);
    ctx.lineTo(Math.cos(a) * 24, -10 + Math.sin(a) * 21);
    ctx.lineTo(bx + 4, by + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#F87171';
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 23, -10 + Math.sin(a) * 20, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body
  ctx.fillStyle = '#78716C';
  ctx.beginPath();
  ctx.ellipse(0, -9, 16, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face
  ctx.fillStyle = '#E7D7C1';
  ctx.beginPath();
  ctx.ellipse(13, -7, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.arc(19, -7, 2, 0, Math.PI * 2);
  ctx.arc(13, -10, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBat(ctx: CanvasRenderingContext2D, bat: RuntimeBat, wk: WorldKey, time: number): void {
  if (wk === 'swamp') {
    drawMosquito(ctx, bat, time);
    return;
  }
  if (wk === 'garden') {
    drawWasp(ctx, bat, time);
    return;
  }
  const pal = {
    jungle: ['#312E81', '#1E1B4B', '#F87171'],
    temple: ['#312E81', '#1E1B4B', '#F87171'],
    mountains: ['#57534E', '#292524', '#FDE047'],
    volcano: ['#9A3412', '#1C1917', '#FDE047'],
    ice: ['#7DD3FC', '#E0F2FE', '#1D4ED8'],
    swamp: ['#312E81', '#1E1B4B', '#F87171'],
    garden: ['#312E81', '#1E1B4B', '#F87171'],
    dark: ['#1E1B4B', '#0F0D1E', '#FACC15'],
    water: ['#57534E', '#292524', '#FDE047'],
  }[wk];
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const hanging = bat.state === 'hang' && bat.alive;
  if (hanging) ctx.scale(1, -1);
  const flap = hanging ? 0.2 : Math.sin(bat.wingPhase) * 0.9;
  if (wk === 'volcano' && bat.alive) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.45)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-30, -30, 60, 60);
  }
  ctx.fillStyle = pal[0];
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-flap * 0.5);
    ctx.beginPath();
    ctx.moveTo(4, -2);
    ctx.quadraticCurveTo(16, -14, 26, -4);
    ctx.quadraticCurveTo(20, -2, 18, 4);
    ctx.quadraticCurveTo(12, 0, 4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -6);
  ctx.lineTo(-4, -13);
  ctx.lineTo(-1, -7);
  ctx.moveTo(6, -6);
  ctx.lineTo(4, -13);
  ctx.lineTo(1, -7);
  ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.arc(-3, -2, 1.8, 0, Math.PI * 2);
  ctx.arc(3, -2, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShockwave(ctx: CanvasRenderingContext2D, sw: RuntimeShockwave, time: number): void {
  if (sw.snow) {
    ctx.save();
    ctx.translate(sw.x, sw.floorY - 20);
    ctx.rotate(sw.x / 20);
    drawWorldRoller(ctx, 20, 'ice');
    ctx.restore();
    return;
  }
  const h = 26;
  ctx.save();
  ctx.translate(sw.x, sw.floorY);
  ctx.scale(sw.dir, 1);
  // Curling wave of dust and energy, leading edge to the front
  const flicker = 0.75 + Math.sin(time * 40 + sw.x * 0.05) * 0.15;
  const grad = ctx.createLinearGradient(-46, 0, 14, 0);
  grad.addColorStop(0, 'rgba(251, 146, 60, 0)');
  grad.addColorStop(0.6, `rgba(251, 146, 60, ${0.55 * flicker})`);
  grad.addColorStop(1, `rgba(254, 243, 199, ${0.95 * flicker})`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-46, 0);
  ctx.quadraticCurveTo(-10, -h * 0.4, 6, -h);
  ctx.quadraticCurveTo(16, -h * 0.55, 14, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 247, 237, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -h * 0.55);
  ctx.quadraticCurveTo(4, -h, 12, -h * 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawRainCoconut(ctx: CanvasRenderingContext2D, rc: RuntimeRainCoconut, time: number): void {
  // Ground marker: grows and blinks faster as the drop gets close
  const urgency = rc.warn > 0 ? 1 - Math.min(1, rc.warn / 0.9) : 1;
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.45 * urgency * (0.6 + 0.4 * Math.sin(time * (10 + urgency * 20)));
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.ellipse(rc.x, rc.floorY - 2, 12 + 14 * urgency, 4 + 2 * urgency, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (rc.warn > 0) return;
  if (rc.rock) {
    drawRock(ctx, rc.x, rc.y, 16, rc.rotation);
    return;
  }
  if (rc.honey) {
    ctx.save();
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rc.x, rc.y - 18);
    ctx.quadraticCurveTo(rc.x + 13, rc.y + 4, rc.x, rc.y + 12);
    ctx.quadraticCurveTo(rc.x - 13, rc.y + 4, rc.x, rc.y - 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(rc.x - 4, rc.y + 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (rc.ice) {
    // Falling icicle, point down
    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.95)';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rc.x - 9, rc.y - 22);
    ctx.lineTo(rc.x + 9, rc.y - 22);
    ctx.lineTo(rc.x, rc.y + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(rc.x - 4, rc.y - 20, 2, 18);
    ctx.restore();
    return;
  }
  // The falling coconut
  ctx.save();
  ctx.translate(rc.x, rc.y);
  ctx.rotate(rc.rotation);
  ctx.fillStyle = '#78350F';
  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FDE68A';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 13, Math.sin(a) * 13);
    ctx.lineTo(Math.cos(a + 0.18) * 20, Math.sin(a + 0.18) * 20);
    ctx.lineTo(Math.cos(a + 0.36) * 13, Math.sin(a + 0.36) * 13);
    ctx.fill();
  }
  ctx.restore();
}

function drawSingleBananaShape(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rot: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(rot);
  ctx.scale(scale, scale);

  // Banana crescent
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.quadraticCurveTo(6, -11, 11, 6);
  ctx.quadraticCurveTo(1, -2, -10, -7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Stem tip
  ctx.fillStyle = '#78350F';
  ctx.fillRect(-12, -9, 4, 4);

  // Shine highlight
  ctx.strokeStyle = '#FEF9C3';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-4, -5);
  ctx.quadraticCurveTo(4, -5, 7, 1);
  ctx.stroke();

  ctx.restore();
}

function drawBeetle(ctx: CanvasRenderingContext2D, b: RuntimeBeetle): void {
  ctx.save();
  const cx = b.x + b.w / 2;
  const footY = b.y + b.h;
  ctx.translate(cx, footY);

  if (!b.alive) {
    // Squashed pancake
    ctx.scale(1.35, 0.38);
  } else {
    ctx.scale(b.dir, 1);
  }

  // Scuttling legs
  const step = Math.sin(b.animPhase) * 3;
  ctx.strokeStyle = '#1E1B4B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-10, -4);
  ctx.lineTo(-13, step);
  ctx.moveTo(0, -4);
  ctx.lineTo(0, -step);
  ctx.moveTo(10, -4);
  ctx.lineTo(13, step);
  ctx.stroke();

  // Shell dome (a golden scarab in the temple)
  const scarab = b.kind === 'scarab';
  ctx.fillStyle = scarab ? '#CA8A04' : '#DC2626';
  ctx.beginPath();
  ctx.arc(0, -5, 16, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  // Dark shell rim & spots
  ctx.fillStyle = scarab ? '#713F12' : '#7F1D1D';
  ctx.fillRect(-16, -7, 32, 4);
  if (scarab) {
    ctx.fillRect(-1, -20, 2, 13);
  }
  ctx.fillStyle = scarab ? '#2DD4BF' : '#FCA5A5';
  ctx.beginPath();
  ctx.arc(-5, -13, 3, 0, Math.PI * 2);
  ctx.arc(4, -15, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(10, -10, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(11.5, -10, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Golden monkey idol on a little pedestal, glinting. */
function drawTreasure(ctx: CanvasRenderingContext2D, tr: RuntimeTreasure, time: number): void {
  const bob = Math.sin(time * 2.4) * 3;
  ctx.save();
  ctx.translate(tr.x, tr.y + bob);
  const glow = ctx.createRadialGradient(0, -4, 2, 0, -4, 30);
  glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-30, -34, 60, 60);
  // Pedestal
  ctx.fillStyle = '#A16207';
  ctx.fillRect(-11, 10, 22, 6);
  // Body and head
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#A16207';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 3, 9, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -9, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ears
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 8.5, -10, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Face
  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.ellipse(0, -7, 5, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#A16207';
  ctx.fillRect(-3, -11, 1.8, 1.8);
  ctx.fillRect(1.2, -11, 1.8, 1.8);
  // Glint
  const k = (time * 0.8) % 1;
  if (k < 0.3) {
    ctx.fillStyle = `rgba(255, 255, 255, ${1 - k / 0.3})`;
    drawMiniStar(ctx, 6, -14, 3.5);
    ctx.fill();
  }
  ctx.restore();
}

const SPIKE_CYCLE = 2.6;

function drawSpikeTrap(ctx: CanvasRenderingContext2D, sp: RuntimeSpikeTrap, time: number): void {
  // Height 0..1: hidden 0-1.2 s, rattling tips 1.2-1.6 s, up 1.6-2.6 s
  const t = sp.t % SPIKE_CYCLE;
  let k = 0;
  if (t >= 1.2 && t < 1.6) k = 0.18 + Math.sin(time * 60) * 0.05;
  else if (t >= 1.6) k = Math.min(1, (t - 1.6) / 0.08) * (t > 2.45 ? Math.max(0, (SPIKE_CYCLE - t) / 0.15) : 1);
  if (sp.fire) {
    drawGeyser(ctx, sp, k, t, time);
    return;
  }
  ctx.save();
  // Slot in the floor
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  if (sp.ice) ctx.fillStyle = 'rgba(14, 116, 144, 0.5)';
  ctx.fillRect(sp.x - 2, sp.y - 2, sp.w + 4, 4);
  if (k > 0) {
    const h = 24 * k;
    ctx.fillStyle = sp.ice ? '#BAE6FD' : '#D6D3D1';
    ctx.strokeStyle = sp.ice ? '#0284C7' : '#57534E';
    ctx.lineWidth = 1.5;
    const n = Math.max(2, Math.round(sp.w / 12));
    const sw = sp.w / n;
    for (let i = 0; i < n; i++) {
      ctx.beginPath();
      ctx.moveTo(sp.x + i * sw, sp.y);
      ctx.lineTo(sp.x + i * sw + sw / 2, sp.y - h);
      ctx.lineTo(sp.x + (i + 1) * sw, sp.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Volcano vent: glowing crack, sputters when about to blow, then a column of fire. */
function drawGeyser(ctx: CanvasRenderingContext2D, sp: RuntimeSpikeTrap, k: number, t: number, time: number): void {
  ctx.save();
  const cx = sp.x + sp.w / 2;
  // Glowing vent in the floor
  ctx.fillStyle = t >= 1.2 ? '#F97316' : 'rgba(249, 115, 22, 0.55)';
  ctx.fillRect(sp.x + 6, sp.y - 3, sp.w - 12, 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(sp.x + 2, sp.y - 1, sp.w - 4, 3);
  if (t >= 1.2 && t < 1.6) {
    // Sputtering sparks: warning
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 4; i++) {
      const ph = (time * 3 + i * 0.27) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.3 + time * 9) * 12, sp.y - 4 - ph * 22, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (k > 0.25) {
    const h = 64 * k;
    const g = ctx.createLinearGradient(0, sp.y - h, 0, sp.y);
    g.addColorStop(0, 'rgba(254, 240, 138, 0)');
    g.addColorStop(0.3, 'rgba(253, 186, 116, 0.9)');
    g.addColorStop(1, 'rgba(239, 68, 68, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(sp.x + 6, sp.y);
    for (let i = 0; i <= 6; i++) {
      const fx = sp.x + 6 + ((sp.w - 12) * i) / 6;
      const fy = sp.y - h * (0.75 + 0.25 * Math.sin(time * 18 + i * 1.7)) * (i % 2 === 0 ? 1 : 0.82);
      ctx.lineTo(fx, fy);
    }
    ctx.lineTo(sp.x + sp.w - 6, sp.y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Fire salamander: the volcano's ground patroller. */
function drawSalamander(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const step = Math.sin(b.animPhase) * 3;
  // Tail swish
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, -7);
  ctx.quadraticCurveTo(-20, -6 + Math.sin(time * 6) * 4, -27, -3);
  ctx.stroke();
  // Legs
  ctx.fillStyle = '#C2410C';
  ctx.fillRect(-9, -5, 4, 5 + step * 0.4);
  ctx.fillRect(6, -5, 4, 5 - step * 0.4);
  // Body
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(0, -9, 14, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Dark spots and a glowing back ridge
  ctx.fillStyle = '#1C1917';
  for (const [x, y] of [[-6, -11], [1, -13], [7, -10]]) {
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(254, 240, 138, ${0.6 + Math.sin(time * 8) * 0.3})`;
  ctx.fillRect(-8, -16, 14, 2);
  // Head
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(15, -10, 7, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(17, -12, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(17, -13.2, 1.2, 2.4);
  ctx.restore();
}

function drawFrog(ctx: CanvasRenderingContext2D, b: RuntimeBeetle): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const airborne = b.alive && b.y < b.baseY - 1;
  // Back legs: tucked on the ground, stretched in a hop
  ctx.fillStyle = '#15803D';
  if (airborne) {
    ctx.fillRect(-20, -8, 12, 5);
    ctx.fillRect(-26, -5, 8, 4);
  } else {
    ctx.beginPath();
    ctx.ellipse(-9, -6, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Body
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(0, -11, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BBF7D0';
  ctx.beginPath();
  ctx.ellipse(3, -6, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spots
  ctx.fillStyle = '#166534';
  ctx.beginPath();
  ctx.arc(-5, -15, 2.5, 0, Math.PI * 2);
  ctx.arc(-9, -10, 2, 0, Math.PI * 2);
  ctx.fill();
  // Eyes on top
  for (const ex of [4, 11]) {
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(ex, -20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex, -21, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(ex + 1, -21, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Front legs
  ctx.fillStyle = '#15803D';
  ctx.fillRect(7, -4, 4, 4);
  ctx.restore();
}

function drawGoat(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  const cx = b.x + b.w / 2;
  const footY = b.y + b.h;
  if (b.alive && b.mode === 'windup') {
    // Pawing the ground: dust and a warning arrow
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    dashedLine(ctx, cx, footY - 16, cx + b.dir * 150, footY - 16, `rgba(251, 146, 60, ${0.4 + pulse * 0.4})`);
  }
  ctx.translate(cx, footY);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const run = b.mode === 'charge' ? 3 : 1;
  const step = Math.sin(b.animPhase * run) * 3;
  // Legs
  ctx.fillStyle = '#57534E';
  ctx.fillRect(-13, -12, 5, 12 + step * 0.5);
  ctx.fillRect(-4, -12, 5, 12 - step * 0.5);
  ctx.fillRect(6, -12, 5, 12 + step * 0.5);
  ctx.fillRect(13, -12, 5, 12 - step * 0.5);
  // Shaggy body
  ctx.fillStyle = '#F5F5F4';
  ctx.beginPath();
  ctx.ellipse(0, -18, 19, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E7E5E4';
  ctx.fillRect(-14, -12, 28, 4);
  // Head (lowered when charging)
  const headY = b.mode === 'charge' || b.mode === 'windup' ? -16 : -24;
  ctx.fillStyle = '#F5F5F4';
  ctx.beginPath();
  ctx.ellipse(19, headY, 7, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  // Curled horns
  ctx.strokeStyle = '#78716C';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(15, headY - 4, 6, Math.PI * 1.1, Math.PI * 2.2);
  ctx.stroke();
  // Beard and eye
  ctx.fillStyle = '#D6D3D1';
  ctx.beginPath();
  ctx.moveTo(21, headY + 4);
  ctx.lineTo(24, headY + 11);
  ctx.lineTo(18, headY + 5);
  ctx.fill();
  ctx.fillStyle = b.mode === 'charge' ? '#DC2626' : '#0F172A';
  ctx.beginPath();
  ctx.arc(21, headY - 1, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToucan(ctx: CanvasRenderingContext2D, t: RuntimeToucan, time: number, wk: WorldKey): void {
  ctx.save();
  const cx = t.x + t.w / 2;
  const cy = t.y + t.h / 2;

  // Windup telegraph: dashed lane + pulsing warning ring before swooping
  if (t.state === 'windup') {
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    ctx.save();
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`;
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(t.homeX + t.direction * t.swoopDistance, cy);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = `rgba(249, 115, 22, ${0.65 + pulse * 0.35})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 24 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.translate(cx, cy);
  ctx.scale(t.direction, 1);
  if (wk !== 'jungle') {
    drawWorldFlyer(ctx, t, wk, time);
    ctx.restore();
    return;
  }

  // Wing flap
  const flap = Math.sin(t.wingPhase) * 10;
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.ellipse(-3, -6 - flap * 0.4, 15, 9, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bright yellow chest
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(7, 2, 7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iconic large toucan beak
  ctx.fillStyle = t.state === 'windup' ? '#EF4444' : '#F97316';
  ctx.beginPath();
  ctx.moveTo(10, -5);
  ctx.quadraticCurveTo(28, -4, 28, 4);
  ctx.lineTo(10, 5);
  ctx.closePath();
  ctx.fill();

  // Beak tip
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(26, 2, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Eye
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(7, -3, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(8, -3, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCheckpoint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  time: number
): void {
  ctx.save();
  // Stone base
  ctx.fillStyle = '#475569';
  roundRect(ctx, x - 16, y - 10, 32, 10, 4);
  ctx.fill();

  // Totem pole
  ctx.fillStyle = '#78350F';
  roundRect(ctx, x - 5, y - 64, 10, 56, 3);
  ctx.fill();

  // Fluttering banner
  const wave = Math.sin(time * 5) * 3;
  ctx.fillStyle = active ? '#10B981' : '#94A3B8';
  ctx.beginPath();
  ctx.moveTo(x + 4, y - 62);
  ctx.lineTo(x + 36, y - 54 + wave);
  ctx.lineTo(x + 4, y - 42);
  ctx.closePath();
  ctx.fill();

  // Carved sun emblem at top
  ctx.fillStyle = active ? '#FDE047' : '#CBD5E1';
  ctx.beginPath();
  ctx.arc(x, y - 68, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGoalShrine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cleared: boolean,
  locked: boolean,
  time: number
): void {
  ctx.save();
  // Carved archway pillars
  ctx.fillStyle = '#57534E';
  roundRect(ctx, x - 34, y - 84, 14, 84, 4);
  ctx.fill();
  roundRect(ctx, x + 20, y - 84, 14, 84, 4);
  ctx.fill();

  // Lintel beam
  ctx.fillStyle = '#78716C';
  roundRect(ctx, x - 42, y - 96, 84, 16, 6);
  ctx.fill();

  if (locked) {
    // Shimmering barrier across shrine until Gorilla Boss is defeated
    const pulse = 0.35 + Math.sin(time * 6) * 0.15;
    ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
    roundRect(ctx, x - 20, y - 80, 40, 80, 4);
    ctx.fill();
    ctx.strokeStyle = '#FB7185';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 62);
    ctx.lineTo(x + 16, y - 22);
    ctx.moveTo(x + 16, y - 62);
    ctx.lineTo(x - 16, y - 22);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Glowing golden crown banana totem floating inside arch
  const hover = Math.sin(time * 3.4) * 5;
  const glow = ctx.createRadialGradient(x, y - 46 + hover, 4, x, y - 46 + hover, 44);
  glow.addColorStop(0, cleared ? 'rgba(16, 185, 129, 0.75)' : 'rgba(250, 204, 21, 0.65)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y - 46 + hover, 44, 0, Math.PI * 2);
  ctx.fill();

  // Crown emblem
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 34 + hover);
  ctx.lineTo(x - 18, y - 54 + hover);
  ctx.lineTo(x - 8, y - 44 + hover);
  ctx.lineTo(x, y - 58 + hover);
  ctx.lineTo(x + 8, y - 44 + hover);
  ctx.lineTo(x + 18, y - 54 + hover);
  ctx.lineTo(x + 16, y - 34 + hover);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/** Fades and squashes a defeated boss; call after translating to its feet. */
function applyDefeatFade(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss): void {
  if (!boss.alive) {
    const fade = Math.max(0, boss.defeatAnimTimer / 0.8);
    ctx.globalAlpha = fade;
    ctx.scale(1.25 - fade * 0.25, fade);
  }
}

function dashedLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

// ---------------- Crocodile ----------------
function drawCrocBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const floor = boss.floorY;
  const flash = boss.hitFlashTimer > 0;
  const enraged = boss.phase2;
  const skin = flash ? '#FFFFFF' : enraged ? '#84CC16' : boss.mega ? '#4D7C0F' : '#65A30D';
  const belly = flash ? '#FFFFFF' : '#BEF264';
  const dark = '#1A2E05';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  ctx.save();

  // Murky pool across the arena
  ctx.fillStyle = 'rgba(22, 78, 72, 0.45)';
  ctx.fillRect(boss.arenaMinX, floor - 8, boss.arenaMaxX - boss.arenaMinX, 10);
  ctx.fillStyle = 'rgba(153, 246, 228, 0.35)';
  for (let x = boss.arenaMinX + ((time * 30) % 40); x < boss.arenaMaxX - 20; x += 40) {
    ctx.fillRect(x, floor - 8 + Math.sin(time * 3 + x * 0.05) * 1.5, 18, 2);
  }

  if (boss.alive && (boss.state === 'submerged' || boss.state === 'bubbles')) {
    const cx = boss.x + boss.w / 2;
    const headX = cx + boss.facing * boss.w * 0.32;
    // Ripples behind the swimming croc
    ctx.strokeStyle = 'rgba(204, 251, 241, 0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = ((time * 1.5 + i / 3) % 1) * 30;
      ctx.globalAlpha = 1 - r / 30;
      ctx.beginPath();
      ctx.ellipse(headX, floor - 6, 14 + r, 3 + r * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Eyes peeking out of the water
    for (const dx of [-10, 10]) {
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(headX + dx, floor - 9, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(headX + dx, floor - 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(headX + dx - 0.8, floor - 13, 1.6, 6);
    }
    if (boss.state === 'bubbles') {
      // Bubbles + red ring warn where the jaws will burst up
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(boss.targetX, floor - 4, 40 + pulse * 6, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(224, 255, 250, 0.85)';
      for (let i = 0; i < 6; i++) {
        const k = (time * 2.2 + i * 0.37) % 1;
        ctx.beginPath();
        ctx.arc(boss.targetX + Math.sin(i * 2.1) * 26, floor - 6 - k * 34, 2.5 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (boss.alive && boss.state === 'snap') {
    // Jaws burst straight up out of the water
    const x = boss.targetX;
    const top = boss.y - 30;
    const open = Math.max(0, Math.sin(Math.min(1, boss.timer / 0.55) * Math.PI)) * 0.5;
    ctx.translate(x, floor);
    ctx.fillStyle = skin;
    ctx.fillRect(-26, top - floor + 40, 52, floor - top - 40);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(0, top - floor + 44);
      ctx.rotate(side * open);
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.moveTo(side * 2, 0);
      ctx.lineTo(side * 26, 0);
      ctx.lineTo(side * 8, -70);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 4; i++) {
        const ty = -10 - i * 14;
        ctx.beginPath();
        ctx.moveTo(side * 3, ty);
        ctx.lineTo(side * -4, ty - 5);
        ctx.lineTo(side * 3, ty - 10);
        ctx.fill();
      }
      ctx.restore();
    }
    // Eyes on the snout so it reads as the croc
    for (const dx of [-12, 12]) {
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(dx, top - floor + 52, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(dx - 1, top - floor + 48, 2, 8);
    }
    ctx.fillStyle = 'rgba(204, 251, 241, 0.8)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(Math.cos(i) * 36, -6 - Math.abs(Math.sin(i * 3)) * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Lying on the surface (or sinking back): full croc seen from the side
  const cx = boss.x + boss.w / 2;
  ctx.translate(cx, boss.y + boss.h);
  if (boss.state === 'diving') ctx.globalAlpha = Math.max(0.2, 1 - boss.timer / 0.35);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  // Tail
  const sway = Math.sin(time * 4) * 6;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(-W * 0.3, -H * 0.7);
  ctx.quadraticCurveTo(-W * 0.55, -H * 0.5 + sway, -W * 0.72, -H * 0.2 + sway);
  ctx.lineTo(-W * 0.3, -H * 0.1);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.45, W * 0.33, H * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.12, W * 0.28, H * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Back scutes: the bounce target
  ctx.fillStyle = flash ? '#FFFFFF' : dark;
  for (let i = -3; i <= 3; i++) {
    const sx = -W * 0.05 + i * W * 0.08;
    ctx.beginPath();
    ctx.moveTo(sx - 6, -H * 0.85);
    ctx.lineTo(sx, -H * 1.05);
    ctx.lineTo(sx + 6, -H * 0.85);
    ctx.fill();
  }
  // Snout
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, -H * 0.75);
  ctx.lineTo(W * 0.52, -H * 0.5);
  ctx.lineTo(W * 0.52, -H * 0.2);
  ctx.lineTo(W * 0.2, -H * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W * 0.22, -H * 0.38);
  ctx.lineTo(W * 0.5, -H * 0.36);
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  for (let i = 0; i < 4; i++) {
    const tx = W * 0.26 + i * W * 0.06;
    ctx.beginPath();
    ctx.moveTo(tx, -H * 0.38);
    ctx.lineTo(tx + 3, -H * 0.28);
    ctx.lineTo(tx + 6, -H * 0.38);
    ctx.fill();
  }
  // Eye
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(W * 0.18, -H * 0.82, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = enraged ? '#DC2626' : dark;
  ctx.fillRect(W * 0.18 - 1, -H * 0.82 - 5, 2, 10);
  if (boss.mega) {
    // Mega: a bony crown on the head
    ctx.fillStyle = '#F5F5F4';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(W * 0.14 + dx - 4, -H * 0.92);
      ctx.lineTo(W * 0.14 + dx, -H * 1.12);
      ctx.lineTo(W * 0.14 + dx + 4, -H * 0.92);
      ctx.fill();
    }
  }
  // Legs
  ctx.fillStyle = skin;
  for (const lx of [-W * 0.22, W * 0.1]) ctx.fillRect(lx, -H * 0.18, 12, H * 0.18);
  ctx.restore();
}

// ---------------- Giant eagle ----------------
/** Queen bee (Climb world): flies like the eagle, rests on the ground after a sting dive. */
function drawHoneyPuddle(ctx: CanvasRenderingContext2D, p: RuntimeHoneyPuddle, time: number): void {
  ctx.save();
  ctx.globalAlpha = Math.min(1, p.life / 0.8);
  const cx = p.x + p.w / 2;
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(cx, p.y - 1, p.w / 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.ellipse(cx - 4, p.y - 3, p.w / 2 - 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // A slow bubble so it reads as sticky
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.arc(cx + Math.sin(time * 1.5 + p.x) * (p.w / 4), p.y - 4, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBeeBody(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const yellow = flash ? '#FFFFFF' : boss.phase2 ? '#FB923C' : '#FACC15';
  const black = flash ? '#E7E5E4' : '#1C1917';
  const cy = -H * 0.5;
  // Wings: a blur in flight, folded on the ground
  const buzz = grounded ? 0 : Math.sin(time * 70);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
  for (const [dx, a] of [[-W * 0.05, -0.5], [W * 0.08, -0.25]]) {
    ctx.save();
    ctx.translate(dx, cy - H * 0.25);
    ctx.rotate(a + (grounded ? 0.9 : buzz * 0.35));
    ctx.beginPath();
    ctx.ellipse(0, -H * 0.28, W * 0.14, H * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Striped abdomen with a stinger
  ctx.fillStyle = yellow;
  ctx.beginPath();
  ctx.ellipse(-W * 0.16, cy, W * 0.3, H * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(-W * 0.16, cy, W * 0.3, H * 0.3, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = black;
  for (const sx of [-0.32, -0.16, 0]) ctx.fillRect(W * sx - 5, cy - H * 0.32, 9, H * 0.64);
  ctx.restore();
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.moveTo(-W * 0.44, cy - 4);
  ctx.lineTo(-W * 0.58, cy + (boss.state === 'dive' ? 8 : 2));
  ctx.lineTo(-W * 0.44, cy + 5);
  ctx.fill();
  // Thorax and head
  ctx.fillStyle = flash ? '#FFFFFF' : '#78350F';
  ctx.beginPath();
  ctx.arc(W * 0.15, cy - 2, H * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = black;
  ctx.beginPath();
  ctx.arc(W * 0.32, cy - 4, H * 0.17, 0, Math.PI * 2);
  ctx.fill();
  // Antennae
  ctx.strokeStyle = black;
  ctx.lineWidth = 2;
  for (const s of [0, 6]) {
    ctx.beginPath();
    ctx.moveTo(W * 0.32 + s, cy - H * 0.18);
    ctx.quadraticCurveTo(W * 0.4 + s, cy - H * 0.5, W * 0.46 + s, cy - H * 0.45);
    ctx.stroke();
  }
  // Big eye
  ctx.fillStyle = boss.phase2 ? '#DC2626' : '#F8FAFC';
  ctx.beginPath();
  ctx.arc(W * 0.37, cy - 6, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.strokeStyle = black;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(W * (0.05 + i * 0.1), cy + H * 0.12);
    ctx.lineTo(W * (0.02 + i * 0.1), grounded ? 0 : cy + H * 0.36);
    ctx.stroke();
  }
  if (boss.mega) {
    // Queen's crown
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W * 0.24, cy - H * 0.3);
    ctx.lineTo(W * 0.24, cy - H * 0.48);
    ctx.lineTo(W * 0.3, cy - H * 0.38);
    ctx.lineTo(W * 0.34, cy - H * 0.52);
    ctx.lineTo(W * 0.38, cy - H * 0.38);
    ctx.lineTo(W * 0.44, cy - H * 0.48);
    ctx.lineTo(W * 0.44, cy - H * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawEagleBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const feather = flash ? '#FFFFFF' : boss.phase2 ? '#7C2D12' : boss.mega ? '#292524' : '#57361F';
  const wingTip = flash ? '#FFFFFF' : '#1C1917';
  const head = flash ? '#FFFFFF' : '#FAFAF9';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const cx = boss.x + boss.w / 2;
  ctx.save();

  if (boss.alive && boss.state === 'diveWindup' && boss.species === 'bee') {
    // The stinger dash: a line along the floor to the far edge
    const y = boss.floorY - boss.h / 2;
    const end = boss.vx > 0 ? boss.arenaMaxX : boss.arenaMinX;
    dashedLine(ctx, cx, y, end, y, `rgba(248, 113, 113, ${0.45 + pulse * 0.45})`);
  } else if (boss.alive && boss.state === 'diveWindup' && boss.species === 'bigbat') {
    // The swoop: a dashed arc down over the monkey and on to the landing spot
    ctx.save();
    ctx.setLineDash([10, 9]);
    ctx.strokeStyle = `rgba(196, 181, 253, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) {
      const [x, y] = swoopPoint(boss.vx, boss.targetX, boss.targetY - boss.w / 2, boss.homeY - 20, boss.floorY - SWOOP_CLEARANCE - boss.h, boss.floorY - boss.h, k / 24);
      if (k === 0) ctx.moveTo(x + boss.w / 2, y + boss.h / 2);
      else ctx.lineTo(x + boss.w / 2, y + boss.h / 2);
    }
    ctx.stroke();
    ctx.restore();
  } else if (boss.alive && boss.state === 'diveWindup') {
    // Where it will strike
    const tx = boss.targetX + boss.w / 2;
    dashedLine(ctx, cx, boss.y + boss.h / 2, tx, boss.floorY - 10, `rgba(248, 113, 113, ${0.45 + pulse * 0.45})`);
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(tx, boss.floorY - 4, 48 + pulse * 6, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (boss.alive && boss.state === 'gust' && boss.species === 'bigbat') {
    // Screech: rings of sound spreading out from the bat
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const k = (time * 1.4 + i * 0.25) % 1;
      ctx.strokeStyle = `rgba(196, 181, 253, ${0.8 * (1 - k)})`;
      ctx.beginPath();
      ctx.arc(cx, boss.y + boss.h / 2, 30 + k * 360, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (boss.alive && boss.state === 'gust') {
    // Wind streaks blowing outward from under the eagle
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.7)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const k = (time * 1.8 + i * 0.17) % 1;
      const x = cx + side * (40 + k * 320);
      const y = boss.floorY - 20 - ((i * 37) % 120);
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + side * 34, y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Shadow on the ground shows where it is
  if (boss.alive) {
    const hgt = Math.max(0, boss.floorY - (boss.y + boss.h));
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 - Math.min(0.18, hgt / 1500)})`;
    ctx.beginPath();
    ctx.ellipse(cx, boss.floorY - 2, boss.w * 0.45 * (1 - Math.min(0.5, hgt / 800)), 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  if (boss.species === 'bee') {
    drawBeeBody(ctx, boss, time);
    ctx.restore();
    return;
  }
  if (boss.species === 'bigbat') {
    drawBigBatBody(ctx, boss, time);
    ctx.restore();
    return;
  }
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const diving = boss.state === 'dive';

  // Wings
  const flap = grounded ? 0.15 : diving ? -1.1 : Math.sin(time * (boss.state === 'gust' ? 22 : 9)) * 0.6;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(-W * 0.05, -H * 0.62);
    ctx.scale(side, 1);
    ctx.rotate(-flap);
    const span = grounded ? W * 0.45 : diving ? W * 0.5 : W * 0.85;
    ctx.fillStyle = feather;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(span * 0.5, -H * 0.45, span, -H * 0.2);
    ctx.lineTo(span * 0.85, -H * 0.05);
    ctx.lineTo(span * 0.7, H * 0.02);
    ctx.lineTo(span * 0.5, H * 0.05);
    ctx.quadraticCurveTo(span * 0.2, H * 0.15, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = wingTip;
    ctx.beginPath();
    ctx.moveTo(span * 0.75, -H * 0.28);
    ctx.lineTo(span, -H * 0.2);
    ctx.lineTo(span * 0.85, -H * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Tail
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.moveTo(-W * 0.3, -H * 0.55);
  ctx.lineTo(-W * 0.52, -H * 0.4);
  ctx.lineTo(-W * 0.5, -H * 0.25);
  ctx.lineTo(-W * 0.28, -H * 0.38);
  ctx.closePath();
  ctx.fill();
  // Body
  ctx.fillStyle = feather;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.5, W * 0.3, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head and beak
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(W * 0.24, -H * 0.78, H * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(W * 0.36, -H * 0.86);
  ctx.quadraticCurveTo(W * 0.52, -H * 0.84, W * 0.48, -H * 0.66);
  ctx.lineTo(W * 0.36, -H * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = boss.phase2 ? '#DC2626' : '#1C1917';
  ctx.beginPath();
  ctx.arc(W * 0.28, -H * 0.82, 3, 0, Math.PI * 2);
  ctx.fill();
  // Angry brow
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(W * 0.2, -H * 0.94);
  ctx.lineTo(W * 0.33, -H * 0.88);
  ctx.stroke();
  if (boss.mega) {
    // Mega: golden crest feathers
    ctx.fillStyle = '#FACC15';
    for (const a of [-0.5, -0.2, 0.1]) {
      ctx.save();
      ctx.translate(W * 0.16, -H * 0.94);
      ctx.rotate(a - 0.6);
      ctx.fillRect(-2, -18, 4, 18);
      ctx.restore();
    }
  }
  // Talons
  ctx.fillStyle = flash ? '#FFFFFF' : '#F59E0B';
  for (const lx of [-W * 0.12, W * 0.04]) {
    ctx.fillRect(lx, -H * 0.2, 5, H * 0.2);
    ctx.fillRect(lx - 4, -3, 13, 3);
  }
  ctx.restore();
}

// ---------------- Stone giant ----------------
function drawGolemBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const stone = flash ? '#FFFFFF' : boss.phase2 ? '#8A6F64' : boss.mega ? '#6B6560' : '#8C857D';
  const stoneDark = flash ? '#E7E5E4' : '#4A4541';
  const moss = '#4D7C0F';
  const glow = boss.phase2 ? '#F87171' : '#22D3EE';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const floor = boss.floorY;
  ctx.save();

  // Pillars: glowing cracks as a warning, then stone columns
  for (const w of boss.walls) {
    if (w.warn > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.25 + pulse * 0.25})`;
      ctx.fillRect(w.x - 4, floor - 6, w.w + 8, 6);
      ctx.strokeStyle = `rgba(254, 202, 202, ${0.6 + pulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w.x, floor - 2);
      ctx.lineTo(w.x + w.w * 0.3, floor - 5);
      ctx.lineTo(w.x + w.w * 0.55, floor - 1);
      ctx.lineTo(w.x + w.w, floor - 4);
      ctx.stroke();
      continue;
    }
    if (w.h <= 0) continue;
    ctx.fillStyle = stoneDark;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#8C857D';
    ctx.fillRect(w.x + 4, w.y + 4, w.w - 8, w.h - 4);
    ctx.fillStyle = stoneDark;
    for (let yy = w.y + 28; yy < floor - 6; yy += 30) ctx.fillRect(w.x + 4, yy, w.w - 8, 3);
    ctx.fillStyle = moss;
    ctx.fillRect(w.x, w.y, w.w, 5);
  }

  const cx = boss.x + boss.w / 2;
  if (boss.alive && boss.state === 'slamWindup') {
    // Both sides of the giant: the shockwaves start here
    ctx.strokeStyle = `rgba(248, 113, 113, ${0.5 + pulse * 0.45})`;
    ctx.lineWidth = 3.5;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + side * (boss.w * 0.7), floor - 4, 30 + pulse * 6, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (boss.alive && boss.state === 'rollWindup') {
    dashedLine(ctx, cx, floor - 30, cx + boss.facing * 260, floor - 30, `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`);
  }

  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const vulnerable = boss.alive && boss.state === 'stuck';
  const crystal = (x: number, y: number, size: number) => {
    ctx.fillStyle = vulnerable ? glow : '#64748B';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.5, y - 4);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x - size * 0.5, y - 4);
    ctx.closePath();
    ctx.fill();
    if (vulnerable) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 + pulse * 0.5})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
  };

  const rolling = boss.state === 'roll' || (boss.state === 'rollWindup' && boss.timer > 0.25);
  if (rolling) {
    // Curled up into a boulder
    const r = W * 0.5;
    ctx.save();
    ctx.translate(0, -r);
    ctx.rotate(boss.state === 'roll' ? (boss.x / r) * boss.facing : Math.sin(time * 30) * 0.08);
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stone;
    ctx.beginPath();
    ctx.arc(0, 0, r - 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = stoneDark;
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
      ctx.lineTo(Math.cos(a + 0.3) * (r - 5), Math.sin(a + 0.3) * (r - 5));
      ctx.stroke();
    }
    ctx.fillStyle = moss;
    ctx.beginPath();
    ctx.arc(0, 0, r - 2, -0.6, 0.6);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
    ctx.restore();
    return;
  }

  const walking = boss.alive && boss.state === 'idle';
  const step = walking ? Math.sin(time * 7) : 0;
  const bob = walking ? Math.abs(step) * 3 : 0;

  // Legs
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.34, -H * 0.3 - step * 3, W * 0.26, H * 0.3 + step * 3);
  ctx.fillRect(W * 0.08, -H * 0.3 + step * 3, W * 0.26, H * 0.3 - step * 3);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.31, -H * 0.27 - step * 3, W * 0.2, H * 0.24);
  ctx.fillRect(W * 0.11, -H * 0.27 + step * 3, W * 0.2, H * 0.24);

  ctx.translate(0, -bob);
  // Arms: hand positions by state
  let hand: [number, number];
  const st = boss.state;
  if (st === 'slamWindup') hand = [W * 0.3, -H * 1.15 - Math.min(1, boss.timer / 0.3) * 10];
  else if (st === 'stuck' || st === 'slam' || st === 'walls') hand = [W * 0.66, -10];
  else if (st === 'boulderWindup' || st === 'rain') hand = [W * 0.12, -H * 1.12];
  else hand = [W * 0.52, -H * 0.32 + step * 6];
  const shoulderY = -H * 0.74;
  // Back arm first (darker), then the body, then the front arm
  ctx.strokeStyle = stoneDark;
  ctx.lineCap = 'round';
  ctx.lineWidth = W * 0.2;
  ctx.beginPath();
  ctx.moveTo(-W * 0.36, shoulderY);
  ctx.lineTo(-hand[0], hand[1]);
  ctx.stroke();
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-hand[0] - W * 0.14, hand[1] - W * 0.12, W * 0.28, W * 0.26);

  // Torso
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.44, -H * 0.88, W * 0.88, H * 0.62);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.4, -H * 0.85, W * 0.8, H * 0.56);
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.4, -H * 0.6, W * 0.8, 3);
  ctx.fillRect(-1.5, -H * 0.85, 3, H * 0.25);
  // Glowing rune on the chest
  ctx.fillStyle = glow;
  ctx.globalAlpha *= 0.6 + Math.sin(time * 3) * 0.25;
  ctx.fillRect(-W * 0.08, -H * 0.5, W * 0.16, 4);
  ctx.fillRect(-2, -H * 0.56, 4, H * 0.12);
  ctx.globalAlpha = boss.alive ? 1 : Math.max(0, boss.defeatAnimTimer / 0.8);
  ctx.fillStyle = moss;
  ctx.fillRect(-W * 0.44, -H * 0.88, W * 0.88, 5);
  ctx.fillRect(-W * 0.3, -H * 0.88, 6, 26);

  // Head, set a little forward
  ctx.fillStyle = stoneDark;
  ctx.fillRect(-W * 0.18, -H, W * 0.42, H * 0.16);
  ctx.fillStyle = stone;
  ctx.fillRect(-W * 0.15, -H + 3, W * 0.36, H * 0.13);
  ctx.fillStyle = glow;
  const eyeH = boss.phase2 || st === 'slamWindup' || st === 'rollWindup' ? 4 : 6;
  ctx.fillRect(W * 0.02, -H * 0.93, W * 0.07, eyeH);
  ctx.fillRect(W * 0.13, -H * 0.93, W * 0.07, eyeH);
  // Crystal on the head: the weak spot, glowing only while it is stuck
  crystal(W * 0.03, -H, boss.mega ? 30 : 24);
  if (boss.mega) {
    ctx.fillStyle = stoneDark;
    for (const dx of [-W * 0.18, W * 0.22]) {
      ctx.beginPath();
      ctx.moveTo(dx - 6, -H);
      ctx.lineTo(dx + (dx < 0 ? -10 : 10), -H - 22);
      ctx.lineTo(dx + 6, -H);
      ctx.fill();
    }
  }

  // Front arm
  ctx.strokeStyle = stone;
  ctx.lineWidth = W * 0.2;
  ctx.beginPath();
  ctx.moveTo(W * 0.36, shoulderY);
  ctx.lineTo(hand[0], hand[1]);
  ctx.stroke();
  ctx.fillStyle = stone;
  ctx.fillRect(hand[0] - W * 0.14, hand[1] - W * 0.12, W * 0.28, W * 0.26);
  ctx.fillStyle = stoneDark;
  ctx.fillRect(hand[0] - W * 0.14, hand[1] + W * 0.02, W * 0.28, 3);
  if (st === 'boulderWindup') {
    // The rock it is about to throw
    ctx.restore();
    ctx.save();
    drawRock(ctx, cx, boss.y - 26, 20, time * 2);
  }
  if (vulnerable) {
    // Dizzy stars over the stuck giant
    ctx.restore();
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 28, boss.y - 40 + Math.sin(a) * 7, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------- Mammoth ----------------
function drawMammothBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const fur = flash ? '#FFFFFF' : boss.phase2 ? '#7C2D12' : boss.mega ? '#44291A' : '#6B4423';
  const furDark = flash ? '#E7E5E4' : '#3B2414';
  const tusk = '#FEF3C7';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const st = boss.state;
  const cx = boss.x + boss.w / 2;
  ctx.save();
  if (boss.alive && st === 'chargeWindup') {
    dashedLine(ctx, cx, boss.floorY - 40, cx + boss.facing * 280, boss.floorY - 40, `rgba(56, 189, 248, ${0.45 + pulse * 0.4})`);
  }
  ctx.translate(cx, boss.y + boss.h);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const running = st === 'charge';
  const step = running ? Math.sin(time * 22) : st === 'idle' ? Math.sin(time * 6) * 0.5 : 0;
  // Rearing up for the stomp
  if (st === 'slamWindup') ctx.rotate(-Math.min(1, boss.timer / 0.4) * 0.28);
  // Legs
  ctx.fillStyle = furDark;
  for (const [lx, ph] of [[-W * 0.36, 0], [-W * 0.2, Math.PI], [W * 0.12, Math.PI], [W * 0.28, 0]]) {
    const lift = Math.max(0, Math.sin(time * 22 + ph)) * (running ? 8 : 0) + step * 2;
    ctx.fillRect(lx, -H * 0.38 - lift, W * 0.13, H * 0.38 + lift * 0.4);
  }
  // Body: a big shaggy mound
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(-W * 0.05, -H * 0.58, W * 0.46, H * 0.36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-W * 0.1, -H * 0.82, H * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // Fur strands along the bottom
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const x = -W * 0.45 + i * W * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, -H * 0.32);
    ctx.lineTo(x + 2 + Math.sin(time * 4 + i) * 2, -H * 0.2);
    ctx.stroke();
  }
  // Snow on the back
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(-W * 0.1, -H * 0.92, W * 0.2, H * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(W * 0.36, -H * 0.66, W * 0.17, H * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ear
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.ellipse(W * 0.26, -H * 0.66, W * 0.07, H * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Trunk: hangs, swings in a charge, raised with a snowball
  ctx.strokeStyle = fur;
  ctx.lineWidth = W * 0.08;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.45, -H * 0.58);
  if (st === 'boulderWindup') {
    ctx.quadraticCurveTo(W * 0.62, -H * 0.8, W * 0.52, -H * 1.0);
  } else {
    const sw = running ? Math.sin(time * 18) * 6 : Math.sin(time * 2) * 3;
    ctx.quadraticCurveTo(W * 0.58, -H * 0.4, W * 0.5 + sw, -H * 0.12);
  }
  ctx.stroke();
  if (st === 'boulderWindup') {
    ctx.save();
    ctx.translate(W * 0.52, -H * 1.12);
    drawWorldRoller(ctx, 18, 'ice');
    ctx.restore();
  }
  // Tusks
  ctx.strokeStyle = flash ? '#FFFFFF' : tusk;
  ctx.lineWidth = boss.mega ? 7 : 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.4, -H * 0.5);
  ctx.quadraticCurveTo(W * 0.62, -H * 0.34, W * 0.66, -H * 0.62);
  ctx.stroke();
  // Eye
  const dazed = st === 'stuck';
  ctx.fillStyle = '#0F172A';
  if (dazed) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0F172A';
    ctx.beginPath();
    ctx.moveTo(W * 0.37, -H * 0.76);
    ctx.lineTo(W * 0.43, -H * 0.7);
    ctx.moveTo(W * 0.43, -H * 0.76);
    ctx.lineTo(W * 0.37, -H * 0.7);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(W * 0.4, -H * 0.73, 3.5, 0, Math.PI * 2);
    ctx.fill();
    if (boss.phase2 || st === 'chargeWindup') {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(W * 0.34, -H * 0.82);
      ctx.lineTo(W * 0.45, -H * 0.78);
      ctx.stroke();
    }
  }
  if (boss.mega) {
    // Mega: an ice crown
    ctx.fillStyle = '#7DD3FC';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(W * 0.34 + dx - 4, -H * 0.86);
      ctx.lineTo(W * 0.34 + dx, -H * 1.02);
      ctx.lineTo(W * 0.34 + dx + 4, -H * 0.86);
      ctx.fill();
    }
  }
  if (st === 'chargeWindup' && boss.alive) {
    // Steamy breath
    ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(W * 0.56 + ph * 20, -H * 0.2 - ph * 10, 4 + ph * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  if (dazed && boss.alive) {
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + boss.facing * boss.w * 0.3 + Math.cos(a) * 24, boss.y - 10 + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// ---------------- Fire serpent ----------------
/** Body segments trailing the head along the arc, and their spacing (arc fraction). */
export const SERPENT_SEGMENTS = 11;
export const SERPENT_SEG_STEP = 0.032;
/** Where the serpent's head is during an arc (k 0..1), and its arc height. */
export function serpentArcPoint(boss: RuntimeGorillaBoss, k: number): { x: number; y: number } {
  const x = boss.targetX + (boss.targetY - boss.targetX) * k;
  const h = boss.mega ? 270 : 235;
  return { x, y: boss.floorY - 16 - 4 * h * k * (1 - k) };
}

function drawSerpentBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const floor = boss.floorY;
  const flash = boss.hitFlashTimer > 0;
  const scale = flash ? '#FFFFFF' : boss.phase2 ? '#DC2626' : boss.mega ? '#B91C1C' : '#EA580C';
  const belly = flash ? '#FFFFFF' : '#FDE68A';
  const dark = '#1C1917';
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  ctx.save();

  // Flame pillars (level 2+)
  for (const w of boss.walls) {
    if (w.warn > 0) {
      ctx.fillStyle = `rgba(249, 115, 22, ${0.3 + pulse * 0.3})`;
      ctx.fillRect(w.x, floor - 5, w.w, 5);
      continue;
    }
    if (w.h <= 2) continue;
    const g = ctx.createLinearGradient(0, w.y, 0, floor);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.2)');
    g.addColorStop(0.35, 'rgba(251, 146, 60, 0.9)');
    g.addColorStop(1, 'rgba(220, 38, 38, 0.95)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(w.x, floor);
    for (let i = 0; i <= 4; i++) {
      ctx.lineTo(w.x + (w.w * i) / 4, w.y + (i % 2 === 0 ? 0 : 14) + Math.sin(time * 16 + i) * 5);
    }
    ctx.lineTo(w.x + w.w, floor);
    ctx.closePath();
    ctx.fill();
  }

  // Lava seam across the arena floor
  ctx.fillStyle = `rgba(249, 115, 22, ${0.35 + Math.sin(time * 2) * 0.1})`;
  ctx.fillRect(boss.arenaMinX, floor - 3, boss.arenaMaxX - boss.arenaMinX, 3);

  const st = boss.state;
  if (boss.alive && (st === 'burrow' || st === 'erupt')) {
    // Underground: a glowing bulge travels under the floor
    const cx = st === 'erupt' ? boss.targetX : boss.x + boss.w / 2;
    ctx.fillStyle = 'rgba(253, 186, 116, 0.85)';
    for (let i = 0; i < 5; i++) {
      const ph = (time * 2.5 + i * 0.2) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2.1) * 20, floor - 4 - ph * 16, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(cx, floor - 2, 30, 5, 0, Math.PI, 0);
    ctx.fill();
    if (st === 'erupt') {
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, floor - 4, 44 + pulse * 6, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Where it will land
      dashedLine(ctx, cx, floor - 30, boss.targetY, floor - 30, `rgba(251, 146, 60, ${0.35 + pulse * 0.35})`);
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + pulse * 0.35})`;
      ctx.beginPath();
      ctx.ellipse(boss.targetY, floor - 4, 36, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const head = (x: number, y: number, dir: number, open: number, r: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir, 1);
    ctx.fillStyle = scale;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    // Jaw
    ctx.fillStyle = scale;
    ctx.beginPath();
    ctx.moveTo(r * 0.2, r * 0.25);
    ctx.lineTo(r * 1.5, r * 0.25 + open * r);
    ctx.lineTo(r * 0.2, r * 0.75);
    ctx.fill();
    if (open > 0.15) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(r * 1.1, r * 0.3 + open * r * 0.4, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flame crest
    ctx.fillStyle = flash ? '#FFFFFF' : '#FACC15';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.8 + i * r * 0.45, -r * 0.6);
      ctx.lineTo(-r * 0.6 + i * r * 0.45, -r * (1.4 + (boss.mega ? 0.4 : 0)) + Math.sin(time * 12 + i) * 3);
      ctx.lineTo(-r * 0.4 + i * r * 0.45, -r * 0.6);
      ctx.fill();
    }
    // Eye
    ctx.fillStyle = st === 'rest' ? dark : '#FEF08A';
    if (st === 'rest') ctx.fillRect(r * 0.2, -r * 0.3, r * 0.5, 2.5);
    else {
      ctx.beginPath();
      ctx.arc(r * 0.45, -r * 0.2, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = dark;
      ctx.fillRect(r * 0.42, -r * 0.4, 2, r * 0.4);
    }
    ctx.restore();
  };

  if (boss.alive && st === 'arc') {
    // Flying out of the lava in an arc: body segments follow the head along the path
    const k = Math.min(1, boss.timer / Math.max(0.01, boss.homeY));
    const dir = boss.targetY >= boss.targetX ? 1 : -1;
    const segs = boss.mega ? SERPENT_SEGMENTS + 3 : SERPENT_SEGMENTS;
    for (let j = segs; j >= 1; j--) {
      const kj = k - j * SERPENT_SEG_STEP;
      if (kj <= 0) continue;
      const p = serpentArcPoint(boss, kj);
      const r = 18 - j * 0.6;
      ctx.fillStyle = j % 2 === 0 ? scale : '#C2410C';
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.arc(p.x, p.y + r * 0.4, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    const p = serpentArcPoint(boss, k);
    head(p.x, p.y, dir, 0.5, 19);
    // Lava splash at the launch hole
    ctx.fillStyle = 'rgba(249, 115, 22, 0.7)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(boss.targetX + Math.cos(i) * 24, floor - 6 - Math.abs(Math.sin(i * 2 + time * 6)) * 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Lying on the ground (rest / spit / hurt / defeated): a long wavy body, head at the facing end
  const cx = boss.x + boss.w / 2;
  ctx.translate(cx, floor);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const n = boss.mega ? 9 : 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = -W / 2 + t * W * 0.82;
    const y = -H * 0.42 - Math.sin(t * Math.PI * 2 + time * (st === 'rest' ? 1.5 : 4)) * 4;
    const r = H * 0.32 + t * H * 0.12;
    ctx.fillStyle = i % 2 === 0 ? scale : '#C2410C';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath();
    ctx.arc(x, y + r * 0.45, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  // Back plates: the spot to land on
  ctx.fillStyle = flash ? '#FFFFFF' : dark;
  for (let i = 1; i < n - 1; i++) {
    const x = -W / 2 + (i / (n - 1)) * W * 0.82;
    ctx.beginPath();
    ctx.moveTo(x - 5, -H * 0.72);
    ctx.lineTo(x, -H * 0.98);
    ctx.lineTo(x + 5, -H * 0.72);
    ctx.fill();
  }
  const open = st === 'spitWindup' ? Math.min(1, boss.timer / 0.3) : 0;
  head(W * 0.42, -H * 0.55 - open * 10, 1, open, H * 0.42);
  if (st === 'rest' && boss.alive) {
    // Tired: smoke puffs over the head
    ctx.fillStyle = 'rgba(214, 211, 209, 0.55)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 0.9 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(W * 0.42 + Math.sin(ph * 6 + i) * 6, -H * 1.1 - ph * 30, 4 + ph * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawGorillaBoss(
  ctx: CanvasRenderingContext2D,
  boss: RuntimeGorillaBoss,
  time: number
): void {
  ctx.save();
  const cx = boss.x + boss.w / 2;
  const footY = boss.y + boss.h;

  // Telegraph rings & zones before attacks
  if (boss.alive) {
    const pulse = 0.55 + Math.sin(time * 28) * 0.45;
    if (boss.state === 'chargeWindup' || boss.state === 'leapWindup') {
      ctx.strokeStyle =
        boss.state === 'chargeWindup'
          ? `rgba(249, 115, 22, ${0.5 + pulse * 0.45})`
          : `rgba(168, 85, 247, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(cx, footY - 4, 42 + pulse * 8, 12 + pulse * 3, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (boss.state === 'chargeWindup') {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.45 + pulse * 0.4})`;
        ctx.setLineDash([10, 8]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, footY - 32);
        ctx.lineTo(cx + boss.facing * 200, footY - 32);
        ctx.stroke();
        ctx.restore();
      }
    } else if (boss.state === 'fistWindup') {
      // Big Fist Punch telegraph zone in front of gorilla
      const zoneX = boss.facing === 1 ? cx + 10 : cx - 92;
      ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pulse * 0.14})`;
      roundRect(ctx, zoneX, footY - 52, 82, 50, 8);
      ctx.fill();
      ctx.save();
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.55 + pulse * 0.4})`;
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      roundRect(ctx, zoneX, footY - 52, 82, 50, 8);
      ctx.stroke();
      ctx.restore();
    } else if (boss.state === 'fistSmash' && boss.timer < 0.24) {
      // Shockwave ring at big fist impact point
      const p = boss.timer / 0.24;
      const impactX = cx + boss.facing * (54 + p * 26);
      ctx.strokeStyle = `rgba(251, 146, 60, ${1 - p})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(impactX, footY - 22, 16 + p * 36, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.translate(cx, footY);

  if (!boss.alive) {
    const fade = Math.max(0, boss.defeatAnimTimer / 0.8);
    ctx.globalAlpha = fade;
    ctx.scale(1.25 - fade * 0.25, fade);
  }

  ctx.scale(boss.facing * boss.scaleX, boss.scaleY);

  const flash = boss.hitFlashTimer > 0;
  const enraged = boss.hp <= Math.max(1, Math.floor(boss.maxHp * 0.4));
  const palettes = {
    forest: { fur: '#422006', saddle: '#4ADE80', skin: '#78350F' },
    moss: { fur: '#27363B', saddle: '#5EEAD4', skin: '#475569' },
    ember: { fur: '#451A1A', saddle: '#FB923C', skin: '#7C2D12' },
    jade: { fur: '#132A2E', saddle: '#2DD4BF', skin: '#334E52' },
    silverback: { fur: '#1F2937', saddle: '#94A3B8', skin: '#4B5563' },
  } as const;
  const pal = palettes[boss.variant];
  const furMain = flash ? '#FFFFFF' : pal.fur;
  const furSilver = flash ? '#FFFFFF' : pal.saddle;
  const skinTone = flash ? '#FFFFFF' : pal.skin;
  const fistColor = flash ? '#FFFFFF' : skinTone;

  const chestPound =
    boss.state === 'chargeWindup' || boss.state === 'idle'
      ? Math.sin(time * (boss.state === 'chargeWindup' ? 22 : 7)) * 7
      : 0;
  const stride =
    boss.state === 'charge' || boss.state === 'fistWindup' || Math.abs(boss.vx) > 15
      ? Math.sin(time * 22) * 8
      : 0;

  // Helper to draw a big muscular gorilla fist with knuckle ridges
  const drawBigFist = (fx: number, fy: number, radius: number, glow = false) => {
    if (glow) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
      ctx.beginPath();
      ctx.arc(fx, fy, radius + 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = furMain;
    ctx.beginPath();
    ctx.arc(fx, fy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = fistColor;
    ctx.beginPath();
    ctx.arc(fx + 2, fy + 1, radius * 0.72, 0, Math.PI * 2);
    ctx.fill();
    // Knuckle lines
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx + radius * 0.15, fy - radius * 0.45);
    ctx.lineTo(fx + radius * 0.15, fy + radius * 0.45);
    ctx.moveTo(fx + radius * 0.5, fy - radius * 0.35);
    ctx.lineTo(fx + radius * 0.5, fy + radius * 0.35);
    ctx.stroke();
  };

  // Back muscular arm + big fist
  let backElbowX = 22 + stride * 0.6;
  let backElbowY = -26 + chestPound * 0.4;
  let backFistX = 26 + stride * 0.7;
  let backFistY = -10;
  let backFistRadius = 11.5;
  let backFistGlow = false;

  if (boss.state === 'bananaWindup') {
    backElbowX = 2;
    backElbowY = -64;
    backFistX = -10;
    backFistY = -74;
  } else if (boss.state === 'bananaThrow') {
    backElbowX = 28;
    backElbowY = -52;
    backFistX = 44;
    backFistY = -44;
  } else if (boss.state === 'fistWindup') {
    backElbowX = -10;
    backElbowY = -48;
    backFistX = -22;
    backFistY = -36;
    backFistRadius = 15;
    backFistGlow = true;
  } else if (boss.state === 'fistSmash') {
    const thrust = Math.sin(Math.min(1, boss.timer / 0.22) * Math.PI * 0.5);
    backElbowX = 22 + thrust * 16;
    backElbowY = -36;
    backFistX = 24 + thrust * 46;
    backFistY = -20;
    backFistRadius = 17.5;
    backFistGlow = boss.timer < 0.24;
  }

  ctx.strokeStyle = furMain;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(12, -46);
  ctx.lineTo(backElbowX, backElbowY);
  ctx.lineTo(backFistX, backFistY);
  ctx.stroke();
  drawBigFist(backFistX, backFistY, backFistRadius, backFistGlow);

  // Held glowing banana during windup before shooting
  if (boss.state === 'bananaWindup') {
    const glow = ctx.createRadialGradient(backFistX + 4, backFistY - 6, 2, backFistX + 4, backFistY - 6, 26);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.75)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(backFistX + 4, backFistY - 6, 26, 0, Math.PI * 2);
    ctx.fill();
    drawSingleBananaShape(ctx, backFistX + 4, backFistY - 8, time * 10, 1.35);
  }

  // Thick legs
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.lineTo(-16 - stride, -5);
  ctx.moveTo(10, -22);
  ctx.lineTo(14 + stride, -5);
  ctx.stroke();

  // Broad Silverback Torso
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.ellipse(-2, -38, 28, 26, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Silver back saddle
  ctx.fillStyle = furSilver;
  ctx.beginPath();
  ctx.ellipse(-11, -40, 14, 18, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Chest plate
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(9, -37, 13, 15, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Head & heavy brow
  ctx.fillStyle = furMain;
  ctx.beginPath();
  ctx.arc(10, -61, 16, 0, Math.PI * 2);
  ctx.fill();

  // Gorilla muzzle
  ctx.fillStyle = skinTone;
  ctx.beginPath();
  ctx.ellipse(17, -57, 11, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fierce eyes
  ctx.fillStyle = enraged ? '#EF4444' : '#FACC15';
  ctx.beginPath();
  ctx.arc(16, -63, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(17.2, -63, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Golden Gorilla King Crown
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -73);
  ctx.lineTo(-1, -85);
  ctx.lineTo(6, -79);
  ctx.lineTo(11, -88);
  ctx.lineTo(16, -79);
  ctx.lineTo(22, -85);
  ctx.lineTo(20, -73);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Front muscular arm + MASSIVE fist
  let frontElbowX = -14 - stride * 0.7;
  let frontElbowY = -24;
  let frontFistX = -8 - stride * 0.8;
  let frontFistY = -9;
  let frontFistRadius = 12;
  let frontFistGlow = false;

  if (boss.state === 'chargeWindup') {
    frontElbowX = 6;
    frontElbowY = -34 + chestPound;
    frontFistX = 14;
    frontFistY = -38 - chestPound;
    frontFistRadius = 13;
  } else if (boss.state === 'fistWindup') {
    const tremble = Math.sin(time * 42) * 2.5;
    frontElbowX = -22;
    frontElbowY = -56 + tremble;
    frontFistX = -26;
    frontFistY = -38 + tremble;
    frontFistRadius = 18.5;
    frontFistGlow = true;
  } else if (boss.state === 'fistSmash') {
    const thrust = Math.min(1, boss.timer / 0.12);
    const recover = boss.timer > 0.24 ? (boss.timer - 0.24) / 0.22 : 0;
    const ext = Math.max(0, thrust - recover * 0.7);
    frontElbowX = 14 + ext * 18;
    frontElbowY = -34;
    frontFistX = 16 + ext * 54;
    frontFistY = -22 + ext * 6;
    frontFistRadius = 20;
    frontFistGlow = boss.timer < 0.24;
  }

  ctx.strokeStyle = furMain;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(-6, -45);
  ctx.lineTo(frontElbowX, frontElbowY);
  ctx.lineTo(frontFistX, frontFistY);
  ctx.stroke();
  drawBigFist(frontFistX, frontFistY, frontFistRadius, frontFistGlow);

  ctx.restore();
}

/** A rough grey boulder (stone giant throws, falling rocks). */
function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rotation: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = '#78716C';
  ctx.strokeStyle = '#44403C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.84);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#A8A29E';
  ctx.beginPath();
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBossBanana(
  ctx: CanvasRenderingContext2D,
  bb: RuntimeBossBanana,
  time: number
): void {
  if (bb.kind === 'rock') {
    drawRock(ctx, bb.x, bb.y, 15, bb.rotation);
    return;
  }
  if (bb.kind === 'ink') {
    ctx.save();
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.arc(bb.x, bb.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 27, 75, 0.5)';
    ctx.beginPath();
    ctx.arc(bb.x - bb.vx * 0.03, bb.y - bb.vy * 0.03, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(bb.x - 4, bb.y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (bb.kind === 'fire') {
    ctx.save();
    const g = ctx.createRadialGradient(bb.x, bb.y, 2, bb.x, bb.y, 20);
    g.addColorStop(0, 'rgba(254, 240, 138, 1)');
    g.addColorStop(0.4, 'rgba(249, 115, 22, 0.9)');
    g.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bb.x, bb.y, 20, 0, Math.PI * 2);
    ctx.fill();
    // Flame tail opposite to its motion
    const a = Math.atan2(bb.vy, bb.vx);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.6)';
    ctx.beginPath();
    ctx.moveTo(bb.x + Math.cos(a + 1.4) * 9, bb.y + Math.sin(a + 1.4) * 9);
    ctx.lineTo(bb.x - Math.cos(a) * 30, bb.y - Math.sin(a) * 30);
    ctx.lineTo(bb.x + Math.cos(a - 1.4) * 9, bb.y + Math.sin(a - 1.4) * 9);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (bb.kind === 'water') {
    ctx.save();
    ctx.fillStyle = 'rgba(94, 234, 212, 0.85)';
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(bb.x, bb.y, 12, 10, Math.atan2(bb.vy, bb.vx), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(bb.x - 3, bb.y - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(bb.x, bb.y);

  // Fiery danger aura so player clearly spots thrown boss bananas vs collectible bananas
  const pulse = 0.55 + Math.sin(time * 24) * 0.2;
  const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 24);
  glow.addColorStop(0, `rgba(249, 115, 22, ${pulse})`);
  glow.addColorStop(0.6, 'rgba(239, 68, 68, 0.35)');
  glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  drawSingleBananaShape(ctx, 0, 0, bb.rotation, 1.32);
  ctx.restore();
}

/** Outfit accessory, in the monkey's local head coordinates (head centre 2,-35, r 11.5). */
function drawAccessory(ctx: CanvasRenderingContext2D, acc: Accessory, time: number): void {
  ctx.save();
  if (acc === 'leaf') {
    ctx.fillStyle = '#22C55E';
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(2 + i * 5, -46 + Math.abs(i) * 1.5);
      ctx.rotate(i * 0.35);
      ctx.beginPath();
      ctx.ellipse(0, -3, 3, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (acc === 'shades') {
    ctx.fillStyle = '#0F172A';
    roundRect(ctx, 2, -38.5, 11, 5, 2);
    ctx.fill();
    ctx.fillRect(-4, -37.5, 7, 1.6);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.fillRect(4, -37.8, 3, 1.2);
  } else if (acc === 'pirate') {
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(-12, -43);
    ctx.quadraticCurveTo(2, -60, 16, -43);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(2, -49, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(0.5, -46.5, 3, 1.2);
  } else if (acc === 'crown') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-7, -44);
    ctx.lineTo(-7, -52);
    ctx.lineTo(-3, -47);
    ctx.lineTo(2, -54);
    ctx.lineTo(7, -47);
    ctx.lineTo(11, -52);
    ctx.lineTo(11, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(2, -47, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'safari') {
    // Explorer's pith helmet
    ctx.fillStyle = '#D6C08A';
    ctx.strokeStyle = '#8A7442';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(2, -44, 15, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2, -45, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#8A7442';
    ctx.fillRect(-7.5, -47, 19, 2);
  } else if (acc === 'frog') {
    // Frog hat with big eyes
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    for (const ex of [-4, 8]) {
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(ex, -53, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, -53.5, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex + 0.6, -53.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'beanie') {
    // Climber's knit beanie with a pompom
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-8.5, -45.5, 21, 3.5);
    ctx.beginPath();
    ctx.arc(2, -55, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'pharaoh') {
    // Striped headdress
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, -42);
    ctx.lineTo(-13, -30);
    ctx.lineTo(-7, -30);
    ctx.lineTo(-6, -44);
    ctx.arc(2, -44, 8, Math.PI, 0);
    ctx.lineTo(11, -30);
    ctx.lineTo(17, -30);
    ctx.lineTo(14, -42);
    ctx.quadraticCurveTo(2, -58, -10, -42);
    ctx.fill();
    ctx.fillStyle = '#1D4ED8';
    for (const y of [-49, -45]) ctx.fillRect(-8, y, 20, 1.6);
    ctx.fillRect(-12, -36, 4, 1.6);
    ctx.fillRect(12, -36, 4, 1.6);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(2, -51.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (acc === 'lamp') {
    // Miner's helmet with a lamp
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(2, -44, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-9, -45, 22, 3);
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(11, -49, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
    ctx.beginPath();
    ctx.moveTo(13, -51);
    ctx.lineTo(34, -58);
    ctx.lineTo(34, -42);
    ctx.lineTo(13, -47);
    ctx.fill();
  } else if (acc === 'snorkel') {
    // Diving mask and snorkel
    ctx.fillStyle = 'rgba(125, 211, 252, 0.7)';
    ctx.strokeStyle = '#0E7490';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(6, -37, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-8, -54);
    ctx.stroke();
  } else if (acc === 'antennae') {
    // Bee antennae with little bobbles
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2 + s * 4, -44);
      ctx.quadraticCurveTo(2 + s * 8, -54, 2 + s * 12, -56 + Math.sin(time * 6 + s) * 1.5);
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(2 + s * 12, -56 + Math.sin(time * 6 + s) * 1.5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'earmuffs') {
    // Fluffy earmuffs and a scarf-blue band
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(2, -40, 13, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    for (const ex of [-11, 15]) {
      ctx.beginPath();
      ctx.arc(ex, -36, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#BAE6FD';
    for (const ex of [-11, 15]) {
      ctx.beginPath();
      ctx.arc(ex, -36, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (acc === 'flame') {
    // Flickering flames for hair
    const flick = Math.sin(time * 14) * 1.5;
    const colors = ['#DC2626', '#F97316', '#FACC15'];
    for (let i = 0; i < 3; i++) {
      const s = 1 - i * 0.28;
      ctx.fillStyle = colors[i];
      ctx.beginPath();
      ctx.moveTo(-8 * s + 2, -43);
      ctx.quadraticCurveTo(-6 * s + 2, -52 * (0.9 + 0.1 * s) + flick, -2 + 2, -58 * s - 2 + flick);
      ctx.quadraticCurveTo(2 + 2, -50 * s, 4 * s + 2, -57 * s + flick * 0.6);
      ctx.quadraticCurveTo(9 * s + 2, -50 * s, 10 * s + 2, -43);
      ctx.closePath();
      ctx.fill();
    }
  } else if (acc === 'sparkle') {
    ctx.fillStyle = '#FDE68A';
    for (let i = 0; i < 3; i++) {
      const a = time * 2.2 + (i * Math.PI * 2) / 3;
      drawMiniStar(ctx, 2 + Math.cos(a) * 17, -36 + Math.sin(a) * 15, 2.6);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Draws a standing monkey for menus (outfit previews, leaderboard rows). */
export function drawMonkeyPreview(ctx: CanvasRenderingContext2D, w: number, h: number, outfit: OutfitId, time = 0): void {
  ctx.clearRect(0, 0, w, h);
  const scale = Math.min(w / 40, h / 62);
  ctx.save();
  ctx.translate(w / 2, h - 4 * scale);
  ctx.scale(scale, scale);
  const actor = {
    x: -14, y: -44, w: 28, h: 44, vx: 0, vy: 0, facing: 1 as const, grounded: true, coyoteTimer: 0,
    jumpBufferTimer: 0, jumpsRemaining: 2, doubleSpinTimer: 0, scaleX: 1, scaleY: 1, runCycle: 0,
    invulnTimer: 0, hitFlashTimer: 0, blinkTimer: 2, wallDir: 0 as const, wallTimer: 0, wallJumpLock: 0,
    wallSliding: false, outfit,
  };
  drawMonkey(ctx, actor, time);
  ctx.restore();
}

function drawMonkey(ctx: CanvasRenderingContext2D, m: MonkeyActor, time: number): void {
  // Blink invisibility during post-hit invulnerability
  if (m.invulnTimer > 0 && Math.floor(m.invulnTimer * 18) % 2 === 0 && m.hitFlashTimer <= 0) {
    return;
  }

  ctx.save();
  const cx = m.x + m.w / 2;
  const footY = m.y + m.h;
  ctx.translate(cx, footY);

  // Double-jump celebratory spin
  if (m.doubleSpinTimer > 0) {
    const progress = 1 - m.doubleSpinTimer / 0.28;
    ctx.translate(0, -m.h / 2);
    ctx.rotate(m.facing * progress * Math.PI * 2);
    ctx.translate(0, m.h / 2);

    // Subtle spin wind ring
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -m.h / 2, 24, 0, Math.PI * 1.4);
    ctx.stroke();
  }

  ctx.scale(m.facing * m.scaleX, m.scaleY);

  const flash = m.hitFlashTimer > 0;
  const look = getOutfit(m.outfit);
  const furDark = flash ? '#FFFFFF' : look.fur;
  const furLight = flash ? '#FFFFFF' : look.furLight;

  const runSwing = m.grounded ? Math.sin(m.runCycle) * Math.min(1, Math.abs(m.vx) / 220) : 0.7;
  const tailWag = Math.sin(time * 7 + m.runCycle * 0.5) * 6;

  // Curled monkey tail
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -15);
  ctx.bezierCurveTo(-22, -12, -28, -32 + tailWag, -18, -38 + tailWag);
  ctx.stroke();

  // Back leg
  ctx.strokeStyle = '#5D3118';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-4, -12);
  ctx.lineTo(-6 - runSwing * 8, -2);
  ctx.stroke();

  // Back arm
  ctx.beginPath();
  ctx.moveTo(2, -23);
  ctx.lineTo(10 + runSwing * 7, -14);
  ctx.stroke();

  // Torso
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.ellipse(0, -19, 11, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Belly patch
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(3, -18, 6.5, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Front leg
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(2, -12);
  ctx.lineTo(5 + runSwing * 9, -2);
  ctx.stroke();

  // Head
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.arc(2, -35, 11.5, 0, Math.PI * 2);
  ctx.fill();

  // Ear
  ctx.fillStyle = furDark;
  ctx.beginPath();
  ctx.arc(-8, -35, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.arc(-8, -35, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Face mask & muzzle
  ctx.fillStyle = furLight;
  ctx.beginPath();
  ctx.ellipse(6, -34, 7.5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(7.5, -31, 6.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Red forehead band / belt with trailing ties
  const headbandColor = flash ? '#FFFFFF' : look.band;
  const headbandShade = flash ? '#FFFFFF' : look.bandShade;
  const tieWave = Math.sin(time * 13) * 2.2;
  ctx.fillStyle = headbandShade;
  ctx.beginPath();
  ctx.moveTo(-9, -41);
  ctx.lineTo(-19 - Math.min(6, Math.abs(m.vx) * 0.02), -44 + tieWave);
  ctx.lineTo(-16, -38 + tieWave * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = headbandColor;
  roundRect(ctx, -9, -43, 21, 5.5, 2);
  ctx.fill();
  ctx.fillStyle = headbandShade;
  ctx.fillRect(-9, -39, 21, 1.5);
  ctx.fillStyle = headbandColor;
  ctx.beginPath();
  ctx.arc(-9.5, -40.5, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blink briefly every few seconds)
  const blinking = m.blinkTimer > 0 && m.blinkTimer < 0.11;
  if (blinking) {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.lineTo(8, -36);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(6.5, -36, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(7.6, -36, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outfit accessory on the head
  if (look.accessory && !flash) drawAccessory(ctx, look.accessory, time);

  // Cheerful smile
  ctx.strokeStyle = '#4A2611';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(7, -30.5, 3, 0.1, Math.PI * 0.85);
  ctx.stroke();

  // Front arm
  ctx.strokeStyle = furDark;
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-1, -24);
  if (!m.grounded) {
    ctx.lineTo(7, -34);
  } else {
    ctx.lineTo(-4 - runSwing * 8, -14);
  }
  ctx.stroke();

  ctx.restore();
}

function drawSwingingVine(
  ctx: CanvasRenderingContext2D,
  v: RuntimeVine,
  theme: StageDefinition['theme'],
  time: number
): void {
  const tipX = v.anchorX + Math.sin(v.angle) * v.length;
  const tipY = v.anchorY + Math.cos(v.angle) * v.length;

  ctx.save();
  // Branch canopy mount
  ctx.fillStyle = theme.trunkColor;
  ctx.beginPath();
  ctx.arc(v.anchorX, v.anchorY, 8, 0, Math.PI * 2);
  ctx.fill();

  // Braided liana rope
  ctx.strokeStyle = '#3F6212';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(v.anchorX, v.anchorY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  ctx.strokeStyle = '#84CC16';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(v.anchorX, v.anchorY);
  ctx.lineTo(tipX, tipY);
  ctx.stroke();

  // Leafy grab handle knot at tip
  const knotGlow = 0.35 + Math.sin(time * 4 + v.anchorX) * 0.12;
  ctx.fillStyle = `rgba(190, 242, 100, ${knotGlow})`;
  ctx.beginPath();
  ctx.arc(tipX, tipY, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.arc(tipX, tipY, 7, 0, Math.PI * 2);
  ctx.fill();

  // Small leaves along vine
  for (const t of [0.32, 0.66]) {
    const lx = v.anchorX + Math.sin(v.angle) * v.length * t;
    const ly = v.anchorY + Math.cos(v.angle) * v.length * t;
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(lx + 7, ly, 7, 3.5, v.angle + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawUpdraft(
  ctx: CanvasRenderingContext2D,
  ud: RuntimeUpdraft,
  time: number
): void {
  ctx.save();
  // Rising wind column gradient
  const grad = ctx.createLinearGradient(0, ud.y + ud.h, 0, ud.y);
  grad.addColorStop(0, 'rgba(167, 243, 208, 0.32)');
  grad.addColorStop(0.6, 'rgba(204, 251, 241, 0.18)');
  grad.addColorStop(1, 'rgba(204, 251, 241, 0)');
  ctx.fillStyle = grad;
  roundRect(ctx, ud.x, ud.y, ud.w, ud.h, 12);
  ctx.fill();

  // Animated upward wind streaks
  ctx.strokeStyle = 'rgba(236, 253, 245, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const laneX = ud.x + ud.w * (0.2 + i * 0.2) + Math.sin(time * 4 + i) * 4;
    const cycle = ((time * 1.4 + i * 0.27) % 1);
    const bottomY = ud.y + ud.h - cycle * (ud.h - 24);
    const topY = Math.max(ud.y, bottomY - 36);
    ctx.globalAlpha = (1 - cycle) * 0.85;
    ctx.beginPath();
    ctx.moveTo(laneX, bottomY);
    ctx.lineTo(laneX, topY);
    ctx.stroke();
  }

  // Stone vent base
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#334155';
  roundRect(ctx, ud.x - 4, ud.y + ud.h - 10, ud.w + 8, 12, 4);
  ctx.fill();
  ctx.fillStyle = '#5EEAD4';
  roundRect(ctx, ud.x + 6, ud.y + ud.h - 10, ud.w - 12, 4, 2);
  ctx.fill();

  ctx.restore();
}

function drawRollingCoconut(ctx: CanvasRenderingContext2D, c: RuntimeCoconut, wk: WorldKey): void {
  ctx.save();
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  const r = c.w / 2;

  ctx.translate(cx, cy);
  ctx.rotate(c.rotation);
  if (wk !== 'jungle') {
    drawWorldRoller(ctx, r, wk);
    ctx.restore();
    return;
  }

  // Spiky studs around rim
  ctx.fillStyle = '#F43F5E';
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(-3.5, -r + 2);
    ctx.lineTo(0, -r - 5);
    ctx.lineTo(3.5, -r + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Carved dark coconut boulder body
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.arc(0, 0, r - 1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(-2, -2, r - 5, 0, Math.PI * 2);
  ctx.fill();

  // Three coconut eyes / wood grain rings
  ctx.fillStyle = '#290F02';
  ctx.beginPath();
  ctx.arc(-4, -4, 2.5, 0, Math.PI * 2);
  ctx.arc(4, -3, 2.5, 0, Math.PI * 2);
  ctx.arc(0, 4, 2.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** Background scenery by theme: jungle trees, swamp, mountains, temple ruins, dunes, pines, rock spires or a cave. */
function drawScenery(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  scrollX: number,
  theme: StageDefinition['theme'],
  time: number
): void {
  const scenery = theme.scenery ?? 'jungle';
  if (scenery === 'jungle') {
    drawMidgroundTrees(ctx, viewW, viewH, scrollX, theme, time);
    return;
  }
  const spacing = 300;
  const startIdx = Math.floor(scrollX / spacing) - 1;
  const endIdx = startIdx + Math.ceil(viewW / spacing) + 3;
  for (let i = startIdx; i <= endIdx; i++) {
    const x = i * spacing - scrollX;
    const v = ((i * 37) % 24) / 24; // per-item variety, stable while scrolling
    ctx.save();
    if (scenery === 'desert') {
      // Dune and a saguaro cactus
      ctx.fillStyle = theme.midHillColor + 'AA';
      ctx.beginPath();
      ctx.ellipse(x + 150, viewH * 0.98, 210, 90 + v * 40, 0, Math.PI, 0);
      ctx.fill();
      const ch = viewH * (0.32 + v * 0.14);
      const cx = x + 60 + v * 120;
      const base = viewH * 0.9;
      // Plain rects (ctx.roundRect is missing on older iPhones)
      ctx.fillStyle = theme.trunkColor + 'CC';
      ctx.fillRect(cx, base - ch, 22, ch);
      ctx.fillRect(cx - 26, base - ch * 0.62, 14, ch * 0.3);
      ctx.fillRect(cx - 26, base - ch * 0.42, 34, 12);
      ctx.fillRect(cx + 30, base - ch * 0.78, 14, ch * 0.32);
      ctx.fillRect(cx + 14, base - ch * 0.52, 30, 12);
      for (const [ax, ay, ar] of [
        [cx + 11, base - ch, 11],
        [cx - 19, base - ch * 0.62, 7],
        [cx + 37, base - ch * 0.78, 7],
      ]) {
        ctx.beginPath();
        ctx.arc(ax, ay, ar, Math.PI, 0);
        ctx.fill();
      }
    } else if (scenery === 'snow') {
      // Snowy pine
      const h = viewH * (0.42 + v * 0.2);
      const px = x + 80 + v * 100;
      const base = viewH * 0.95;
      ctx.fillStyle = theme.trunkColor + 'BB';
      ctx.fillRect(px - 7, base - h * 0.2, 14, h * 0.2);
      for (let k = 0; k < 3; k++) {
        const ty = base - h * 0.15 - k * h * 0.27;
        const tw = 70 - k * 16;
        ctx.fillStyle = theme.canopyLeafDark + 'CC';
        ctx.beginPath();
        ctx.moveTo(px, ty - h * 0.36);
        ctx.lineTo(px + tw, ty);
        ctx.lineTo(px - tw, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.moveTo(px, ty - h * 0.36);
        ctx.lineTo(px + tw * 0.45, ty - h * 0.2);
        ctx.lineTo(px - tw * 0.45, ty - h * 0.2);
        ctx.closePath();
        ctx.fill();
      }
    } else if (scenery === 'volcano') {
      // Jagged rock spire with glowing lava cracks
      const h = viewH * (0.45 + v * 0.3);
      const sx = x + 60 + v * 140;
      const base = viewH;
      ctx.fillStyle = theme.trunkColor + 'DD';
      ctx.beginPath();
      ctx.moveTo(sx - 50, base);
      ctx.lineTo(sx - 18, base - h * 0.7);
      ctx.lineTo(sx - 4, base - h);
      ctx.lineTo(sx + 14, base - h * 0.75);
      ctx.lineTo(sx + 55, base);
      ctx.closePath();
      ctx.fill();
      const glow = 0.5 + Math.sin(time * 2 + i) * 0.25;
      ctx.strokeStyle = `rgba(255, 110, 40, ${glow})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 6, base - h * 0.8);
      ctx.lineTo(sx + 4, base - h * 0.5);
      ctx.lineTo(sx - 8, base - h * 0.25);
      ctx.stroke();
    } else if (scenery === 'swamp') {
      // Dead tree with hanging moss, and a clump of reeds
      const h = viewH * (0.45 + v * 0.25);
      const tx = x + 70 + v * 120;
      const base = viewH * 0.97;
      const lean = (v - 0.5) * 30;
      ctx.strokeStyle = theme.trunkColor + 'DD';
      ctx.lineCap = 'round';
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(tx, base);
      ctx.lineTo(tx + lean, base - h);
      ctx.stroke();
      ctx.lineWidth = 7;
      for (const [k, side] of [[0.55, -1], [0.75, 1], [0.9, -1]]) {
        const bx = tx + lean * k;
        const by = base - h * k;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + side * 46, by - 28);
        ctx.stroke();
        // Moss strands swaying from the branch
        ctx.strokeStyle = theme.canopyLeafLight + '88';
        ctx.lineWidth = 2.5;
        for (let s = 0; s < 4; s++) {
          const mx = bx + side * (12 + s * 9);
          const my = by - 8 - s * 5;
          const len = 26 + ((s * 13 + i * 7) % 20);
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.quadraticCurveTo(mx + Math.sin(time * 1.2 + s + i) * 5, my + len * 0.5, mx, my + len);
          ctx.stroke();
        }
        ctx.strokeStyle = theme.trunkColor + 'DD';
        ctx.lineWidth = 7;
      }
      ctx.strokeStyle = theme.canopyLeafDark + 'CC';
      ctx.lineWidth = 3;
      const rx = x + 220 - v * 80;
      for (let r = 0; r < 7; r++) {
        const rh = 40 + ((r * 17 + i * 5) % 30);
        const sway = Math.sin(time * 1.5 + r + i) * 3;
        ctx.beginPath();
        ctx.moveTo(rx + r * 6, base);
        ctx.quadraticCurveTo(rx + r * 6 + sway, base - rh * 0.6, rx + r * 6 + sway * 2 + (r - 3) * 2, base - rh);
        ctx.stroke();
        if (r % 3 === 1) {
          ctx.fillStyle = theme.trunkColor + 'DD';
          ctx.fillRect(rx + r * 6 + sway * 2 + (r - 3) * 2 - 3, base - rh - 4, 6, 14);
        }
      }
    } else if (scenery === 'mountains') {
      // Wide snow-capped peak and a slow cloud
      const h = viewH * (0.5 + v * 0.32);
      const px = x + 150 + (v - 0.5) * 80;
      const half = 230 + v * 60;
      const base = viewH;
      ctx.fillStyle = theme.midHillColor + 'D8';
      ctx.beginPath();
      ctx.moveTo(px - half, base);
      ctx.lineTo(px - 18, base - h);
      ctx.lineTo(px + 10, base - h * 0.96);
      ctx.lineTo(px + half, base);
      ctx.closePath();
      ctx.fill();
      // Lit side
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.beginPath();
      ctx.moveTo(px - 18, base - h);
      ctx.lineTo(px - half, base);
      ctx.lineTo(px - half * 0.4, base);
      ctx.closePath();
      ctx.fill();
      // Snow cap
      const cap = h * 0.24;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
      ctx.beginPath();
      ctx.moveTo(px - 18, base - h);
      ctx.lineTo(px + 10, base - h * 0.96);
      ctx.lineTo(px + 10 + (half * cap) / h, base - h + cap);
      ctx.lineTo(px + 4, base - h + cap * 0.7);
      ctx.lineTo(px - 10, base - h + cap);
      ctx.lineTo(px - 18 - (half * cap) / h, base - h + cap * 0.85);
      ctx.closePath();
      ctx.fill();
      if (i % 2 === 0) {
        const cy = viewH * (0.18 + v * 0.2);
        const cx = x + 80 + ((time * 8 + v * 200) % 300);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        for (const [dx, dy, r] of [[0, 0, 26], [28, -8, 32], [60, 2, 24], [30, 8, 28]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (scenery === 'temple') {
      const base = viewH * 0.97;
      const stone = theme.trunkColor;
      if (i % 3 === 0) {
        // Stepped pyramid in the distance
        const w = 300;
        const steps = 6;
        const stepH = viewH * (0.07 + v * 0.02);
        ctx.fillStyle = stone + '88';
        for (let k = 0; k < steps; k++) {
          const sw = w - k * (w / (steps + 1));
          ctx.fillRect(x + 150 - sw / 2, base - (k + 1) * stepH, sw, stepH + 1);
        }
        ctx.fillStyle = theme.earthTrim + 'AA';
        ctx.fillRect(x + 140, base - (steps + 1) * stepH, 20, stepH);
      } else {
        // Pillars with a lintel, one maybe broken, vines hanging down
        const h = viewH * (0.38 + v * 0.18);
        const px = x + 60 + v * 90;
        const broken = v > 0.6;
        ctx.fillStyle = stone + 'CC';
        ctx.fillRect(px, base - h, 26, h);
        const h2 = broken ? h * 0.55 : h;
        ctx.fillRect(px + 110, base - h2, 26, h2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let yy = base - h + 30; yy < base; yy += 36) ctx.fillRect(px, yy, 26, 3);
        ctx.fillStyle = stone + 'CC';
        if (!broken) ctx.fillRect(px - 14, base - h - 18, 164, 20);
        else ctx.fillRect(px - 14, base - h - 18, 70, 20);
        ctx.strokeStyle = theme.canopyLeafLight + '99';
        ctx.lineWidth = 2.5;
        for (let s = 0; s < 3; s++) {
          const vx = px + 4 + s * 22;
          const len = 40 + ((s * 19 + i * 11) % 50);
          ctx.beginPath();
          ctx.moveTo(vx, base - h - 8);
          ctx.quadraticCurveTo(vx + Math.sin(time + s + i) * 6, base - h - 8 + len * 0.5, vx, base - h - 8 + len);
          ctx.stroke();
        }
        // Torch on the pillar
        const flick = 0.75 + Math.sin(time * 12 + i * 3) * 0.15 + Math.sin(time * 7.3 + i) * 0.1;
        const fx = px + 13;
        const fy = base - h * 0.55;
        ctx.fillStyle = stone;
        ctx.fillRect(fx - 4, fy, 8, 14);
        const g = ctx.createRadialGradient(fx, fy - 6, 0, fx, fy - 6, 34);
        g.addColorStop(0, `rgba(255, 190, 90, ${0.45 * flick})`);
        g.addColorStop(1, 'rgba(255, 190, 90, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(fx - 34, fy - 40, 68, 68);
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 6, 5 * flick, 10 * flick, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF3C7';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 3, 2.5, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (scenery === 'garden') {
      // Round hedge hills, floating grass islands, clouds and now and then a rainbow
      const base = viewH * 0.98;
      ctx.fillStyle = theme.midHillColor + 'CC';
      ctx.beginPath();
      ctx.ellipse(x + 150, base, 190, 80 + v * 50, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = theme.canopyLeafDark + 'AA';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.arc(x + 60 + k * 70 + v * 20, base - 70 - v * 40 - (k % 2) * 16, 26 + (k % 2) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 2 === 0) {
        // Floating island with a little waterfall
        const iy = viewH * (0.3 + v * 0.15);
        const ix = x + 210 - v * 60;
        ctx.fillStyle = theme.earthFill + 'CC';
        ctx.beginPath();
        ctx.moveTo(ix - 40, iy);
        ctx.lineTo(ix + 40, iy);
        ctx.lineTo(ix + 10, iy + 40);
        ctx.lineTo(ix - 14, iy + 34);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = theme.mossTop;
        ctx.fillRect(ix - 42, iy - 6, 84, 8);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.6)';
        ctx.fillRect(ix + 16, iy + 4, 5, 60);
      }
      // Clouds drifting
      const cy = viewH * (0.12 + v * 0.18);
      const cx2 = x + 40 + ((time * 6 + v * 220) % 300);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      for (const [dx, dy, r] of [[0, 0, 18], [22, -8, 24], [48, 0, 18]]) {
        ctx.beginPath();
        ctx.arc(cx2 + dx, cy + dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i % 5 === 0 && theme.id !== 'gardenRain') {
        // Rainbow
        const colors = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#8B5CF6'];
        ctx.lineWidth = 6;
        colors.forEach((c, k) => {
          ctx.strokeStyle = c + '66';
          ctx.beginPath();
          ctx.arc(x + 150, base, viewH * 0.55 - k * 6, Math.PI, 0);
          ctx.stroke();
        });
      }
    } else if (scenery === 'ice') {
      // Icicles from the cave roof, ice crystals, and now and then a frozen waterfall
      ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
      for (let k = 0; k < 4; k++) {
        const ix = x + 30 + k * 60 + v * 30;
        const il = viewH * (0.08 + ((k * 7 + i) % 5) * 0.03);
        ctx.beginPath();
        ctx.moveTo(ix - 9, 0);
        ctx.lineTo(ix, il);
        ctx.lineTo(ix + 9, 0);
        ctx.closePath();
        ctx.fill();
      }
      if (i % 3 === 0) {
        const fx = x + 120 + v * 60;
        const g = ctx.createLinearGradient(fx, 0, fx + 60, 0);
        g.addColorStop(0, 'rgba(186, 230, 253, 0.15)');
        g.addColorStop(0.5, 'rgba(240, 249, 255, 0.45)');
        g.addColorStop(1, 'rgba(186, 230, 253, 0.15)');
        ctx.fillStyle = g;
        ctx.fillRect(fx, viewH * 0.1, 60, viewH * 0.9);
      }
      const base = viewH * 0.95;
      const cxs = x + 200 - v * 70;
      ctx.fillStyle = theme.canopyLeafLight + 'AA';
      for (let k = -1; k <= 1; k++) {
        const ch = 40 + (k === 0 ? 40 : 15) + v * 25;
        ctx.beginPath();
        ctx.moveTo(cxs + k * 18 - 10, base);
        ctx.lineTo(cxs + k * 18 + k * 8, base - ch);
        ctx.lineTo(cxs + k * 18 + 10, base);
        ctx.closePath();
        ctx.fill();
      }
      if (theme.id === 'iceAurora' && i % 2 === 0) {
        // Northern lights
        ctx.strokeStyle = `rgba(110, 231, 183, ${0.18 + Math.sin(time * 0.8 + i) * 0.08})`;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(x, viewH * 0.22);
        ctx.quadraticCurveTo(x + 150, viewH * (0.12 + Math.sin(time * 0.5 + i) * 0.05), x + 300, viewH * 0.22);
        ctx.stroke();
      }
    } else if (scenery === 'reef') {
      // The sea on the horizon with a palm island now and then
      const horizon = viewH * 0.62;
      ctx.fillStyle = 'rgba(14, 116, 144, 0.55)';
      ctx.fillRect(x, horizon, spacing + 2, viewH - horizon);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + ((k * 97 + time * 10) % spacing), horizon + 10 + k * 18, 30, 2);
      if (i % 2 === 0) {
        const ix = x + 150 + v * 60;
        ctx.fillStyle = theme.earthFill + 'CC';
        ctx.beginPath();
        ctx.ellipse(ix, horizon, 70, 14, 0, Math.PI, 0);
        ctx.fill();
        ctx.strokeStyle = theme.trunkColor + 'CC';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ix, horizon - 10);
        ctx.quadraticCurveTo(ix + 10, horizon - 50, ix + 4, horizon - 80);
        ctx.stroke();
        ctx.fillStyle = theme.canopyLeafDark + 'CC';
        for (const a of [-2.6, -2.0, -1.2, -0.5]) {
          ctx.beginPath();
          ctx.ellipse(ix + 4 + Math.cos(a) * 20, horizon - 80 + Math.sin(a) * 6 + 6, 22, 6, a + Math.PI / 2 + 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (scenery === 'cave' || scenery === 'darkcave') {
      // Stalactite from the ceiling and a glowing crystal cluster
      const sl = viewH * (0.18 + v * 0.22);
      const sx = x + 40 + v * 160;
      ctx.fillStyle = theme.trunkColor + 'EE';
      ctx.beginPath();
      ctx.moveTo(sx - 26, 0);
      ctx.lineTo(sx, sl);
      ctx.lineTo(sx + 26, 0);
      ctx.closePath();
      ctx.fill();
      const cx = x + 180 - v * 60;
      const base = viewH * 0.93;
      const pulse = 0.55 + Math.sin(time * 1.6 + i * 1.3) * 0.2;
      ctx.fillStyle = theme.canopyLeafLight;
      ctx.globalAlpha = pulse;
      for (let k = -1; k <= 1; k++) {
        const ch = 40 + (k === 0 ? 30 : 10) + v * 20;
        ctx.beginPath();
        ctx.moveTo(cx + k * 16 - 8, base);
        ctx.lineTo(cx + k * 16 + k * 6, base - ch);
        ctx.lineTo(cx + k * 16 + 8, base);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }
  if (scenery === 'swamp') {
    // Low mist over the bog
    const g = ctx.createLinearGradient(0, viewH * 0.7, 0, viewH);
    g.addColorStop(0, 'rgba(220, 235, 220, 0)');
    g.addColorStop(1, 'rgba(220, 235, 220, 0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, viewH * 0.7, viewW, viewH * 0.3);
  }
}

/** Foreground weather particles by theme (screen space, drifting with the camera). */
function drawWeather(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  cameraX: number,
  time: number,
  theme: StageDefinition['theme']
): void {
  const weather = theme.weather ?? 'motes';
  const wrapX = (v: number) => ((v % (viewW + 40)) + viewW + 40) % (viewW + 40) - 20;
  const wrapY = (v: number) => ((v % (viewH + 40)) + viewH + 40) % (viewH + 40) - 20;
  ctx.save();
  if (weather === 'motes') {
    drawAmbientMotes(ctx, viewW, viewH, cameraX, time, theme.ambientDust);
  } else if (weather === 'snow') {
    ctx.fillStyle = theme.ambientDust;
    for (let i = 0; i < 46; i++) {
      const speed = 30 + (i % 5) * 12;
      const x = wrapX(i * 131 - cameraX * 0.6 + Math.sin(time * 0.8 + i) * 18);
      const y = wrapY(i * 71 + time * speed);
      ctx.beginPath();
      ctx.arc(x, y, 1.4 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'sand') {
    ctx.strokeStyle = theme.ambientDust;
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 30; i++) {
      const x = wrapX(i * 157 - cameraX * 0.7 - time * (160 + (i % 4) * 40));
      const y = wrapY(i * 59 + Math.sin(time * 2 + i) * 8);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 10 + (i % 3) * 6, y + 1);
      ctx.stroke();
    }
  } else if (weather === 'embers') {
    for (let i = 0; i < 26; i++) {
      const x = wrapX(i * 149 - cameraX * 0.55 + Math.sin(time * 1.3 + i) * 20);
      const y = wrapY(viewH - ((i * 83 + time * (40 + (i % 4) * 15)) % (viewH + 40)));
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(time * 6 + i);
      ctx.fillStyle = i % 3 === 0 ? '#FFD166' : '#FF7A3D';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'leaves') {
    const colors = ['#E0862F', '#C2410C', '#F2A23A'];
    for (let i = 0; i < 18; i++) {
      const x = wrapX(i * 167 - cameraX * 0.6 - time * 30 + Math.sin(time + i) * 40);
      const y = wrapY(i * 89 + time * (28 + (i % 4) * 8));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(time * 2 + i);
      ctx.fillStyle = colors[i % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (weather === 'fireflies') {
    for (let i = 0; i < 22; i++) {
      const x = wrapX(i * 139 - cameraX * 0.4 + Math.sin(time * 0.7 + i * 2) * 30);
      const y = wrapY(i * 67 + Math.cos(time * 0.9 + i) * 24);
      ctx.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.5 + i * 1.7));
      const g = ctx.createRadialGradient(x, y, 0, x, y, 7);
      g.addColorStop(0, theme.canopyLeafLight);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (weather === 'rain') {
    ctx.strokeStyle = theme.ambientDust;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < 60; i++) {
      const x = wrapX(i * 97 - cameraX * 0.8 - time * 90);
      const y = wrapY(i * 53 + time * (620 + (i % 5) * 60));
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
    // Occasional lightning flash
    const phase = time % 7.3;
    if (phase < 0.12 || (phase > 0.2 && phase < 0.26)) {
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }
  ctx.restore();
}

function drawAmbientMotes(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  cameraX: number,
  time: number,
  color: string
): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 18; i++) {
    const mx = ((i * 173 - cameraX * 0.55 + time * (12 + (i % 4) * 5)) % (viewW + 40) + viewW + 40) % (viewW + 40) - 20;
    const my = ((i * 97 + Math.sin(time * 0.9 + i) * 32) % viewH + viewH) % viewH;
    const r = 1.6 + (i % 3) * 0.9;
    ctx.beginPath();
    ctx.arc(mx, my, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// =====================================================================
// World variants: every obstacle and animal has its own look per world
// =====================================================================

/** Swooping bird role (toucan in the jungle). Drawn at its centre, facing +x. */
function drawWorldFlyer(ctx: CanvasRenderingContext2D, t: RuntimeToucan, wk: WorldKey, time: number): void {
  const flap = Math.sin(t.wingPhase);
  const angry = t.state === 'windup';
  if (wk === 'garden') {
    // Ladybird: red shell lifted, wings buzzing underneath
    ctx.fillStyle = 'rgba(241, 245, 249, 0.6)';
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.rotate(-0.4 + s * 0.15 + flap * 0.3);
      ctx.beginPath();
      ctx.ellipse(-6, -12, 6, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = angry ? '#B91C1C' : '#DC2626';
    ctx.beginPath();
    ctx.arc(-2, 0, 14, Math.PI * 1.1, Math.PI * 2.05);
    ctx.lineTo(-2, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-2, 2, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    for (const [x, y] of [[-8, -1], [2, -4], [-3, 6], [6, 4]]) {
      ctx.beginPath();
      ctx.arc(x, y, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-3, -8, 1.6, 18);
    ctx.beginPath();
    ctx.arc(13, 1, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(15, -1, 1.8, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (wk === 'swamp') {
    // Dragonfly: long body, two pairs of glassy wings
    ctx.fillStyle = 'rgba(204, 251, 241, 0.55)';
    for (const [dx, a] of [[-2, -0.5], [4, -0.3]]) {
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(dx, -3);
        ctx.rotate(a + s * (0.3 + flap * 0.5));
        ctx.beginPath();
        ctx.ellipse(0, -10 * s, 4, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.fillStyle = angry ? '#EF4444' : '#0D9488';
    ctx.fillRect(-22, -2, 26, 4);
    ctx.beginPath();
    ctx.ellipse(6, 0, 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#134E4A';
    for (let i = 0; i < 4; i++) ctx.fillRect(-20 + i * 6, -2, 2, 4);
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(12, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const look = {
    mountains: { body: '#78350F', wing: '#57351C', chest: '#FEF3C7', beak: '#FACC15', head: '#78350F' },
    temple: { body: '#1C1917', wing: '#292524', chest: '#44403C', beak: '#D6D3D1', head: '#FDA4AF' },
    volcano: { body: '#DC2626', wing: '#F97316', chest: '#FDE047', beak: '#FACC15', head: '#DC2626' },
    ice: { body: '#F8FAFC', wing: '#E2E8F0', chest: '#FFFFFF', beak: '#334155', head: '#F8FAFC' },
    water: { body: '#F8FAFC', wing: '#94A3B8', chest: '#FFFFFF', beak: '#F59E0B', head: '#F8FAFC' },
  }[wk as 'mountains' | 'temple' | 'volcano' | 'ice' | 'water'];
  if (wk === 'volcano') {
    // Fire bird: a flaming tail and glow
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    g.addColorStop(0, 'rgba(253, 186, 116, 0.5)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-34, -34, 68, 68);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.quadraticCurveTo(-30, -14 + Math.sin(time * 14) * 4, -36, 2);
    ctx.quadraticCurveTo(-28, 6, -12, 4);
    ctx.fill();
  }
  // Wings: wide and flapping (owl wings stay short)
  const span = wk === 'ice' ? 12 : 22;
  ctx.fillStyle = look.wing;
  ctx.beginPath();
  ctx.moveTo(-4, -2);
  ctx.quadraticCurveTo(-span * 0.4, -span * (0.6 + flap * 0.5), -span, -4 - flap * 10);
  ctx.quadraticCurveTo(-span * 0.5, 4, -2, 4);
  ctx.fill();
  // Body
  ctx.fillStyle = look.body;
  ctx.beginPath();
  ctx.ellipse(0, 2, wk === 'ice' ? 14 : 15, wk === 'ice' ? 14 : 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = look.chest;
  ctx.beginPath();
  ctx.ellipse(6, 4, 7, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (wk === 'ice') {
    // Owl: speckles and big round eyes
    ctx.fillStyle = '#94A3B8';
    for (const [x, y] of [[-6, 6], [-2, 10], [-8, 0]]) ctx.fillRect(x, y, 2, 2);
    for (const ex of [3, 10]) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(ex, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(ex + 0.5, -4, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = look.beak;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(8, 4);
    ctx.lineTo(10, 0);
    ctx.fill();
    return;
  }
  // Head and hooked beak
  ctx.fillStyle = look.head;
  ctx.beginPath();
  ctx.arc(13, -5, wk === 'temple' ? 5 : 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = angry ? '#EF4444' : look.beak;
  ctx.beginPath();
  ctx.moveTo(17, -7);
  ctx.quadraticCurveTo(26, -6, 22, 0);
  ctx.lineTo(17, -3);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(14, -6, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

/** Rolling hazard role (coconut in the jungle). Drawn rotated, radius r. */
function drawWorldRoller(ctx: CanvasRenderingContext2D, r: number, wk: WorldKey): void {
  if (wk === 'garden') {
    // Watermelon
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 3;
    for (const a of [-0.9, -0.3, 0.3, 0.9]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * Math.abs(Math.sin(a + 1.2)) * 0.9 + 2, r - 1, 0, -Math.PI / 2, Math.PI / 2, a < 0);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(187, 247, 208, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (wk === 'swamp') {
    // Log end: bark rim and growth rings
    ctx.fillStyle = '#3F2A14';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A16207';
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 1.5;
    for (const k of [0.65, 0.4, 0.15]) {
      ctx.beginPath();
      ctx.arc(1, 1, (r - 4) * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#4D7C0F';
    ctx.fillRect(-r * 0.6, -r, r * 0.8, 3);
    return;
  }
  if (wk === 'ice') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(147, 197, 253, 0.5)';
    ctx.beginPath();
    ctx.arc(3, 3, r * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#BAE6FD';
    for (const [x, y] of [[4, -6], [-6, 5], [7, 6]]) ctx.fillRect(x, y, 2, 2);
    return;
  }
  const look = {
    mountains: ['#57534E', '#78716C', '#44403C'],
    temple: ['#A16207', '#CA8A04', '#713F12'],
    volcano: ['#1C1917', '#292524', '#F97316'],
  }[wk as 'mountains' | 'temple' | 'volcano'];
  // Rough rock outline
  ctx.fillStyle = look[0];
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const rr = r * (i % 2 === 0 ? 1 : 0.88);
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = look[1];
  ctx.beginPath();
  ctx.arc(-2, -2, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = look[2];
  ctx.lineWidth = wk === 'volcano' ? 2.5 : 2;
  ctx.beginPath();
  if (wk === 'temple') {
    // Carved spiral glyph
    for (let k = 0; k < 18; k++) {
      const a = k * 0.6;
      const rr = 2 + k * 0.45;
      if (k === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
  } else {
    ctx.moveTo(-r * 0.5, -r * 0.2);
    ctx.lineTo(0, r * 0.1);
    ctx.lineTo(r * 0.3, -r * 0.4);
    ctx.moveTo(0, r * 0.1);
    ctx.lineTo(r * 0.1, r * 0.6);
  }
  ctx.stroke();
}

/** Ground hazard role (thorn bush in the jungle). */
function drawWorldHazard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey, time: number): void {
  ctx.save();
  const base = y + h;
  if (wk === 'water') {
    // Sea urchins
    const n = Math.max(2, Math.floor(w / 22));
    for (let i = 0; i < n; i++) {
      const cx = x + (i + 0.5) * (w / n);
      const cy = base - 8;
      ctx.strokeStyle = '#4C1D95';
      ctx.lineWidth = 2;
      for (let k = 0; k < 10; k++) {
        const a = Math.PI + (k / 9) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14);
        ctx.stroke();
      }
      ctx.fillStyle = '#6D28D9';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (wk === 'garden') {
    // Thistle patch: spiky leaves and purple flower heads
    const n = Math.max(3, Math.floor(w / 16));
    for (let i = 0; i < n; i++) {
      const sx = x + (i + 0.5) * (w / n);
      const sway = Math.sin(time * 2 + i) * 1.5;
      ctx.strokeStyle = '#3F6212';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx, base);
      ctx.lineTo(sx + sway, base - h + 4);
      ctx.stroke();
      ctx.fillStyle = '#4D7C0F';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx, base - 6);
        ctx.lineTo(sx + s * 8, base - 11);
        ctx.lineTo(sx + s * 3, base - 4);
        ctx.fill();
      }
      ctx.fillStyle = '#A21CAF';
      ctx.beginPath();
      ctx.arc(sx + sway, base - h + 2, 4, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#65A30D';
      ctx.beginPath();
      ctx.arc(sx + sway, base - h + 4, 3.5, 0, Math.PI);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (wk === 'swamp' || wk === 'volcano') {
    // Poison puddle / lava pool, bubbling
    const swamp = wk === 'swamp';
    ctx.fillStyle = swamp ? '#3F6212' : '#7C2D12';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, base - 4, w / 2 + 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = swamp ? '#84CC16' : '#F97316';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, base - 5, w / 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = swamp ? '#D9F99D' : '#FDE047';
    for (let i = 0; i < 4; i++) {
      const ph = (time * 1.4 + i * 0.29) % 1;
      ctx.globalAlpha = 1 - ph;
      ctx.beginPath();
      ctx.arc(x + 8 + ((i * 37) % Math.max(10, w - 16)), base - 6 - ph * 18, 2.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const look = {
    mountains: ['#44403C', '#A8A29E'],
    temple: ['#57534E', '#E7E5E4'],
    ice: ['#0EA5E9', '#E0F2FE'],
  }[wk as 'mountains' | 'temple' | 'ice'];
  const count = Math.max(3, Math.floor(w / 13));
  const step = w / count;
  if (wk === 'temple') {
    ctx.fillStyle = '#78716C';
    ctx.fillRect(x - 2, base - 6, w + 4, 6);
  }
  for (let i = 0; i < count; i++) {
    const sx = x + i * step;
    const hh = wk === 'mountains' ? h * (0.7 + ((i * 37) % 10) / 30) : h;
    ctx.fillStyle = look[0];
    ctx.beginPath();
    ctx.moveTo(sx + 1, base - (wk === 'temple' ? 6 : 0));
    ctx.lineTo(sx + step * (wk === 'mountains' ? 0.4 : 0.5), base - hh);
    ctx.lineTo(sx + step - 1, base - (wk === 'temple' ? 6 : 0));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = look[1];
    ctx.beginPath();
    ctx.moveTo(sx + step * 0.38, base - hh * 0.45);
    ctx.lineTo(sx + step * (wk === 'mountains' ? 0.4 : 0.5), base - hh);
    ctx.lineTo(sx + step * 0.55, base - hh * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** Bounce pad role (mushroom in the jungle). */
function drawWorldBouncer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  capW: number,
  capH: number,
  squash: number,
  anim: number,
  wk: WorldKey,
  time: number
): void {
  ctx.save();
  if (wk === 'garden') {
    // Sunflower springboard
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, baseY - 14 + squash * 6);
    ctx.stroke();
    const fy = baseY - 18 + squash * 6;
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * capW * 0.32, fy + Math.sin(a) * 6, capW * 0.14, 3.5, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(cx, fy, capW * 0.22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'swamp') {
    // Lotus flower on a lily pad
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 3, capW / 2 + 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(cx + i * 6, baseY - 6);
      ctx.rotate(i * 0.35);
      ctx.fillStyle = i % 2 === 0 ? '#F9A8D4' : '#EC4899';
      ctx.beginPath();
      ctx.ellipse(0, -capH * 0.6, 5, capH * 0.75 + 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(cx, baseY - 8 - capH * 0.3, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'volcano') {
    // Steam vent: rock cone, a burst of steam when used
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(cx - capW / 2, baseY);
    ctx.lineTo(cx - 8, baseY - 16);
    ctx.lineTo(cx + 8, baseY - 16);
    ctx.lineTo(cx + capW / 2, baseY);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.fillRect(cx - 6, baseY - 17, 12, 3);
    const puff = anim > 0 ? 1 : 0.35;
    ctx.fillStyle = `rgba(231, 229, 228, ${0.5 * puff})`;
    for (let i = 0; i < 3; i++) {
      const ph = (time * 1.2 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(cx + Math.sin(i * 2 + time * 3) * 4, baseY - 22 - ph * (anim > 0 ? 60 : 24), 5 + ph * 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (wk === 'temple') {
    // Golden bounce plate with an arrow
    ctx.fillStyle = '#78716C';
    ctx.fillRect(cx - capW / 2 - 2, baseY - 8, capW + 4, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(cx - capW / 2, baseY - 12 + squash * 6, capW, 5);
    ctx.fillStyle = '#A16207';
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 11 + squash * 6);
    ctx.lineTo(cx - 5, baseY - 8 + squash * 6);
    ctx.lineTo(cx + 5, baseY - 8 + squash * 6);
    ctx.fill();
  } else {
    // Mountains: a round puffball. Ice: a glassy crystal mushroom.
    const ice = wk === 'ice';
    ctx.fillStyle = ice ? '#BAE6FD' : '#E7E5E4';
    ctx.fillRect(cx - 7, baseY - 12, 14, 12);
    ctx.fillStyle = ice ? 'rgba(56, 189, 248, 0.85)' : '#F5F5F4';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 12 - capH * 0.35, capW / 2, capH * (ice ? 1 : 1.25), 0, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = ice ? 'rgba(255, 255, 255, 0.85)' : '#D6D3D1';
    for (const [dx, dy, r] of [[-0.2, 0.35, 3], [0.15, 0.6, 2.5], [0.3, 0.25, 2]]) {
      ctx.beginPath();
      ctx.arc(cx + capW * dx, baseY - 14 - capH * dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Spiky walker role (hedgehog in the jungle): can't be stomped. */
function drawWorldSpiky(ctx: CanvasRenderingContext2D, hh: RuntimeHedgehog, wk: WorldKey, time: number): void {
  ctx.save();
  ctx.translate(hh.x + hh.w / 2, hh.y + hh.h);
  ctx.scale(hh.dir, 1);
  const step = Math.sin(hh.animPhase) * 2.5;
  if (wk === 'garden') {
    // Spiky caterpillar: green segments with orange spines
    for (let i = 0; i < 5; i++) {
      const sx = -16 + i * 8;
      const bob = Math.sin(hh.animPhase + i * 0.9) * 2;
      ctx.fillStyle = i % 2 === 0 ? '#16A34A' : '#22C55E';
      ctx.beginPath();
      ctx.arc(sx, -8 + bob, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(sx - 2, -14 + bob);
      ctx.lineTo(sx, -22 + bob);
      ctx.lineTo(sx + 2, -14 + bob);
      ctx.fill();
    }
    ctx.fillStyle = '#15803D';
    ctx.beginPath();
    ctx.arc(22, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(25, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'swamp') {
    // Snapping turtle with a spiked shell
    ctx.fillStyle = '#365314';
    ctx.fillRect(-12, -5 + step * 0.3, 6, 5);
    ctx.fillRect(6, -5 - step * 0.3, 6, 5);
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(0, -10, 17, 11, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#1A2E05';
    for (const sx of [-10, -3, 4, 11]) {
      ctx.beginPath();
      ctx.moveTo(sx - 3, -16);
      ctx.lineTo(sx, -26);
      ctx.lineTo(sx + 3, -16);
      ctx.fill();
    }
    ctx.fillStyle = '#65A30D';
    ctx.beginPath();
    ctx.ellipse(18, -8, 6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(20, -10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (wk === 'temple') {
    // Scorpion: claws in front, stinger curled over the back
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-6 + i * 6, -6);
      ctx.lineTo(-9 + i * 6, 0 + (i % 2 ? step : -step) * 0.3);
      ctx.stroke();
    }
    ctx.fillStyle = '#B45309';
    ctx.beginPath();
    ctx.ellipse(0, -8, 13, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-11, -9);
    ctx.quadraticCurveTo(-22, -26, -6, -30 + Math.sin(time * 6) * 2);
    ctx.stroke();
    ctx.fillStyle = '#F87171';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-1, -29);
    ctx.lineTo(-7, -26);
    ctx.fill();
    ctx.fillStyle = '#B45309';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(17, -9 + s * 4, 5, 3, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Porcupine (mountains), magma hedgehog (volcano), frost hedgehog (ice)
    const look = {
      mountains: { quill: '#57534E', tip: '#F5F5F4', body: '#78350F', face: '#A16207', len: 30 },
      volcano: { quill: '#1C1917', tip: '#F97316', body: '#292524', face: '#44403C', len: 24 },
      ice: { quill: '#7DD3FC', tip: '#FFFFFF', body: '#E2E8F0', face: '#F8FAFC', len: 24 },
    }[wk as 'mountains' | 'volcano' | 'ice'];
    ctx.fillStyle = '#292524';
    ctx.fillRect(-10, -4 + step * 0.3, 6, 4);
    ctx.fillRect(5, -4 - step * 0.3, 6, 4);
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (i / 7) * Math.PI;
      ctx.fillStyle = look.quill;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 14 - 3, -10 + Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * look.len, -10 + Math.sin(a) * (look.len - 3));
      ctx.lineTo(Math.cos(a) * 14 + 3, -10 + Math.sin(a) * 10);
      ctx.fill();
      ctx.fillStyle = look.tip;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (look.len - 1), -10 + Math.sin(a) * (look.len - 4), wk === 'volcano' ? 2.2 : 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = look.body;
    ctx.beginPath();
    ctx.ellipse(0, -9, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = look.face;
    ctx.beginPath();
    ctx.ellipse(13, -7, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(19, -7, 2, 0, Math.PI * 2);
    ctx.arc(13, -10, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Swamp's hanging hazard: a snake dropping from a branch. */
function drawSnake(ctx: CanvasRenderingContext2D, sp: RuntimeSpider, time: number): void {
  ctx.save();
  if (!sp.alive) {
    ctx.translate(sp.x, sp.y);
    ctx.scale(1.4, 0.4);
    ctx.fillStyle = '#4D7C0F';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // Body hangs from the branch down to the head, swaying
  const sway = Math.sin(time * 3 + sp.phase) * 6;
  ctx.strokeStyle = '#4D7C0F';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sp.x, sp.anchorY);
  ctx.bezierCurveTo(sp.x + 14 + sway, sp.anchorY + (sp.y - sp.anchorY) * 0.35, sp.x - 14 - sway, sp.anchorY + (sp.y - sp.anchorY) * 0.7, sp.x, sp.y - 6);
  ctx.stroke();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 7]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#65A30D';
  ctx.beginPath();
  ctx.ellipse(sp.x, sp.y, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.arc(sp.x - 3.5, sp.y - 2, 2, 0, Math.PI * 2);
  ctx.arc(sp.x + 3.5, sp.y - 2, 2, 0, Math.PI * 2);
  ctx.fill();
  if (Math.sin(time * 5 + sp.phase) > 0.3) {
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y + 9);
    ctx.lineTo(sp.x, sp.y + 15);
    ctx.lineTo(sp.x - 2, sp.y + 17);
    ctx.moveTo(sp.x, sp.y + 15);
    ctx.lineTo(sp.x + 2, sp.y + 17);
    ctx.stroke();
  }
  ctx.restore();
}

/** Swamp's flying pest: a giant mosquito. */
function drawMosquito(ctx: CanvasRenderingContext2D, bat: RuntimeBat, time: number): void {
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const buzz = Math.sin(time * 60) * 0.6;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.6)';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.5 + buzz * 0.4));
    ctx.beginPath();
    ctx.ellipse(s * 4, -10, 5, 12, s * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 3, 4);
    ctx.lineTo(i * 9, 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#44403C';
  ctx.beginPath();
  ctx.ellipse(0, 2, 5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.ellipse(0, 6, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#292524';
  ctx.beginPath();
  ctx.arc(0, -7, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#292524';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, -20);
  ctx.stroke();
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(-2, -8, 1.3, 0, Math.PI * 2);
  ctx.arc(2, -8, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Cloud platform for the sky garden. */
function drawCloudBlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, alpha: number): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.7, w / 2, h * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  const n = Math.max(3, Math.round(w / 32));
  for (let i = 0; i < n; i++) {
    const cx = x + ((i + 0.5) * w) / n;
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.4, Math.min(h * 0.75, w / n / 1.4), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillRect(x + 4, y + h * 0.35, w - 8, h * 0.4);
  ctx.restore();
}

/** Garden snail: slow, stompable. */
function drawSnail(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  const stretch = Math.sin(b.animPhase * 0.4) * 2;
  // Foot
  ctx.fillStyle = '#A3E635';
  ctx.beginPath();
  ctx.ellipse(2 + stretch * 0.5, -4, 18 + stretch, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye stalks
  ctx.strokeStyle = '#A3E635';
  ctx.lineWidth = 2.5;
  for (const s of [0, 5]) {
    ctx.beginPath();
    ctx.moveTo(14 + stretch, -6);
    ctx.lineTo(18 + s + stretch, -20 + Math.sin(time * 3 + s) * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(18 + s + stretch, -21 + Math.sin(time * 3 + s) * 1.5, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Spiral shell
  ctx.fillStyle = '#C2410C';
  ctx.beginPath();
  ctx.arc(-4, -14, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let k = 0; k < 16; k++) {
    const a = k * 0.7;
    const rr = 1.5 + k * 0.55;
    if (k === 0) ctx.moveTo(-4 + Math.cos(a) * rr, -14 + Math.sin(a) * rr);
    else ctx.lineTo(-4 + Math.cos(a) * rr, -14 + Math.sin(a) * rr);
  }
  ctx.stroke();
  ctx.restore();
}

/** Garden wasp (the flying pest that dives at you). */
function drawWasp(ctx: CanvasRenderingContext2D, bat: RuntimeBat, time: number): void {
  ctx.save();
  ctx.translate(bat.x, bat.y);
  if (!bat.alive) ctx.scale(1.3, 0.4);
  const buzz = Math.sin(time * 60) * 0.5;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.rotate(s * (0.6 + buzz * 0.4));
    ctx.beginPath();
    ctx.ellipse(s * 3, -11, 5, 11, s * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.ellipse(0, 4, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(-7, 2, 14, 3);
  ctx.fillRect(-6, 8, 12, 3);
  ctx.beginPath();
  ctx.moveTo(-2, 13);
  ctx.lineTo(0, 19);
  ctx.lineTo(2, 13);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -7, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F87171';
  ctx.beginPath();
  ctx.arc(-2, -8, 1.4, 0, Math.PI * 2);
  ctx.arc(2, -8, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Penguin: the ice world's ground patroller, sliding on its belly. */
function drawPenguin(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  else ctx.scale(b.dir, 1);
  ctx.rotate(-1.35);
  // Body lying forward
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(10, 0, 15, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.ellipse(10, 4, 11, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(24, -2);
  ctx.lineTo(30, 0);
  ctx.lineTo(24, 2);
  ctx.fill();
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(20, -3, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(20.5, -3, 1.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Ice spray behind it
  if (b.alive) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    for (let i = 0; i < 3; i++) {
      const ph = (time * 4 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(b.x + b.w / 2 - b.dir * (12 + ph * 16), b.y + b.h - 2 - ph * 6, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Moving raft by world: lily pad, stone or gold slab, basalt, ice floe. */
function drawWorldRaft(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, wk: WorldKey): void {
  ctx.save();
  if (wk === 'garden') {
    drawCloudBlock(ctx, x, y, w, h, 1);
    ctx.restore();
    return;
  }
  if (wk === 'swamp') {
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2 + 3, 0, 0.15, Math.PI * 2 - 0.15);
    ctx.lineTo(x + w / 2, y + h / 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2 - 2, w / 2 - 4, h / 2, 0, 0.2, Math.PI * 2 - 0.2);
    ctx.lineTo(x + w / 2, y + h / 2 - 2);
    ctx.fill();
    ctx.fillStyle = '#F9A8D4';
    ctx.beginPath();
    ctx.arc(x + w * 0.25, y + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const look = {
    mountains: ['#44403C', '#78716C', '#F1F5F9'],
    temple: ['#713F12', '#A16207', '#FACC15'],
    volcano: ['#0C0A09', '#292524', '#F97316'],
    ice: ['rgba(14, 116, 144, 0.9)', 'rgba(125, 211, 252, 0.85)', '#F0F9FF'],
  }[wk as 'mountains' | 'temple' | 'volcano' | 'ice'];
  ctx.fillStyle = look[0];
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = look[1];
  roundRect(ctx, x + 3, y + 3, w - 6, h - 7, 4);
  ctx.fill();
  ctx.fillStyle = look[2];
  if (wk === 'volcano') ctx.fillRect(x + 8, y + h / 2, w - 16, 2);
  else ctx.fillRect(x + 4, y - 1, w - 8, 4);
  ctx.restore();
}

/** Crumbling block by world: rotting log, cracked rock, sandstone, obsidian, ice. */
function drawWorldCrumble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  wk: WorldKey,
  shaking: boolean,
  time: number
): void {
  if (wk === 'garden') {
    // A puff of cloud that wobbles and fades when it is about to go
    drawCloudBlock(ctx, x, y, w, h, shaking ? 0.6 + Math.sin(time * 30) * 0.2 : 1);
    return;
  }
  const look = {
    swamp: ['#3F2A14', '#6B4423', '#4D7C0F'],
    mountains: ['#44403C', '#78716C', '#F1F5F9'],
    temple: ['#92400E', '#D6A86B', '#78350F'],
    volcano: ['#0C0A09', '#1C1917', '#F97316'],
    ice: ['rgba(3, 105, 161, 0.9)', 'rgba(186, 230, 253, 0.85)', '#FFFFFF'],
  }[wk as 'swamp' | 'mountains' | 'temple' | 'volcano' | 'ice'];
  ctx.save();
  ctx.fillStyle = look[0];
  roundRect(ctx, x, y, w, h, wk === 'swamp' ? 12 : 5);
  ctx.fill();
  ctx.fillStyle = look[1];
  roundRect(ctx, x + 3, y + 3, w - 6, h - 7, 4);
  ctx.fill();
  // Cracks glow / show when it starts to give way
  const crack = wk === 'volcano' ? (shaking ? '#FDE047' : 'rgba(249, 115, 22, 0.6)') : shaking ? '#FEF08A' : look[0];
  ctx.strokeStyle = crack;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, y + 4);
  ctx.lineTo(x + w * 0.43, y + h * 0.55);
  ctx.lineTo(x + w * 0.37, y + h - 3);
  ctx.moveTo(x + w * 0.68, y + 4);
  ctx.lineTo(x + w * 0.62, y + h * 0.65);
  ctx.stroke();
  ctx.fillStyle = look[2];
  if (wk === 'swamp') {
    // Little mushrooms on the rotting log
    for (const fx of [0.2, 0.75]) {
      ctx.beginPath();
      ctx.arc(x + w * fx, y - 1, 4, Math.PI, 0);
      ctx.fill();
    }
  } else if (wk === 'mountains' || wk === 'ice') {
    roundRect(ctx, x + 4, y - 2, w - 8, 5, 2.5);
    ctx.fill();
    if (wk === 'ice') {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.4 + Math.sin(time * 3) * 0.2})`;
      ctx.fillRect(x + w * 0.15, y + 5, 10, 2);
    }
  } else if (wk === 'temple') {
    ctx.fillRect(x + w / 2 - 4, y + 6, 8, 2);
    ctx.fillRect(x + w / 2 - 1, y + 4, 2, 7);
  }
  ctx.restore();
}

// =====================================================================
// Gadgets: swinging spike balls, falling rocks, fans, doors, rope bridges, secret rooms
// =====================================================================

const GADGET_TINT: Record<WorldKey, { metal: string; dark: string; glow?: string }> = {
  jungle: { metal: '#57534E', dark: '#292524' },
  swamp: { metal: '#4D7C0F', dark: '#1A2E05' },
  mountains: { metal: '#78716C', dark: '#44403C' },
  temple: { metal: '#A16207', dark: '#713F12' },
  volcano: { metal: '#1C1917', dark: '#0C0A09', glow: '#F97316' },
  ice: { metal: '#7DD3FC', dark: '#0369A1' },
  garden: { metal: '#78716C', dark: '#44403C' },
  dark: { metal: '#475569', dark: '#1E293B' },
  water: { metal: '#0E7490', dark: '#164E63' },
};

function drawPendulum(ctx: CanvasRenderingContext2D, p: RuntimePendulum, wk: WorldKey): void {
  const tint = GADGET_TINT[wk];
  ctx.save();
  // Anchor and chain
  ctx.fillStyle = tint.dark;
  ctx.fillRect(p.ax - 10, p.ay - 6, 20, 8);
  ctx.strokeStyle = '#A8A29E';
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(p.ax, p.ay);
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // Spiked ball
  ctx.translate(p.x, p.y);
  if (tint.glow) {
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, p.r * 2);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.45)');
    g.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(-p.r * 2, -p.r * 2, p.r * 4, p.r * 4);
  }
  ctx.fillStyle = '#E7E5E4';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.3) * p.r, Math.sin(a - 0.3) * p.r);
    ctx.lineTo(Math.cos(a) * (p.r + 9), Math.sin(a) * (p.r + 9));
    ctx.lineTo(Math.cos(a + 0.3) * p.r, Math.sin(a + 0.3) * p.r);
    ctx.fill();
  }
  ctx.fillStyle = tint.metal;
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.arc(-p.r * 0.35, -p.r * 0.35, p.r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFallRock(ctx: CanvasRenderingContext2D, rk: RuntimeFallRock, wk: WorldKey, time: number): void {
  ctx.save();
  const jitter = rk.state === 'shake' ? Math.sin(time * 70) * 2.5 : 0;
  const x = rk.x + jitter;
  // Warning: a shadow on the floor while it shakes or falls
  if (rk.state === 'shake' || rk.state === 'fall') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(rk.x + rk.w / 2, rk.floorY - 2, rk.w * 0.6, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crack in the ceiling it hangs from
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(rk.x - 6, rk.homeY - 6, rk.w + 12, 5);
  const ice = wk === 'ice';
  const lava = wk === 'volcano';
  ctx.fillStyle = ice ? '#BAE6FD' : lava ? '#292524' : '#78716C';
  ctx.strokeStyle = ice ? '#0284C7' : '#44403C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  // A pointed stalactite-like rock
  ctx.moveTo(x, rk.y);
  ctx.lineTo(x + rk.w, rk.y);
  ctx.lineTo(x + rk.w * 0.75, rk.y + rk.h * 0.7);
  ctx.lineTo(x + rk.w / 2, rk.y + rk.h);
  ctx.lineTo(x + rk.w * 0.25, rk.y + rk.h * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (lava) {
    ctx.strokeStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(x + rk.w * 0.4, rk.y + 4);
    ctx.lineTo(x + rk.w * 0.55, rk.y + rk.h * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFan(ctx: CanvasRenderingContext2D, f: RuntimeFan, wk: WorldKey, time: number): void {
  ctx.save();
  // The fan sits on the upwind side of its zone, on the floor
  const fx = f.dir > 0 ? f.x - 10 : f.x + f.w + 10;
  const fy = f.y + f.h - 34;
  const tint = GADGET_TINT[wk];
  ctx.fillStyle = tint.dark;
  ctx.fillRect(fx - 6, fy + 10, 12, 24);
  ctx.save();
  ctx.translate(fx, fy);
  ctx.fillStyle = tint.metal;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 18);
  ctx.fillStyle = '#E7E5E4';
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.ellipse(0, -8, 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Wind streaks across the zone
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const k = (time * 1.6 + i * 0.37) % 1;
    const x = f.dir > 0 ? f.x + k * f.w : f.x + f.w - k * f.w;
    const y = f.y + 14 + ((i * 41) % Math.max(20, f.h - 28));
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + f.dir * 26, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDoor(ctx: CanvasRenderingContext2D, d: RuntimeDoor, wk: WorldKey, time: number): void {
  ctx.save();
  const tint = GADGET_TINT[wk];
  // Floor button (sinks when pressed)
  const b = d.button;
  ctx.fillStyle = tint.dark;
  ctx.fillRect(b.x - 4, b.y - 4, b.w + 8, 4);
  ctx.fillStyle = d.pressed ? '#22C55E' : '#EF4444';
  ctx.fillRect(b.x, b.y - (d.pressed ? 4 : 9), b.w, d.pressed ? 4 : 6);
  // Frame and the door sliding up into it
  const shown = d.h * (1 - d.open);
  ctx.fillStyle = tint.dark;
  ctx.fillRect(d.x - 4, d.y - 8, d.w + 8, 8);
  if (shown > 2) {
    ctx.fillStyle = tint.metal;
    ctx.fillRect(d.x, d.y, d.w, shown);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let yy = d.y + 20; yy < d.y + shown - 6; yy += 34) ctx.fillRect(d.x + 3, yy, d.w - 6, 3);
    // Lamp: red = shut, green = open; a timed door blinks as it is about to shut
    const closing = d.holdTime > 0 && d.pressed === false && d.open > 0 && d.timer < 1.5;
    ctx.fillStyle = d.open > 0.5 ? (closing && Math.sin(time * 20) > 0 ? '#FACC15' : '#22C55E') : '#EF4444';
    ctx.beginPath();
    ctx.arc(d.x + d.w / 2, d.y + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // A dotted line linking the button to its door
  ctx.strokeStyle = d.pressed ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.35)';
  ctx.setLineDash([4, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x + b.w / 2, b.y - 2);
  ctx.lineTo(d.x + d.w / 2, b.y - 2);
  ctx.stroke();
  ctx.restore();
}

function drawBridgePlank(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, shaking: boolean): void {
  ctx.save();
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.lineTo(x + w, y + 2);
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x + w, y - 18);
  ctx.moveTo(x + w / 2, y - 18);
  ctx.lineTo(x + w / 2, y);
  ctx.stroke();
  ctx.fillStyle = shaking ? '#B45309' : '#A16207';
  ctx.fillRect(x + 2, y, w - 4, 10);
  ctx.fillStyle = '#713F12';
  ctx.fillRect(x + 2, y + 7, w - 4, 3);
  ctx.restore();
}

function drawSecretRoom(ctx: CanvasRenderingContext2D, room: RuntimeSecretRoom, theme: StageDefinition['theme'], time: number): void {
  ctx.save();
  if (!room.found) {
    // Covered: looks like the rest of the block
    ctx.fillStyle = theme.earthFill;
    ctx.fillRect(room.x - 1, room.y - 1, room.w + 2, room.h + 2);
  } else {
    // Cosy hidden room
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(room.x, room.y, room.w, room.h);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.08)';
    ctx.fillRect(room.x, room.y, room.w, room.h);
  }
  // The trapdoor: faint cracks and a rare glint as a hint
  const tr = room.trap;
  if (!tr.broken) {
    // More cracks with each landing on it
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.lineWidth = 1.5 + tr.cracks;
    ctx.beginPath();
    ctx.moveTo(tr.x + 6, tr.y + 3);
    ctx.lineTo(tr.x + tr.w * 0.35, tr.y + 11);
    ctx.lineTo(tr.x + tr.w * 0.6, tr.y + 5);
    ctx.lineTo(tr.x + tr.w - 6, tr.y + 13);
    if (tr.cracks >= 1) {
      ctx.moveTo(tr.x + tr.w * 0.35, tr.y + 11);
      ctx.lineTo(tr.x + tr.w * 0.3, tr.y + 26);
    }
    if (tr.cracks >= 2) {
      ctx.moveTo(tr.x + tr.w * 0.6, tr.y + 5);
      ctx.lineTo(tr.x + tr.w * 0.72, tr.y + 24);
    }
    ctx.stroke();
    const k = (time * 0.35) % 1;
    if (k < 0.12) {
      ctx.fillStyle = `rgba(255, 255, 255, ${1 - k / 0.12})`;
      drawMiniStar(ctx, tr.x + tr.w / 2, tr.y - 4, 3);
      ctx.fill();
    }
  }
  ctx.restore();
}

// =====================================================================
// Dark caves and water
// =====================================================================

/** Which world's look an obstacle role borrows (the dark caves and the reef reuse a few). */
function roleLook(wk: WorldKey, role: 'fly' | 'roll' | 'hazard' | 'bounce' | 'spiky' | 'spider' | 'bat' | 'raft' | 'crumble'): WorldKey {
  if (wk === 'dark') {
    return ({ fly: 'temple', roll: 'mountains', hazard: 'ice', bounce: 'ice', spiky: 'volcano', spider: 'dark', bat: 'dark', raft: 'mountains', crumble: 'mountains' } as const)[role];
  }
  if (wk === 'water') {
    return ({ fly: 'water', roll: 'jungle', hazard: 'water', bounce: 'swamp', spiky: 'swamp', spider: 'jungle', bat: 'mountains', raft: 'jungle', crumble: 'jungle' } as const)[role];
  }
  return wk;
}

let darkCanvas: HTMLCanvasElement | null = null;

/** Covers the view in darkness with soft holes at every light. */
function drawDarkness(ctx: CanvasRenderingContext2D, viewW: number, viewH: number, lights: LightSpot[], camX: number, camY: number): void {
  // Half resolution is plenty for soft light edges
  const scale = 0.5;
  const w = Math.max(1, Math.ceil(viewW * scale));
  const h = Math.max(1, Math.ceil(viewH * scale));
  if (!darkCanvas) darkCanvas = document.createElement('canvas');
  if (darkCanvas.width !== w || darkCanvas.height !== h) {
    darkCanvas.width = w;
    darkCanvas.height = h;
  }
  const d = darkCanvas.getContext('2d');
  if (!d) return;
  d.globalCompositeOperation = 'source-over';
  d.clearRect(0, 0, w, h);
  d.fillStyle = 'rgba(3, 4, 10, 0.94)';
  d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  for (const l of lights) {
    const x = (l.x - camX) * scale;
    const y = (l.y - camY) * scale;
    const r = l.r * scale;
    if (x < -r || y < -r || x > w + r || y > h + r) continue;
    const g = d.createRadialGradient(x, y, r * 0.15, x, y, r);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(0.6, 'rgba(0, 0, 0, 0.75)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    d.fillStyle = g;
    d.beginPath();
    d.arc(x, y, r, 0, Math.PI * 2);
    d.fill();
  }
  d.globalCompositeOperation = 'source-over';
  ctx.drawImage(darkCanvas, 0, 0, viewW, viewH);
}

function drawTorch(ctx: CanvasRenderingContext2D, tc: RuntimeTorch, time: number): void {
  ctx.save();
  ctx.fillStyle = '#44403C';
  ctx.fillRect(tc.x - 3, tc.y - 44, 6, 44);
  ctx.fillStyle = '#78350F';
  ctx.fillRect(tc.x - 6, tc.y - 48, 12, 6);
  const flick = 1 + Math.sin(time * 14 + tc.x) * 0.12;
  const g = ctx.createRadialGradient(tc.x, tc.y - 56, 2, tc.x, tc.y - 56, 40);
  g.addColorStop(0, 'rgba(253, 186, 116, 0.6)');
  g.addColorStop(1, 'rgba(253, 186, 116, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(tc.x - 40, tc.y - 96, 80, 80);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.ellipse(tc.x, tc.y - 56, 6 * flick, 11 * flick, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(tc.x, tc.y - 53, 3, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFirefly(ctx: CanvasRenderingContext2D, x: number, y: number, time: number): void {
  ctx.save();
  const glow = 0.6 + Math.sin(time * 5) * 0.4;
  const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
  g.addColorStop(0, `rgba(217, 249, 157, ${glow})`);
  g.addColorStop(1, 'rgba(217, 249, 157, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 14, y - 14, 28, 28);
  ctx.fillStyle = '#ECFCCB';
  ctx.beginPath();
  ctx.arc(x, y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Water over the pools: tinted body, a moving wave line and light rays. */
function drawWaterVolume(ctx: CanvasRenderingContext2D, waterY: number, camX: number, viewW: number, stageH: number, time: number): void {
  ctx.save();
  const x0 = camX - 20;
  const w = viewW + 40;
  const g = ctx.createLinearGradient(0, waterY, 0, stageH);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.32)');
  g.addColorStop(1, 'rgba(12, 74, 110, 0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(x0, waterY, w, stageH - waterY);
  // Light rays
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  for (let k = 0; k < 6; k++) {
    const rx = x0 + ((k * 173 + time * 14) % w);
    ctx.beginPath();
    ctx.moveTo(rx, waterY);
    ctx.lineTo(rx + 30, waterY);
    ctx.lineTo(rx - 40, stageH);
    ctx.lineTo(rx - 90, stageH);
    ctx.fill();
  }
  // Surface waves
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = x0; x <= x0 + w; x += 12) {
    const y = waterY + Math.sin(x * 0.04 + time * 2.4) * 2.5;
    if (x === x0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Row of bubbles over the monkey: the air left under water. */
function drawAirMeter(ctx: CanvasRenderingContext2D, x: number, y: number, air: number, time: number): void {
  ctx.save();
  const n = 5;
  const full = air * n;
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, full - i));
    const bx = x + (i - (n - 1) / 2) * 12;
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(bx, y, 4.5, 0, Math.PI * 2);
    ctx.stroke();
    if (k > 0) {
      ctx.fillStyle = air < 0.3 && Math.sin(time * 14) > 0 ? '#F87171' : `rgba(125, 211, 252, ${0.4 + k * 0.6})`;
      ctx.beginPath();
      ctx.arc(bx, y, 4.5 * k, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawAirBubble(ctx: CanvasRenderingContext2D, b: RuntimeBubble): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(240, 249, 255, 0.95)';
  ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFish(ctx: CanvasRenderingContext2D, f: RuntimeFish, time: number): void {
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.dir, 1);
  const wag = Math.sin(time * 10 + f.minX) * 0.35;
  ctx.fillStyle = '#F97316';
  ctx.save();
  ctx.translate(-14, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -9);
  ctx.lineTo(-12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-6, -8, 4, 16);
  ctx.fillRect(4, -8, 3, 16);
  // Spiky fin on its back: it stings
  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.lineTo(-2, -16);
  ctx.lineTo(2, -8);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(9, -2, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawJelly(ctx: CanvasRenderingContext2D, j: RuntimeJelly, time: number): void {
  ctx.save();
  ctx.translate(j.x, j.y);
  const pulse = 1 + Math.sin(time * 4 + j.phase) * 0.08;
  ctx.fillStyle = 'rgba(244, 114, 182, 0.75)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * pulse, 12 / pulse, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(244, 114, 182, 0.7)';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 5, 0);
    ctx.quadraticCurveTo(i * 5 + Math.sin(time * 5 + i) * 4, 10, i * 5, 20);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-5, -5, 4, 2.5, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Beach crab: walks sideways, stompable. */
function drawCrab(ctx: CanvasRenderingContext2D, b: RuntimeBeetle, time: number): void {
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h);
  if (!b.alive) ctx.scale(1.35, 0.38);
  const step = Math.sin(b.animPhase) * 2;
  ctx.strokeStyle = '#B91C1C';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * (6 + i * 3), -6);
      ctx.lineTo(s * (12 + i * 4), (i % 2 ? step : -step) * 0.6);
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.ellipse(0, -9, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Claws
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 17, -15 + Math.sin(time * 6 + s) * 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#0F172A';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 4, -17, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Great bat (Darkness world): flies like the eagle. */
function drawBigBatBody(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const W = boss.w;
  const H = boss.h;
  const grounded = boss.state === 'grounded' || boss.state === 'hurt';
  const fur = flash ? '#FFFFFF' : boss.phase2 ? '#4C1D95' : '#1E1B4B';
  const wing = flash ? '#E7E5E4' : '#312E81';
  const cy = -H * 0.5;
  const flap = grounded ? 0.2 : Math.sin(time * 12) * 0.7;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0, cy - 4);
    ctx.scale(s, 1);
    ctx.rotate(-flap * 0.5);
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(8, -4);
    ctx.quadraticCurveTo(W * 0.35, -H * 0.6, W * 0.62, -H * 0.2);
    ctx.quadraticCurveTo(W * 0.5, -H * 0.1, W * 0.48, H * 0.12);
    ctx.quadraticCurveTo(W * 0.36, 0, W * 0.3, H * 0.15);
    ctx.quadraticCurveTo(W * 0.2, 0, 8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, cy, W * 0.18, H * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ears
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 6, cy - H * 0.28);
    ctx.lineTo(s * 14, cy - H * 0.58);
    ctx.lineTo(s * 16, cy - H * 0.24);
    ctx.fill();
  }
  // Glowing eyes and fangs
  ctx.fillStyle = boss.phase2 ? '#EF4444' : '#FACC15';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * 6, cy - H * 0.12, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#F8FAFC';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 3, cy + 2);
    ctx.lineTo(s * 5, cy + 9);
    ctx.lineTo(s * 7, cy + 2);
    ctx.fill();
  }
  if (boss.mega) {
    ctx.fillStyle = '#A78BFA';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(dx - 3, cy - H * 0.36);
      ctx.lineTo(dx, cy - H * 0.52);
      ctx.lineTo(dx + 3, cy - H * 0.36);
      ctx.fill();
    }
  }
}

/** Octopus (Diving world). */
function drawOctopusBoss(ctx: CanvasRenderingContext2D, boss: RuntimeGorillaBoss, time: number): void {
  const flash = boss.hitFlashTimer > 0;
  const skin = flash ? '#FFFFFF' : boss.phase2 ? '#B91C1C' : boss.mega ? '#7E22CE' : '#A855F7';
  const dark = flash ? '#E7E5E4' : '#581C87';
  const floor = boss.floorY;
  const pulse = 0.55 + Math.sin(time * 28) * 0.45;
  const cx = boss.x + boss.w / 2;
  const st = boss.state;
  ctx.save();
  if (boss.alive && st === 'slamWindup') {
    ctx.fillStyle = `rgba(239, 68, 68, ${0.14 + pulse * 0.14})`;
    ctx.fillRect(boss.targetX - 40, floor - 70, 80, 70);
  }
  // The slamming tentacle: raised over the target, or lying on the floor after a slam
  if (boss.alive && (st === 'slamWindup' || st === 'slam' || st === 'stuck')) {
    const up = st === 'slamWindup';
    const tipY = up ? floor - 230 - Math.min(1, boss.timer / 0.3) * 30 : floor - 10;
    ctx.strokeStyle = skin;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, boss.y + boss.h * 0.6);
    ctx.quadraticCurveTo((cx + boss.targetX) / 2, up ? floor - 280 : floor - 60, boss.targetX, tipY);
    ctx.stroke();
    ctx.fillStyle = '#F5D0FE';
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const px = cx + (boss.targetX - cx) * t;
      const py = (1 - t) * (1 - t) * (boss.y + boss.h * 0.6) + 2 * (1 - t) * t * (up ? floor - 280 : floor - 60) + t * t * tipY;
      ctx.beginPath();
      ctx.arc(px, py + 5, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.translate(cx, floor);
  applyDefeatFade(ctx, boss);
  ctx.scale(boss.scaleX, boss.scaleY);
  const W = boss.w;
  const H = boss.h;
  const droop = st === 'stuck' ? 18 : 0;
  // Tentacles curling on the floor
  ctx.strokeStyle = skin;
  ctx.lineCap = 'round';
  ctx.lineWidth = 12;
  for (let i = 0; i < 6; i++) {
    const bx = -W * 0.4 + (i * W * 0.8) / 5;
    const sway = Math.sin(time * 3 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(bx * 0.6, -H * 0.3);
    ctx.quadraticCurveTo(bx, -6, bx + sway, -4);
    ctx.stroke();
  }
  // Head (droops when stuck: the weak moment)
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -H * 0.62 + droop, W * 0.42, H * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  for (const [x, y] of [[-W * 0.18, -H * 0.82], [W * 0.12, -H * 0.9], [W * 0.24, -H * 0.62]]) {
    ctx.beginPath();
    ctx.arc(x, y + droop, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eyes
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(s * W * 0.14, -H * 0.5 + droop, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    if (st === 'stuck') {
      ctx.fillRect(s * W * 0.14 - 6, -H * 0.5 + droop, 12, 2.5);
    } else {
      ctx.beginPath();
      ctx.arc(s * W * 0.14 + boss.facing * 3, -H * 0.5 + droop + 2, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (boss.mega) {
    ctx.fillStyle = '#FACC15';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.moveTo(dx - 5, -H * 1.02 + droop);
      ctx.lineTo(dx, -H * 1.2 + droop);
      ctx.lineTo(dx + 5, -H * 1.02 + droop);
      ctx.fill();
    }
  }
  ctx.restore();
  if (st === 'stuck' && boss.alive) {
    ctx.save();
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 3; i++) {
      const a = time * 4 + (i / 3) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 26, boss.y - 6 + Math.sin(a) * 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawMiniStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a1 = (i * Math.PI * 2) / 5 - Math.PI / 2;
    const a2 = a1 + Math.PI / 5;
    const x1 = cx + Math.cos(a1) * r;
    const y1 = cy + Math.sin(a1) * r;
    const x2 = cx + Math.cos(a2) * (r * 0.45);
    const y2 = cy + Math.sin(a2) * (r * 0.45);
    if (i === 0) ctx.moveTo(x1, y1);
    else ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.closePath();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
