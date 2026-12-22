/**
 * Everything in the 3D world is built from simple shapes in code (no model files),
 * the same way the 2D game draws its graphics. Models face -z and stand on y = 0.
 */
import * as THREE from 'three';
import { getOutfit, Outfit } from '../game/outfits';
import { dress } from './outfitmodels';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { bake } from './bake';
import { blade as leafBlade } from './nature';
import { softDotTexture } from './fx';
import { addFur, weathered } from './surface';

const std = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function canvasTexture(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  // Drawn at double size so close-up surfaces stay sharp
  c.width = c.height = size * 2;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Long things need joints along their length, or they cannot follow the bends of the path. */
const longBox = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d, 1, 1, Math.max(1, Math.ceil(d / 2.5)));

// --- Monkey ---

export interface MonkeyRig {
  root: THREE.Group;
  /** Rotates for the spin attack and leans while running. */
  body: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  tail: THREE.Mesh;
}

export function makeMonkey(fluffy = true, outfit: Outfit = getOutfit('classic')): MonkeyRig {
  // The ordinary brown is a little brighter in 3D; the special furs keep their own colour
  const base = new THREE.Color(outfit.fur === '#7C4425' ? 0x9a5a28 : outfit.fur);
  const tint = (k: number, sat = 1) => {
    const c = { h: 0, s: 0, l: 0 };
    base.getHSL(c);
    return new THREE.Color().setHSL(c.h, Math.min(1, c.s * sat), Math.min(0.92, c.l * k)).getHex();
  };
  const tips = tint(1.2, 1.1);
  // Sheen gives the fur a soft bright edge against the background
  const furry = (color: number, sheen: number) =>
    new THREE.MeshPhysicalMaterial({ color, roughness: 0.9, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(sheen) });
  const fur = furry(base.getHex(), tint(1.9));
  const furDark = furry(tint(0.7), tint(1.5));
  const skin = std(outfit.furLight === '#F3C99F' ? 0xf0c090 : new THREE.Color(outfit.furLight).getHex(), { roughness: 0.7 });
  const white = std(0xffffff, { roughness: 0.4 });
  const black = std(0x1a1210, { roughness: 0.3 });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const torso = mesh(new THREE.CapsuleGeometry(0.25, 0.3, 8, 20), fur, 0, 0.68, 0);
  body.add(torso);
  // Blue shorts with a belt
  const denim = std(0x2a5fc0, { roughness: 0.8 });
  const shorts = mesh(new THREE.CylinderGeometry(0.315, 0.295, 0.26, 20), denim, 0, 0.47, 0);
  body.add(shorts);
  body.add(mesh(new THREE.TorusGeometry(0.312, 0.028, 8, 24), std(0x5a3216, { roughness: 0.6 }), 0, 0.585, 0)).children.at(-1)!.rotation.x = Math.PI / 2;
  const belly = mesh(new THREE.SphereGeometry(0.23, 14, 10), skin, 0, 0.64, -0.12);
  belly.scale.set(0.9, 1.15, 0.6);
  body.add(belly);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.06, 0);
  const skull = mesh(new THREE.SphereGeometry(0.3, 24, 18), fur);
  head.add(skull);
  const muzzle = mesh(new THREE.SphereGeometry(0.17, 14, 10), skin, 0, -0.06, -0.21);
  muzzle.scale.set(1.1, 0.85, 0.8);
  head.add(muzzle);
  head.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), black, 0, -0.01, -0.34));
  for (const s of [-1, 1]) {
    const ear = mesh(new THREE.SphereGeometry(0.12, 12, 10), fur, s * 0.3, 0.04, 0.02);
    ear.scale.set(0.6, 1, 1);
    head.add(ear);
    const inner = mesh(new THREE.SphereGeometry(0.075, 10, 8), skin, s * 0.34, 0.04, -0.02);
    inner.scale.set(0.5, 1, 1);
    head.add(inner);
    head.add(mesh(new THREE.SphereGeometry(0.075, 12, 10), white, s * 0.1, 0.1, -0.24));
    head.add(mesh(new THREE.SphereGeometry(0.038, 10, 8), black, s * 0.1, 0.1, -0.3));
  }
  // Light face patch, brows and a smile
  const face = mesh(new THREE.SphereGeometry(0.2, 16, 12), skin, 0, 0.07, -0.14);
  face.scale.set(1.15, 0.9, 0.75);
  head.add(face);
  const smile = mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 14, Math.PI), black, 0, -0.08, -0.345);
  smile.rotation.z = Math.PI;
  head.add(smile);
  for (const s of [-1, 1]) {
    const brow = mesh(new THREE.CapsuleGeometry(0.018, 0.08, 3, 6), furDark, s * 0.1, 0.2, -0.27);
    brow.rotation.z = Math.PI / 2 + s * 0.2;
    head.add(brow);
  }
  const hat = dress(head, body, outfit);
  // Ruffled tuft on the crown, seen from behind most of the time
  for (let i = 0; i < 5 && !hat; i++) {
    const lock = mesh(new THREE.ConeGeometry(0.055, 0.24, 6), furDark, (i - 2) * 0.055, 0.33 - Math.abs(i - 2) * 0.02, -0.02 + (i % 2) * 0.05);
    lock.rotation.set(0.35, 0, (2 - i) * 0.28);
    head.add(lock);
  }
  body.add(head);

  // Arms and legs swing around their joints
  const limb = (x: number, y: number, len: number, r: number, hand: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0);
    const bone = mesh(new THREE.CapsuleGeometry(r, len, 6, 14), fur, 0, -len / 2 - r * 0.5, 0);
    g.add(bone);
    if (fluffy) addFur(bone, tips, 0.028, [60, 40]);
    if (hand) {
      // Palm, three fingers and a thumb
      const palm = mesh(new THREE.SphereGeometry(r * 1.35, 12, 10), skin, 0, -len - r * 1.3, 0);
      palm.scale.set(0.8, 1, 1.1);
      g.add(palm);
      for (let i = -1; i <= 1; i++) {
        const f = mesh(new THREE.CapsuleGeometry(0.03, 0.07, 4, 8), skin, 0, -len - r * 2.6, i * 0.06);
        f.rotation.x = -i * 0.3;
        g.add(f);
      }
      const thumb = mesh(new THREE.CapsuleGeometry(0.03, 0.05, 4, 8), skin, 0, -len - r * 1.4, -0.13);
      thumb.rotation.x = 0.9;
      g.add(thumb);
    } else {
      // Shorts leg, red shoe, white sole
      g.add(mesh(new THREE.CylinderGeometry(r * 1.35, r * 1.5, 0.14, 14), denim, 0, -0.06, 0));
      const shoe = mesh(new THREE.SphereGeometry(r * 1.45, 14, 10), std(0xc8281e, { roughness: 0.5 }), 0, -len - r * 1.05, -0.06);
      shoe.scale.set(0.95, 0.75, 1.6);
      g.add(shoe);
      const sole = mesh(new THREE.SphereGeometry(r * 1.5, 14, 8), std(0xf4f0e6, { roughness: 0.6 }), 0, -len - r * 1.65, -0.06);
      sole.scale.set(1, 0.32, 1.62);
      g.add(sole);
    }
    body.add(g);
    return g;
  };
  const armL = limb(-0.34, 0.9, 0.3, 0.085, true);
  const armR = limb(0.34, 0.9, 0.3, 0.085, true);
  const legL = limb(-0.14, 0.42, 0.14, 0.1, false);
  const legR = limb(0.14, 0.42, 0.14, 0.1, false);

  // Curly tail, the part the camera sees most
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.45, 0.22),
    new THREE.Vector3(0, 0.3, 0.5),
    new THREE.Vector3(0, 0.5, 0.75),
    new THREE.Vector3(0, 0.85, 0.68),
    new THREE.Vector3(0, 0.95, 0.5),
  ]);
  const tail = mesh(new THREE.TubeGeometry(curve, 28, 0.06, 10), fur);
  tail.add(mesh(new THREE.SphereGeometry(0.085, 12, 10), furDark, 0, 0.95, 0.5));
  body.add(tail);

  if (fluffy) {
    addFur(torso, tips, 0.04, [130, 100]);
    addFur(skull, tips, 0.042, [150, 90]);
    addFur(tail, tips, 0.022, [130, 22]);
  }

  return { root, body, armL, armR, legL, legR, tail };
}

