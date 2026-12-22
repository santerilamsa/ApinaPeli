/**
 * The 3D game: scene, game rules and main loop. React only hosts the canvas and
 * the HUD (see Game3D.tsx); everything that happens in the world lives here.
 */
import * as THREE from 'three';
import { crateBox, crusherBox, LEVELS, LevelDef, MOVER_THICK, moverBox, slabBox } from './level';
import { LevelRecord, loadRecords, saveResult } from './records';
import { makeDecor } from './decor';
import { NO_MODS } from './player';
import { Theme3D, THEMES } from './themes3d';
import { soundFX } from '../game/audio';
import {
  CrabRig,
  makeBanana,
  makeBush,
  makeCheckpoint,
  makeCrab,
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
  skyTexture,
} from './models';
import { Box, newPlayer, PLAYER, PlayerInput, PlayerState, stepPlayer } from './player';

export type Phase = 'ready' | 'playing' | 'won' | 'dead';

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
  /** Result saved for this level, if it was cleared before. */
  best: LevelRecord | null;
  /** True when the clear just now was the fastest so far. */
  newBest: boolean;
}

const MAX_HEARTS = 3;
const SPIN_TIME = 0.45;
const SPIN_COOLDOWN = 0.2;
const WOOD_BANANAS = 1;
const BANANA_CRATE_BANANAS = 5;

interface CrateRt {
  box: Box;
  mesh: THREE.Mesh;
  kind: 'wood' | 'banana';
  alive: boolean;
}

interface CrabRt {
  def: LevelDef['crabs'][number];
  rig: CrabRig;
  alive: boolean;
  x: number;
  dir: number;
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
  private player!: PlayerState;
  private solids: Box[] = [];
  private crates: CrateRt[] = [];
  private crabs: CrabRt[] = [];
  private bananas: BananaRt[] = [];
  private movers: MoverRt[] = [];
  private crushers: CrusherRt[] = [];
  private theme: Theme3D = THEMES.jungle;
  private hemi!: THREE.HemisphereLight;
  /** A small light that travels with the monkey in the dark cave. */
  private lantern = new THREE.PointLight(0xffd9a0, 0, 18, 1.4);
  private fog = new THREE.Fog(0xa6dccb, 28, 85);
  private levelIndex = 0;
  private best: LevelRecord | null = null;
  private newBest = false;
  private torches: THREE.Object3D[] = [];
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
  private respawn = { x: 0, y: 0, z: 0 };
  private clock = 0;
  private runPhase = 0;
  private facingShown = 0;
  private camX = 0;
  private camZ = 0;
  private focusY = 0;

  // input
  private keys = new Set<string>();
  private jumpQueued = false;
  private jumpHeld = false;
  private stickX = 0;
  private stickZ = 0;
  private padJump = false;
  private padSpin = false;

  private raf = 0;
  private lastT = 0;
  private lastHudKey = '';
  private disposed = false;
  private readonly coarse: boolean;

