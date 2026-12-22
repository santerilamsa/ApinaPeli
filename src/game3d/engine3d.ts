/**
 * The 3D game: scene, game rules and main loop. React only hosts the canvas and
 * the HUD (see Game3D.tsx); everything that happens in the world lives here.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BANKS, BankShape, buildBanks } from './nature';
import { windTime } from './surface';
import { Air, makeBlobShadow, makeLiquid, makeSky, Puffs } from './fx';
import { getDaily3d, RUSH_LEVELS, RUSH_PAUSE, saveDailyTime, saveRushWin } from './challenges';
import { crateBox, crusherBox, LEVELS, LevelDef, LevelEntry, MOVER_THICK, moverBox, slabBox } from './level';
import { LevelRecord, loadLastLevel, loadRecords, saveLastLevel, saveResult } from './records';
import { makeDecor } from './decor';
import { makeAnimal, poseAnimal, AnimalRig } from './animalmodels';
import { Animal, animalFor, contact, newAnimal, stepAnimal } from './animals';
import { bendAt, installBend, setBend, widenBounds } from './bend';
import {
  boulderCount, boulderHits, bouldersAt, bounce, canGrab, CRUMBLE_HOLD, crumbleBox, crumbleSolid, hangOn, icicleHits, icicleLook, IcicleDef, CrumbleDef,
  JET_HEIGHT, jetHits, jetState, letGo, maceBall, maceHits, onPad, stepCrumble, stepIcicle, vineAngle, VineDef,
} from './gadgets';
import { makeBeam, makeBoulder, makeCrumble, makeIcicle, makeJet, makeMace, makeMark, makePad, makeVine, Rain } from './gadgetmodels';
import { moodOf, RAINY, withMood } from './moods';
import { getOutfit, OutfitId } from '../game/outfits';
import { followBoss, HAND_TIME, straighten, turnInput, wrap } from './orbit';
import { BANANA_CRATE_BANANAS, WOOD_BANANAS } from './rewards';
import { PUNCH_HIT_UNTIL, PUNCH_TIME, punchReaches } from './punch';
import { BOSS_SPECS, BossEvents, BossState, bodyHurts, canSpinHit, hitBoss, isStomp, newBoss, stepBoss, touchesBoss, BossSpecies } from './boss';
import { BossRig, makeBoss, poseBoss } from './bossmodel';
import { NO_MODS } from './player';
import { Theme3D, THEMES, ThemeId, WORLD_ORDER } from './themes3d';
import { soundFX } from '../game/audio';
import {
  makeBanana,
  makeBush,
  makeCheckpoint,
  makeCrate,
  makeCrusher,
  makeTorch,
  makeGoal,
  makeMonkey,
  makeMover,
  makeSpikes,
  makeSlab,
  makeTree,
  makeWallBlock,
  MonkeyRig,
  poseMonkey,
  posePunch,
} from './models';
import { Box, newPlayer, PLAYER, PlayerInput, PlayerState, stepPlayer } from './player';

/** 'daily' is the level of the day, 'rush' all the bosses in a row. */
export type Mode = 'level' | 'daily' | 'rush';
export type Phase = 'ready' | 'playing' | 'paused' | 'won' | 'dead';

interface BossRt {
  state: BossState;
  rig: BossRig;
  top: number;
  arena: { x0: number; x1: number; z0: number; z1: number };
  active: boolean;
  flash: number;
}

interface ShotRt {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
}

interface WaveRt {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  r: number;
  speed: number;
  max: number;
}

interface RockRt {
  warn: THREE.Mesh;
  mesh: THREE.Mesh;
  x: number;
  z: number;
  delay: number;
  t: number;
  landed: boolean;
}

export interface HudState {
  phase: Phase;
  hearts: number;
  bananas: number;
  totalBananas: number;
  crates: number;
  totalCrates: number;
  time: number;
  /** 0..1 along the level. */
  progress: number;
  levelIndex: number;
  mode: Mode;
  name: { fi: string; en: string };
  /** Boss rush: the fight going on, from 0. */
  fight: number;
  /** Result saved for this level, if it was cleared before. */
  best: LevelRecord | null;
  /** Exact time of the win on screen in ms, 0 before it. */
  wonMs: number;
  /** Day (YYYYMMDD) of the daily challenge being played. */
  day: string;
  /** True when the clear just now was the fastest so far. */
  newBest: boolean;
  /** Boss fight: hit points left and in total, 0 when there is no boss. */
  bossHp: number;
  bossMax: number;
  bossSpecies: BossSpecies | null;
  /** Show how the boss is beaten: at the start, until the first hit. */
  bossHint: boolean;
}

const MAX_HEARTS = 3;
const SPIN_TIME = 0.45;
const SPIN_COOLDOWN = 0.2;

interface CrateRt {
  box: Box;
  mesh: THREE.Mesh;
  kind: 'wood' | 'banana';
  alive: boolean;
}

interface AnimalRt {
  a: Animal;
  rig: AnimalRig;
  alive: boolean;
}

interface CrumbleRt {
  def: CrumbleDef;
  box: Box;
  mesh: THREE.Group;
  timer: number;
}

interface IcicleRt {
  def: IcicleDef;
  mesh: THREE.Group;
  mark: THREE.Mesh;
  timer: number;
}

interface MoverRt {
  def: LevelDef['movers'][number];
  group: THREE.Group;
  box: Box;
}

interface CrusherRt {
  def: LevelDef['crushers'][number];
  group: THREE.Group;
}

interface BananaRt {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  taken: boolean;
}

interface CheckpointRt {
  x: number;
  y: number;
  z: number;
  active: boolean;
  setActive: (on: boolean) => void;
}

