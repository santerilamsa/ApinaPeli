/**
 * Banks of earth and thick plants on both sides of the path (jungle, swamp, reef), so the
 * path runs through a landscape instead of over open water. Everything is instanced in
 * chunks along the path, so only what is near the camera is drawn.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { LevelDef } from './level';
import { swaying, weathered } from './surface';
import type { ThemeId } from './themes3d';

export interface BankLook {
  earth: number;
  cover: number;
  grass: number[];
  fern: number[];
  flower: number[];
  /** Grass tufts per unit of path and side. */
  density: number;
  shade: number;
}

export const BANKS: Partial<Record<ThemeId, BankLook>> = {
  jungle: { earth: 0x7a5630, cover: 0x3d5a22, grass: [0x5a8a2e, 0x78a23a, 0x3f7030, 0x8a9a48], fern: [0x3f9a34, 0x62b83c, 0x2c7f3a], flower: [0xff3a5a, 0xff8a2a, 0xffc830], density: 7, shade: 0.75 },
  swamp: { earth: 0x443c22, cover: 0x3a4420, grass: [0x6a7a34, 0x86904a, 0x4c5e2a], fern: [0x4a7030, 0x6a8838], flower: [0xb48ad0, 0xe0d890], density: 6, shade: 0.55 },
  reef: { earth: 0xc8a878, cover: 0xb89a78, grass: [0x2fae8a, 0x1f8a7a, 0x6ac87a], fern: [0xd8508a, 0xf08a4a, 0x8a5ac8], flower: [0xffe05a, 0xff7ab0], density: 5, shade: 0.35 },
};

/** Where the bank starts and how high it is, for any point beside the path. */
export class BankShape {
  readonly zMax = 22;
  readonly zMin: number;
  private tops: number[] = [];
  private endZ: number;

  constructor(private level: LevelDef) {
    this.endZ = Math.min(...level.slabs.map((s) => s.z0));
    this.zMin = this.endZ - 34;
    const slabs = [...level.slabs].sort((a, b) => b.z1 - a.z1);
    const raw: number[] = [];
    for (let z = this.zMax; z >= this.zMin; z--) {
      const on = slabs.find((s) => z >= s.z0 && z <= s.z1);
      if (on) {
        raw.push(on.top);
        continue;
      }
      // Over a pit: between the ground before and after it
      let before = slabs[0];
      let after = slabs[slabs.length - 1];
      for (const s of slabs) {
        if (s.z0 > z) before = s;
        else {
          after = s;
          break;
        }
      }
      if (z > slabs[0].z1) after = slabs[0];
      const span = Math.max(0.01, before.z0 - after.z1);
      const k = Math.max(0, Math.min(1, (before.z0 - z) / span));
      raw.push(before.top + (after.top - before.top) * k);
    }
    this.tops = raw.map((_, i) => (raw[Math.max(0, i - 1)] + raw[i] * 2 + raw[Math.min(raw.length - 1, i + 1)]) / 4);
  }

  top(z: number): number {
    const f = Math.max(0, Math.min(this.tops.length - 1.001, this.zMax - z));
    const i = Math.floor(f);
    return this.tops[i] + (this.tops[i + 1] - this.tops[i]) * (f - i);
  }

  /** Distance of the bank's foot from the middle of the path; closes behind the finish. */
  inner(z: number): number {
    const a = this.level.boss?.arena;
    const open = a && z < a.z1 + 1 ? a.x1 + 1.4 : 4;
    return Math.max(0, Math.min(open, open - (this.endZ - 2 - z)));
  }

  /** Height at distance `d` outwards from the foot of the bank. */
  height(side: number, d: number, z: number): number {
    const rise = d < 0.6 ? d * 0.45 : d < 5 ? 0.27 + (d - 0.6) * 0.42 : 2.1 + (d - 5) * 0.3;
    const bumps = (Math.sin(z * 0.37 + side * 2) + Math.sin(z * 0.83 + d * 0.9 + side)) * 0.16 * Math.min(1.6, d);
    return this.top(z) + rise + bumps;
  }
}

function bankMesh(shape: BankShape, side: number, look: BankLook): THREE.Mesh {
  const DS = [0, 0, 0.35, 1, 2.2, 4, 7, 12, 20];
  const rows = Math.floor(shape.zMax - shape.zMin) + 1;
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const earth = new THREE.Color(look.earth);
  const cover = new THREE.Color(look.cover);
  const c = new THREE.Color();
  for (let r = 0; r < rows; r++) {
    const z = shape.zMax - r;
    const inner = shape.inner(z);
    DS.forEach((d, i) => {
      const x = side * (inner + d);
      const y = i === 0 ? -7 : shape.height(side, d, z);
      pos.push(x, y, z);
      uv.push(x / 4, (z + (i === 0 ? y : 0)) / 4);
      c.copy(earth).lerp(cover, Math.min(1, Math.max(0, d - 0.2) / 1.2));
      if (i === 0) c.multiplyScalar(0.35);
      col.push(c.r, c.g, c.b);
      if (r > 0 && i > 0) {
        const a = (r - 1) * DS.length + i - 1;
        const b = r * DS.length + i - 1;
        if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1);
        else idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const m = new THREE.Mesh(geo, weathered(mat, { shade: look.shade, blotch: 0.5 }));
  m.receiveShadow = true;
  return m;
}

/** A flat, cheap version of `leaf` for grass and palm leaflets: a strip that ends in a point. */
export function blade(length: number, width: number, rise: number, droop: number, segs: number, dark: number, light: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const c = new THREE.Color();
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const w = width * (1 - t * 0.45);
    const y = rise * t - droop * t * t;
    pos.push(length * t, y, -w, length * t, y, w);
    c.copy(a).lerp(b, t);
    col.push(c.r, c.g, c.b, c.r, c.g, c.b);
    const p = i * 2;
    if (i < segs - 1) idx.push(p, p + 1, p + 2, p + 2, p + 1, p + 3);
    else idx.push(p, p + 1, p + 2);
  }
  pos.push(length, rise - droop, 0);
  col.push(b.r, b.g, b.b);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A narrow or broad leaf that grows up from the origin and arches outwards along +x. */
export function leaf(length: number, width: number, rise: number, droop: number, segs: number, dark: number, light: number): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const a = new THREE.Color(dark);
  const b = new THREE.Color(light);
  const c = new THREE.Color();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = width * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)), 0.8);
    const y = rise * t - droop * t * t;
    // left edge, raised midrib, right edge
    pos.push(length * t, y, -w, length * t, y - w * 0.35, 0, length * t, y, w);
    c.copy(a).lerp(b, t);
    col.push(c.r, c.g, c.b, c.r * 1.35, c.g * 1.35, c.b * 1.2, c.r, c.g, c.b);
    if (i > 0) {
      const p = (i - 1) * 3;
      const q = i * 3;
      idx.push(p, p + 1, q, q, p + 1, q + 1, p + 1, p + 2, q + 1, q + 1, p + 2, q + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rosette(count: number, make: (i: number) => THREE.BufferGeometry): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < count; i++) {
    const g = make(i);
    g.rotateY((i / count) * Math.PI * 2 + (i % 3) * 0.25);
    parts.push(g);
  }
  return mergeGeometries(parts);
}