  constructor(
    private container: HTMLElement,
    private onHud: (h: HudState) => void
  ) {
    this.coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
    this.renderer = new THREE.WebGLRenderer({ antialias: !this.coarse, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.coarse ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !this.coarse;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
    sh.mapSize.set(2048, 2048);
    sh.camera.left = -22;
    sh.camera.right = 22;
    sh.camera.top = 22;
    sh.camera.bottom = -22;
    sh.camera.near = 1;
    sh.camera.far = 70;
    sh.bias = -0.0005;
    this.scene.add(this.sun, this.sun.target);

    this.monkey = makeMonkey();
    this.scene.add(this.monkey.root);
    this.spinRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.05, 6, 28),
      new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.6 })
    );
    this.spinRing.rotation.x = Math.PI / 2;
    this.spinRing.visible = false;
    this.scene.add(this.spinRing);

    this.scene.add(this.world);
    this.buildWorld();

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(container);
    this.resize();
    this.lastT = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private resizeObs: ResizeObserver;

  // ---------------------------------------------------------------- world

  private buildWorld(): void {
    // Remove a previous world (restart)
    this.scene.remove(this.world);
    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.solids = [];
    this.crates = [];
    this.crabs = [];
    this.bananas = [];
    this.movers = [];
    this.crushers = [];
    this.torches = [];
    this.standingOn = null;
    this.checkpoints = [];
    this.debris = [];

    const level = (this.level = LEVELS[this.levelIndex].build());
    const theme = (this.theme = THEMES[level.theme]);
    this.applyTheme(theme);
    const w = this.world;

    for (const s of level.slabs) {
      w.add(makeSlab(s.x0, s.x1, s.z0, s.z1, s.top, 3, theme.ground, theme.trim));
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

    for (const def of level.crabs) {
      const rig = makeCrab(theme.crab[0], theme.crab[1]);
      w.add(rig.root);
      this.crabs.push({ def, rig, alive: true, x: def.x, dir: 1 });
    }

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

    this.decorate(w);
    this.best = loadBest(level.id);
    this.newBest = false;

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
    this.hearts = MAX_HEARTS;
    this.bananaCount = 0;
    this.cratesBroken = 0;
    this.time = 0;
    this.invuln = 0;
    this.spinTimer = 0;
    this.spinCooldown = 0;
    this.focusY = 0;
    this.camX = 0;
    this.camZ = this.player.z + 7.5;
    this.facingShown = 0;
    this.updateMovers();
    this.updateCrushers();
    this.updateVisuals(0);
    this.placeCamera(1);
    this.emitHud(true);
  }

  private applyTheme(t: Theme3D): void {
    const old = this.scene.background;
    this.scene.background = skyTexture(...t.sky);
    if (old instanceof THREE.Texture) old.dispose();
    this.fog.color.set(t.fog);
    this.fog.near = t.fogNear;
    this.fog.far = t.fogFar;
    this.hemi.color.set(t.hemiSky);
    this.hemi.groundColor.set(t.hemiGround);
    this.hemi.intensity = t.hemiIntensity;
    this.sun.color.set(t.sun);
    this.sun.intensity = t.sunIntensity;
    this.lantern.intensity = t.id === 'dark' ? 30 : 0;
  }

  /** Scenery for the current world: trees, rocks, torches, clouds..., plus the pit floor. */
  private decorate(w: THREE.Group): void {
    const t = this.theme;
    const level = this.level;
    const rand = mulberry32(7 + level.id * 31);
    const endZ = Math.min(...level.slabs.map((s) => s.z0), ...level.movers.map((m) => m.z - m.d / 2));
    const walled = t.wallHeight > 0;

    // Torches on the inner faces of the walls
    if (t.decor.includes('torches') && walled) {
      const wallY = Math.min(4.2, level.wallHeight - 1.5);
      for (let z = 4; z > endZ; z -= 11) {
        for (const side of [-1, 1]) {
          const torch = makeTorch();
          torch.position.set(side * 3.88, wallY, z);
          w.add(torch);
          this.torches.push(torch);
        }
      }
    }

    // Open worlds: scenery on both sides of the path
    if (!walled) {
      const kinds = t.decor.filter((k) => k !== 'torches');
      for (let z = 16; z > endZ - 8; z -= 4 + rand() * 3) {
        for (const side of [-1, 1]) {
          const kind = kinds[Math.floor(rand() * kinds.length)];
          let obj: THREE.Object3D | null = null;
          let x = side * (7.5 + rand() * 9);
          if (kind === 'trees') {
            obj = rand() < 0.65 ? makeTree(rand) : makeBush(rand);
            if (!(obj.children.length > 6)) x = side * (6.4 + rand() * 4);
          } else if (kind === 'bushes') {
            obj = makeBush(rand);
            x = side * (6 + rand() * 6);
          } else if (kind) {
            obj = makeDecor(kind, rand, t.accent, side);
            if (kind === 'clouds') x = side * (9 + rand() * 12);
            if (kind === 'coral' || kind === 'crystals' || kind === 'rocks') x = side * (5.6 + rand() * 7);
          }
          if (!obj) continue;
          obj.position.x = x;
          obj.position.z = z;
          if (kind !== 'clouds') obj.position.y = -0.2;
          obj.rotation.y = rand() * 6;
          w.add(obj);
        }
      }
    }

    // Jungle grass tufts
    if (t.id === 'jungle') {
      const tuft = new THREE.InstancedMesh(
        new THREE.ConeGeometry(0.12, 0.7, 4),
        new THREE.MeshStandardMaterial({ color: 0x3f9a3c, roughness: 1 }),
        500
      );
      const m = new THREE.Matrix4();
      for (let i = 0; i < 500; i++) {
        const side = rand() < 0.5 ? -1 : 1;
        m.compose(
          new THREE.Vector3(side * (4.6 + rand() * 9), 0.25, 14 - rand() * (14 - endZ)),
          new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 0.4, rand() * 3, (rand() - 0.5) * 0.4)),
          new THREE.Vector3(1, 0.7 + rand(), 1)
        );
        tuft.setMatrixAt(i, m);
      }
      w.add(tuft);
    }

    // A stone gate behind the goal
    const g = level.goal;
    if (walled) {
      for (const side of [-1, 1]) {
        const p = makeWallBlock(2.2, 10, 2.2, t.wall);
        p.position.set(side * 3.2, g.y + 5, g.z - 3);
        w.add(p);
      }
      const lintel = makeWallBlock(8.6, 2, 2.2, t.wall);
      lintel.position.set(0, g.y + 9, g.z - 3);
      w.add(lintel);
    } else if (level.id === 1) {
      for (let z = -102; z > -136; z -= 8) {
        for (const side of [-1, 1]) {
          const p = makeWallBlock(2.6, 9, 2.6, t.wall);
          p.position.set(side * 7.6, 3.5, z);
          w.add(p);
        }
      }
    }

    // The floor far below, so pits do not show the sky (lava glows)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(400, 400),
      new THREE.MeshStandardMaterial({
        color: t.abyss,
        roughness: 1,
        emissive: t.abyssGlow,
        emissiveIntensity: t.abyssGlow ? 0.9 : 0,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -7, endZ / 2);
    w.add(floor);
  }

  // ---------------------------------------------------------------- input

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    const k = e.code;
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
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'KeyZ' || e.code === 'KeyK') this.jumpHeld = this.anyJumpKey();
  };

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

    const pad = navigator.getGamepads?.()[0];
    if (pad) {
      const ax = Math.abs(pad.axes[0] ?? 0) > 0.2 ? pad.axes[0] : 0;
      const az = Math.abs(pad.axes[1] ?? 0) > 0.2 ? pad.axes[1] : 0;
      mx += ax;
      mz -= az;
      const j = !!pad.buttons[0]?.pressed;
      const s = !!pad.buttons[2]?.pressed || !!pad.buttons[1]?.pressed;
      if (j && !this.padJump) this.pressJump();
      if (!j && this.padJump) this.releaseJump();
      if (j) this.jumpHeld = true;
      if (s && !this.padSpin) this.pressSpin();
      if (this.phase === 'ready' && pad.buttons[9]?.pressed) this.begin();
      this.padJump = j;
      this.padSpin = s;
    }
    const input: PlayerInput = {
      moveX: Math.max(-1, Math.min(1, mx)),
      moveZ: Math.max(-1, Math.min(1, mz)),
      jumpPressed: this.jumpQueued,
      jumpHeld: this.jumpHeld,
    };
    this.jumpQueued = false;
    return input;
  }

  // ---------------------------------------------------------------- flow

  begin(): void {
    if (this.phase === 'ready') {
      soundFX.unlock();
      soundFX.setMusic(this.theme.music);
      this.phase = 'playing';
      this.emitHud(true);
    }
  }

  /** After running out of hearts: back to the last checkpoint with full hearts. */
  retry(): void {
    this.hearts = MAX_HEARTS;
    this.respawnPlayer();
    this.phase = 'playing';
    this.emitHud(true);
  }

  /** Switches to another level and waits on the start screen. */
  loadLevel(index: number): void {
    if (index < 0 || index >= LEVELS.length) return;
    this.levelIndex = index;
    this.phase = 'ready';
    this.buildWorld();
  }

  get levelCount(): number {
    return LEVELS.length;
  }

  /** Whole level again from the start. */
  restart(): void {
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
    this.invuln = 1.5;
    this.focusY = r.y;
    this.camZ = r.z + 7.5;
    this.camX = r.x * 0.7;
  }

  private hurt(): void {
    if (this.invuln > 0 || this.phase !== 'playing') return;
    this.hearts -= 1;
    this.invuln = 1.6;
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
    const dt = Math.min(0.05, (now - this.lastT) / 1000);
    this.lastT = now;
    this.clock += dt;
    this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.raf = requestAnimationFrame(this.frame);
  };

  private update(dt: number): void {
    const input = this.readInput();
    if (this.phase === 'playing') {
      this.time += dt;
      this.updateMovers();
      this.updateCrushers();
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
      this.updateCrabs(dt);
      this.collect();
      this.checkpointsAndGoal();
    } else {
      this.updateCrabs(dt);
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
      if (f) f.scale.set(1, 1.4 + Math.sin(this.clock * 11 + t.position.z) * 0.2, 1);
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
    const wasGround = p.onGround;
    const fallSpeed = p.vy;
    const r = stepPlayer(p, input, this.solids, dt, this.theme.mods ?? NO_MODS);
    this.standingOn = p.onGround ? r.landedOn : null;
    if (r.jumped) soundFX.playJump(false);
    if (r.doubleJumped) soundFX.playJump(true);
    if (!wasGround && p.onGround && fallSpeed < -6) soundFX.playLand();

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

    // Crabs
    for (const c of this.crabs) {
      if (!c.alive) continue;
      const cy = c.def.y;
      const dx = p.x - c.x;
      const dz = p.z - c.def.z;
      if (Math.hypot(dx, dz) > PLAYER.radius + 0.6) continue;
      if (p.y > cy + 0.7 || p.y + PLAYER.height < cy) continue;
      if (p.vy < -1 && p.y > cy + 0.3) {
        this.killCrab(c);
        soundFX.playStomp();
        p.vy = this.jumpHeld ? 14 : 10;
        p.jumpsLeft = PLAYER.maxJumps;
      } else if (this.spinTimer > 0) {
        this.killCrab(c);
      } else {
        this.hurt();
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
    for (const c of this.crabs) {
      if (c.alive && Math.hypot(c.x - p.x, c.def.z - p.z) < 1.7 && Math.abs(c.def.y - p.y) < 1.2) this.killCrab(c);
    }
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

  private killCrab(c: CrabRt): void {
    c.alive = false;
    c.rig.root.visible = false;
    this.burst(new THREE.Vector3(c.x, c.def.y + 0.4, c.def.z), 8, 0xd8372a);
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

  private updateCrabs(dt: number): void {
    for (const c of this.crabs) {
      if (!c.alive) continue;
      const nx = c.def.x + Math.sin(this.clock * c.def.speed + c.def.phase) * c.def.range;
      c.dir = nx >= c.x ? 1 : -1;
      c.x = nx;
      c.rig.root.position.set(c.x, c.def.y, c.def.z);
      c.rig.root.rotation.y = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
      const snap = Math.sin(this.clock * 7 + c.def.phase) * 0.35;
      c.rig.clawL.rotation.z = snap;
      c.rig.clawR.rotation.z = -snap;
      c.rig.root.position.y += Math.abs(Math.sin(this.clock * 10 + c.def.phase)) * 0.04;
    }
    void dt;
  }

  private collect(): void {
    const p = this.player;
    for (const b of this.bananas) {
      if (b.taken) continue;
      if (Math.hypot(b.x - p.x, b.z - p.z) < 0.85 && b.y > p.y - 0.4 && b.y < p.y + PLAYER.height + 0.4) {
        b.taken = true;
        b.mesh.visible = false;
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
    if (p.z < g.z + 1.5 && p.z > g.z - 8 && Math.abs(p.x) < 4.5 && Math.abs(g.y - p.y) < 3) {
      this.phase = 'won';
      const saved = saveResult(this.level.id, {
        time: Math.round(this.time * 10) / 10,
        bananas: this.bananaCount,
        crates: this.cratesBroken,
      });
      this.best = saved.record;
      this.newBest = saved.newBest;
      soundFX.playStageClear();
      this.emitHud(true);
    }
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
    this.monkey.root.rotation.y = this.facingShown;
    this.monkey.body.position.y = 0;
    poseMonkey(this.monkey, run, this.runPhase, !p.onGround, p.vy);

    if (this.spinTimer > 0) {
      this.monkey.body.rotation.y = (1 - this.spinTimer / SPIN_TIME) * Math.PI * 4;
      this.spinRing.visible = true;
      this.spinRing.position.set(p.x, p.y + 0.7, p.z);
      const k = 1 + (1 - this.spinTimer / SPIN_TIME) * 0.5;
      this.spinRing.scale.set(k, k, k);
    } else {
      this.monkey.body.rotation.y = 0;
      this.spinRing.visible = false;
    }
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

    this.camera.position.set(this.camX, this.focusY + 4.3, this.camZ);
    this.camera.lookAt(this.camX * 0.9 + p.x * 0.1, this.focusY + 1.3, p.z - 5);

    this.lantern.position.set(p.x, p.y + 2.2, p.z + 0.5);
    this.sun.position.set(p.x + 9, p.y + 18, p.z + 7);
    this.sun.target.position.set(p.x, p.y, p.z - 3);
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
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
      best: this.best,
      newBest: this.newBest,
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
    window.removeEventListener('blur', this.onBlur);
    this.resizeObs.disconnect();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