/** Poses the monkey. `run` is 0 (idle) .. 1 (full speed); `phase` advances while running. */
export function poseMonkey(rig: MonkeyRig, run: number, phase: number, airborne: boolean, vy: number): void {
  if (airborne) {
    const up = vy > 0;
    rig.armL.rotation.x = rig.armR.rotation.x = up ? -2.6 : -1.5;
    rig.armL.rotation.z = -0.4;
    rig.armR.rotation.z = 0.4;
    rig.legL.rotation.x = up ? -0.6 : 0.2;
    rig.legR.rotation.x = up ? 0.3 : -0.4;
    rig.body.rotation.x = up ? -0.05 : 0.1;
    return;
  }
  const swing = Math.sin(phase) * 1.0 * run;
  rig.armL.rotation.set(swing, 0, -0.1 * (1 - run));
  rig.armR.rotation.set(-swing, 0, 0.1 * (1 - run));
  rig.legL.rotation.set(-swing * 0.9, 0, 0);
  rig.legR.rotation.set(swing * 0.9, 0, 0);
  rig.body.rotation.x = -0.18 * run;
  rig.body.position.y = Math.abs(Math.sin(phase)) * 0.06 * run;
}

/** Throws one arm straight forward, on top of poseMonkey. `k` runs 0..1, `hand` is 1 for the right one. */
export function posePunch(rig: MonkeyRig, k: number, hand: number): void {
  const out = k <= 0 ? 0 : k < 0.35 ? Math.sin((k / 0.35) * (Math.PI / 2)) : Math.cos(((k - 0.35) / 0.65) * (Math.PI / 2));
  const arm = hand > 0 ? rig.armR : rig.armL;
  const other = hand > 0 ? rig.armL : rig.armR;
  arm.scale.setScalar(1 + out * 0.45);
  other.scale.setScalar(1);
  if (k <= 0) return;
  arm.rotation.set(Math.PI / 2 * out + arm.rotation.x * (1 - out), 0, 0);
  other.rotation.x = -0.6 * out;
  rig.body.rotation.y = hand * 0.5 * out;
}

// --- Crates ---

const crateTextures = new Map<string, THREE.CanvasTexture>();

function crateTexture(kind: 'wood' | 'banana'): THREE.CanvasTexture {
  const cached = crateTextures.get(kind);
  if (cached) return cached;
  const tex = canvasTexture(128, (g, s) => {
    const base = kind === 'wood' ? [122, 78, 34] : [138, 52, 20];
    for (let i = 0; i < 6; i++) {
      const v = 0.8 + Math.random() * 0.45;
      g.fillStyle = `rgb(${base[0] * v},${base[1] * v},${base[2] * v})`;
      g.fillRect((i * s) / 6, 0, s / 6, s);
      // grain
      for (let k = 0; k < 14; k++) {
        g.strokeStyle = `rgba(30,14,4,${Math.random() * 0.35})`;
        g.lineWidth = 0.8;
        const x = (i * s) / 6 + Math.random() * (s / 6);
        g.beginPath();
        g.moveTo(x, Math.random() * s * 0.5);
        g.lineTo(x + Math.random() * 2 - 1, s * (0.5 + Math.random() * 0.5));
        g.stroke();
      }
      g.fillStyle = 'rgba(15,6,0,0.85)';
      g.fillRect((i * s) / 6, 0, 2, s);
    }
    if (kind === 'banana') {
      g.font = 'bold 86px sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineWidth = 12;
      g.strokeStyle = '#5a1a08';
      g.strokeText('?', s / 2, s / 2 + 6);
      g.fillStyle = '#ffd84a';
      g.fillText('?', s / 2, s / 2 + 6);
    }
  });
  crateTextures.set(kind, tex);
  return tex;
}

const crateCore = new THREE.BoxGeometry(0.9, 0.9, 0.9);
let crateFrame: { wood: THREE.BufferGeometry; banana: THREE.BufferGeometry } | null = null;
const crateWood = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });

/** Twelve bevelled beams, and planks across the sides of the plain crate. Shared by all crates. */
function crateBeams(kind: 'wood' | 'banana'): THREE.BufferGeometry {
  const build = (k: 'wood' | 'banana') => {
    const g = new THREE.Group();
    const tones = k === 'wood' ? [0xd9a650, 0xc9943f, 0xe2b464] : [0xd0682a, 0xb8541e, 0xdc7a38];
    let n = 0;
    const beam = (x: number, y: number, z: number, lx: number, ly: number, lz: number, rot?: [number, number, number]) => {
      const m = mesh(new RoundedBoxGeometry(lx, ly, lz, 1, 0.018), std(tones[n++ % 3]), x, y, z);
      if (rot) m.rotation.set(...rot);
      g.add(m);
    };
    const T = 0.15;
    const e = 0.5 - T / 2;
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        beam(0, a * e, b * e, 1, T, T);
        beam(a * e, 0, b * e, T, 1 - T * 1.6, T);
        beam(a * e, b * e, 0, T, T, 1 - T * 1.6);
      }
    if (k === 'wood') {
      for (const a of [-1, 1]) {
        beam(0, 0, a * 0.465, 1.02, 0.13, 0.05, [0, 0, Math.PI / 4]);
        beam(a * 0.465, 0, 0, 0.05, 0.13, 1.02, [Math.PI / 4, 0, 0]);
      }
      beam(0, 0.465, 0, 1.02, 0.05, 0.13, [0, Math.PI / 4, 0]);
    }
    // Iron bolts in the corners
    const iron = std(0x4a4038);
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        for (const z of [-1, 1]) g.add(mesh(new THREE.SphereGeometry(0.03, 6, 4), iron, x * e, y * e, z * 0.5), mesh(new THREE.SphereGeometry(0.03, 6, 4), iron, x * 0.5, y * e, z * e));
    return bake(g).geometry;
  };
  crateFrame ??= { wood: build('wood'), banana: build('banana') };
  return crateFrame[kind];
}

export function makeCrate(kind: 'wood' | 'banana'): THREE.Mesh {
  const tex = crateTexture(kind);
  const m = new THREE.Mesh(
    crateCore,
    new THREE.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 2,
      roughness: 0.8,
      emissive: kind === 'banana' ? 0xffffff : 0x000000,
      emissiveMap: kind === 'banana' ? tex : null,
      emissiveIntensity: 0.25,
    })
  );
  m.receiveShadow = true;
  const frame = new THREE.Mesh(crateBeams(kind), crateWood);
  frame.castShadow = true;
  frame.receiveShadow = true;
  m.add(frame);
  return m;
}

// --- Banana ---

/** One banana: thick in the middle, thin at both ends, brown tips. A single mesh. */
function bananaGeometry(): THREE.BufferGeometry {
  const RINGS = 16;
  const SIDES = 10;
  const geo = new THREE.TorusGeometry(0.27, 0.105, SIDES, RINGS, Math.PI * 0.85);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const yellow = new THREE.Color(0xffd21f);
  const green = new THREE.Color(0xc8c832);
  const brown = new THREE.Color(0x5b3a14);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const t = (i % (RINGS + 1)) / RINGS;
    const a = t * Math.PI * 0.85;
    const cx = Math.cos(a) * 0.27;
    const cy = Math.sin(a) * 0.27;
    const k = 0.22 + 0.78 * Math.pow(Math.sin(Math.PI * Math.min(0.97, Math.max(0.03, t))), 0.6);
    pos.setXYZ(i, cx + (pos.getX(i) - cx) * k, cy + (pos.getY(i) - cy) * k, pos.getZ(i) * k);
    c.copy(yellow).lerp(green, Math.max(0, 0.25 - t) * 2);
    if (t < 0.08 || t > 0.95) c.copy(brown);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const bananaGeo = bananaGeometry();
const bananaMat = std(0xffffff, { vertexColors: true, roughness: 0.4, emissive: 0x8a5a00, emissiveIntensity: 0.4 });

export function makeBanana(): THREE.Group {
  const g = new THREE.Group();
  const m = mesh(bananaGeo, bananaMat);
  m.rotation.z = Math.PI * 0.575;
  g.add(m);
  return g;
}

// --- Crab ---

export interface CrabRig {
  root: THREE.Group;
  clawL: THREE.Group;
  clawR: THREE.Group;
}

const crabMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 });

export function makeCrab(color = 0xd8372a, darkColor = 0x9c2218): CrabRig {
  const shell = std(color, { roughness: 0.5 });
  const dark = std(darkColor);
  const white = std(0xffffff, { roughness: 0.4 });
  const black = std(0x111111, { roughness: 0.3 });
  const root = new THREE.Group();

  // Low, wide shell with bumps along the rim and a paler belly
  const body = mesh(new THREE.SphereGeometry(0.45, 24, 14), shell, 0, 0.36, 0);
  body.scale.set(1.35, 0.55, 0.95);
  root.add(body);
  const belly = mesh(new THREE.SphereGeometry(0.42, 20, 10), std(0xf0c8a0), 0, 0.29, -0.03);
  belly.scale.set(1.3, 0.42, 0.95);
  root.add(belly);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    root.add(mesh(new THREE.ConeGeometry(0.05, 0.13, 6), dark, Math.cos(a) * 0.56, 0.44, Math.sin(a) * 0.36)).children.at(-1)!.rotation.z = -Math.cos(a) * 1.1;
  }
  for (const [x, z, r2] of [[-0.2, 0.08, 0.08], [0.22, 0.12, 0.07], [0, 0.22, 0.06]]) root.add(mesh(new THREE.SphereGeometry(r2, 8, 6), dark, x, 0.57, z));
  // Grumpy mouth and eyes on stalks
  const mouth = mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 12, Math.PI), black, 0, 0.3, -0.42);
  root.add(mouth);
  for (const s of [-1, 1]) {
    root.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.24, 8), shell, s * 0.17, 0.62, -0.25));
    root.add(mesh(new THREE.SphereGeometry(0.105, 14, 10), white, s * 0.17, 0.78, -0.26));
    root.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), black, s * 0.16, 0.78, -0.345));
    const lid = mesh(new THREE.SphereGeometry(0.112, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42), shell, s * 0.17, 0.785, -0.26);
    lid.rotation.set(-0.35, 0, s * 0.35);
    root.add(lid);
  }

  const claw = (s: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.6, 0.36, -0.22);
    const arm = mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), dark, s * 0.08, 0.04, -0.06);
    arm.rotation.z = -s * 0.9;
    g.add(arm);
    // Fat pincer: palm, upper and lower finger with a gap between
    const palm = mesh(new THREE.SphereGeometry(0.2, 16, 12), shell, s * 0.24, 0.12, -0.14);
    palm.scale.set(1, 0.85, 1.1);
    g.add(palm);
    for (const u of [-1, 1]) {
      const finger = mesh(new THREE.ConeGeometry(0.1, 0.34, 8), u > 0 ? shell : dark, s * 0.24, 0.12 + u * 0.1, -0.38);
      finger.rotation.x = -Math.PI / 2 - u * 0.28;
      g.add(finger);
    }
    root.add(g);
    return g;
  };
  const clawL = claw(-1);
  const clawR = claw(1);

  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const upper = mesh(new THREE.CapsuleGeometry(0.04, 0.24, 3, 6), shell, s * 0.62, 0.32, -0.05 + i * 0.17);
      upper.rotation.z = s * 1.1;
      const lower = mesh(new THREE.ConeGeometry(0.04, 0.32, 6), dark, s * 0.78, 0.15, -0.05 + i * 0.17);
      lower.rotation.z = Math.PI + s * 0.2;
      root.add(upper, lower);
    }
  }
  // The body becomes one mesh; the claws stay separate because they move
  root.remove(clawL, clawR);
  const shellMesh = bake(root, { material: crabMat });
  const rig = new THREE.Group();
  rig.add(shellMesh);
  for (const c of [clawL, clawR]) {
    const at = c.position.clone();
    c.position.set(0, 0, 0);
    const one = bake(c, { material: crabMat });
    c.clear();
    c.add(one);
    c.position.copy(at);
    rig.add(c);
  }
  return { root: rig, clawL, clawR };
}