interface Spot {
  x: number;
  y: number;
  z: number;
  s: number;
  color: number;
}

const CHUNK = 24;

/** Instanced copies in chunks along z, so chunks behind the camera or in the fog are skipped. */
function scatter(w: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, spots: Spot[], rand: () => number, shadow: boolean): void {
  const chunks = new Map<number, Spot[]>();
  for (const s of spots) {
    const k = Math.floor(s.z / CHUNK);
    const list = chunks.get(k);
    if (list) list.push(s);
    else chunks.set(k, [s]);
  }
  const m = new THREE.Matrix4();
  const c = new THREE.Color();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  for (const list of chunks.values()) {
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((s, i) => {
      q.setFromEuler(e.set((rand() - 0.5) * 0.3, rand() * 6.28, (rand() - 0.5) * 0.3));
      m.compose(new THREE.Vector3(s.x, s.y, s.z), q, new THREE.Vector3(s.s, s.s, s.s));
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, c.set(s.color));
    });
    inst.castShadow = shadow;
    inst.receiveShadow = true;
    inst.computeBoundingSphere();
    w.add(inst);
  }
}

export function buildBanks(w: THREE.Object3D, level: LevelDef, look: BankLook, rand: () => number, share: number): BankShape {
  const shape = new BankShape(level);
  for (const side of [-1, 1]) w.add(bankMesh(shape, side, look));

  const pick = (list: number[]) => list[Math.floor(rand() * list.length)];
  const grass: Spot[] = [];
  const ferns: Spot[] = [];
  const flowers: Spot[] = [];
  const stones: Spot[] = [];
  const add = (list: Spot[], side: number, d: number, z: number, s: number, color: number, sink = 0.05) =>
    list.push({ x: side * (shape.inner(z) + d), y: shape.height(side, d, z) - sink * s, z, s, color });

  for (let z = shape.zMax - 1; z > shape.zMin + 1; z -= 1) {
    for (const side of [-1, 1]) {
      const n = look.density * share;
      // Thick by the path, thinner further up
      for (let i = 0; i < n; i++) add(grass, side, 0.3 + Math.pow(rand(), 1.9) * 5.5, z + rand(), 0.75 + rand() * 0.75, pick(look.grass));
      if (rand() < 0.42) add(ferns, side, 1.4 + rand() * 1.4, z + rand(), 0.7 + rand() * 0.5, pick(look.fern));
      if (rand() < 0.5 * share) add(ferns, side, 3.5 + rand() * 7, z + rand(), 1 + rand() * 0.9, pick(look.fern));
      if (rand() < 0.3) add(flowers, side, 0.8 + rand() * 3, z + rand(), 0.8 + rand() * 0.6, pick(look.flower));
      if (rand() < 0.9) add(stones, side, rand() * 0.5, z + rand(), 0.4 + rand() * rand() * 1.6, pick([0x8a7a62, 0x6e6252, 0xa8977a]), 0.02);
    }
  }

  // Lambert: no reflections, which plants do not need and small GPUs notice
  const leafy = (sway: number) => swaying(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), sway);
  scatter(w, rosette(7, (i) => blade(0.22 + (i % 3) * 0.08, 0.035, 0.75 + (i % 2) * 0.2, 0.12, 2, 0x505040, 0xffffff)), leafy(0.09), grass, rand, false);
  scatter(w, rosette(11, (i) => leaf(1.25 + (i % 3) * 0.3, 0.24, 1.5 - (i % 2) * 0.35, 1.45 + (i % 3) * 0.15, 5, 0x707060, 0xffffff)), leafy(0.035), ferns, rand, true);
  scatter(
    w,
    mergeGeometries([
      rosette(6, () => blade(0.2, 0.08, 0.12, 0.16, 2, 0xffffff, 0xffffff)).translate(0, 0.62, 0),
      rosette(3, () => blade(0.04, 0.02, 0.62, 0, 2, 0x204010, 0x407020)),
    ]),
    leafy(0.09),
    flowers,
    rand,
    false
  );
  const stone = new THREE.IcosahedronGeometry(0.22, 1);
  stone.scale(1.2, 0.7, 1);
  scatter(w, stone, new THREE.MeshLambertMaterial(), stones, rand, false);
  return shape;
}