interface Debris {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

function loadBest(levelId: number): LevelRecord | null {
  return loadRecords()[levelId] ?? null;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Engine3D {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sun: THREE.DirectionalLight;
  private world = new THREE.Group();
  private level!: LevelDef;

  private monkey: MonkeyRig;
  private spinRing: THREE.Mesh;
  /** Flash of air in front of the fist. */
  private fist = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.8 })
  );
  private player!: PlayerState;
  private solids: Box[] = [];
  private crates: CrateRt[] = [];
  private animals: AnimalRt[] = [];
  private boss: BossRt | null = null;
  private shots: ShotRt[] = [];
  private waves: WaveRt[] = [];
  private rocks: RockRt[] = [];
  private bossRand = mulberry32(7);
  private bananas: BananaRt[] = [];
  private movers: MoverRt[] = [];
  private crushers: CrusherRt[] = [];
  private vines: { def: VineDef; swing: THREE.Group }[] = [];
  /** The vine the monkey hangs from. */
  private vine: VineDef | null = null;
  private vineRest = 0;
  private pads: { mesh: THREE.Group; squash: number }[] = [];
  private crumbles: CrumbleRt[] = [];
  private boulders: THREE.Mesh[][] = [];
  private jets: ReturnType<typeof makeJet>[] = [];
  private maces: THREE.Group[] = [];
  private icicles: IcicleRt[] = [];
  private rain: Rain | null = null;
  /** Hearts are filled once when a boss fight begins and once when the boss is half beaten. */
  private bossHeal = 0;
  private bossTime = 0;
  private theme: Theme3D = THEMES.jungle;
  private hemi!: THREE.HemisphereLight;
  /** A small light that travels with the monkey in the dark cave. */
  private lantern = new THREE.PointLight(0xffd9a0, 0, 18, 1.4);
  private fog = new THREE.Fog(0xa6dccb, 28, 85);
  private levelIndex = 0;
  private mode: Mode = 'level';
  private daily = getDaily3d();
  private fight = 0;
  private rushWait = 0;
  private best: LevelRecord | null = null;
  private newBest = false;
  private torches: THREE.Object3D[] = [];
  private sky: ReturnType<typeof makeSky> | null = null;
  private liquid: ReturnType<typeof makeLiquid> | null = null;
  private air: Air | null = null;
  private puffs = new Puffs();
  private blob = makeBlobShadow();
  private pmrem: THREE.PMREMGenerator;
  private envMap: THREE.WebGLRenderTarget | null = null;
  /** Bloom; null on phones and on computers that turned out too slow for it. */
  private composer: EffectComposer | null = null;
  private slowFrames = { time: 0, count: 0 };
  private frameNo = 0;
  /** While above zero the monkey flies off a stomped boss in this direction. */
  private throwTime = 0;
  private throwX = 0;
  private throwZ = 0;
  private stepDust = 0;
  /** 1 right after a landing, fades to 0: the monkey squashes. */
  private squash = 0;
  private dustColor = new THREE.Color(0xe8dcc0);
  private sparkColor = new THREE.Color(0xffd84a).multiplyScalar(1.8);
  private standingOn: Box | null = null;
  private checkpoints: CheckpointRt[] = [];
  private goal!: THREE.Group;
  private debris: Debris[] = [];
  private debrisGeo = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  private debrisMat = new THREE.MeshStandardMaterial({ color: 0xb07a30, roughness: 0.9 });

  private phase: Phase = 'ready';
  private hearts = MAX_HEARTS;
  private bananaCount = 0;
  private cratesBroken = 0;
  private totalBananas = 0;
  private time = 0;
  private invuln = 0;
  private spinTimer = 0;
  private spinCooldown = 0;
  private punchTimer = 0;
  /** 1 right hand, -1 left: they take turns. */
  private punchHand = 1;
  private respawn = { x: 0, y: 0, z: 0 };
  private clock = 0;
  private runPhase = 0;
  private facingShown = 0;
  private camX = 0;
  private camZ = 0;
  /** Camera angle around the monkey; turns only in boss fights. */
  private orbit = 0;
  private orbitHand = 0;
  /** True while the last touch or right-button drag is turning the camera. */
  private dragX: number | null = null;
  /** A panel is open over the menu: the keys belong to it. */
  menuOpen = false;
  private focusY = 0;

  // input
  private keys = new Set<string>();
  private jumpQueued = false;
  private jumpHeld = false;
  private stickX = 0;
  private stickZ = 0;
  private padJump = false;
  private padSpin = false;
  private padPunch = false;
  private padStart = false;

  private raf = 0;
  private lastT = 0;
  private lastHudKey = '';
  private disposed = false;
  private readonly coarse: boolean;

  constructor(
    private container: HTMLElement,
    private onHud: (h: HudState) => void,
    outfit: OutfitId = 'classic',
    start: { mode?: Mode; levelId?: number } = {}
  ) {
    installBend();
    this.levelIndex = Math.max(0, LEVELS.findIndex((l) => l.id === (start.levelId ?? loadLastLevel())));
    this.mode = start.mode ?? 'level';
    if (this.mode === 'rush') this.levelIndex = RUSH_LEVELS[0];
    this.coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.coarse, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.coarse ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !this.coarse;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    // Neutral keeps the bright cartoon colours and only rolls off the highlights
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const canvas = this.renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;';
    container.appendChild(canvas);

    this.scene.fog = this.fog;
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 160);

    this.hemi = new THREE.HemisphereLight(0xd4f1e0, 0x6b5a3a, 1.25);
    this.scene.add(this.hemi, this.lantern);
    this.sun = new THREE.DirectionalLight(0xfff0d0, 2.3);
    this.sun.castShadow = !this.coarse;
    const sh = this.sun.shadow;
    sh.mapSize.set(1536, 1536);
    sh.camera.left = -22;
    sh.camera.right = 22;
    sh.camera.top = 22;
    sh.camera.bottom = -22;
    sh.camera.near = 1;
    sh.camera.far = 70;
    sh.bias = -0.0005;
    this.scene.add(this.sun, this.sun.target);

    this.monkey = makeMonkey(!this.coarse, getOutfit(outfit));
    this.scene.add(this.monkey.root);
    this.spinRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.05, 6, 28),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe070).multiplyScalar(2), transparent: true, opacity: 0.7 })
    );
    this.spinRing.rotation.x = Math.PI / 2;
    this.spinRing.visible = false;
    this.fist.visible = false;
    this.scene.add(this.spinRing, this.fist);
    this.scene.add(this.puffs.points, this.blob);

    this.scene.add(this.world);
    this.buildWorld();

    window.addEventListener('keydown', this.onKeyDown);
    this.renderer.domElement.addEventListener('pointerdown', this.onMouseDown);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('pointermove', this.onDragMove);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onHide);
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.resize();
    if (!this.coarse) this.chooseQuality();
    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private resizeObs: ResizeObserver;

  private setupBloom(): void {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Only things brighter than plain white glow: lava, flames, fireflies, the sun
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.6, 1));
    this.composer.addPass(new OutputPass());
  }

  /** Average milliseconds to draw one frame, waiting for the graphics card each time. */
  private timeFrames(n: number): number {
    const gl = this.renderer.getContext();
    const px = new Uint8Array(4);
    const draw = () => {
      this.draw(0.016);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    };
    draw(); // the first one also compiles shaders
    const t = performance.now();
    for (let i = 0; i < n; i++) draw();
    return (performance.now() - t) / n;
  }

  /** Bloom only where there is time to spare; sharp pixels only where they are affordable. */
  private chooseQuality(): void {
    if (this.timeFrames(3) > 14) {
      this.renderer.setPixelRatio(1);
      this.resize();
      return;
    }
    this.setupBloom();
    this.resize();
    if (this.timeFrames(3) > 10) this.dropBloom();
  }

  private dropBloom(): void {
    this.composer?.dispose();
    this.composer = null;
  }

  private draw(dt: number): void {
    // Shadows every other frame: half the cost, no visible difference
    this.renderer.shadowMap.needsUpdate = this.frameNo++ % 2 === 0;
    if (this.composer) this.composer.render(dt);
    else this.renderer.render(this.scene, this.camera);
  }

  /** Turns effects off one at a time if this computer cannot keep up. */
  private watchSpeed(ms: number): void {
    if (this.phase !== 'playing' || ms > 400) return;
    const s = this.slowFrames;
    s.time += ms;
    s.count += 1;
    if (s.count < 60) return;
    const avg = s.time / s.count;
    s.time = s.count = 0;
    if (avg < 26) return;
    if (this.composer) {
      this.dropBloom();
    } else if (this.renderer.getPixelRatio() > 1) {
      this.renderer.setPixelRatio(1);
      this.resize();
    } else if (avg > 34) {
      this.sun.castShadow = false;
    }
  }

  /** Frees the GPU memory of the previous level. */
  private disposeWorld(): void {
    this.world.traverse((o) => {
      if (!(o instanceof THREE.Mesh || o instanceof THREE.Points)) return;
      o.geometry.dispose();
      const mats: THREE.Material[] = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        (m as THREE.MeshStandardMaterial).map?.dispose();
        m.dispose();
      }
      if (o instanceof THREE.InstancedMesh) o.dispose();
    });
  }

  // ---------------------------------------------------------------- world

  private buildWorld(): void {
    // Remove a previous world (restart)
    this.scene.remove(this.world);
    this.disposeWorld();
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.solids = [];
    this.crates = [];
    this.animals = [];
    this.boss = null;
    this.shots = [];
    this.waves = [];
    this.rocks = [];
    this.bananas = [];
    this.movers = [];
    this.crushers = [];
    this.vines = [];
    this.vine = null;
    this.vineRest = 0;
    this.pads = [];
    this.crumbles = [];
    this.boulders = [];
    this.jets = [];
    this.maces = [];
    this.icicles = [];
    this.rain = null;
    this.bossHeal = 0;
    this.bossTime = 0;
    this.torches = [];
    this.standingOn = null;
    this.checkpoints = [];
    this.debris = [];

    const level = (this.level = this.entry.build());
    const mood = moodOf(this.entry.number);
    const theme = (this.theme = withMood(THEMES[level.theme], mood));
    this.applyTheme(theme);
    const w = this.world;

    for (const s of level.slabs) {
      if (s.beam) {
        const g = makeBeam(s.x1 - s.x0, s.z1 - s.z0, theme.id);
        g.position.set((s.x0 + s.x1) / 2, s.top, (s.z0 + s.z1) / 2);
        w.add(g);
        this.solids.push(slabBox(s, 1.2));
        continue;
      }
      w.add(makeSlab(s.x0, s.x1, s.z0, s.z1, s.top, 3, theme.ground, theme.trim, !BANKS[theme.id]));
      this.solids.push(slabBox(s));
    }
    for (const b of level.walls) {
      const m = makeWallBlock(b.x1 - b.x0, b.y1 - b.y0, b.z1 - b.z0, theme.wall);
      m.position.set((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.z0 + b.z1) / 2);
      w.add(m);
      this.solids.push(b);
    }

    for (const c of level.crates) {
      const box = crateBox(c);
      const mesh = makeCrate(c.kind);
      mesh.position.set(c.x, c.y + 0.5, c.z);
      w.add(mesh);
      this.crates.push({ box, mesh, kind: c.kind, alive: true });
      this.solids.push(box);
    }

    for (const def of level.movers) {
      const group = makeMover(def.w, def.d, MOVER_THICK);
      w.add(group);
      const box = moverBox(def, 0);
      this.movers.push({ def, group, box });
      this.solids.push(box);
    }
    for (const def of level.crushers) {
      const group = makeCrusher(def.w, def.h, def.d, theme.wall);
      w.add(group);
      this.crushers.push({ def, group });
    }
    for (const sp of level.spikes) {
      const g = makeSpikes(sp.x1 - sp.x0, sp.z1 - sp.z0, theme.spike);
      g.position.set((sp.x0 + sp.x1) / 2, sp.y, (sp.z0 + sp.z1) / 2);
      w.add(g);
    }

    level.crabs.forEach((def, i) => {
      const a = newAnimal(animalFor(level.theme, i), def);
      const rig = makeAnimal(a);
      w.add(rig.root);
      if (rig.shadow) w.add(rig.shadow);
      this.animals.push({ a, rig, alive: true });
    });

    for (const b of level.bananas) {
      const m = makeBanana();
      m.position.set(b.x, b.y, b.z);
      w.add(m);
      this.bananas.push({ mesh: m, x: b.x, y: b.y, z: b.z, taken: false });
    }
    this.totalBananas =
      level.bananas.length +
      level.crates.reduce((n, c) => n + (c.kind === 'banana' ? BANANA_CRATE_BANANAS : WOOD_BANANAS), 0);

    for (const c of level.checkpoints) {
      const cp = makeCheckpoint();
      cp.root.position.set(c.x - 3, c.y, c.z);
      w.add(cp.root);
      this.checkpoints.push({ ...c, active: false, setActive: cp.setActive });
    }

    this.goal = makeGoal();
    this.goal.position.set(level.goal.x, level.goal.y, level.goal.z);
    w.add(this.goal);

    if (level.boss) {
      const b = level.boss;
      const rig = makeBoss(b.species, !this.coarse);
      w.add(rig.root);
      const state = newBoss(BOSS_SPECS[b.species], b.x, b.z);
      this.boss = { state, rig, top: b.top, arena: b.arena, active: false, flash: 0 };
      this.bossRand = mulberry32(level.id * 31 + 5);
      this.goal.visible = false; // opens when the boss is beaten
    }

    this.buildGadgets(w);
    this.decorate(w);
    if (mood === 'storm' && RAINY.includes(theme.id)) {
      this.rain = new Rain(this.coarse ? 160 : 420);
      w.add(this.rain.lines);
    }
    widenBounds(w);
    this.best = loadBest(level.id);
    this.newBest = false;

    this.frameNo = 0; // fresh shadows on the very first frame
    this.respawn = { ...level.start };
    this.player = newPlayer(level.start.x, level.start.y, level.start.z);
    if (import.meta.env.DEV) {
      // Dev only: /?3d&z=-80 starts further along the level, handy for testing.
      const z = Number(new URLSearchParams(window.location.search).get('z'));
      if (Number.isFinite(z) && z !== 0) {
        const ground = level.slabs.find((sl) => z >= sl.z0 && z <= sl.z1);
        this.player = newPlayer(0, (ground?.top ?? 0) + 0.2, z);
        this.respawn = { x: 0, y: (ground?.top ?? 0) + 0.2, z };
      }
    }
    this.rushWait = 0;
    if (this.mode === 'rush') {
      // Straight to the door of the arena
      const at = level.checkpoints[level.checkpoints.length - 1];
      this.respawn = { ...at };
      this.player = newPlayer(at.x, at.y, at.z);
    }
    this.hearts = MAX_HEARTS;
    this.bananaCount = 0;
    this.cratesBroken = 0;
    this.time = 0;
    this.invuln = 0;
    this.spinTimer = 0;
    this.punchTimer = 0;
    this.throwTime = 0;
    this.spinCooldown = 0;
    this.orbit = 0;
    this.orbitHand = 0;
    this.focusY = this.player.y;
    this.camX = 0;
    this.camZ = this.player.z + 7.5;
    this.facingShown = 0;
    this.updateMovers();
    this.updateCrushers();
    this.updateVisuals(0);
    this.placeCamera(1);
    this.emitHud(true);
  }

  private buildGadgets(w: THREE.Group): void {
    const g = this.level.gadgets;
    const id = this.theme.id;
    const walled = this.theme.wallHeight > 0;
    const put = (o: THREE.Object3D, x: number, y: number, z: number) => {
      o.position.set(x, y, z);
      w.add(o);
    };
    for (const def of g.vines) {
      const v = makeVine(def, id, walled);
      w.add(v.root);
      this.vines.push({ def, swing: v.swing });
    }
    for (const def of g.pads) {
      const m = makePad(id, def.r);
      put(m, def.x, def.y, def.z);
      this.pads.push({ mesh: m, squash: 0 });
    }
    for (const def of g.crumbles) {
      const m = makeCrumble(def.w, def.d, id);
      put(m, def.x, def.top, def.z);
      const box = crumbleBox(def);
      this.solids.push(box);
      this.crumbles.push({ def, box, mesh: m, timer: -1 });
    }
    for (const def of g.boulders) {
      this.boulders.push(
        Array.from({ length: boulderCount(def) }, () => {
          const m = makeBoulder(id, def.r);
          w.add(m);
          return m;
        })
      );
    }
    for (const def of g.jets) {
      const j = makeJet(id, JET_HEIGHT);
      put(j.root, def.x, def.y, def.z);
      this.jets.push(j);
    }
    for (const def of g.maces) {
      const m = makeMace(def, walled);
      w.add(m.root);
      this.maces.push(m.swing);
    }
    for (const def of g.icicles) {
      const m = makeIcicle(id);
      const mark = makeMark(0.85);
      put(m, def.x, def.y, def.z);
      put(mark, def.x, def.y + 0.06, def.z);
      this.icicles.push({ def, mesh: m, mark, timer: -1 });
    }
    this.updateGadgets(0);
  }

  /** Moves the vines, boulders, jets and the rest, and checks what hits the monkey. */
  private updateGadgets(dt: number): void {
    const g = this.level.gadgets;
    const t = this.clock;
    const p = this.player;
    const live = this.phase === 'playing';
    for (const v of this.vines) v.swing.rotation.x = -vineAngle(v.def, t);
    for (const q of this.pads) {
      q.squash = Math.max(0, q.squash - dt * 3.5);
      const s = Math.sin(q.squash * 9) * q.squash * 0.45;
      q.mesh.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5);
    }
    for (const c of this.crumbles) {
      const was = crumbleSolid(c.timer);
      const fresh = c.timer < 0;
      c.timer = stepCrumble(c.timer, live && this.standingOn === c.box, dt);
      const solid = crumbleSolid(c.timer);
      if (fresh && c.timer >= 0) soundFX.playCrumble();
      if (was && !solid) this.solids.splice(this.solids.indexOf(c.box), 1);
      if (!was && solid) this.solids.push(c.box);
      const fall = Math.max(0, c.timer - CRUMBLE_HOLD);
      c.mesh.position.y = c.def.top - 15 * fall * fall;
      c.mesh.visible = fall < 1.1;
      const shake = c.timer > 0 && solid ? 0.05 : 0;
      c.mesh.position.x = c.def.x + Math.sin(t * 60) * shake;
      c.mesh.rotation.z = fall * 0.5;
    }
    g.boulders.forEach((d, i) => {
      const at = bouldersAt(d, t);
      this.boulders[i].forEach((m, k) => {
        const b = at[k];
        m.visible = !!b;
        if (!b) return;
        m.position.set(b.x, d.y + d.r * Math.max(0.1, b.size), b.z);
        m.scale.setScalar(Math.max(0.05, b.size));
        m.rotation.x = b.z / d.r;
      });
      if (live && boulderHits(d, t, p)) this.hurt();
    });
    g.jets.forEach((d, i) => {
      const s = jetState(d, t);
      const j = this.jets[i];
      j.flame.visible = s === 'on';
      const flick = 1 + Math.sin(t * 31 + i) * 0.08;
      j.flame.scale.set(flick, 1 + Math.sin(t * 23 + i * 2) * 0.06, flick);
      j.flame.rotation.y = t * 5;
      j.glow.scale.setScalar(s === 'off' ? 0.6 : s === 'warn' ? 1.3 + Math.sin(t * 28) * 0.4 : 3);
      if (live && jetHits(d, t, p)) this.hurt();
    });
    g.maces.forEach((d, i) => {
      this.maces[i].rotation.z = maceBall(d, t).angle;
      if (live && maceHits(d, t, p)) this.hurt();
    });
    for (const c of this.icicles) {
      const before = icicleLook(c.def, c.timer);
      c.timer = live || c.timer >= 0 ? stepIcicle(c.def, c.timer, p.z, dt) : -1;
      const l = icicleLook(c.def, c.timer);
      c.mesh.visible = !l.gone;
      c.mark.visible = c.timer >= 0 && !l.gone;
      c.mesh.position.set(c.def.x + (l.shaking ? Math.sin(t * 55) * 0.06 : 0), c.def.y + l.up, c.def.z);
      if (l.gone && !before.gone) {
        soundFX.playCrumble();
        this.burst(new THREE.Vector3(c.def.x, c.def.y + 0.3, c.def.z), 5, this.theme.id === 'ice' ? 0xbfe8ff : 0x77706a);
      }
      if (live && icicleHits(c.def, c.timer, p)) this.hurt();
    }
  }

  private applyTheme(t: Theme3D): void {
    if (this.sky) {
      this.scene.remove(this.sky);
      this.sky.geometry.dispose();
      this.sky.material.dispose();
    }
    this.sky = makeSky(t);
    // Light from every direction of the sky, so nothing is flat and shiny things reflect
    const env = new THREE.Scene();
    env.add(this.sky);
    this.envMap?.dispose();
    this.envMap = this.pmrem.fromScene(env, 0.03);
    this.scene.environment = this.envMap.texture;
    this.scene.environmentIntensity = 0.45;
    this.scene.add(this.sky);
    // Nothing is visible beyond the fog, so do not draw it
    this.camera.far = t.fogFar + 14;
    this.camera.updateProjectionMatrix();
    this.fog.color.set(t.fog);
    this.fog.near = t.fogNear;
    this.fog.far = t.fogFar;
    this.hemi.color.set(t.hemiSky);
    this.hemi.groundColor.set(t.hemiGround);
    this.hemi.intensity = t.hemiIntensity * 0.8;
    this.sun.color.set(t.sun);
    this.sun.intensity = t.sunIntensity * 1.15;
    this.lantern.intensity = t.id === 'dark' ? 26 : moodOf(this.entry.number) === 'night' ? 9 : 0;
  }

  /** Scenery for the current world: trees, rocks, torches, clouds..., plus the pit floor. */
  private decorate(w: THREE.Group): void {
    const t = this.theme;
    const level = this.level;
    const rand = mulberry32(7 + level.id * 31);
    const endZ = Math.min(...level.slabs.map((s) => s.z0), ...level.movers.map((m) => m.z - m.d / 2));
    const walled = t.wallHeight > 0;
    const arena = level.boss?.arena;

    // Torches on the inner faces of the walls
    if (t.decor.includes('torches') && walled) {
      const wallY = Math.min(4.2, level.wallHeight - 1.5);
      for (let z = 4; z > endZ; z -= 11) {
        for (const side of [-1, 1]) {
          const torch = makeTorch();
          const inArena = arena && z < arena.z1 + 1.5;
          if (inArena) torch.position.set(side * (arena.x1 - 0.3), level.boss!.top + 1.6, z);
          else torch.position.set(side * 3.7, wallY, z);
          w.add(torch);
          this.torches.push(torch);
        }
      }
    }

    // Jungle, swamp and reef: planted banks on both sides, solid so nobody walks into the bushes
    let bank: BankShape | null = null;
    const look = BANKS[t.id];
    if (look) {
      bank = buildBanks(w, level, look, rand, this.coarse ? 0.4 : 1);
      const zEnd = arena ? arena.z1 + 1.5 : endZ - 2;
      for (const side of [-1, 1]) {
        const x = side * 5.2;
        this.solids.push({ x0: x - 1, x1: x + 1, y0: -20, y1: 60, z0: zEnd, z1: 24 });
      }
    }

    // Open worlds: scenery on both sides of the path
    if (!walled) {
      const kinds = t.decor.filter((k) => k !== 'torches' && !(k === 'bushes' && BANKS[t.id]));
      for (let z = 16; z > endZ - 8; z -= 4 + rand() * 3) {
        for (const side of [-1, 1]) {
          if (bank && rand() < 0.35) continue;
          const kind = kinds[Math.floor(rand() * kinds.length)];
          let obj: THREE.Object3D | null = null;
          let x = side * (7.5 + rand() * 9);
          if (kind === 'trees') {
            obj = makeTree(rand);
          } else if (kind === 'bushes') {
            obj = makeBush(rand, t.id === 'garden' || t.id === 'jungle' ? (rand() < 0.5 ? 0xff7ab0 : 0xffd84a) : 0);
            x = side * (6 + rand() * 6);
          } else if (kind) {
            obj = makeDecor(kind, rand, t.accent, side);
            if (kind === 'clouds') x = side * (9 + rand() * 12);
            if (kind === 'coral' || kind === 'crystals' || kind === 'rocks') x = side * (5.6 + rand() * 7);
          }
          if (!obj) continue;
          // Keep the boss arena clear
          if (arena && z < arena.z1 + 4) x = side * (Math.abs(x) + 8);
          obj.position.x = x;
          obj.position.z = z;
          if (kind !== 'clouds') obj.position.y = -0.2;
          if (bank) {
            const d = 3 + rand() * 9;
            obj.position.x = side * (bank.inner(z) + d);
            obj.position.y = bank.height(side, d, z) - 0.3;
          }
          obj.rotation.y = rand() * 6;
          w.add(obj);
        }
      }
    }

    if (!bank) this.dressEdges(w, rand);
    if (t.id === 'jungle') this.addTotems(w, bank!, rand);

    // A stone gate behind the goal
    const g = level.goal;
    if (walled && !arena) {
      for (const side of [-1, 1]) {
        const p = makeWallBlock(2.2, 10, 2.2, t.wall);
        p.position.set(side * 3.2, g.y + 5, g.z - 3);
        w.add(p);
      }
      const lintel = makeWallBlock(8.6, 2, 2.2, t.wall);
      lintel.position.set(0, g.y + 9, g.z - 3);
      w.add(lintel);
    }

    // Water, lava or mist far below, so pits have a bottom
    this.liquid = makeLiquid(t);
    this.liquid.position.set(0, -5.5, endZ / 2 - 30);
    w.add(this.liquid);

    this.air = new Air(t.id, this.coarse ? 0.5 : 1);
    w.add(this.air.points);
  }

  /** Carved stone pillars among the plants. */
  private addTotems(w: THREE.Group, bank: BankShape, rand: () => number): void {
    for (let z = -6; z > bank.zMin + 30; z -= 17 + rand() * 10) {
      const side = rand() < 0.5 ? -1 : 1;
      const d = 1.3 + rand() * 0.8;
      let y = bank.height(side, d, z) - 0.6;
      const n = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++) {
        const size = 1.5 - i * 0.12;
        const block = makeWallBlock(size, 1.3, size, 'jungle');
        block.position.set(side * (bank.inner(z) + d), y + 0.65, z);
        block.rotation.y = (rand() - 0.5) * 0.5;
        w.add(block);
        y += 1.28;
      }
    }
  }

  /** Grass, pebbles, snow or rubble along both edges of the path. Only decoration, no collision. */
  private dressEdges(w: THREE.Group, rand: () => number): void {
    const kinds: Record<ThemeId, { geo: THREE.BufferGeometry; colors: number[]; per: number; h: number }> = {
      jungle: { geo: new THREE.ConeGeometry(0.07, 0.5, 4), colors: [0x3f9a3c, 0x5cba48, 0x2f7f36], per: 7, h: 0.2 },
      swamp: { geo: new THREE.ConeGeometry(0.06, 0.6, 4), colors: [0x5a7a30, 0x7a9040, 0x46602a], per: 5, h: 0.24 },
      garden: { geo: new THREE.ConeGeometry(0.07, 0.42, 4), colors: [0x6ac04a, 0x8fd860, 0xff9ac8], per: 7, h: 0.17 },
      mountain: { geo: new THREE.DodecahedronGeometry(0.17, 0), colors: [0x8a8478, 0xa8a294, 0x6a655c], per: 1.6, h: 0.06 },
      temple: { geo: new THREE.DodecahedronGeometry(0.13, 0), colors: [0xcaa468, 0xb08a50], per: 0.8, h: 0.05 },
      volcano: { geo: new THREE.DodecahedronGeometry(0.17, 0), colors: [0x2a1e1e, 0x4a3030], per: 1.6, h: 0.06 },
      ice: { geo: new THREE.IcosahedronGeometry(0.24, 1), colors: [0xffffff, 0xe4f4ff], per: 1.8, h: 0 },
      dark: { geo: new THREE.OctahedronGeometry(0.13, 0), colors: [0x4a5a9a, 0x343a50], per: 1, h: 0.08 },
      reef: { geo: new THREE.ConeGeometry(0.07, 0.8, 5), colors: [0x2fae8a, 0x58d0a0, 0xe86a9a], per: 3, h: 0.35 },
    };
    const k = kinds[this.theme.id];
    const per = k.per * (this.coarse ? 0.4 : 1);
    const spots: { x: number; y: number; z: number }[] = [];
    for (const s of this.level.slabs) {
      const n = Math.round((s.z1 - s.z0) * per);
      for (const side of [-1, 1]) {
        const edge = side < 0 ? s.x0 : s.x1;
        for (let i = 0; i < n; i++) spots.push({ x: edge - side * (0.05 + rand() * 0.45), y: s.top + 0.06, z: s.z0 + rand() * (s.z1 - s.z0) });
      }
    }
    const inst = new THREE.InstancedMesh(k.geo, new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), spots.length);
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    spots.forEach((p, i) => {
      const size = 0.6 + rand() * 0.8;
      m.compose(
        new THREE.Vector3(p.x, p.y + k.h * size, p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.7, rand() * 6, (rand() - 0.5) * 0.7)),
        new THREE.Vector3(size, size, size)
      );
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, c.set(k.colors[Math.floor(rand() * k.colors.length)]));
    });
    inst.receiveShadow = true;
    w.add(inst);
  }

  // ---------------------------------------------------------------- input

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat || this.menuOpen) return;
    // The nickname form on the result screen takes its own keys
    if (e.target instanceof Element && e.target.closest('[data-own-keys]')) return;
    soundFX.unlock();
    const k = e.code;
    if (k === 'Escape' || k === 'KeyP') {
      e.preventDefault();
      if (this.phase === 'dead' || this.phase === 'won') this.toMenu();
      else this.togglePause();
      return;
    }
    if (this.phase === 'paused') return; // the buttons of the pause menu use the keys
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(k)) e.preventDefault();
    this.keys.add(k);
    if (this.phase === 'ready' && (k === 'Space' || k === 'Enter')) {
      this.begin();
      return;
    }
    if (this.phase === 'dead' && (k === 'Space' || k === 'Enter')) {
      this.retry();
      return;
    }
    if (this.phase === 'won' && (k === 'Enter' || k === 'Space')) {
      this.restart();
      return;
    }
    if (k === 'Space' || k === 'KeyZ' || k === 'KeyK') this.pressJump();
    if (k === 'KeyM') soundFX.toggleMute();
    if (k === 'KeyX' || k === 'KeyJ' || k === 'ShiftLeft' || k === 'ShiftRight') this.pressSpin();
    if (k === 'KeyF' || k === 'KeyC') this.pressPunch();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') this.jumpHeld = this.anyJumpKey();
  };

  /** Leaving the tab pauses the game. */
  private onHide = (): void => {
    if (document.hidden && this.phase === 'playing') this.togglePause();
  };

  togglePause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'playing';
    else return;
    this.keys.clear();
    this.jumpHeld = this.jumpQueued = false;
    this.stickX = this.stickZ = 0;
    this.emitHud(true);
  }

  /** Back to the level menu, with the current level selected. */
  toMenu(): void {
    this.loadLevel(this.levelIndex);
  }

  private onBlur = (): void => {
    this.keys.clear();
    this.jumpHeld = false;
  };

  private anyJumpKey(): boolean {
    return this.keys.has('Space') || this.keys.has('KeyZ') || this.keys.has('KeyK');
  }

  // Also used by the touch buttons
  pressJump(): void {
    if (this.phase !== 'playing') return;
    this.jumpQueued = true;
    this.jumpHeld = true;
  }
  releaseJump(): void {
    this.jumpHeld = this.anyJumpKey();
  }
  pressPunch(): void {
    if (this.phase !== 'playing' || this.punchTimer > 0 || this.spinTimer > 0) return;
    this.punchTimer = PUNCH_TIME;
    this.punchHand = -this.punchHand;
    soundFX.playBananaThrow();
  }
  /** Puts another outfit on the monkey. */
  setOutfit(id: OutfitId): void {
    const old = this.monkey;
    const parent = old.root.parent;
    this.monkey = makeMonkey(!this.coarse, getOutfit(id));
    this.monkey.root.position.copy(old.root.position);
    old.root.removeFromParent();
    old.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) (m as THREE.Material).dispose();
    });
    parent?.add(this.monkey.root);
  }

  private get bossFight(): boolean {
    return !!this.boss?.active && this.boss.state.phase !== 'dead' && this.player.z < this.boss.arena.z1 + 1;
  }

  /** Turns the camera by hand (radians); works only in a boss fight. */
  turnCamera(by: number): void {
    if (this.phase !== 'playing' || !this.bossFight || by === 0) return;
    this.orbit = wrap(this.orbit + by);
    this.orbitHand = HAND_TIME;
  }

  private onDragMove = (e: PointerEvent): void => {
    if (this.dragX === null) return;
    if (!(e.buttons & 2)) {
      this.dragX = null;
      return;
    }
    this.turnCamera((this.dragX - e.clientX) * 0.006);
    this.dragX = e.clientX;
  };

  private onContextMenu = (e: Event): void => e.preventDefault();

  private onMouseDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button === 2) this.dragX = e.clientX;
    if (e.pointerType === 'mouse' && e.button === 0) this.pressPunch();
  };
  pressSpin(): void {
    if (this.phase !== 'playing' || this.spinTimer > 0 || this.spinCooldown > 0) return;
    this.spinTimer = SPIN_TIME;
    soundFX.playBananaThrow();
  }
  toggleMute(): boolean {
    return soundFX.toggleMute();
  }
  isMuted(): boolean {
    return soundFX.isMuted();
  }
  setStick(x: number, z: number): void {
    this.stickX = x;
    this.stickZ = z;
  }

  private readInput(): PlayerInput {
    let mx = this.stickX;
    let mz = this.stickZ;
    const k = this.keys;
    if (k.has('ArrowLeft') || k.has('KeyA')) mx -= 1;
    if (k.has('ArrowRight') || k.has('KeyD')) mx += 1;
    if (k.has('ArrowUp') || k.has('KeyW')) mz += 1;
    if (k.has('ArrowDown') || k.has('KeyS')) mz -= 1;

    if (k.has('KeyE')) this.turnCamera(0.045);
    if (k.has('KeyQ')) this.turnCamera(-0.045);

    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const ax = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
      const az = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
      mx += ax;
      mz -= az;
      const turn = pad.axes[2] ?? 0;
      if (Math.abs(turn) > 0.25) this.turnCamera(turn * 0.045);
      const j = !!pad.buttons[0]?.pressed;
      const s = !!pad.buttons[1]?.pressed;
      const f = !!pad.buttons[2]?.pressed;
      if (j && !this.padJump) this.pressJump();
      if (!j && this.padJump) this.releaseJump();
      if (j) this.jumpHeld = true;
      if (s && !this.padSpin) this.pressSpin();
      if (f && !this.padPunch) this.pressPunch();
      const start = !!pad.buttons[9]?.pressed;
      if (start && !this.padStart && !this.menuOpen) {
        if (this.phase === 'ready') this.begin();
        else this.togglePause();
      }
      this.padStart = start;
      this.padJump = j;
      this.padSpin = s;
      this.padPunch = f;
    }
    const input: PlayerInput = {
      moveX: Math.max(-1, Math.min(1, mx)),
      moveZ: Math.max(-1, Math.min(1, mz)),
      jumpPressed: this.jumpQueued,
      jumpHeld: this.jumpHeld,
    };
    this.jumpQueued = false;
    return turnInput(input, this.orbit);
  }

  // ---------------------------------------------------------------- flow

  begin(): void {
    if (this.phase === 'ready') {
      soundFX.unlock();
      soundFX.setMusic(this.theme.music);
      if (this.mode === 'level') saveLastLevel(this.entry.id);
      this.phase = 'playing';
      this.emitHud(true);
    }
  }

  /** After running out of hearts: back to the last checkpoint with full hearts. */
  retry(): void {
    if (this.mode === 'rush') {
      this.restart();
      return;
    }
    this.hearts = MAX_HEARTS;
    this.respawnPlayer();
    this.phase = 'playing';
    this.emitHud(true);
  }

  /** Switches to another level and waits on the start screen. */
  loadLevel(index: number): void {
    if (index < 0 || index >= LEVELS.length) return;
    this.mode = 'level';
    this.levelIndex = index;
    this.phase = 'ready';
    this.buildWorld();
  }

  get levelCount(): number {
    return LEVELS.length;
  }

  private get entry(): LevelEntry {
    return this.mode === 'daily' ? this.daily.entry : LEVELS[this.levelIndex];
  }

  /** Boss rush: the next arena with the same clock and hearts, one heart back for the win. */
  private nextFight(): void {
    const [time, hearts] = [this.time, this.hearts];
    this.fight += 1;
    this.levelIndex = RUSH_LEVELS[this.fight];
    this.buildWorld();
    this.time = time;
    this.hearts = Math.min(MAX_HEARTS, hearts + 1);
    soundFX.setMusic(this.theme.music);
    this.emitHud(true);
  }

  private rushStep(dt: number): void {
    if (this.mode !== 'rush' || this.boss?.state.phase !== 'dead') return;
    this.rushWait += dt;
    if (this.rushWait < RUSH_PAUSE) return;
    if (this.fight + 1 < RUSH_LEVELS.length) this.nextFight();
    else this.win();
  }

  /** Whole level (or the whole boss rush) again from the start. */
  restart(): void {
    if (this.mode === 'rush') {
      this.fight = 0;
      this.levelIndex = RUSH_LEVELS[0];
    }
    this.buildWorld();
    this.phase = 'playing';
    this.emitHud(true);
  }

  private die(): void {
    this.phase = 'dead';
    soundFX.playGameOver();
  }

  private respawnPlayer(): void {
    const r = this.respawn;
    this.player = newPlayer(r.x, r.y, r.z);
    this.vine = null;
    this.invuln = 1.5;
    this.clearBossShots();
    this.orbit = 0;
    this.orbitHand = 0;
    this.focusY = r.y;
    this.camZ = r.z + 7.5;
    this.camX = r.x * 0.7;
  }

  private hurt(): void {
    if (this.invuln > 0 || this.phase !== 'playing') return;
    this.vine = null;
    this.hearts -= 1;
    this.invuln = this.boss?.active ? 2.3 : 1.6;
    if (this.hearts <= 0) {
      this.die();
      return;
    }
    soundFX.playHurt();
    this.player.vy = 9;
    this.player.vz = 7; // pushed back
    this.player.onGround = false;
  }

  // ---------------------------------------------------------------- update

  private frame = (now: number): void => {
    if (this.disposed) return;
    this.watchSpeed(now - this.lastT);
    // The first frame can be stamped before the slow loading ended; the clock must not go backwards
    const dt = Math.max(0, Math.min(0.05, (now - this.lastT) / 1000));
    this.lastT = now;
    if (this.phase !== 'paused') {
      this.clock += dt;
      this.update(dt);
    } else {
      this.readInput(); // a gamepad can continue the game
    }
    this.draw(dt);
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number): void {
    const input = this.readInput();
    if (this.phase === 'playing') {
      if (this.rushWait === 0) this.time += dt;
      this.updateMovers();
      this.updateCrushers();
      const n = Math.max(1, Math.ceil(dt / (1 / 90)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        this.physicsStep(i === 0 ? input : { ...input, jumpPressed: false }, h);
        if (this.phase !== 'playing') break;
      }
      this.invuln = Math.max(0, this.invuln - dt);
      this.spinCooldown = Math.max(0, this.spinCooldown - dt);
      if (this.spinTimer > 0) {
        this.spinTimer -= dt;
        if (this.spinTimer <= 0) this.spinCooldown = SPIN_COOLDOWN;
        this.spinAttack();
      }
      if (this.punchTimer > 0) {
        if (PUNCH_TIME - this.punchTimer < PUNCH_HIT_UNTIL) this.punchAttack();
        this.punchTimer -= dt;
      }
      this.updateAnimals(dt);
      this.updateGadgets(dt);
      this.updateBoss(dt);
      this.collect();
      this.checkpointsAndGoal();
      this.rushStep(dt);
    } else {
      this.updateAnimals(dt);
      this.updateGadgets(dt);
      this.updateMovers();
      this.updateCrushers();
    }
    this.updateDebris(dt);
    this.updateVisuals(dt);
    this.placeCamera(dt);
    this.emitHud(false);
  }

  private updateCrushers(): void {
    for (const c of this.crushers) {
      const b = crusherBox(c.def, this.clock);
      c.group.position.set((b.x0 + b.x1) / 2, c.def.y, (b.z0 + b.z1) / 2);
    }
    for (const t of this.torches) {
      const f = t.getObjectByName('flame');
      if (f) f.scale.set(1, 1 + Math.sin(this.clock * 11 + t.position.z) * 0.12 + Math.sin(this.clock * 23 + t.position.x) * 0.06, 1);
    }
  }

  /** Slides the moving platforms and carries the player along if they stand on one. */
  private updateMovers(): void {
    for (const m of this.movers) {
      const next = moverBox(m.def, this.clock);
      const dx = next.x0 - m.box.x0;
      const dz = next.z0 - m.box.z0;
      Object.assign(m.box, next);
      m.group.position.set((next.x0 + next.x1) / 2, next.y1, (next.z0 + next.z1) / 2);
      if (this.phase === 'playing' && this.standingOn === m.box) {
        this.player.x += dx;
        this.player.z += dz;
      }
    }
  }

  private physicsStep(input: PlayerInput, dt: number): void {
    const p = this.player;
    this.vineRest = Math.max(0, this.vineRest - dt);
    if (this.vine) {
      hangOn(this.vine, this.clock, p);
      if (!input.jumpPressed) return;
      letGo(p, input.moveZ < -0.3);
      this.vine = null;
      this.vineRest = 0.45;
      soundFX.playJump(false);
      return;
    }
    if (this.vineRest === 0) {
      const v = this.vines.find((o) => canGrab(o.def, this.clock, p));
      if (v) {
        this.vine = v.def;
        this.standingOn = null;
        soundFX.playBounce();
        return;
      }
    }
    const wasGround = p.onGround;
    const fallSpeed = p.vy;
    if (this.throwTime > 0) {
      this.throwTime -= dt;
      p.vx = this.throwX * 9;
      p.vz = this.throwZ * 9;
    }
    const r = stepPlayer(p, input, this.solids, dt, this.theme.mods ?? NO_MODS);
    this.standingOn = p.onGround ? r.landedOn : null;
    if (r.jumped) soundFX.playJump(false);
    if (r.doubleJumped) soundFX.playJump(true);
    if (!wasGround && p.onGround && fallSpeed < -6) {
      soundFX.playLand();
      this.squash = 1;
      this.puffs.emit('dust', p.x, p.y, p.z, this.dustColor, 9);
    }
    if (r.doubleJumped) this.puffs.emit('dust', p.x, p.y, p.z, this.dustColor, 6, 0.7);

    const pad = this.level.gadgets.pads.findIndex((d) => onPad(d, p));
    if (pad >= 0) {
      const d = this.level.gadgets.pads[pad];
      bounce(d, p, this.theme.mods);
      this.pads[pad].squash = 1;
      this.standingOn = null;
      this.puffs.emit('dust', d.x, d.y + 0.4, d.z, this.dustColor, 8);
      soundFX.playBounce();
    }

    if (r.landedOn) {
      const crate = this.crates.find((c) => c.alive && c.box === r.landedOn);
      if (crate) {
        this.breakCrate(crate);
        p.vy = this.jumpHeld ? 15 : 10;
        soundFX.playBounce();
        p.onGround = false;
        p.jumpsLeft = PLAYER.maxJumps;
      }
    }
    if (r.headHit) {
      const crate = this.crates.find((c) => c.alive && c.box === r.headHit);
      if (crate) this.breakCrate(crate);
    }

    for (const c of this.animals) {
      if (!c.alive) continue;
      const hit = contact(c.a, p, this.spinTimer > 0, PLAYER.radius, PLAYER.height);
      if (hit === 'stomp') {
        this.beatAnimal(c);
        p.vy = this.jumpHeld ? 14 : 10;
        p.jumpsLeft = PLAYER.maxJumps;
      } else if (hit === 'spin') {
        this.beatAnimal(c);
      } else if (hit === 'hurt') {
        this.hurt();
        // Off the hedgehog's spikes
        if (c.a.spec.spiky && p.vy < -1) p.vy = 9;
      }
    }

    for (const sp of this.level.spikes) {
      if (
        p.x > sp.x0 - 0.2 &&
        p.x < sp.x1 + 0.2 &&
        p.z > sp.z0 - 0.2 &&
        p.z < sp.z1 + 0.2 &&
        p.y < sp.y + 0.55
      ) {
        this.hurt();
      }
    }

    for (const c of this.crushers) {
      const b = crusherBox(c.def, this.clock);
      const r = PLAYER.radius;
      if (p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1 && p.y < b.y1 && p.y + PLAYER.height > b.y0) {
        this.hurt();
      }
    }

    if (p.y < this.level.deathY) {
      this.hearts -= 1;
      if (this.hearts <= 0) {
        this.die();
      } else {
        soundFX.playHurt();
        this.respawnPlayer();
      }
    }
  }

  private spinAttack(): void {
    const p = this.player;
    for (const c of this.crates) {
      if (!c.alive) continue;
      const cx = (c.box.x0 + c.box.x1) / 2;
      const cz = (c.box.z0 + c.box.z1) / 2;
      if (Math.hypot(cx - p.x, cz - p.z) < 1.55 && c.box.y1 > p.y && c.box.y0 < p.y + PLAYER.height) {
        this.breakCrate(c);
      }
    }
    for (const c of this.animals) {
      if (c.alive && Math.hypot(c.a.x - p.x, c.a.z - p.z) < 1.7 && this.levelWith(c.a)) this.beatAnimal(c);
    }
  }

  /** Is the animal at the height of the monkey's arms? */
  private levelWith(a: Animal): boolean {
    return a.y < this.player.y + PLAYER.height + 0.2 && a.y + a.spec.height > this.player.y - 0.2;
  }

  private punchAttack(): void {
    const p = this.player;
    const facing = p.facing;
    for (const c of this.crates) {
      if (!c.alive || c.box.y1 <= p.y + 0.05 || c.box.y0 >= p.y + PLAYER.height) continue;
      if (punchReaches(p, facing, (c.box.x0 + c.box.x1) / 2, (c.box.z0 + c.box.z1) / 2, 0.5)) this.breakCrate(c);
    }
    for (const c of this.animals) {
      if (c.alive && this.levelWith(c.a) && punchReaches(p, facing, c.a.x, c.a.z, c.a.spec.radius)) this.beatAnimal(c);
    }
    const b = this.boss;
    if (b?.active && canSpinHit(b.state) && p.y - b.top < b.state.spec.height && punchReaches(p, facing, b.state.x, b.state.z, b.state.spec.radius)) {
      this.strikeBoss(b);
    }
  }

  /** A spin or a punch that lands on a stunned boss. */
  private strikeBoss(b: BossRt): void {
    if (!hitBoss(b.state)) return;
    b.flash = 1;
    soundFX.playStomp();
    if (b.state.phase === 'dead') this.bossDefeated(b);
  }

  private breakCrate(c: CrateRt): void {
    c.alive = false;
    c.mesh.visible = false;
    const i = this.solids.indexOf(c.box);
    if (i >= 0) this.solids.splice(i, 1);
    this.cratesBroken += 1;
    soundFX.playCrumble();
    this.bananaCount += c.kind === 'banana' ? BANANA_CRATE_BANANAS : WOOD_BANANAS;
    this.burst(c.mesh.position, 10);
  }

  private beatAnimal(c: AnimalRt): void {
    c.alive = false;
    c.rig.root.visible = false;
    if (c.rig.shadow) c.rig.shadow.visible = false;
    soundFX.playStomp();
    this.burst(new THREE.Vector3(c.a.x, c.a.y + 0.4, c.a.z), 8, c.a.spec.color);
  }

  private burst(at: THREE.Vector3, count: number, color = 0xb07a30): void {
    const mat = color === 0xb07a30 ? this.debrisMat : new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.copy(at);
      mesh.castShadow = false;
      this.world.add(mesh);
      this.debris.push({
        mesh,
        vx: (Math.random() - 0.5) * 7,
        vy: 3 + Math.random() * 5,
        vz: (Math.random() - 0.5) * 7,
        life: 0.9,
      });
    }
  }

  private updateDebris(dt: number): void {
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.world.remove(d.mesh);
        this.debris.splice(i, 1);
        continue;
      }
      d.vy -= 22 * dt;
      d.mesh.position.x += d.vx * dt;
      d.mesh.position.y += d.vy * dt;
      d.mesh.position.z += d.vz * dt;
      d.mesh.rotation.x += d.vx * dt;
      d.mesh.rotation.z += d.vz * dt;
      d.mesh.scale.setScalar(Math.max(0.1, d.life / 0.9));
    }
  }

  // ---------------------------------------------------------------- boss

  private clearBossShots(): void {
    for (const s of this.shots) this.world.remove(s.mesh);
    for (const w of this.waves) this.world.remove(w.mesh);
    for (const r of this.rocks) {
      this.world.remove(r.mesh);
      this.world.remove(r.warn);
    }
    this.shots = [];
    this.waves = [];
    this.rocks = [];
  }

  private spawnBossEvents(ev: BossEvents, b: BossRt): void {
    for (const pr of ev.projectiles) {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe8701a, emissive: 0xff5010, emissiveIntensity: 2, roughness: 0.6 })
      );
      mesh.castShadow = true;
      this.world.add(mesh);
      this.shots.push({ mesh, x: pr.x, y: b.top + pr.y, z: pr.z, vx: pr.vx, vz: pr.vz, life: 4 });
    }
    for (const sw of ev.shockwaves) {
      const mesh = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.0, 40),
        new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(sw.x, b.top + 0.08, sw.z);
      this.world.add(mesh);
      this.waves.push({ mesh, x: sw.x, z: sw.z, r: 0.5, speed: sw.speed, max: sw.maxRadius });
    }
    for (const rk of ev.rocks) {
      const warn = new THREE.Mesh(
        new THREE.CircleGeometry(1.1, 20),
        new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      warn.rotation.x = -Math.PI / 2;
      const x = Math.max(b.arena.x0 + 1.2, Math.min(b.arena.x1 - 1.2, rk.x));
      const z = Math.max(b.arena.z0 + 1.2, Math.min(b.arena.z1 - 1.2, rk.z));
      warn.position.set(x, b.top + 0.07, z);
      warn.visible = false;
      const mesh = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.9, 0),
        new THREE.MeshStandardMaterial({ color: 0x77706a, roughness: 0.95, flatShading: true })
      );
      mesh.castShadow = true;
      mesh.visible = false;
      this.world.add(warn, mesh);
      this.rocks.push({ warn, mesh, x, z, delay: rk.delay, t: 0, landed: false });
    }
    for (const cue of ev.cues) {
      if (cue === 'roar') soundFX.playBounce();
      else if (cue === 'slam') soundFX.playLand();
      else soundFX.playBananaThrow();
    }
  }

  /** The first bosses are slower: from 70 % in the jungle to full speed in the last world. */
  private get bossPace(): number {
    return 0.7 + 0.3 * (WORLD_ORDER.indexOf(this.theme.id) / (WORLD_ORDER.length - 1));
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b) return;
    const p = this.player;
    const st = b.state;
    if (!b.active && p.z < b.arena.z1 - 3) {
      b.active = true;
      if (this.mode !== 'rush') this.hearts = MAX_HEARTS;
    }
    if (b.active) this.bossTime += dt;
    if (this.bossHeal === 0 && st.hp <= st.maxHp / 2 && st.phase !== 'dead') {
      this.bossHeal = 1;
      this.hearts = Math.min(MAX_HEARTS, this.hearts + 1);
      this.puffs.emit('spark', p.x, p.y + 1, p.z, this.sparkColor, 12);
    }

    // It waits while the monkey is on its way back, and for a moment at the start
    const here = p.z < b.arena.z1 + 1 && this.bossTime > 2;
    if (b.active && here && st.phase !== 'dead') {
      const target = { x: p.x, z: p.z };
      const ev = stepBoss(st, target, dt * this.bossPace, b.arena, this.bossRand);
      this.spawnBossEvents(ev, b);
    }
    b.flash = Math.max(0, b.flash - dt * 3);

    // Pose and place the model; it turns to face the player
    const dx = p.x - st.x;
    const dz = p.z - st.z;
    const want = Math.atan2(-dx, -dz);
    let diff = want - b.rig.root.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const lock = st.phase === 'attack' && st.attack === 'charge';
    if (!lock) b.rig.root.rotation.y += diff * Math.min(1, dt * 6);
    b.rig.root.position.set(st.x, b.top + st.y, st.z);
    poseBoss(b.rig, this.clock, st.phase, st.attack, st.spec.hover, b.flash);
    if ((st.phase as string) === 'dead') {
      b.rig.root.scale.multiplyScalar(Math.max(0, 1 - dt * 1.6));
      if (b.rig.root.scale.x < 0.05) b.rig.root.visible = false;
    }

    // Shots
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.life -= dt;
      s.x += s.vx * dt * this.bossPace;
      s.z += s.vz * dt * this.bossPace;
      s.mesh.position.set(s.x, s.y, s.z);
      let gone = s.life <= 0 || s.x < b.arena.x0 || s.x > b.arena.x1 || s.z < b.arena.z0 || s.z > b.arena.z1;
      if (!gone && Math.hypot(s.x - p.x, s.z - p.z) < 0.75 && s.y > p.y - 0.4 && s.y < p.y + PLAYER.height + 0.2) {
        this.hurt();
        gone = true;
      }
      if (gone) {
        this.world.remove(s.mesh);
        this.shots.splice(i, 1);
      }
    }

    // Shockwaves: jump over the ring
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += w.speed * dt * this.bossPace;
      w.mesh.scale.setScalar(w.r);
      (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.85 * (1 - w.r / w.max));
      const d = Math.hypot(p.x - w.x, p.z - w.z);
      if (Math.abs(d - w.r) < 0.55 && p.y < b.top + 0.6) this.hurt();
      if (w.r >= w.max) {
        this.world.remove(w.mesh);
        this.waves.splice(i, 1);
      }
    }

    // Falling rocks: a red mark shows where, then the rock drops
    for (let i = this.rocks.length - 1; i >= 0; i--) {
      const r = this.rocks[i];
      r.t += dt;
      const fall = r.t - r.delay;
      if (fall < 0) continue;
      const FALL_TIME = 0.9;
      r.warn.visible = !r.landed;
      if (!r.landed) {
        const k = Math.min(1, fall / FALL_TIME);
        r.mesh.visible = true;
        r.mesh.position.set(r.x, b.top + 0.9 + (1 - k * k) * 11, r.z);
        r.mesh.rotation.x += dt * 4;
        (r.warn.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.4 * k;
        if (k >= 1) {
          r.landed = true;
          r.warn.visible = false;
          soundFX.playCrumble();
          this.burst(new THREE.Vector3(r.x, b.top + 0.5, r.z), 8, 0x77706a);
          if (Math.hypot(p.x - r.x, p.z - r.z) < 1.4 && p.y < b.top + 1.6) this.hurt();
        }
      } else if (fall > FALL_TIME + 1.2) {
        this.world.remove(r.mesh, r.warn);
        this.rocks.splice(i, 1);
      }
    }

    // The boss body
    if (b.active && st.phase !== 'dead' && this.phase === 'playing') {
      const py = p.y - b.top;
      if (touchesBoss(st, p.x, py, p.z, PLAYER.radius)) {
        if (isStomp(st, py, p.vy)) {
          if (hitBoss(st)) {
            b.flash = 1;
            soundFX.playStomp();
            this.burst(new THREE.Vector3(st.x, b.top + st.spec.height, st.z), 10, 0xfff2b0);
            if ((st.phase as string) === 'dead') this.bossDefeated(b);
          }
          // Thrown clear of the boss, so it cannot be bounced on until it drops
          const ax = p.x - st.x;
          const az = p.z - st.z;
          const len = Math.hypot(ax, az);
          this.throwX = len > 0.2 ? ax / len : 0;
          this.throwZ = len > 0.2 ? az / len : 1;
          this.throwTime = 0.55;
          p.vy = 11;
          p.jumpsLeft = PLAYER.maxJumps;
        } else if (this.spinTimer > 0 && canSpinHit(st)) {
          this.strikeBoss(b);
        } else if (bodyHurts(st)) {
          this.hurt();
        }
      }
    }
  }

  private bossDefeated(b: BossRt): void {
    this.clearBossShots();
    this.goal.visible = true;
    this.bananaCount += 10;
    soundFX.playStageClear();
    for (let i = 0; i < 4; i++) this.burst(new THREE.Vector3(b.state.x + (i - 1.5) * 0.8, b.top + 1.5, b.state.z), 10, 0xfff2b0);
  }

  private updateAnimals(dt: number): void {
    const target = this.phase === 'playing' ? this.player : null;
    for (const c of this.animals) {
      if (!c.alive) continue;
      stepAnimal(c.a, this.clock, dt, target);
      poseAnimal(c.rig, c.a, this.clock);
    }
  }

  private collect(): void {
    const p = this.player;
    for (const b of this.bananas) {
      if (b.taken) continue;
      if (Math.hypot(b.x - p.x, b.z - p.z) < 0.85 && b.y > p.y - 0.4 && b.y < p.y + PLAYER.height + 0.4) {
        b.taken = true;
        b.mesh.visible = false;
        this.puffs.emit('spark', b.x, b.y, b.z, this.sparkColor, 7, 0.7);
        this.bananaCount += 1;
        soundFX.playBanana(false);
      }
    }
  }

  private checkpointsAndGoal(): void {
    const p = this.player;
    for (const c of this.checkpoints) {
      if (!c.active && Math.hypot(c.x - p.x, c.z - p.z) < 3.2 && Math.abs(c.y - p.y) < 3) {
        c.active = true;
        c.setActive(true);
        this.respawn = { x: c.x, y: c.y, z: c.z };
        soundFX.playCheckpoint();
      }
    }
    const g = this.level.goal;
    // The goal is a finish line across the whole path, so it cannot be missed on the side
    const bossDone = !this.boss || this.boss.state.phase === 'dead';
    if (this.mode !== 'rush' && bossDone && p.z < g.z + 1.5 && p.z > g.z - 8 && Math.abs(p.x) < 4.5 && Math.abs(g.y - p.y) < 3) {
      this.win();
    }
  }

  private win(): void {
    this.phase = 'won';
    const result = { time: Math.round(this.time * 10) / 10, bananas: this.bananaCount, crates: this.cratesBroken };
    if (this.mode === 'daily') this.newBest = saveDailyTime(this.daily.key, result.time);
    else if (this.mode === 'rush') this.newBest = saveRushWin(this.time * 1000);
    else {
      const saved = saveResult(this.level.id, result);
      this.best = saved.record;
      this.newBest = saved.newBest;
    }
    soundFX.playStageClear();
    this.emitHud(true);
  }

  // ---------------------------------------------------------------- visuals

  private updateVisuals(dt: number): void {
    const p = this.player;
    const hs = Math.hypot(p.vx, p.vz);
    const run = Math.min(1, hs / PLAYER.speed);
    this.runPhase += dt * (6 + hs * 1.1);

    this.monkey.root.position.set(p.x, p.y, p.z);
    // turn smoothly towards the movement direction
    let diff = p.facing - this.facingShown;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    this.facingShown += diff * Math.min(1, dt * 14);
    // A punch goes where the monkey is heading, so it turns there at once
    if (this.punchTimer > 0) this.facingShown = p.facing;
    this.monkey.root.rotation.y = this.facingShown;
    this.monkey.body.position.y = 0;
    poseMonkey(this.monkey, run, this.runPhase, !p.onGround, p.vy);

    this.monkey.root.rotation.x = 0;
    if (this.vine) {
      this.monkey.armL.rotation.set(-3, 0, -0.12);
      this.monkey.armR.rotation.set(-3, 0, 0.12);
      this.monkey.legL.rotation.x = 0.35 + Math.sin(this.clock * 5) * 0.2;
      this.monkey.legR.rotation.x = -0.25 - Math.sin(this.clock * 5) * 0.2;
      this.monkey.root.rotation.x = -vineAngle(this.vine, this.clock) * 0.8;
    }
    const punch = this.punchTimer > 0 ? 1 - this.punchTimer / PUNCH_TIME : 0;
    posePunch(this.monkey, punch, this.punchHand);
    this.fist.visible = punch > 0 && punch < 0.6;
    if (this.fist.visible) {
      const reach = 0.75 + Math.sin(Math.min(1, punch * 2.2) * (Math.PI / 2)) * 0.6;
      this.fist.position.set(p.x - Math.sin(p.facing) * reach, p.y + 0.85, p.z - Math.cos(p.facing) * reach);
      this.fist.rotation.y = p.facing;
      this.fist.scale.setScalar(0.5 + punch * 1.4);
      this.fist.material.opacity = 0.85 * (1 - punch / 0.6);
    }

    if (this.spinTimer > 0) {
      this.monkey.body.rotation.y = (1 - this.spinTimer / SPIN_TIME) * Math.PI * 4;
      this.spinRing.visible = true;
      this.spinRing.position.set(p.x, p.y + 0.7, p.z);
      const k = 1 + (1 - this.spinTimer / SPIN_TIME) * 0.5;
      this.spinRing.scale.set(k, k, k);
    } else {
      if (punch === 0) this.monkey.body.rotation.y = 0;
      this.spinRing.visible = false;
    }
    // Squash on landing, stretch while rising
    this.squash = Math.max(0, this.squash - dt * 6);
    const stretch = p.onGround ? -0.22 * this.squash : Math.max(-0.05, Math.min(0.1, p.vy * 0.008));
    this.monkey.root.scale.set(1 - stretch * 0.6, 1 + stretch, 1 - stretch * 0.6);

    // Little dust clouds under the running feet
    if (p.onGround && run > 0.6 && this.phase === 'playing') {
      this.stepDust += dt * hs;
      if (this.stepDust > 1.7) {
        this.stepDust = 0;
        this.puffs.emit('dust', p.x, p.y, p.z + 0.2, this.dustColor, 1, 0.4);
      }
    }
    this.puffs.update(dt, this.renderer.domElement.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360)));

    // Shadow on whatever is straight below
    let floor = -Infinity;
    for (const s of this.solids) {
      if (p.x > s.x0 - 0.2 && p.x < s.x1 + 0.2 && p.z > s.z0 - 0.2 && p.z < s.z1 + 0.2 && s.y1 <= p.y + 0.15 && s.y1 > floor) floor = s.y1;
    }
    const drop = p.y - floor;
    this.blob.visible = drop < 12;
    if (this.blob.visible) {
      this.blob.position.set(p.x, floor + 0.04, p.z);
      this.blob.scale.setScalar(Math.max(0.5, 1 - drop * 0.06));
      this.blob.material.opacity = Math.max(0.2, 0.55 - drop * 0.04);
    }

    windTime.value = this.clock;
    if (this.sky) this.sky.material.uniforms.uTime.value = this.clock;
    if (this.liquid) this.liquid.material.uniforms.uTime.value = this.clock;
    this.monkey.root.visible = this.invuln <= 0 || Math.floor(this.clock * 16) % 2 === 0;

    for (const b of this.bananas) {
      if (b.taken) continue;
      b.mesh.rotation.y = this.clock * 2.4 + b.z;
      b.mesh.position.y = b.y + Math.sin(this.clock * 3 + b.z) * 0.08;
    }
    const gb = this.goal.getObjectByName('goalBanana');
    if (gb) {
      gb.rotation.y = this.clock * 1.5;
      gb.position.y = 2.4 + Math.sin(this.clock * 2) * 0.15;
    }
    const ring = this.goal.getObjectByName('goalRing');
    if (ring) ring.rotation.y = this.clock * 0.8;
  }

  private placeCamera(dt: number): void {
    const p = this.player;
    const lowest = Math.max(-2, p.y - 2);
    const highest = p.y + 0.8;
    const wanted = p.onGround ? p.y : Math.min(Math.max(this.focusY, lowest), highest);
    this.focusY += (wanted - this.focusY) * Math.min(1, dt * 4);
    this.camX += (p.x * 0.7 - this.camX) * Math.min(1, dt * 5);
    this.camZ += (p.z + 7.5 - this.camZ) * Math.min(1, dt * 12);

    this.orbitHand = Math.max(0, this.orbitHand - dt);
    const fight = this.bossFight;
    if (!fight) this.orbit = straighten(this.orbit, dt);
    else if (this.orbitHand === 0) this.orbit = followBoss(this.orbit, p, this.boss!.state, dt);

    // `turned` blends from the view down the path to the one that circles the monkey
    const turned = 1 - Math.cos(this.orbit);
    const away = this.camZ - p.z;
    const [s, c] = [Math.sin(this.orbit), Math.cos(this.orbit)];
    const side = this.camX - p.x;
    let cx = p.x + side * c + away * s;
    let cz = p.z - side * s + away * c;
    let up = 4.3 + Math.min(1, turned) * 0.7;
    if (fight && this.boss) {
      // Stay inside the walls of the arena; look from higher up when there is no room
      const a = this.boss.arena;
      const kx = Math.max(a.x0 + 0.5, Math.min(a.x1 - 0.5, cx));
      const kz = Math.max(a.z0 + 0.5, cz);
      up += Math.min(3, Math.hypot(kx - cx, kz - cz) * 0.55);
      [cx, cz] = [kx, kz];
    }
    this.camera.position.set(cx, this.focusY + up, cz);
    const lookSide = side * 0.9;
    this.camera.lookAt(p.x + lookSide * c - 5 * s, this.focusY + 1.3, p.z - lookSide * s - 5 * c);

    this.sky?.position.copy(this.camera.position);
    this.rain?.update(this.clock, cx, this.focusY, cz + turned * 11);
    const curve = bendAt(this.level.id, p.z, this.level.boss?.arena.z1 ?? null);
    setBend(curve.x, curve.y);
    this.air?.update(this.clock, cx, this.focusY, cz + turned * 11);
    this.lantern.position.set(p.x, p.y + 3.2, p.z - 1);
    // A boss fight needs a view of the whole arena, also in the dark
    if (this.theme.id === 'dark') {
      this.lantern.intensity = this.boss?.active ? 90 : 26;
      this.lantern.distance = this.boss?.active ? 34 : 18;
    }
    this.sun.position.set(p.x + 9, p.y + 18, p.z + 7);
    this.sun.target.position.set(p.x, p.y, p.z - 3);
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(w, h);
    this.camera.aspect = w / h;
    // Keep the path in view on tall phone screens
    this.camera.fov = w / h < 1 ? 74 : 62;
    this.camera.updateProjectionMatrix();
  }

  private emitHud(force: boolean): void {
    const g = this.level.goal;
    const s = this.level.start;
    const progress = Math.max(0, Math.min(1, (s.z - this.player.z) / (s.z - g.z)));
    const hud: HudState = {
      phase: this.phase,
      hearts: this.hearts,
      bananas: this.bananaCount,
      totalBananas: this.totalBananas,
      crates: this.cratesBroken,
      totalCrates: this.crates.length,
      time: Math.round(this.time * 10) / 10,
      progress: Math.round(progress * 100) / 100,
      levelIndex: this.levelIndex,
      mode: this.mode,
      name: this.entry.name,
      fight: this.fight,
      best: this.best,
      wonMs: this.phase === 'won' ? Math.round(this.time * 1000) : 0,
      day: this.daily.key,
      newBest: this.newBest,
      bossHp: this.boss && this.boss.active ? this.boss.state.hp : 0,
      bossMax: this.boss && this.boss.active ? this.boss.state.maxHp : 0,
      bossHint: !!this.boss?.active && this.boss.state.hp === this.boss.state.maxHp && this.bossTime < 14,
      bossSpecies: this.boss ? this.boss.state.spec.species : null,
    };
    const key = JSON.stringify(hud);
    if (force || key !== this.lastHudKey) {
      this.lastHudKey = key;
      this.onHud(hud);
    }
  }

  dispose(): void {
    this.disposed = true;
    soundFX.setMusic(null);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('pointermove', this.onDragMove);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onHide);
    this.resizeObs.disconnect();
    this.disposeWorld();
    this.composer?.dispose();
    this.envMap?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