// --- Level decoration ---

export function makeTree(rand: () => number): THREE.Object3D {
  const g = new THREE.Group();
  const trunkH = 4.5 + rand() * 3;
  const lean = (rand() - 0.5) * 0.9;
  // The trunk is a stack of flared rings that curves a little
  const RINGS = 13;
  const at = (t: number) => new THREE.Vector3(lean * t * t, trunkH * t, 0);
  const bark = [std(0x8a6238), std(0x745029), std(0x9a7044)];
  for (let i = 0; i < RINGS; i++) {
    const r = 0.42 - (i / RINGS) * 0.18 + (i === 0 ? 0.12 : 0);
    const p = at((i + 0.5) / RINGS);
    const ring = mesh(new THREE.CylinderGeometry(r * 1.18, r * 0.86, (trunkH / RINGS) * 1.12, 10), bark[i % 3], p.x, p.y, 0);
    ring.rotation.set((rand() - 0.5) * 0.12, rand() * 6, -lean * 0.12);
    g.add(ring);
  }
  const top = at(1);
  const nut = std(0x5a3a1c);
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.SphereGeometry(0.21, 10, 8), nut, top.x + Math.cos(i * 1.6) * 0.33, trunkH - 0.22, Math.sin(i * 1.6) * 0.33));
  // Fronds: a curved stem with narrow leaflets hanging from both sides
  const greens = [std(0x3f8f34), std(0x5fae3c), std(0x2f7a34)];
  const FRONDS = 10;
  for (let i = 0; i < FRONDS; i++) {
    const frond = new THREE.Group();
    const L = 3 + rand() * 0.9;
    const up = i % 2 ? 1.5 : 0.7;
    const stem = (t: number) => new THREE.Vector3(L * t, up * t - (up + 1.5) * t * t, 0);
    const mat = greens[i % 3];
    for (let k = 1; k <= 13; k++) {
      const t = k / 13;
      const p = stem(t);
      const len = 1.05 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.78));
      for (const s of [-1, 1]) {
        const blade = mesh(leafBlade(len, 0.1, 0.1, 0.6, 2, 0xffffff, 0xffffff), mat, p.x, p.y, 0);
        blade.rotation.y = -s * 1.05;
        frond.add(blade);
      }
      if (k % 3 !== 1) continue;
      const q = stem(Math.max(0, k - 3) / 13);
      const piece = mesh(new THREE.CylinderGeometry(0.03, 0.04, p.distanceTo(q) * 1.05, 3, 1, true), greens[1], (p.x + q.x) / 2, (p.y + q.y) / 2, 0);
      piece.rotation.z = Math.atan2(p.y - q.y, p.x - q.x) - Math.PI / 2;
      frond.add(piece);
    }
    frond.position.set(top.x, trunkH, 0);
    frond.rotation.y = (i / FRONDS) * Math.PI * 2 + rand() * 0.4;
    g.add(frond);
  }
  return bake(g, { material: palmMat });
}

const palmMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });

export function makeBush(rand: () => number, flower = 0): THREE.Object3D {
  const g = new THREE.Group();
  const mat = std(0x2c8a3a);
  const mat2 = std(0x3fa84a);
  const petal = flower ? std(flower) : null;
  for (let i = 0; i < 6; i++) {
    const r = 0.4 + rand() * 0.5;
    const x = (rand() - 0.5) * 1.6;
    const z = (rand() - 0.5) * 1.6;
    g.add(mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? mat : mat2, x, r * 0.7, z));
    if (petal) {
      const a = rand() * 6.28;
      g.add(mesh(new THREE.IcosahedronGeometry(0.12, 0), petal, x + Math.cos(a) * r * 0.7, r * 1.35, z + Math.sin(a) * r * 0.7));
    }
  }
  return bake(g, { flat: true });
}

export type WallStyle = 'jungle' | 'temple' | 'swamp' | 'rock' | 'lava' | 'ice' | 'garden' | 'dark' | 'reef';

/** Base colour, line colour and the kind of marking for the plainer wall styles. */
const WALL_PALETTES: Record<
  Exclude<WallStyle, 'jungle' | 'temple'>,
  { base: string; line: string; mark: string; kind: 'moss' | 'cracks' | 'glow' | 'frost' | 'vine' | 'rune' | 'polyp' }
> = {
  swamp: { base: '#5d6b45', line: '#2f3a22', mark: '#7fa04a', kind: 'moss' },
  rock: { base: '#8d8478', line: '#4d463c', mark: '#6a6258', kind: 'cracks' },
  lava: { base: '#3a2a2a', line: '#150c0c', mark: '#ff6a1a', kind: 'glow' },
  ice: { base: '#b9dff0', line: '#6aa8c8', mark: '#ffffff', kind: 'frost' },
  garden: { base: '#e9e4d2', line: '#a69f86', mark: '#4caf50', kind: 'vine' },
  dark: { base: '#2c3342', line: '#12151e', mark: '#6f86c8', kind: 'rune' },
  reef: { base: '#d97a9a', line: '#8f3a5a', mark: '#ffd1dc', kind: 'polyp' },
};

function plainWallTexture(style: Exclude<WallStyle, 'jungle' | 'temple'>): THREE.CanvasTexture {
  const pal = WALL_PALETTES[style];
  return canvasTexture(256, (g, s) => {
    g.fillStyle = pal.base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`;
      g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
    }
    // stone blocks
    g.strokeStyle = pal.line;
    g.lineWidth = 4;
    g.strokeRect(2, 2, s - 4, s - 4);
    g.beginPath();
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s / 2);
    g.moveTo(s / 4, s / 2);
    g.lineTo(s / 4, s);
    g.moveTo((s * 3) / 4, s / 2);
    g.lineTo((s * 3) / 4, s);
    g.stroke();
    g.strokeStyle = pal.mark;
    g.fillStyle = pal.mark;
    g.lineWidth = 3;
    const n = (a: number) => Math.random() * a;
    switch (pal.kind) {
      case 'moss':
        for (let i = 0; i < 14; i++) {
          g.globalAlpha = 0.5;
          g.beginPath();
          g.arc(n(s), n(s), 6 + n(18), 0, Math.PI * 2);
          g.fill();
        }
        g.globalAlpha = 1;
        break;
      case 'cracks':
        for (let i = 0; i < 6; i++) {
          g.beginPath();
          let x = n(s);
          let y = n(s);
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) g.lineTo((x += n(40) - 20), (y += n(40) - 10));
          g.stroke();
        }
        break;
      case 'glow':
        g.lineWidth = 4;
        for (let i = 0; i < 5; i++) {
          g.beginPath();
          let x = n(s);
          let y = n(s);
          g.moveTo(x, y);
          for (let k = 0; k < 5; k++) g.lineTo((x += n(44) - 22), (y += n(44) - 12));
          g.stroke();
        }
        break;
      case 'frost':
        g.globalAlpha = 0.7;
        for (let i = 0; i < 9; i++) {
          g.beginPath();
          const x = n(s);
          const y = n(s);
          g.moveTo(x, y);
          g.lineTo(x + n(60) - 30, y + n(60) - 30);
          g.stroke();
        }
        g.globalAlpha = 1;
        break;
      case 'vine':
        g.lineWidth = 5;
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          const x = 30 + i * 90;
          g.moveTo(x, 0);
          for (let y = 0; y < s; y += 20) g.lineTo(x + Math.sin(y / 14) * 12, y);
          g.stroke();
          for (let y = 20; y < s; y += 40) {
            g.beginPath();
            g.ellipse(x + 10, y, 9, 5, 0.5, 0, Math.PI * 2);
            g.fill();
          }
        }
        break;
      case 'rune':
        g.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const x = 30 + n(190);
          const y = 30 + n(190);
          g.beginPath();
          g.moveTo(x, y - 14);
          g.lineTo(x + 12, y + 10);
          g.lineTo(x - 12, y + 10);
          g.closePath();
          g.stroke();
        }
        break;
      case 'polyp':
        for (let i = 0; i < 18; i++) {
          g.beginPath();
          g.arc(n(s), n(s), 4 + n(8), 0, Math.PI * 2);
          g.fill();
        }
        break;
    }
  });
}

const wallTexCache = new Map<WallStyle, THREE.CanvasTexture>();

function wallTex(style: WallStyle): THREE.CanvasTexture {
  const hit = wallTexCache.get(style);
  if (hit) return hit;
  const tex =
    style !== 'jungle' && style !== 'temple'
      ? plainWallTexture(style)
      : style === 'jungle'
      ? canvasTexture(256, (g, s) => {
          // Weathered grey-green stone with carved relief, moss creeping down
          g.fillStyle = '#7d8a7a';
          g.fillRect(0, 0, s, s);
          for (let i = 0; i < 900; i++) {
            const v = Math.random() < 0.5 ? '20,30,25' : '210,220,190';
            g.fillStyle = `rgba(${v},${Math.random() * 0.14})`;
            g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 5, 1 + Math.random() * 4);
          }
          // Each line twice: a light lip next to a dark groove reads as depth
          const carve = (draw: () => void, width: number) => {
            for (const [dx, dy, style2] of [[2, 2, 'rgba(220,230,200,0.75)'], [0, 0, '#313c36']] as const) {
              g.save();
              g.translate(dx, dy);
              g.strokeStyle = style2;
              g.lineWidth = width;
              g.beginPath();
              draw();
              g.stroke();
              g.restore();
            }
          };
          carve(() => g.rect(4, 4, s - 8, s - 8), 7);
          carve(() => g.rect(22, 22, s - 44, s - 44), 5);
          carve(() => {
            // square spiral
            let x = 128;
            let y = 128;
            g.moveTo(x, y);
            for (let i = 1; i < 10; i++) {
              const l = i * 15;
              if (i % 4 === 1) x += l;
              else if (i % 4 === 2) y += l;
              else if (i % 4 === 3) x -= l;
              else y -= l;
              g.lineTo(Math.max(36, Math.min(s - 36, x)), Math.max(36, Math.min(s - 36, y)));
            }
          }, 9);
          for (let i = 0; i < 40; i++) {
            const x = Math.random() * s;
            const h = 10 + Math.random() * Math.random() * 90;
            const grad = g.createLinearGradient(0, 0, 0, h);
            grad.addColorStop(0, 'rgba(70,110,40,0.55)');
            grad.addColorStop(1, 'rgba(70,110,40,0)');
            g.fillStyle = grad;
            g.fillRect(x, 0, 6 + Math.random() * 14, h);
          }
        })
      : canvasTexture(512, (g, s) => {
          // One tile covers about 8 x 8 units: big slabs of red sandstone with carved panels
          g.fillStyle = '#b87840';
          g.fillRect(0, 0, s, s);
          for (let i = 0; i < 60; i++) {
            const x = Math.random() * s;
            const y = Math.random() * s;
            const r = 30 + Math.random() * 80;
            const grad = g.createRadialGradient(x, y, 0, x, y, r);
            grad.addColorStop(0, Math.random() < 0.5 ? 'rgba(225,165,95,0.25)' : 'rgba(110,50,20,0.22)');
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            g.fillStyle = grad;
            g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          for (let i = 0; i < 5000; i++) {
            g.fillStyle = Math.random() < 0.5 ? `rgba(80,36,12,${Math.random() * 0.22})` : `rgba(255,214,150,${Math.random() * 0.16})`;
            g.fillRect(Math.random() * s, Math.random() * s, 1 + Math.random() * 2, 1 + Math.random() * 2);
          }
          // A groove with a lit lower lip looks chiselled, and the bump map follows it
          const carve = (width: number, draw: () => void, fill?: string) => {
            g.lineJoin = g.lineCap = 'round';
            g.save();
            g.translate(1.5, 2);
            g.strokeStyle = 'rgba(255,212,150,0.7)';
            g.lineWidth = width;
            g.beginPath();
            draw();
            g.stroke();
            g.restore();
            g.strokeStyle = '#4e2610';
            g.beginPath();
            draw();
            if (fill) {
              g.fillStyle = fill;
              g.fill();
            }
            g.stroke();
          };
          // Joints between the slabs: one glyph column, one tall figure slab, two plain blocks
          for (const x of [2, 150, 180, 372]) carve(5, () => (g.moveTo(x, 0), g.lineTo(x, s)));
          for (const y of [170, 340]) carve(5, () => (g.moveTo(372, y), g.lineTo(s, y)));
          carve(5, () => (g.moveTo(180, 400), g.lineTo(372, 400)));
          const paint = ['#5a8f86', '#b8452a', '#d8a83a', undefined, undefined];
          const glyphs: ((x: number, y: number) => void)[] = [
            (x, y) => (g.ellipse(x, y - 20, 13, 17, 0, 0, 7), g.moveTo(x, y - 3), g.lineTo(x, y + 34), g.moveTo(x - 22, y + 8), g.lineTo(x + 22, y + 8)),
            (x, y) => (g.ellipse(x, y - 4, 28, 13, 0, 0, 7), g.moveTo(x + 8, y - 4), g.arc(x, y - 4, 8, 0, 7), g.moveTo(x - 4, y + 9), g.lineTo(x - 12, y + 30), g.moveTo(x + 8, y + 9), g.quadraticCurveTo(x + 14, y + 26, x + 26, y + 22)),
            (x, y) => { g.moveTo(x - 30, y); for (let k = 0; k <= 6; k++) g.lineTo(x - 30 + k * 10, y + (k % 2 ? -9 : 9)); },
            (x, y) => (g.moveTo(x - 24, y + 24), g.lineTo(x, y - 22), g.lineTo(x + 24, y + 24), g.closePath()),
            (x, y) => (g.moveTo(x - 26, y + 14), g.quadraticCurveTo(x - 10, y - 26, x + 12, y - 18), g.lineTo(x + 26, y - 12), g.lineTo(x + 12, y - 6), g.quadraticCurveTo(x + 12, y + 14, x - 26, y + 14), g.moveTo(x - 2, y + 14), g.lineTo(x - 2, y + 28), g.moveTo(x + 6, y + 13), g.lineTo(x + 6, y + 28)),
            (x, y) => (g.rect(x - 22, y - 20, 44, 40), g.moveTo(x - 22, y), g.lineTo(x + 22, y)),
            (x, y) => (g.arc(x, y, 20, 0, 7), g.moveTo(x + 8, y), g.arc(x, y, 8, 0, 7)),
          ];
          for (let i = 0; i < 7; i++) carve(6, () => glyphs[i](76, 42 + i * 72), paint[i % 5]);
          for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) carve(5, () => glyphs[(i * 3 + k * 2 + 1) % 7](410 + k * 62, 86 + i * 340), paint[(i + k + 1) % 5]);
          // The big slab: a standing figure with a staff, seen from the side like in Egyptian reliefs
          carve(6, () => g.ellipse(276, 112, 24, 28, 0, 0, 7), '#8a4a26');
          carve(6, () => (g.moveTo(248, 96), g.lineTo(262, 52), g.lineTo(300, 60), g.lineTo(304, 100)), '#5a8f86');
          carve(6, () => (g.moveTo(234, 150), g.lineTo(318, 150), g.lineTo(298, 246), g.lineTo(254, 246), g.closePath()), '#8a4a26');
          carve(6, () => (g.moveTo(250, 246), g.lineTo(302, 246), g.lineTo(326, 312), g.lineTo(236, 312), g.closePath()), '#d8a83a');
          carve(8, () => (g.moveTo(256, 312), g.lineTo(250, 380), g.lineTo(230, 382), g.moveTo(304, 312), g.lineTo(316, 380), g.lineTo(294, 382)));
          carve(8, () => (g.moveTo(236, 154), g.lineTo(214, 206), g.lineTo(206, 170), g.moveTo(318, 154), g.lineTo(334, 220)));
          carve(6, () => (g.moveTo(206, 96), g.lineTo(206, 384)));
          for (let y = 420; y < s; y += 26) carve(4, () => (g.moveTo(196, y), g.lineTo(356, y)));
          // Soot and shade gathered at the foot of the wall
          const grad = g.createLinearGradient(0, 0, 0, s);
          grad.addColorStop(0, 'rgba(60,20,10,0.35)');
          grad.addColorStop(0.3, 'rgba(60,20,10,0)');
          grad.addColorStop(0.75, 'rgba(50,16,6,0)');
          grad.addColorStop(1, 'rgba(50,16,6,0.4)');
          g.fillStyle = grad;
          g.fillRect(0, 0, s, s);
        });
  wallTexCache.set(style, tex);
  return tex;
}

export function makeWallBlock(w: number, h: number, d: number, style: WallStyle = 'jungle'): THREE.Mesh {
  // Each pair of sides gets its own tiling, so the pattern is never stretched
  const glows = style === 'lava' || style === 'dark';
  const face = (length: number) => {
    const tex = wallTex(style).clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const tile = style === 'temple' ? Math.max(8, Math.min(h, 11)) : 2.5;
    tex.repeat.set(Math.max(1, Math.round(length / tile)), Math.max(1, Math.round(h / tile)));
    if (style === 'ice') return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
    return new THREE.MeshLambertMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 3,
      emissive: glows ? 0xffffff : 0x000000,
      emissiveMap: glows ? tex : null,
      emissiveIntensity: style === 'lava' ? 0.35 : 0.12,
    });
  };
  const sideX = face(d);
  const sideZ = face(w);
  const cap = () =>
    new THREE.MeshStandardMaterial({
      color: style === 'jungle' ? 0x5f7058 : style === 'temple' ? 0xb98a4a : WALL_PALETTES[style].line,
      roughness: 0.9,
    });
  const m = new THREE.Mesh(longBox(w, h, d), [sideX, sideX, cap(), cap(), sideZ, sideZ]);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export type GroundStyle = 'sand' | 'tile' | 'mud' | 'rock' | 'lava' | 'ice' | 'grass' | 'dark' | 'coral';

const GROUND_PALETTES: Record<Exclude<GroundStyle, 'sand' | 'tile'>, { base: string; speck: string; line?: string; side: number }> = {
  mud: { base: '#6f6a3e', speck: '80,90,40', side: 0x4a4a28 },
  rock: { base: '#a39a8c', speck: '60,55,50', line: 'rgba(70,64,56,0.5)', side: 0x6d665c },
  lava: { base: '#4a3838', speck: '255,110,30', line: 'rgba(255,110,30,0.55)', side: 0x2a1c1c },
  ice: { base: '#cfeaf6', speck: '255,255,255', line: 'rgba(110,170,200,0.5)', side: 0x8fc0da },
  grass: { base: '#86c25a', speck: '40,110,40', side: 0x7b5a34 },
  dark: { base: '#3d4458', speck: '20,24,36', line: 'rgba(120,140,200,0.25)', side: 0x232836 },
  coral: { base: '#e8c9a0', speck: '200,120,140', side: 0xb87a8a },
};

const groundTexCache = new Map<GroundStyle, THREE.CanvasTexture>();

export function groundTex(style: GroundStyle): THREE.CanvasTexture {
  const hit = groundTexCache.get(style);
  if (hit) return hit;
  const tex = canvasTexture(256, (g, s) => {
    if (style !== 'sand' && style !== 'tile') {
      const pal = GROUND_PALETTES[style];
      g.fillStyle = pal.base;
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = `rgba(${pal.speck},${Math.random() * 0.25})`;
        g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
      if (pal.line) {
        g.strokeStyle = pal.line;
        g.lineWidth = 3;
        g.strokeRect(2, 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
        g.strokeRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      }
    } else if (style === 'sand') {
      g.fillStyle = '#c79a5c';
      g.fillRect(0, 0, s, s);
      // Soft patches of lighter and darker earth, wrapped so the tile has no seam
      const wrapped = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
        for (const ox of [0, s, -s]) for (const oy of [0, s, -s]) if (x + ox > -r && x + ox < s + r && y + oy > -r && y + oy < s + r) draw(x + ox, y + oy);
      };
      for (let i = 0; i < 46; i++) {
        const r = 14 + Math.random() * 34;
        const tone = Math.random() < 0.5 ? '232,190,120' : '140,96,48';
        wrapped(Math.random() * s, Math.random() * s, r, (x, y) => {
          const grad = g.createRadialGradient(x, y, 0, x, y, r);
          grad.addColorStop(0, `rgba(${tone},0.28)`);
          grad.addColorStop(1, `rgba(${tone},0)`);
          g.fillStyle = grad;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        });
      }
      for (let i = 0; i < 2600; i++) {
        const v = Math.random();
        g.fillStyle = v < 0.5 ? `rgba(90,58,26,${Math.random() * 0.3})` : `rgba(250,220,160,${Math.random() * 0.25})`;
        g.fillRect(Math.random() * s, Math.random() * s, 0.6 + Math.random() * 1.6, 0.6 + Math.random() * 1.6);
      }
      // Half-buried pebbles: shadow, stone, highlight
      for (let i = 0; i < 26; i++) {
        const r = 1.6 + Math.random() * Math.random() * 6;
        const v = 120 + Math.random() * 70;
        const turn = Math.random() * 3;
        wrapped(Math.random() * s, Math.random() * s, r * 2, (x, y) => {
          g.fillStyle = 'rgba(60,34,12,0.5)';
          g.beginPath();
          g.ellipse(x + r * 0.2, y + r * 0.35, r * 1.3, r, turn, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = `rgb(${v},${v * 0.84},${v * 0.62})`;
          g.beginPath();
          g.ellipse(x, y, r * 1.2, r * 0.85, turn, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = 'rgba(255,240,200,0.35)';
          g.beginPath();
          g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.55, r * 0.35, turn, 0, Math.PI * 2);
          g.fill();
        });
      }
    } else {
      g.fillStyle = '#e6cc92';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 500; i++) {
        g.fillStyle = `rgba(150,110,50,${Math.random() * 0.1})`;
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      g.strokeStyle = 'rgba(120,85,40,0.55)';
      g.lineWidth = 4;
      g.strokeRect(2, 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(s / 2 + 2, 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
      g.strokeRect(s / 2 + 2, s / 2 + 2, s / 2 - 4, s / 2 - 4);
    }
  });
  groundTexCache.set(style, tex);
  return tex;
}

let cliffTex: THREE.CanvasTexture | null = null;

/** Grey layered rock, tinted by the material: the sides of the path seen across a pit. */
function cliffTexture(): THREE.CanvasTexture {
  if (cliffTex) return cliffTex;
  cliffTex = canvasTexture(256, (g, s) => {
    g.fillStyle = '#b0b0b0';
    g.fillRect(0, 0, s, s);
    let y = 0;
    while (y < s) {
      const h = 18 + Math.random() * 30;
      const v = 130 + Math.random() * 90;
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(0, y, s, h);
      // cracks between the stones of a layer
      g.strokeStyle = 'rgba(40,40,40,0.6)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s, y);
      for (let x = Math.random() * 40; x < s; x += 30 + Math.random() * 50) {
        g.moveTo(x, y);
        g.lineTo(x + Math.random() * 8 - 4, y + h);
      }
      g.stroke();
      y += h;
    }
    for (let i = 0; i < 700; i++) {
      const v = Math.random() < 0.5 ? 0 : 255;
      g.fillStyle = `rgba(${v},${v},${v},${Math.random() * 0.12})`;
      g.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 4, 2 + Math.random() * 3);
    }
    // darker towards the bottom
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
  return cliffTex;
}

/** A slab of path: textured top, earth or stone sides, a coloured trim along its long edges. */
export function makeSlab(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  top: number,
  thick = 3,
  ground: GroundStyle = 'sand',
  trimColor = 0x3f9a3c,
  trimmed = true
): THREE.Group {
  const w = x1 - x0;
  const d = z1 - z0;
  const g = new THREE.Group();
  const tex = groundTex(ground).clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(Math.max(1, w / 4), Math.max(1, d / 4));
  const sideColor = ground === 'sand' ? 0x7b5a34 : ground === 'tile' ? 0x9a7a48 : GROUND_PALETTES[ground].side;
  const cliff = (length: number) => {
    const ct = cliffTexture().clone();
    ct.needsUpdate = true;
    ct.wrapS = ct.wrapT = THREE.RepeatWrapping;
    ct.repeat.set(Math.max(1, Math.round(length / 4)), 1);
    return new THREE.MeshLambertMaterial({ color: new THREE.Color(sideColor).multiplyScalar(1.5), map: ct });
  };
  const sideX = cliff(d);
  const sideZ = cliff(w);
  const under = std(sideColor);
  // Only polished floors pay for reflections
  const topMat =
    ground === 'ice' || ground === 'tile'
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: ground === 'ice' ? 0.18 : 0.42 })
      : new THREE.MeshLambertMaterial({ map: tex });
  const edges: Record<GroundStyle, number> = {
    sand: 0x4a4a1e, tile: 0x8a5a26, mud: 0x2c3014, rock: 0x4a4640, lava: 0x1a0c08, ice: 0x8ac0e0, grass: 0x3f7a2a, dark: 0x151a28, coral: 0x9a6a58,
  };
  weathered(topMat, {
    cx: (x0 + x1) / 2,
    half: w / 2,
    edge: edges[ground],
    shade: ground === 'sand' ? 0.75 : ground === 'mud' ? 0.55 : ground === 'coral' ? 0.35 : 0,
    blotch: ground === 'ice' || ground === 'dark' ? 0.12 : 0.28,
  });
  const block = new THREE.Mesh(longBox(w, thick, d), [sideX, sideX, topMat, under, sideZ, sideZ]);
  block.position.set((x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2);
  block.receiveShadow = true;
  block.castShadow = true;
  g.add(block);
  const trim = std(trimColor, ground === 'lava' ? { emissive: trimColor, emissiveIntensity: 0.9 } : {});
  if (!trimmed) return g;
  if (ground === 'tile') {
    // Painted mouldings stepping up the foot of the wall
    [[0.62, 0.12, 0x2f7a4c], [0.42, 0.26, 0xd8a83a], [0.22, 0.42, 0x8a2f1c]].forEach(([wide, high, color]) => {
      for (const [edge, s] of [[x0, 1], [x1, -1]]) {
        const band = mesh(longBox(wide, high, d), std(color, { roughness: 0.55 }), edge + (s * wide) / 2, top + high / 2 - 0.02, (z0 + z1) / 2);
        band.receiveShadow = true;
        g.add(band);
      }
    });
    return g;
  }
  for (const gx of [x0 + 0.2, x1 - 0.2]) {
    const strip = new THREE.Mesh(longBox(0.5, 0.3, d), trim);
    strip.position.set(gx, top - 0.06, (z0 + z1) / 2);
    strip.receiveShadow = true;
    strip.castShadow = true;
    g.add(strip);
  }
  return g;
}

export function makeCheckpoint(): { root: THREE.Group; setActive: (on: boolean) => void } {
  const root = new THREE.Group();
  const stone = std(0x8d8070);
  root.add(mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.3, 8), stone, 0, 0.15, 0));
  root.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), std(0x6a4a2a), 0, 1.5, 0));
  const flagMat = std(0xd23a2a, { side: THREE.DoubleSide, emissive: 0x000000 });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), flagMat);
  flag.position.set(0.47, 2.25, 0);
  root.add(flag);
  return {
    root,
    setActive(on) {
      flagMat.color.set(on ? 0x35c05a : 0xd23a2a);
      flagMat.emissive.set(on ? 0x0a4a1a : 0x000000);
    },
  };
}

export function makeGoal(): THREE.Group {
  const g = new THREE.Group();
  const stone = std(0x9a8a74);
  g.add(mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.7, 10), stone, 0, 0.35, 0));
  g.add(mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.5, 10), std(0xb4a58c), 0, 0.95, 0));
  const big = makeBanana();
  big.scale.setScalar(3.2);
  big.position.set(0, 2.4, 0);
  big.name = 'goalBanana';
  g.add(big);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.06, 8, 40),
    new THREE.MeshBasicMaterial({ color: 0xfff1a0, transparent: true, opacity: 0.7 })
  );
  ring.position.y = 2.4;
  ring.name = 'goalRing';
  g.add(ring);
  const light = new THREE.PointLight(0xffe08a, 8, 12);
  light.position.set(0, 2.6, 0);
  g.add(light);
  return g;
}

/** A stone block that sweeps across the corridor; jump over it or time it. Origin at its base centre. */
export function makeCrusher(w: number, h: number, d: number, style: WallStyle = 'temple'): THREE.Group {
  const g = new THREE.Group();
  const block = makeWallBlock(w, h, d, style);
  block.position.y = h / 2;
  g.add(block);
  const spike = new THREE.ConeGeometry(0.14, 0.5, 6);
  const mat = std(0xcfc8b8, { roughness: 0.5 });
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      g.add(mesh(spike, mat, (i * w) / 3.4, h + 0.25, (j * d) / 3.4));
    }
  }
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.04, 0.16, d + 0.04),
    new THREE.MeshStandardMaterial({ color: 0xc0392b, emissive: 0x501008, emissiveIntensity: 0.5 })
  );
  band.position.y = h * 0.5;
  g.add(band);
  return g;
}

/** A wall torch with a glowing flame (no real light, so it stays cheap on phones). */
export function makeTorch(): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.8, 6), std(0x5a3a1c), 0, 0, 0));
  const cup = mesh(new THREE.CylinderGeometry(0.17, 0.1, 0.2, 10), std(0x4a3a30, { roughness: 0.5, metalness: 0.4 }), 0, 0.42, 0);
  g.add(cup);
  // Soft sprites: a white-hot core inside an orange flame inside a wide glow
  const puff = (color: number, boost: number, w: number, h: number, y: number, opacity: number) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: softDotTexture(), color: new THREE.Color(color).multiplyScalar(boost), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    sp.scale.set(w, h, 1);
    sp.position.y = y;
    return sp;
  };
  const flame = new THREE.Group();
  flame.position.y = 0.5;
  flame.name = 'flame';
  flame.add(puff(0xff6a10, 1.6, 0.55, 0.95, 0.28, 0.9), puff(0xffd070, 1.8, 0.28, 0.5, 0.16, 1));
  g.add(flame, puff(0xff7a20, 0.8, 1.5, 1.7, 0.75, 0.4));
  return g;
}

/** A strip of stone spikes. Origin at the centre of its base, standing on y = 0. */
export function makeSpikes(w: number, d: number, palette: [number, number, number] = [0x4a4036, 0xcfc8b8, 0xc0392b]): THREE.Group {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(w, 0.12, d), std(palette[0]), 0, 0.06, 0));
  const spike = new THREE.ConeGeometry(0.17, 0.75, 6);
  const mat = std(palette[1], { roughness: 0.5 });
  const tip = std(palette[2]);
  const cols = Math.max(1, Math.floor(w / 0.55));
  const rows = Math.max(1, Math.floor(d / 0.55));
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + ((i + 0.5) * w) / cols;
      const z = -d / 2 + ((j + 0.5) * d) / rows;
      g.add(mesh(spike.clone(), (i + j) % 5 === 0 ? tip : mat, x, 0.12 + 0.375, z));
    }
  }
  const strip = new THREE.Group();
  strip.add(bake(g));
  return strip;
}

/** A floating stone block that slides. Origin at the centre of its top face. */
export function makeMover(w: number, d: number, thick: number): THREE.Group {
  const g = new THREE.Group();
  const block = makeWallBlock(w, thick, d);
  block.position.y = -thick / 2;
  g.add(block);
  const trim = std(0xfde047, { emissive: 0x6a5500, emissiveIntensity: 0.4 });
  for (const s of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.06, 0.18), trim);
    bar.position.set(0, 0.02, s * (d / 2 - 0.12));
    g.add(bar);
  }
  return g;
}
